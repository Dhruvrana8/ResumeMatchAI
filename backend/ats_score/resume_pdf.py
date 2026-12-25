"""Validate an uploaded resume PDF and extract its text."""

import io
import logging
import re

import pdfplumber

from exceptions import InvalidResumeError

from . import messages

logger = logging.getLogger(__name__)

MAX_FILE_BYTES = 5 * 1024 * 1024
MAX_PAGES = 10
MAX_TEXT_CHARS = 30_000
MIN_TEXT_CHARS = 100


def extract_resume_text(filename: str, content: bytes) -> str:
    if len(content) > MAX_FILE_BYTES:
        raise InvalidResumeError(messages.FILE_TOO_LARGE, status_code=413)
    if not filename.lower().endswith(".pdf") or b"%PDF-" not in content[:1024]:
        raise InvalidResumeError(messages.PDF_ONLY, status_code=415)

    try:
        with pdfplumber.open(io.BytesIO(content)) as pdf:
            page_count = len(pdf.pages)
            pages = pdf.pages[:MAX_PAGES]
            text = "\n".join(page.extract_text() or "" for page in pages)
            links = [
                link.get("uri") for page in pages for link in page.hyperlinks
            ]
    except Exception as exc:  # pdfplumber surfaces many parser-specific errors
        logger.warning("PDF extraction failed: %s", type(exc).__name__)
        raise InvalidResumeError(messages.PDF_UNREADABLE) from exc

    text = _normalise(text)
    if len(text) < MIN_TEXT_CHARS:
        raise InvalidResumeError(messages.PDF_NO_TEXT)
    if page_count > MAX_PAGES or len(text) > MAX_TEXT_CHARS:
        raise InvalidResumeError(messages.RESUME_TOO_LONG)

    # Resumes often show "LinkedIn" as link text, which hides the real URL.
    hidden = [u for u in dict.fromkeys(links) if u and u not in text]
    return "\n".join([*hidden, text])


def _normalise(text: str) -> str:
    text = text.replace("\x00", "")
    # Bullet glyphs with no Unicode mapping are extracted as "(cid:127)".
    text = re.sub(r"^\s*\(cid:\d+\)\s*", "• ", text, flags=re.MULTILINE)
    text = re.sub(r"[ \t]+", " ", text)
    return "\n".join(
        line.strip() for line in text.splitlines() if line.strip()
    )
