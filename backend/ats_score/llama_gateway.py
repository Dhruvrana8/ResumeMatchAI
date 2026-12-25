"""The only module that talks to the local llama.cpp servers."""

import json
import logging
import os

import httpx

from exceptions import LLMResponseError, LLMTimeoutError, LLMUnavailableError

logger = logging.getLogger(__name__)

LLM_URL = os.getenv("LLAMA_CPP_URL", "http://localhost:8080")
EMBEDDING_URL = os.getenv("LLAMA_CPP_EMBEDDING_URL", "http://localhost:8081")
TIMEOUT_SECONDS = float(os.getenv("LLAMA_CPP_TIMEOUT", "300"))
MAX_OUTPUT_TOKENS = 4096


class LlamaGateway:
    async def _post(self, url: str, payload: dict) -> dict:
        timeout = httpx.Timeout(TIMEOUT_SECONDS, connect=5)
        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                response = await client.post(url, json=payload)
                response.raise_for_status()
                return response.json()
        except httpx.ConnectError as exc:
            logger.error("llama.cpp server is not reachable at %s", url)
            raise LLMUnavailableError() from exc
        except httpx.TimeoutException as exc:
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
        self, system: str, user: str, schema: dict
    ) -> dict:
        """Run a chat completion with output constrained to a JSON schema."""
        body = await self._post(
            f"{LLM_URL}/v1/chat/completions",
            {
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
            },
        )
        try:
            choice = body["choices"][0]
            if choice.get("finish_reason") == "length":
                logger.error(
                    "LLM output hit the %s token limit", MAX_OUTPUT_TOKENS
                )
                raise LLMResponseError()
            return json.loads(choice["message"]["content"])
        except (KeyError, IndexError, TypeError, ValueError) as exc:
            logger.error("LLM returned invalid JSON: %s", type(exc).__name__)
            raise LLMResponseError() from exc
