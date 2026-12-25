"""Combine measurable checks and LLM ratings into a score.

Checks give 60 points and LLM ratings give 40 points.
"""

import re

from . import messages
from .schemas import LLMResumeAnalysis, ScoreItem
from .sections import EMAIL, PHONE, Chunk

PROFILE_LINK = re.compile(r"linkedin\.com/|github\.com/", re.IGNORECASE)
BULLET = re.compile(r"^[•●▪■◦‣○·*–-]\s*")
YEAR = re.compile(r"\b(?:19|20)\d{2}\b")

FULL_QUANTIFIED_RATIO = 0.4
FULL_SKILL_COUNT = 10
WORDS_LOW, WORDS_HIGH = 300, 1000
POINTS_PER_RATING = 2


def in_text(term: str, text: str) -> bool:
    """Whole-term, case-insensitive match that tolerates line wraps."""
    pattern = r"\s+".join(re.escape(part) for part in term.split())
    if not pattern:
        return False
    return bool(re.search(rf"(?<!\w){pattern}(?!\w)", text, re.IGNORECASE))


def _presence(
    id_: str, label: str, checks: list[tuple[str, int, bool]]
) -> ScoreItem:
    missing = [name for name, _, found in checks if not found]
    detail = messages.ALL_FOUND
    if missing:
        detail = messages.MISSING.format(items=", ".join(missing))
    return ScoreItem(
        id=id_,
        label=label,
        score=sum(points for _, points, found in checks if found),
        max_score=sum(points for _, points, _ in checks),
        detail=detail,
    )


def _bullets(chunks: list[Chunk]) -> list[str]:
    """Collect work bullets, joining wrapped lines.

    Only sections that never hold work bullets are skipped, so a mislabelled
    experience chunk still counts.
    """
    bullets: list[str] = []
    for chunk in chunks:
        if chunk.section in {"contact", "skills", "certifications"}:
            continue
        open_bullet = False
        for line in chunk.text.splitlines():
            if BULLET.match(line):
                bullets.append(BULLET.sub("", line))
                open_bullet = True
            elif open_bullet and line[:1].islower():
                bullets[-1] += f" {line}"
            else:
                open_bullet = False
    return bullets


def _quantified(chunks: list[Chunk]) -> ScoreItem:
    bullets = _bullets(chunks)
    count = sum(
        bool(re.search(r"(?<![A-Za-z])\d", YEAR.sub("", b))) for b in bullets
    )
    ratio = count / len(bullets) if bullets else 0
    detail = messages.NO_BULLETS
    if bullets:
        detail = messages.QUANTIFIED_DETAIL.format(
            count=count, total=len(bullets)
        )
    return ScoreItem(
        id="quantified",
        label=messages.LABEL_QUANTIFIED,
        score=round(15 * min(ratio / FULL_QUANTIFIED_RATIO, 1)),
        max_score=15,
        detail=detail,
    )


def _length(text: str) -> ScoreItem:
    words = len(text.split())
    distance = max(WORDS_LOW / max(words, 1), words / WORDS_HIGH)
    score = 5 if distance <= 1 else 3 if distance <= 1.5 else 0
    return ScoreItem(
        id="length",
        label=messages.LABEL_LENGTH,
        score=score,
        max_score=5,
        detail=messages.LENGTH_DETAIL.format(
            count=words, low=WORDS_LOW, high=WORDS_HIGH
        ),
    )


def score_resume(
    text: str, chunks: list[Chunk], analysis: LLMResumeAnalysis
) -> list[ScoreItem]:
    found = {chunk.section for chunk in chunks}
    # The LLM can recognise these under headings the labelling step got wrong.
    has_work = bool(
        found & {"experience", "projects"}
        or analysis.experience
        or analysis.projects
    )
    has_education = "education" in found or bool(analysis.education)
    skills = len(analysis.skills.technical_skills)
    items = [
        _presence(
            "contact",
            messages.LABEL_CONTACT,
            [
                ("email", 4, bool(EMAIL.search(text))),
                ("phone", 3, bool(PHONE.search(text))),
                (
                    "LinkedIn or GitHub link",
                    3,
                    bool(PROFILE_LINK.search(text)),
                ),
            ],
        ),
        _presence(
            "sections",
            messages.LABEL_SECTIONS,
            [
                ("experience or projects", 8, has_work),
                ("education", 5, has_education),
                ("skills", 5, "skills" in found),
                ("summary", 2, "summary" in found),
            ],
        ),
        _quantified(chunks),
        ScoreItem(
            id="skills",
            label=messages.LABEL_SKILLS,
            score=min(round(10 * skills / FULL_SKILL_COUNT), 10),
            max_score=10,
            detail=messages.SKILLS_DETAIL.format(count=skills),
        ),
        _length(text),
    ]
    ratings = analysis.ratings
    for id_, label, rating in [
        ("impact", messages.LABEL_IMPACT, ratings.impact),
        ("clarity", messages.LABEL_CLARITY, ratings.clarity),
        ("skills_evidence", messages.LABEL_EVIDENCE, ratings.skills_evidence),
        (
            "experience_detail",
            messages.LABEL_PROGRESSION,
            ratings.experience_detail,
        ),
    ]:
        items.append(
            ScoreItem(
                id=id_,
                label=label,
                score=rating.score * POINTS_PER_RATING,
                max_score=5 * POINTS_PER_RATING,
                detail=rating.reason,
            )
        )
    return items
