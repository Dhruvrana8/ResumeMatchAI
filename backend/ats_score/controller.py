"""Resume ATS score flow.

PDF text, chunks, section labels, LLM analysis, score.
"""

import logging
import re
from collections.abc import Callable

from fastapi.concurrency import run_in_threadpool
from pydantic import ValidationError

from exceptions import LLMResponseError

from .llama_gateway import LlamaGateway
from .progress import OnStage, Stage, ignore_stage
from .prompt import RESUME_SYSTEM_PROMPT, build_resume_prompt
from .resume_pdf import extract_resume_text
from .schemas import LLMResumeAnalysis, ResumeATSResponse
from .scoring import in_text, score_resume
from .sections import chunk_resume, label_chunks, render_sections

logger = logging.getLogger(__name__)

# The LLM writes the schema's fields in order, so a key appearing in its output
# means that part of the work has started. Latest field first.
OUTPUT_STAGES = [
    (re.compile(r'"strengths"\s*:'), Stage.RECOMMENDING),
    (re.compile(r'"ratings"\s*:'), Stage.RATING),
]


class ResumeATSController:
    def __init__(self, gateway: LlamaGateway):
        self.gateway = gateway

    async def analyze(
        self,
        filename: str,
        content: bytes,
        on_stage: OnStage = ignore_stage,
    ) -> ResumeATSResponse:
        on_stage(Stage.EXTRACTING)
        text = await run_in_threadpool(extract_resume_text, filename, content)

        on_stage(Stage.ORGANIZING)
        chunks = await label_chunks(chunk_resume(text), self.gateway.embed)

        on_stage(Stage.ANALYZING)
        raw = await self.gateway.generate_json(
            RESUME_SYSTEM_PROMPT,
            build_resume_prompt(render_sections(chunks)),
            LLMResumeAnalysis.model_json_schema(),
            on_text=_stage_reporter(on_stage),
        )
        try:
            analysis = LLMResumeAnalysis.model_validate(raw)
        except ValidationError as exc:
            logger.error(
                "LLM output failed validation: %s errors", exc.error_count()
            )
            raise LLMResponseError() from exc

        on_stage(Stage.SCORING)
        # Drop terms the model invented, so they cannot raise the score.
        skills = analysis.skills
        skills.technical_skills = _grounded(skills.technical_skills, text)
        skills.soft_skills = _grounded(skills.soft_skills, text)
        analysis.keywords = _grounded(analysis.keywords, text)

        # The client makes these clickable, so an invented one must not pass.
        info = analysis.personal_information
        info.linkedin = _grounded_link(info.linkedin, text)
        info.github = _grounded_link(info.github, text)
        info.portfolio = _grounded_link(info.portfolio, text)

        breakdown = score_resume(text, chunks, analysis)
        return ResumeATSResponse(
            ats_score=sum(item.score for item in breakdown),
            breakdown=breakdown,
            **analysis.model_dump(exclude={"ratings"}),
        )


def _stage_reporter(on_stage: OnStage) -> Callable[[str], None]:
    """Turn the LLM's partial output into stage changes, each sent once."""
    current = Stage.ANALYZING

    def report(output: str) -> None:
        nonlocal current
        stage = next(
            (s for key, s in OUTPUT_STAGES if key.search(output)), current
        )
        if stage is not current:
            current = stage
            on_stage(stage)

    return report


def _grounded(terms: list[str], text: str) -> list[str]:
    unique = {term.strip().lower(): term.strip() for term in terms}
    return [term for term in unique.values() if in_text(term, text)]


def _grounded_link(link: str | None, text: str) -> str | None:
    """Keep a link only if the resume has it, in any spelling of the URL."""
    if not link:
        return None
    bare = re.sub(r"^(https?://)?(www\.)?", "", link.strip().lower())
    # Long URLs wrap across lines in a PDF.
    found = "".join(bare.split()).rstrip("/") in "".join(text.lower().split())
    return link if found else None


def get_resume_ats_controller() -> ResumeATSController:
    return ResumeATSController(LlamaGateway())
