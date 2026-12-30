from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
    UploadFile,
    File,
    Form,
)
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from . import messages
from .controller import ResumeATSController, get_resume_ats_controller
from .job_match import JobMatchController, get_job_match_controller
from .progress import OnStage, ignore_stage, stream_events
from .resume_pdf import MAX_FILE_BYTES
from database import get_db
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ats_score", tags=["ATS Score"])


async def _analyze(
    file: UploadFile,
    job_description: str | None,
    mode: str,
    controller: ResumeATSController,
    job_match: JobMatchController,
    on_stage: OnStage = ignore_stage,
):
    if mode == "resume_ats":
        # One extra byte is enough to detect a file over the limit.
        content = await file.read(MAX_FILE_BYTES + 1)
        return await controller.analyze(file.filename or "", content, on_stage)
    if mode == "resume_vs_jd":
        return await job_match.analyze(file, job_description or "", on_stage)
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail=messages.INVALID_MODE.format(mode=mode),
    )


def _require_job_description(mode: str, job_description: str | None) -> None:
    if mode == "resume_vs_jd" and not job_description:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=messages.JOB_DESCRIPTION_REQUIRED,
        )


@router.post("/analyze")
async def get_ats_score(
    file: UploadFile = File(...),
    job_description: str = Form(None),
    mode: str = Form("resume_ats"),
    db: Session = Depends(get_db),
    controller: ResumeATSController = Depends(get_resume_ats_controller),
    job_match: JobMatchController = Depends(get_job_match_controller),
):
    """
    Analyze resume based on the selected mode:
    - 'resume_ats': Extract the resume's contents and score it (PDF only)
    - 'resume_vs_jd': Compare with Job Description
    """
    logger.info(f"Received request: mode={mode}, filename={file.filename}")
    _require_job_description(mode, job_description)

    try:
        return await _analyze(
            file, job_description, mode, controller, job_match
        )
    except HTTPException as he:
        raise he
    except Exception as e:
        logger.error(f"Internal server error: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=messages.INTERNAL_ERROR,
        )


@router.post("/analyze/stream")
async def stream_ats_score(
    file: UploadFile = File(...),
    job_description: str = Form(None),
    mode: str = Form("resume_ats"),
    controller: ResumeATSController = Depends(get_resume_ats_controller),
    job_match: JobMatchController = Depends(get_job_match_controller),
):
    """
    Same analysis as /analyze, sent as newline-delimited JSON events:
    'stage' as each step starts, then one 'result' or 'error'.
    """
    logger.info(f"Received stream request: mode={mode}")
    _require_job_description(mode, job_description)

    return StreamingResponse(
        stream_events(
            lambda on_stage: _analyze(
                file, job_description, mode, controller, job_match, on_stage
            )
        ),
        media_type="application/x-ndjson",
        # Proxies must not hold events back.
        headers={"Cache-Control": "no-store", "X-Accel-Buffering": "no"},
    )
