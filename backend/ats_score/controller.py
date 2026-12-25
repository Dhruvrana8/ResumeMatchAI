"""Resume ATS score flow.

PDF text, chunks, section labels, LLM analysis, score.
"""

import logging

from fastapi.concurrency import run_in_threadpool
from pydantic import ValidationError

from exceptions import LLMResponseError

from .llama_gateway import LlamaGateway
from .prompt import RESUME_SYSTEM_PROMPT, build_resume_prompt
from .resume_pdf import extract_resume_text
from .schemas import LLMResumeAnalysis, ResumeATSResponse
from .scoring import in_text, score_resume
from .sections import chunk_resume, label_chunks, render_sections

logger = logging.getLogger(__name__)


class ResumeATSController:
    def __init__(self, gateway: LlamaGateway):
        self.gateway = gateway

    async def analyze(
        self, filename: str, content: bytes
    ) -> ResumeATSResponse:
        text = await run_in_threadpool(extract_resume_text, filename, content)
        chunks = await label_chunks(chunk_resume(text), self.gateway.embed)

        raw = await self.gateway.generate_json(
            RESUME_SYSTEM_PROMPT,
            build_resume_prompt(render_sections(chunks)),
            LLMResumeAnalysis.model_json_schema(),
        )
        try:
            analysis = LLMResumeAnalysis.model_validate(raw)
        except ValidationError as exc:
            logger.error(
                "LLM output failed validation: %s errors", exc.error_count()
            )
            raise LLMResponseError() from exc

        # Drop terms the model invented, so they cannot raise the score.
        skills = analysis.skills
        skills.technical_skills = _grounded(skills.technical_skills, text)
        skills.soft_skills = _grounded(skills.soft_skills, text)
        analysis.keywords = _grounded(analysis.keywords, text)

        breakdown = score_resume(text, chunks, analysis)
        return ResumeATSResponse(
            ats_score=sum(item.score for item in breakdown),
            breakdown=breakdown,
            **analysis.model_dump(exclude={"ratings"}),
        )


def _grounded(terms: list[str], text: str) -> list[str]:
    unique = {term.strip().lower(): term.strip() for term in terms}
    return [term for term in unique.values() if in_text(term, text)]


def get_resume_ats_controller() -> ResumeATSController:
    return ResumeATSController(LlamaGateway())
