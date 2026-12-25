"""Progress events of the streamed analysis."""

import asyncio
import json
import time

import httpx
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from ats_score import llama_gateway, messages, progress, utils
from ats_score.controller import ResumeATSController, get_resume_ats_controller
from ats_score.routes import router
from exceptions import LLMTimeoutError
from tests.test_resume_ats import RESUME, FakeGateway, make_pdf


def stream(content=None, gateway=None, **data):
    app = FastAPI()
    app.include_router(router)
    controller = ResumeATSController(gateway or FakeGateway())
    app.dependency_overrides[get_resume_ats_controller] = lambda: controller
    return TestClient(app).post(
        "/ats_score/analyze/stream",
        files={"file": ("cv.pdf", content or make_pdf(RESUME))},
        data=data,
    )


def events(response):
    assert response.status_code == 200, response.text
    return [json.loads(line) for line in response.text.splitlines()]


def test_streams_each_stage_once_then_the_result():
    *stages, last = events(stream())
    assert [event["stage"] for event in stages] == [
        "extracting",
        "organizing",
        "analyzing",
        "rating",
        "recommending",
        "scoring",
    ]
    assert last["type"] == "result"
    assert last["result"]["ats_score"] > 0


def test_bad_file_ends_the_stream_with_an_error():
    assert events(stream(b"hello")) == [
        {"type": "stage", "stage": "extracting"},
        {"type": "error", "status": 415, "detail": messages.PDF_ONLY},
    ]


def test_failure_reports_its_status_and_hides_internals():
    class Broken(FakeGateway):
        error: Exception = LLMTimeoutError()

        async def generate_json(self, *args, **kwargs):
            raise self.error

    gateway = Broken()
    last = events(stream(gateway=gateway))[-1]
    assert (last["status"], last["detail"]) == (504, messages.LLM_TIMEOUT)

    gateway.error = RuntimeError("secret")
    last = events(stream(gateway=gateway))[-1]
    assert (last["status"], last["detail"]) == (500, messages.INTERNAL_ERROR)


def test_compare_mode_streams_and_stays_responsive(monkeypatch):
    def slow_model(prompt):
        time.sleep(0.2)
        return '{"ats_score": 70}'

    monkeypatch.setattr(utils, "generate_response", slow_model)
    monkeypatch.setattr(progress, "HEARTBEAT_SECONDS", 0.05)
    result = events(stream(mode="resume_vs_jd", job_description="Python"))
    stages = [e["stage"] for e in result if e["type"] == "stage"]
    assert stages == ["extracting", "comparing"]
    assert {"type": "ping"} in result  # the model did not block the loop
    assert result[-1] == {"type": "result", "result": {"ats_score": 70}}


def test_compare_mode_needs_a_job_description():
    assert stream(mode="resume_vs_jd").status_code == 400


def test_disconnect_cancels_the_analysis():
    cancelled = []

    async def run(on_stage):
        on_stage(progress.Stage.ANALYZING)
        try:
            await asyncio.sleep(60)
        except asyncio.CancelledError:
            cancelled.append(True)
            raise

    async def scenario():
        stream_ = progress.stream_events(run)
        await anext(stream_)
        await stream_.aclose()
        await asyncio.sleep(0)

    asyncio.run(scenario())
    assert cancelled


def _mock_llama(monkeypatch, handler):
    client = httpx.AsyncClient
    monkeypatch.setattr(
        llama_gateway.httpx,
        "AsyncClient",
        lambda **kw: client(transport=httpx.MockTransport(handler), **kw),
    )


def _sse(*parts, finish="stop"):
    chunks = [{"choices": [{"delta": {"content": part}}]} for part in parts]
    chunks.append({"choices": [{"delta": {}, "finish_reason": finish}]})
    chunks.append({"choices": [], "usage": {}})
    lines = [f"data: {json.dumps(chunk)}\n\n" for chunk in chunks]
    return "".join(lines) + "data: [DONE]\n\n"


def test_gateway_streams_partial_output(monkeypatch):
    body = _sse(None, '{"a"', ": 1}")
    _mock_llama(monkeypatch, lambda request: httpx.Response(200, text=body))
    seen = []
    result = asyncio.run(
        llama_gateway.LlamaGateway().generate_json("s", "u", {}, seen.append)
    )
    assert result == {"a": 1}
    assert seen == ['{"a"', '{"a": 1}']


@pytest.mark.parametrize(
    "body",
    [
        _sse('{"a": 1}', finish="length"),
        _sse('{"a": '),
        'data: {"error": {"message": "boom"}}\n\n',
    ],
)
def test_gateway_rejects_incomplete_streams(monkeypatch, body):
    _mock_llama(monkeypatch, lambda request: httpx.Response(200, text=body))
    with pytest.raises(llama_gateway.LLMResponseError):
        asyncio.run(llama_gateway.LlamaGateway().generate_json("s", "u", {}))


def test_gateway_limits_total_generation_time(monkeypatch):
    async def handler(request):
        await asyncio.sleep(5)

    _mock_llama(monkeypatch, handler)
    monkeypatch.setattr(llama_gateway, "TIMEOUT_SECONDS", 0.05)
    with pytest.raises(LLMTimeoutError):
        asyncio.run(llama_gateway.LlamaGateway().generate_json("s", "u", {}))
