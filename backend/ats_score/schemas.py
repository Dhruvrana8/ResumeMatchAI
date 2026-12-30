from pydantic import BaseModel, Field
from typing import List, Optional

# We don't use ATSRequest for input anymore as we use Form/File params directly
# But we can define response schemas for documentation

class PersonalInfo(BaseModel):
    full_name: Optional[str]
    email: Optional[str]
    phone: Optional[str]
    location: Optional[str]
    linkedin: Optional[str]
    github: Optional[str]
    portfolio: Optional[str]

class Skills(BaseModel):
    technical_skills: List[str]
    soft_skills: List[str]

class ExperienceEntry(BaseModel):
    title: Optional[str]
    organisation: Optional[str]
    dates: Optional[str]
    highlights: List[str]

class EducationEntry(BaseModel):
    qualification: Optional[str]
    institution: Optional[str]
    dates: Optional[str]

class ProjectEntry(BaseModel):
    name: Optional[str]
    highlights: List[str]

class Rating(BaseModel):
    # The reason comes first so the model justifies a score before giving it.
    reason: str
    score: int = Field(ge=0, le=5)

class Ratings(BaseModel):
    impact: Rating
    clarity: Rating
    skills_evidence: Rating
    experience_detail: Rating

class ResumeProfile(BaseModel):
    """Facts and feedback. Field order is the order the LLM writes them in."""
    personal_information: PersonalInfo
    skills: Skills
    keywords: List[str]
    experience: List[ExperienceEntry]
    education: List[EducationEntry]
    projects: List[ProjectEntry]
    certifications: List[str]

class LLMResumeAnalysis(ResumeProfile):
    """What the LLM must return. Also sent to llama.cpp as the JSON schema."""
    ratings: Ratings
    strengths: List[str]
    improvements: List[str]

class ScoreItem(BaseModel):
    id: str
    label: str
    score: int
    max_score: int
    detail: str

class ResumeATSResponse(ResumeProfile):
    ats_score: int
    breakdown: List[ScoreItem]
    strengths: List[str]
    improvements: List[str]

class LLMJobMatch(BaseModel):
    """What the LLM must return when comparing with a job description.

    The keywords come first so the scores are based on them.
    """
    matched_keywords: List[str] = Field(max_length=30)
    missing_keywords: List[str] = Field(max_length=30)
    formatting_score: int = Field(ge=0, le=100)
    ats_score: int = Field(ge=0, le=100)

class KeywordMatch(BaseModel):
    matched_count: int
    total_keywords: int
    matched_keywords: List[str]
    missing_keywords: List[str]

class ResumeVsJDResponse(BaseModel):
    ats_score: int
    keyword_match: KeywordMatch
    formatting_score: int
