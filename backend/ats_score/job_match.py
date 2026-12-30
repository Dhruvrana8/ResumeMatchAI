"""Resume vs job description flow.

Resume text, LLM comparison, keyword counts.
"""

import logging

from fastapi import UploadFile
from pydantic import ValidationError

from exceptions import InvalidResumeError, LLMResponseError

from . import messages
from .llama_gateway import LlamaGateway
from .progress import OnStage, Stage, ignore_stage
from .prompt import JOB_MATCH_SYSTEM_PROMPT, build_job_match_prompt
from .schemas import KeywordMatch, LLMJobMatch, ResumeVsJDResponse
from .text_extract import extract_text_from_file

logger = logging.getLogger(__name__)

# Keeps the prompt and the output inside a 16k token context.
MAX_RESUME_CHARS = 10_000
MAX_JOB_DESCRIPTION_CHARS = 5_000


class JobMatchController:
    def __init__(self, gateway: LlamaGateway):
        self.gateway = gateway

    async def analyze(
        self,
        file: UploadFile,
        job_description: str,
        on_stage: OnStage = ignore_stage,
    ) -> ResumeVsJDResponse:
        on_stage(Stage.EXTRACTING)
        try:
            resume = await extract_text_from_file(file)
        except ValueError as exc:
            raise InvalidResumeError(str(exc)) from exc
        if not resume:
            raise InvalidResumeError(messages.NO_TEXT)

        on_stage(Stage.COMPARING)
        raw = await self.gateway.generate_json(
            JOB_MATCH_SYSTEM_PROMPT,
            build_job_match_prompt(
                resume[:MAX_RESUME_CHARS],
                job_description[:MAX_JOB_DESCRIPTION_CHARS],
            ),
            LLMJobMatch.model_json_schema(),
        )
        try:
            match = LLMJobMatch.model_validate(raw)
        except ValidationError as exc:
            logger.error(
                "LLM output failed validation: %s errors", exc.error_count()
            )
            raise LLMResponseError() from exc

        # Counted here because models miscount their own lists.
        matched = _unique(match.matched_keywords)
        found = {term.lower() for term in matched}
        missing = [
            term
            for term in _unique(match.missing_keywords)
            if term.lower() not in found
        ]
        return ResumeVsJDResponse(
            ats_score=match.ats_score,
            keyword_match=KeywordMatch(
                matched_count=len(matched),
                total_keywords=len(matched) + len(missing),
                matched_keywords=matched,
                missing_keywords=missing,
            ),
            formatting_score=match.formatting_score,
        )


def _unique(terms: list[str]) -> list[str]:
    """Drop blanks and case-insensitive repeats, keeping the first spelling."""
    unique: dict[str, str] = {}
    for term in map(str.strip, terms):
        if term:
            unique.setdefault(term.lower(), term)
    return list(unique.values())


def get_job_match_controller() -> JobMatchController:
    return JobMatchController(LlamaGateway())
