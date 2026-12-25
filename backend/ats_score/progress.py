"""Report real analysis stages to the client as newline-delimited JSON.

Each line is one event: ``stage``, ``ping``, ``result`` or ``error``. The HTTP
status is already sent when the analysis fails, so ``error`` carries its own.
"""

import asyncio
import json
import logging
from collections.abc import AsyncIterator, Awaitable, Callable
from enum import StrEnum
from typing import Any

from fastapi import HTTPException
from fastapi.encoders import jsonable_encoder

from . import messages

logger = logging.getLogger(__name__)

# Lets the client tell a slow model from a dead connection.
HEARTBEAT_SECONDS = 10


class Stage(StrEnum):
    """Stage ids. The frontend owns their order and wording."""

    EXTRACTING = "extracting"
    ORGANIZING = "organizing"
    ANALYZING = "analyzing"
    RATING = "rating"
    RECOMMENDING = "recommending"
    SCORING = "scoring"
    COMPARING = "comparing"


OnStage = Callable[[Stage], None]


def ignore_stage(stage: Stage) -> None:
    """Default for callers that do not report progress."""


def _line(event: dict[str, Any]) -> str:
    return json.dumps(event, allow_nan=False) + "\n"


async def stream_events(
    run: Callable[[OnStage], Awaitable[Any]],
) -> AsyncIterator[str]:
    """Run an analysis and yield its events as they happen."""
    queue: asyncio.Queue[Stage | None] = asyncio.Queue()
    task = asyncio.ensure_future(run(queue.put_nowait))
    task.add_done_callback(lambda _: queue.put_nowait(None))
    try:
        while True:
            try:
                stage = await asyncio.wait_for(queue.get(), HEARTBEAT_SECONDS)
            except TimeoutError:
                yield _line({"type": "ping"})
                continue
            if stage is None:
                break
            yield _line({"type": "stage", "stage": stage})
        yield _outcome(task)
    finally:
        # Stops the model when the client disconnects.
        task.cancel()


def _outcome(task: asyncio.Future) -> str:
    try:
        return _line(
            {"type": "result", "result": jsonable_encoder(task.result())}
        )
    except HTTPException as exc:
        status, detail = exc.status_code, exc.detail
    except Exception:
        logger.exception("Analysis failed")
        status, detail = 500, messages.INTERNAL_ERROR
    return _line({"type": "error", "status": status, "detail": detail})
