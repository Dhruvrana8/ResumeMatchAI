"""Resume ATS flow, with a fake gateway in place of the llama.cpp servers."""

import asyncio
import json

import httpx
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from ats_score import llama_gateway, messages
from ats_score.controller import ResumeATSController, get_resume_ats_controller
from ats_score.resume_pdf import MAX_FILE_BYTES
from ats_score.routes import router
from ats_score.scoring import in_text
from ats_score.sections import PHONE, chunk_resume, label_chunks
from exceptions import LLMResponseError, LLMTimeoutError, LLMUnavailableError

RESUME = [
    "JANE DOE",
    "jane@example.com | +1 613 555 0199 | linkedin.com/in/janedoe",
    "EXPERIENCE",
    "Backend Engineer, Acme, 2021 - 2024",
    "- Cut API latency by 40% using Python and Redis",
    "- Maintained internal services since 2021",
    "EDUCATION",
    "BSc Computer Science, Carleton University, 2020",
    "SKILLS",
    "Python, Redis, C++, PostgreSQL",
]


def make_pdf(lines: list[str]) -> bytes:
    ops = "".join(f"({line}) Tj T*\n" for line in lines)
    stream = f"BT /F1 10 Tf 14 TL 40 760 Td\n{ops}ET"
    objects = [
        "<</Type/Catalog/Pages 2 0 R>>",
        "<</Type/Pages/Kids[3 0 R]/Count 1>>",
        "<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R"
        "/Resources<</Font<</F1 5 0 R>>>>>>",
        f"<</Length {len(stream)}>>\nstream\n{stream}\nendstream",
        "<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>",
    ]
    out, offsets = "%PDF-1.4\n", []
    for number, body in enumerate(objects, 1):
        offsets.append(len(out))
        out += f"{number} 0 obj\n{body}\nendobj\n"
    xref = len(out)
    out += "xref\n0 6\n0000000000 65535 f \n"
    out += "".join(f"{offset:010} 00000 n \n" for offset in offsets)
    out += f"trailer<</Size 6/Root 1 0 R>>\nstartxref\n{xref}\n%%EOF"
    return out.encode()


def llm_output(rating: int = 3) -> dict:
    names = ["full_name", "email", "phone", "location", "linkedin", "github"]
    return {
        "personal_information": dict.fromkeys([*names, "portfolio"]),
        "skills": {
            "technical_skills": ["Python", "python", "C++", "Kubernetes"],
            "soft_skills": [],
        },
        "keywords": ["Backend Engineer", "Blockchain"],
        "experience": [],
        "education": [],
        "projects": [],
        "certifications": [],
        "ratings": {
            name: {"reason": "ok", "score": rating}
            for name in [
                "impact",
                "clarity",
                "skills_evidence",
                "experience_detail",
            ]
        },
        "strengths": [],
        "improvements": [],
    }


class FakeGateway:
    def __init__(self, output: dict | None = None):
        self.output = output or llm_output()

    async def embed(self, texts):
        # Everything matches equally except texts mentioning work at Acme.
        return [[1.0, float("Acme" in t or "Job title" in t)] for t in texts]

    async def generate_json(self, system, user, schema, on_text=None):
        self.prompt = user
        text = json.dumps(self.output)
        for end in range(0, len(text), 20):
            on_text(text[:end])
        on_text(text)
        return self.output


def post(
    content: bytes, name: str = "cv.pdf", gateway: FakeGateway | None = None
):
    app = FastAPI()
    app.include_router(router)
    controller = ResumeATSController(gateway or FakeGateway())
    app.dependency_overrides[get_resume_ats_controller] = lambda: controller
    return TestClient(app).post(
        "/ats_score/analyze",
        files={"file": (name, content)},
        data={"mode": "resume_ats"},
    )


