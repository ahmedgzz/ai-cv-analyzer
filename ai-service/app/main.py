import os
from fastapi import FastAPI, UploadFile, File, Form, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from typing import Optional

from app.schemas import AnalysisResult, JobMatchRequest, JobMatchResult
from app.extractor import extract_text, ExtractionError
from app.parser import (
    extract_personal_info,
    split_into_sections,
    extract_skills,
    extract_languages,
    extract_education,
    extract_experiences,
    extract_certifications,
    extract_projects
)
from app.scorer import compute_subscores
from app.matcher import match_resume_with_job, ConFitAdapter
from app.improver import generate_ai_suggestions, assemble_improved_cv, professionalize_experience
from app.builder_ai import generate_profile_summary, assist_section_text, analyze_builder_completeness

app = FastAPI(
    title="AI CV Analyzer - Intelligence Service",
    description="Microservice d'analyse intelligente de CV et de matching offre/candidat",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {
        "service": "AI CV Analyzer Python Service",
        "status": "online",
        "version": "1.0.0"
    }

@app.get("/health")
def health_check():
    confit_adapter = ConFitAdapter()
    return {
        "status": "healthy",
        "confit": confit_adapter.get_status()
    }

@app.post("/extract")
async def extract_endpoint(file: UploadFile = File(...)):
    """Extract raw text from PDF or DOCX file."""
    if not file.filename:
        raise HTTPException(status_code=400, detail="Nom de fichier manquant.")
    
    contents = await file.read()
    if len(contents) == 0:
        raise HTTPException(status_code=400, detail="Le fichier fourni est vide.")
    
    if len(contents) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Le fichier dépasse la taille maximale de 10 Mo.")
    
    try:
        text = extract_text(contents, file.filename)
        return {
            "filename": file.filename,
            "text": text,
            "word_count": len(text.split())
        }
    except ExtractionError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur d'extraction : {str(e)}")

@app.post("/analyze", response_model=AnalysisResult)
async def analyze_endpoint(
    file: Optional[UploadFile] = File(None),
    raw_text: Optional[str] = Form(None)
):
    """
    Complete analysis pipeline:
    Extract text -> segment sections -> extract entities & skills -> score & recommend
    """
    text = ""
    filename = "document"

    if file and file.filename:
        filename = file.filename
        contents = await file.read()
        if len(contents) == 0:
            raise HTTPException(status_code=400, detail="Le fichier fourni est vide.")
        try:
            text = extract_text(contents, filename)
        except ExtractionError as e:
            raise HTTPException(status_code=422, detail=str(e))
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Erreur d'extraction : {str(e)}")
    elif raw_text and raw_text.strip():
        text = raw_text.strip()
    else:
        raise HTTPException(status_code=400, detail="Veuillez fournir un fichier ou un texte brut.")

    # Validation: Document must have sufficient text
    words = text.split()
    word_count = len(words)
    if word_count < 15:
        raise HTTPException(
            status_code=422,
            detail="Le document contient trop peu de texte pour être analysé (minimum 15 mots requis)."
        )

    # 1. Parse personal info
    personal_info = extract_personal_info(text)

    # 2. Section split
    sections = split_into_sections(text)

    # 3. Extract entities
    tech_skills, soft_skills = extract_skills(text)
    languages = extract_languages(text)
    education = extract_education(sections.get("education", text))
    experience = extract_experiences(sections.get("experience", text))
    certifications = extract_certifications(sections.get("certifications", ""))
    projects = extract_projects(sections.get("projects", ""))

    # 4. Compute deterministic subscores, strengths, weaknesses & recommendations
    subscores, total_score, strengths, weaknesses, recommendations = compute_subscores(
        text=text,
        personal_info=personal_info,
        education=education,
        experience=experience,
        tech_skills=tech_skills,
        soft_skills=soft_skills,
        languages=languages,
        certifications=certifications,
        projects=projects,
        word_count=word_count
    )

    return AnalysisResult(
        personal_info=personal_info,
        education=education,
        experience=experience,
        technical_skills=tech_skills,
        soft_skills=soft_skills,
        languages=languages,
        certifications=certifications,
        projects=projects,
        score=total_score,
        subscores=subscores,
        strengths=strengths,
        weaknesses=weaknesses,
        recommendations=recommendations,
        raw_text=text,
        word_count=word_count
    )

@app.post("/match", response_model=JobMatchResult)
async def match_endpoint(payload: JobMatchRequest):
    """Compare a candidate CV with a job description."""
    if not payload.job_description or len(payload.job_description.strip().split()) < 10:
        raise HTTPException(
            status_code=400,
            detail="Veuillez fournir une description de poste valide (minimum 10 mots)."
        )

    cv_text = payload.cv_text
    if not cv_text and payload.resume_analysis and payload.resume_analysis.raw_text:
        cv_text = payload.resume_analysis.raw_text

    if not cv_text and payload.resume_analysis:
        # Reconstruct text from analysis
        parts = []
        if payload.resume_analysis.personal_info.summary:
            parts.append(payload.resume_analysis.personal_info.summary)
        parts.extend(payload.resume_analysis.technical_skills)
        parts.extend(payload.resume_analysis.soft_skills)
        for exp in payload.resume_analysis.experience:
            parts.append(f"{exp.title} {exp.company} {exp.description}")
        for edu in payload.resume_analysis.education:
            parts.append(f"{edu.degree} {edu.institution}")
        cv_text = "\n".join(parts)

    if not cv_text:
        raise HTTPException(
            status_code=400,
            detail="Le contenu du CV est manquant pour effectuer la comparaison."
        )

    result = match_resume_with_job(
        cv_text=cv_text,
        job_description=payload.job_description,
        resume_analysis=payload.resume_analysis
    )

    return result


# ---------------------------------------------------------------------------
# CV Improvement endpoints
# ---------------------------------------------------------------------------

from pydantic import BaseModel as _BaseModel

class _ImproveSuggestReq(_BaseModel):
    analysis: dict

class _ProfessionalizeReq(_BaseModel):
    raw_text: str
    role: Optional[str] = None
    technologies: Optional[str] = None

class _AssembleReq(_BaseModel):
    original_analysis: dict
    user_answers: dict


@app.post("/improve/suggestions")
async def improve_suggestions_endpoint(payload: _ImproveSuggestReq):
    """
    Given a stored analysis result, return AI-guided improvement suggestions
    for each section of the CV.
    """
    if not payload.analysis:
        raise HTTPException(status_code=400, detail="Données d'analyse manquantes.")
    suggestions = generate_ai_suggestions(payload.analysis)
    return suggestions


@app.post("/improve/professionalize")
async def professionalize_endpoint(payload: _ProfessionalizeReq):
    """
    Transform a rough description into a professional bullet-point statement.
    """
    if not payload.raw_text or not payload.raw_text.strip():
        raise HTTPException(status_code=400, detail="Texte manquant.")
    result = professionalize_experience(
        raw_text=payload.raw_text,
        role=payload.role,
        tech=payload.technologies
    )
    return {"original": payload.raw_text, "improved": result}


@app.post("/improve/assemble")
async def assemble_cv_endpoint(payload: _AssembleReq):
    """
    Merge original analysis data with user's improved answers and
    return a professional plain-text CV.
    """
    if not payload.original_analysis:
        raise HTTPException(status_code=400, detail="Analyse originale manquante.")
    cv_text = assemble_improved_cv(
        original_analysis=payload.original_analysis,
        user_answers=payload.user_answers,
    )
    # Word count of assembled CV
    word_count = len(cv_text.split())
    return {"cv_text": cv_text, "word_count": word_count}


# ---------------------------------------------------------------------------
# CV Builder (Create New CV from scratch) endpoints
# ---------------------------------------------------------------------------

class _BuilderProfileReq(_BaseModel):
    field_of_study: str = ""
    key_skills: str = ""
    target_role: str = ""
    qualities: str = ""
    existing_text: str = ""


class _BuilderAssistReq(_BaseModel):
    section: str
    raw_text: Optional[str] = ""
    context: Optional[dict] = None


class _BuilderCheckReq(_BaseModel):
    cv_data: dict


@app.post("/builder/profile")
async def builder_profile_endpoint(payload: _BuilderProfileReq):
    """Generate a professional profile summary from user Q&A."""
    return generate_profile_summary(
        field_of_study=payload.field_of_study,
        key_skills=payload.key_skills,
        target_role=payload.target_role,
        qualities=payload.qualities,
        existing_text=payload.existing_text,
    )


@app.post("/builder/assist")
async def builder_assist_endpoint(payload: _BuilderAssistReq):
    """Correct spelling/grammar & professionalize section text."""
    return assist_section_text(
        section=payload.section,
        raw_text=payload.raw_text,
        context=payload.context,
    )


@app.post("/builder/check")
async def builder_check_endpoint(payload: _BuilderCheckReq):
    """Check CV completeness and suggest relevant skills."""
    return analyze_builder_completeness(payload.cv_data)


