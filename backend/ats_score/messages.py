"""Client-facing messages for the ATS score feature."""

PDF_ONLY = "Only PDF resumes are supported. Please upload a .pdf file."
FILE_TOO_LARGE = "The resume is larger than 5 MB. Please upload a smaller PDF."
PDF_UNREADABLE = (
    "This PDF could not be read. It may be damaged or password protected."
)
PDF_NO_TEXT = (
    "No readable text was found in this PDF. It may be a scanned image. "
    "Export the resume from your editor as a text-based PDF."
)
RESUME_TOO_LONG = (
    "This document is too long to be a resume. Please upload a shorter PDF."
)
LLM_UNAVAILABLE = (
    "The resume analysis model is not running. Please try again later."
)
LLM_TIMEOUT = "The resume analysis took too long. Please try again."
LLM_BAD_RESPONSE = "The model returned an unusable analysis. Please try again."

NO_TEXT = "Could not extract text from resume."
INVALID_MODE = "Invalid mode: {mode}"
INTERNAL_ERROR = "Internal server error during analysis."
JOB_DESCRIPTION_REQUIRED = (
    "Job description is required for 'resume_vs_jd' mode."
)

LABEL_CONTACT = "Contact details"
LABEL_SECTIONS = "Standard sections"
LABEL_QUANTIFIED = "Measurable results"
LABEL_SKILLS = "Skill keywords"
LABEL_LENGTH = "Length"
LABEL_IMPACT = "Achievement impact"
LABEL_CLARITY = "Writing clarity"
LABEL_EVIDENCE = "Skills backed by evidence"
LABEL_PROGRESSION = "Experience detail"

ALL_FOUND = "All found."
MISSING = "Missing: {items}."
QUANTIFIED_DETAIL = "{count} of {total} bullet points include a number."
NO_BULLETS = "No bullet points were found."
SKILLS_DETAIL = "{count} technical skills found in the resume text."
LENGTH_DETAIL = "{count} words. The target is {low} to {high}."