def test_scores_resume_and_drops_invented_terms():
    gateway = FakeGateway()
    response = post(make_pdf(RESUME), gateway=gateway)
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["skills"]["technical_skills"] == ["python", "C++"]
    assert body["keywords"] == ["Backend Engineer"]
    scores = {item["id"]: item["score"] for item in body["breakdown"]}
    assert scores["contact"] == 10
    assert scores["sections"] == 18  # no summary
    assert scores["quantified"] == 15  # 1 of 2; the year 2021 does not count
    assert scores["impact"] == 6
    assert body["ats_score"] == sum(scores.values())
    assert sum(item["max_score"] for item in body["breakdown"]) == 100
    assert all(line in gateway.prompt for line in RESUME)


def test_keeps_only_links_found_in_the_resume():
    output = llm_output()
    output["personal_information"] |= {
        "linkedin": "https://www.linkedin.com/in/janedoe/",
        "github": "https://github.com/janedoe",
    }
    body = post(make_pdf(RESUME), gateway=FakeGateway(output)).json()
    info = body["personal_information"]
    assert info["linkedin"] == "https://www.linkedin.com/in/janedoe/"
    assert info["github"] is None


@pytest.mark.parametrize(
    ("content", "name", "status", "detail"),
    [
        (b"hello", "cv.pdf", 415, messages.PDF_ONLY),
        (make_pdf(RESUME), "cv.docx", 415, messages.PDF_ONLY),
        (b"%PDF-1.4 broken", "cv.pdf", 400, messages.PDF_UNREADABLE),
        (make_pdf([]), "cv.pdf", 400, messages.PDF_NO_TEXT),
        (
            b"%PDF-" + b"0" * MAX_FILE_BYTES,
            "cv.pdf",
            413,
            messages.FILE_TOO_LARGE,
        ),
    ],
)
def test_rejects_bad_files(content, name, status, detail):
    response = post(content, name)
    assert (response.status_code, response.json()["detail"]) == (
        status,
        detail,
    )


def test_out_of_range_rating_is_rejected():
    response = post(
        make_pdf(RESUME), gateway=FakeGateway(llm_output(rating=9))
    )
    assert response.status_code == 502


def test_chunks_keep_all_text_and_split_long_sections():
    text = "EXPERIENCE\n" + "\n".join(
        f"- did thing number {i}" for i in range(150)
    )
    chunks = chunk_resume(text)
    assert len(chunks) > 1
    assert {chunk.section for chunk in chunks} == {"experience"}
    assert "\n".join(chunk.text for chunk in chunks) == text


def test_embeddings_only_label_unknown_headings():
    chunks = chunk_resume("CAREER JOURNEY\nAcme\nWork Experience:\nBeta")
    assert [chunk.section for chunk in chunks] == [None, "experience"]
    asyncio.run(label_chunks(chunks, FakeGateway().embed))
    assert [chunk.section for chunk in chunks] == ["experience", "experience"]


def test_text_matching():
    assert in_text("C++", "Python, C++, Go")
    assert not in_text("Java", "JavaScript")
    assert PHONE.search("(613) 555-0199")
    assert not PHONE.search("2019 - 2023\n2015 - 2019")


@pytest.mark.parametrize(
    ("result", "error"),
    [
        (httpx.ConnectError("down"), LLMUnavailableError),
        (httpx.ReadTimeout("slow"), LLMTimeoutError),
        (httpx.Response(503), LLMUnavailableError),
        (httpx.Response(500), LLMResponseError),
        (httpx.Response(200, text="not json"), LLMResponseError),
        (
            httpx.Response(
                200,
                json={"choices": [{"finish_reason": "length", "message": {}}]},
            ),
            LLMResponseError,
        ),
    ],
)
def test_gateway_translates_failures(monkeypatch, result, error):
    def handler(request):
        if isinstance(result, Exception):
            raise result
        return result

    client = httpx.AsyncClient
    monkeypatch.setattr(
        llama_gateway.httpx,
        "AsyncClient",
        lambda **kw: client(transport=httpx.MockTransport(handler), **kw),
    )
    with pytest.raises(error):
        asyncio.run(llama_gateway.LlamaGateway().generate_json("s", "u", {}))
