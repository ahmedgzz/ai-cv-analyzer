import pytest
from app.parser import extract_personal_info, extract_skills, split_into_sections
from app.scorer import compute_subscores
from app.matcher import match_resume_with_job

SAMPLE_CV = """
Alexandre Dupont
Développeur Full-Stack Senior
Email: alexandre.dupont@example.com
Téléphone: +33 6 12 34 56 78
LinkedIn: linkedin.com/in/alexandredupont
GitHub: github.com/alexdupont
Paris, France

Profil
Développeur passionné avec 5 ans d'expérience dans la conception d'applications web scalables et l'intelligence artificielle.

Compétences
Python, JavaScript, TypeScript, React, Node.js, Laravel, PostgreSQL, Docker, Git, Machine Learning, Scikit-learn
Travail d'équipe, Adaptabilité, Autonomie, Résolution de problèmes
Langues: Français (natif), Anglais (courant)

Expériences Professionnelles
Lead Développeur Full-Stack | TechCorp Paris (2021 - Présent)
• Conception et développement de la plateforme SaaS avec React et Laravel
• Amélioration de 40% des performances des requêtes PostgreSQL pour 500k utilisateurs
• Mise en place des pipelines CI/CD avec Docker et GitHub Actions

Développeur Python Backend | DataSolutions (2019 - 2021)
• Développement d'APIs REST sous FastAPI et intégration de modèles NLP
• Gestion de bases de données relationnelles et optimisation du cache Redis

Formations
Master en Informatique et Intelligence Artificielle | Sorbonne Université (2017 - 2019)
Licence Informatique | Université de Paris (2014 - 2017)

Projets
AI Job Matcher: Application web de matching de profils utilisant des embeddings et Transformers.
"""

SAMPLE_JOB = """
Nous recherchons un Ingénieur Full-Stack Senior pour rejoindre notre équipe à Paris.
Responsabilités :
• Développer notre architecture web en React, TypeScript et Node.js
• Concevoir des APIs robustes avec PostgreSQL et Docker
• Intégrer des fonctionnalités de Machine Learning et Python

Compétences requises :
React, TypeScript, Python, PostgreSQL, Docker, AWS, Kubernetes, Agile
Qualités : Travail d'équipe, Rigueur, Autonomie
"""

def test_personal_info_extraction():
    info = extract_personal_info(SAMPLE_CV)
    assert info.email == "alexandre.dupont@example.com"
    assert info.phone is not None
    assert "linkedin.com/in/alexandredupont" in (info.linkedin or "")
    assert "github.com/alexdupont" in (info.github or "")
    assert info.location == "Paris"

def test_skills_extraction():
    tech_skills, soft_skills = extract_skills(SAMPLE_CV)
    assert "python" in tech_skills
    assert "react" in tech_skills
    assert "postgresql" in tech_skills
    assert "docker" in tech_skills
    assert "travail d'équipe" in soft_skills

def test_scoring_engine():
    info = extract_personal_info(SAMPLE_CV)
    sections = split_into_sections(SAMPLE_CV)
    tech, soft = extract_skills(SAMPLE_CV)
    
    subscores, total, strengths, weaknesses, recs = compute_subscores(
        text=SAMPLE_CV,
        personal_info=info,
        education=[],
        experience=[],
        tech_skills=tech,
        soft_skills=soft,
        languages=["Français", "Anglais"],
        certifications=[],
        projects=[],
        word_count=len(SAMPLE_CV.split())
    )
    assert total >= 50
    assert subscores.structure > 0
    assert subscores.skills > 0
    assert len(strengths) > 0

def test_job_matching():
    result = match_resume_with_job(SAMPLE_CV, SAMPLE_JOB)
    assert result.compatibility_score >= 50
    assert "react" in result.matching_skills
    assert "python" in result.matching_skills
    assert "postgresql" in result.matching_skills
    # Missing skills should contain AWS and Kubernetes
    assert "aws" in result.missing_skills or "kubernetes" in result.missing_skills
    assert len(result.adaptation_recommendations) > 0
    assert result.confit_status["model_name"] == "ConFit (RecSys 24')"

if __name__ == "__main__":
    test_personal_info_extraction()
    test_skills_extraction()
    test_scoring_engine()
    test_job_matching()
    print("Tous les tests du service IA ont réussi avec succès !")
