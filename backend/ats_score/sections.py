"""Split resume text into chunks and label each chunk with a resume section."""

import math
import re
from collections.abc import Awaitable, Callable
from dataclasses import dataclass

MAX_CHUNK_CHARS = 1000

HEADINGS: dict[str, set[str]] = {
    "summary": {
        "summary",
        "professional summary",
        "career summary",
        "executive summary",
        "profile",
        "professional profile",
        "objective",
        "career objective",
        "about",
        "about me",
    },
    "experience": {
        "experience",
        "work experience",
        "professional experience",
        "relevant experience",
        "employment",
        "employment history",
        "work history",
        "career history",
        "internships",
        "internship experience",
    },
    "education": {
        "education",
        "academic background",
        "education and training",
        "academic qualifications",
        "qualifications",
    },
    "skills": {
        "skills",
        "technical skills",
        "core skills",
        "key skills",
        "core competencies",
        "technologies",
        "skills and tools",
        "technical proficiencies",
        "skills and technologies",
    },
    "projects": {
        "projects",
        "personal projects",
        "academic projects",
        "selected projects",
        "key projects",
        "side projects",
    },
    "certifications": {
        "certifications",
        "certificates",
        "licenses and certifications",
        "certifications and licenses",
        "courses",
    },
    "achievements": {
        "achievements",
        "awards",
        "honors",
        "honors and awards",
        "awards and achievements",
        "publications",
        "accomplishments",
    },
}

# Example text for each section, used for embedding comparison.
PROTOTYPES: list[tuple[str, str]] = [
    ("contact", "Full name, email address, phone number, city, LinkedIn link"),
    (
        "summary",
        "I am a motivated professional with a passion for my field, "
        "seeking a new role where I can grow",
    ),
    (
        "experience",
        "Job title, Company Name, Jan 2019 - Present. Led a team, managed "
        "projects, reduced costs and improved results",
    ),
    (
        "experience",
        "Software Engineer, Company Inc, 2018 - 2021. Built and "
        "maintained services, migrated systems, cut latency",
    ),
    (
        "experience",
        "Assistant, local shop, 2015 - 2017. Responsible for serving "
        "customers and daily duties",
    ),
    (
        "education",
        "Bachelor or Master degree, University, GPA, graduation year",
    ),
    (
        "skills",
        "Python, Java, SQL, Docker, Excel, Photoshop, project management",
    ),
    (
        "projects",
        "Personal project: built an app or open source tool, with source "
        "code on GitHub",
    ),
    (
        "certifications",
        "Certified professional, licence number, completed course",
    ),
    ("achievements", "Awards, honours, prizes, scholarships, publications"),
    ("other", "Football, music, travel, hiking and reading"),
    ("other", "English (native), French (fluent), Spanish (basic)"),
    (
        "other",
        "Volunteer at a community charity. References available on request",
    ),
]
OTHER_HEADINGS = [
    "interests",
    "hobbies",
    "languages",
    "volunteering",
    "references",
]
HEADING_WEIGHT = 0.3

EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
PHONE = re.compile(r"(?<![\w/])\+?\(?\d(?:[ ().-]*\d){8,14}(?!\w)")

EmbedFn = Callable[[list[str]], Awaitable[list[list[float]]]]


@dataclass
class Chunk:
    text: str
    # None until a heading or an embedding decides it
    section: str | None = None


def _known_heading(line: str) -> str | None:
    name = re.sub(r"[^a-z ]", " ", line.lower().replace("&", " and "))
    name = " ".join(name.split())
    return next((s for s, names in HEADINGS.items() if name in names), None)


def _looks_like_heading(line: str) -> bool:
    """Catch headings not in the known list, such as 'CAREER JOURNEY'."""
    words = line.split()
    has_marker = line.isupper() or line.endswith(":")
    return len(words) <= 5 and has_marker and not re.search(r"[\d@|,•]", line)


def chunk_resume(text: str) -> list[Chunk]:
    chunks: list[Chunk] = []
    lines: list[str] = []
    section: str | None = None

    def flush() -> None:
        if lines:
            chunks.append(Chunk("\n".join(lines), section))
            lines.clear()

    for line in text.splitlines():
        known = _known_heading(line)
        if known or _looks_like_heading(line):
            flush()
            section = known
        elif sum(map(len, lines)) + len(line) > MAX_CHUNK_CHARS:
            flush()
        lines.append(line)
    flush()
    return chunks


def _cosine(a: list[float], b: list[float]) -> float:
    norm = math.hypot(*a) * math.hypot(*b)
    return (
        sum(x * y for x, y in zip(a, b, strict=True)) / norm if norm else 0.0
    )


async def label_chunks(chunks: list[Chunk], embed: EmbedFn) -> list[Chunk]:
    """Label chunks that have no recognised heading by embedding similarity.

    A chunk is compared with example section text, and its first line is
    compared with known headings. The weighted best match decides the section.
    """
    for chunk in chunks:
        if chunk.section is None and (
            EMAIL.search(chunk.text) or PHONE.search(chunk.text)
        ):
            chunk.section = "contact"

    unlabelled = [chunk for chunk in chunks if chunk.section is None]
    if not unlabelled:
        return chunks

    headings = [
        (s, name) for s, names in HEADINGS.items() for name in sorted(names)
    ]
    headings += [("other", name) for name in OTHER_HEADINGS]
    groups = [
        [text for _, text in PROTOTYPES],
        [name for _, name in headings],
        [chunk.text[:MAX_CHUNK_CHARS] for chunk in unlabelled],
        [chunk.text.splitlines()[0][:100].lower() for chunk in unlabelled],
    ]
    vectors = iter(await embed([text for group in groups for text in group]))
    prototypes, heading_vectors, bodies, titles = (
        [next(vectors) for _ in group] for group in groups
    )

    sections = list(dict.fromkeys(section for section, _ in PROTOTYPES))
    for chunk, body, title in zip(unlabelled, bodies, titles, strict=True):
        by_text = _best(body, PROTOTYPES, prototypes)
        by_heading = _best(title, headings, heading_vectors)
        # Contact details only open a resume. The section has no headings, so
        # it falls back to its text score.
        allowed = sections if chunk is chunks[0] else sections[1:]
        chunk.section = max(
            allowed,
            key=lambda s: (1 - HEADING_WEIGHT) * by_text[s]
            + HEADING_WEIGHT * by_heading.get(s, by_text[s]),
        )
    return chunks


def _best(
    vector: list[float],
    labelled: list[tuple[str, str]],
    candidates: list[list[float]],
) -> dict[str, float]:
    """Highest similarity between the vector and each section's candidates."""
    best: dict[str, float] = {}
    for (section, _), candidate in zip(labelled, candidates, strict=True):
        best[section] = max(
            best.get(section, -1.0), _cosine(vector, candidate)
        )
    return best


def render_sections(chunks: list[Chunk]) -> str:
    return "\n\n".join(f"[{chunk.section}]\n{chunk.text}" for chunk in chunks)
