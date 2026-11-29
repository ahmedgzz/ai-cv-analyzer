from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field

class PersonalInfo(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    linkedin: Optional[str] = None
    github: Optional[str] = None
    portfolio: Optional[str] = None
    summary: Optional[str] = None

class EducationItem(BaseModel):
    degree: Optional[str] = None
    institution: Optional[str] = None
    field_of_study: Optional[str] = None
    start_year: Optional[str] = None
    end_year: Optional[str] = None
    description: Optional[str] = None

class ExperienceItem(BaseModel):
    title: Optional[str] = None
    company: Optional[str] = None
    location: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    current: bool = False
    description: Optional[str] = None
    highlights: List[str] = Field(default_factory=list)

class ProjectItem(BaseModel):
    name: str
    description: Optional[str] = None
    technologies: List[str] = Field(default_factory=list)
    link: Optional[str] = None

class Subscores(BaseModel):
    structure: int = Field(ge=0, le=20)
    skills: int = Field(ge=0, le=25)
    experience: int = Field(ge=0, le=25)
    education: int = Field(ge=0, le=15)
    readability: int = Field(ge=0, le=15)

class Recommendation(BaseModel):
    category: str
    priority: str # "high" | "medium" | "low"
    title: str
    observation: str
    suggestion: str

class AnalysisResult(BaseModel):
    personal_info: PersonalInfo
    education: List[EducationItem] = Field(default_factory=list)
    experience: List[ExperienceItem] = Field(default_factory=list)
    technical_skills: List[str] = Field(default_factory=list)
    soft_skills: List[str] = Field(default_factory=list)
    languages: List[str] = Field(default_factory=list)
    certifications: List[str] = Field(default_factory=list)
    projects: List[ProjectItem] = Field(default_factory=list)
    score: int = Field(ge=0, le=100)
    subscores: Subscores
    strengths: List[str] = Field(default_factory=list)
    weaknesses: List[str] = Field(default_factory=list)
    recommendations: List[Recommendation] = Field(default_factory=list)
    raw_text: Optional[str] = None
    word_count: int = 0

class JobMatchRequest(BaseModel):
    resume_analysis: Optional[AnalysisResult] = None
    cv_text: Optional[str] = None
    job_description: str
    job_title: Optional[str] = None

class JobMatchResult(BaseModel):
    compatibility_score: int = Field(ge=0, le=100)
    matching_skills: List[str] = Field(default_factory=list)
    missing_skills: List[str] = Field(default_factory=list)
    partial_skills: List[str] = Field(default_factory=list)
    relevant_experiences: List[str] = Field(default_factory=list)
    adaptation_recommendations: List[str] = Field(default_factory=list)
    summary_reasons: str
    matching_engine: str
    confit_status: Dict[str, Any]
