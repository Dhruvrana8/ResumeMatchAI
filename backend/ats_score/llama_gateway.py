"""The only module that talks to the local llama.cpp servers."""

import asyncio
import json
import logging
import os
from collections.abc import AsyncIterator, Callable, Iterator
from contextlib import aclosing, contextmanager

import httpx

from exceptions import LLMResponseError, LLMTimeoutError, LLMUnavailableError

logger = logging.getLogger(__name__)

LLM_URL = os.getenv("LLAMA_CPP_URL", "http://localhost:8080")
EMBEDDING_URL = os.getenv("LLAMA_CPP_EMBEDDING_URL", "http://localhost:8081")
TIMEOUT_SECONDS = float(os.getenv("LLAMA_CPP_TIMEOUT", "300"))
MAX_OUTPUT_TOKENS = 4096


@contextmanager
def _translate_errors(url: str) -> Iterator[None]:
    """Turn transport failures into the API's own errors."""
    try:
        yield
    except httpx.ConnectError as exc:
        logger.error("llama.cpp server is not reachable at %s", url)
        raise LLMUnavailableError() from exc
    except (httpx.TimeoutException, TimeoutError) as exc:
        logger.error("llama.cpp server timed out at %s", url)
        raise LLMTimeoutError() from exc
    except httpx.HTTPStatusError as exc:
        logger.error(
            "llama.cpp returned %s at %s",
            exc.response.status_code,
            url,
        )
        # llama-server answers 503 while the model is still loading.
        if exc.response.status_code == 503:
            raise LLMUnavailableError() from exc
        raise LLMResponseError() from exc
    except (httpx.HTTPError, ValueError) as exc:
        logger.error(
            "llama.cpp request failed at %s: %s", url, type(exc).__name__
        )
        raise LLMResponseError() from exc


class LlamaGateway:
    async def _post(self, url: str, payload: dict) -> dict:
        timeout = httpx.Timeout(TIMEOUT_SECONDS, connect=5)
        with _translate_errors(url):
            async with httpx.AsyncClient(timeout=timeout) as client:
                response = await client.post(url, json=payload)
                response.raise_for_status()
                return response.json()

    async def _stream(self, url: str, payload: dict) -> AsyncIterator[dict]:
        """Yield the JSON body of each server-sent event."""
        timeout = httpx.Timeout(TIMEOUT_SECONDS, connect=5)
        async with (
            httpx.AsyncClient(timeout=timeout) as client,
            client.stream("POST", url, json=payload) as response,
        ):
            response.raise_for_status()
            async for line in response.aiter_lines():
                data = line.removeprefix("data:").strip()
                if line.startswith("data:") and data != "[DONE]":
                    yield json.loads(data)

    async def embed(self, texts: list[str]) -> list[list[float]]:
        body = await self._post(
            f"{EMBEDDING_URL}/v1/embeddings", {"input": texts}
        )
        try:
            rows = sorted(body["data"], key=lambda row: row["index"])
            vectors = [row["embedding"] for row in rows]
        except (KeyError, TypeError) as exc:
            raise LLMResponseError() from exc
        if len(vectors) != len(texts):
            raise LLMResponseError()
        return vectors

    async def generate_json(
        self,
        system: str,
        user: str,
        schema: dict,
        on_text: Callable[[str], None] | None = None,
    ) -> dict:
        """Run a chat completion with output constrained to a JSON schema.

        ``on_text`` receives all the output so far, each time it grows.
        """
        url = f"{LLM_URL}/v1/chat/completions"
        payload = {
            "stream": True,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            "temperature": 0,
            "seed": 42,
            "max_tokens": MAX_OUTPUT_TOKENS,
            "response_format": {
                "type": "json_schema",
                "json_schema": {
                    "name": "resume",
                    "strict": True,
                    "schema": schema,
                },
            },
            # Reasoning models would otherwise spend the token budget
            # thinking.
            "chat_template_kwargs": {"enable_thinking": False},
        }
        text, finish_reason = "", None
        try:
            # The client timeout only limits the gap between tokens.
            with _translate_errors(url):
                async with (
                    asyncio.timeout(TIMEOUT_SECONDS),
                    aclosing(self._stream(url, payload)) as events,
                ):
                    async for event in events:
                        if event.get("choices") == []:
                            continue  # usage report, no text
                        choice = event["choices"][0]
                        finish_reason = (
                            choice.get("finish_reason") or finish_reason
                        )
                        delta = choice["delta"].get("content")
                        if delta:
                            text += delta
                            if on_text:
                                on_text(text)
            if finish_reason == "length":
                logger.error(
                    "LLM output hit the %s token limit", MAX_OUTPUT_TOKENS
                )
                raise LLMResponseError()
            return json.loads(text)
        except (KeyError, IndexError, TypeError, ValueError) as exc:
            logger.error("LLM returned invalid JSON: %s", type(exc).__name__)
            raise LLMResponseError() from exc
