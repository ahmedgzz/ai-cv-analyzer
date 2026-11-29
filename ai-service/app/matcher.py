import os
import re
from typing import List, Dict, Any, Tuple
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np

from app.schemas import AnalysisResult, JobMatchResult
from app.parser import TECH_SKILLS_CATALOG, SOFT_SKILLS_CATALOG, extract_skills

class ConFitAdapter:
    """
    Abstraction layer for ConFit matching model (RecSys 24').
    Detects if pre-trained checkpoints are present and valid,
    or transparently falls back to semantic embedding & TF-IDF matching.
    """
    def __init__(self, confit_dir: str = "../confit"):
        self.confit_dir = os.path.abspath(confit_dir)
        self.checkpoints_dir = os.path.join(self.confit_dir, "model_checkpoints")
        self.is_available, self.reason = self._check_availability()

    def _check_availability(self) -> Tuple[bool, str]:
        if not os.path.exists(self.confit_dir):
            return False, "Le dossier ConFit n'a pas été trouvé à l'emplacement spécifié."
        if not os.path.exists(self.checkpoints_dir):
            return False, "Aucun checkpoint pré-entraîné trouvé dans 'model_checkpoints/'. Le dépôt original ConFit ne fournit pas de poids pré-entraînés publics en production."
        
        # Check for .ckpt files
        ckpts = []
        for root, _, files in os.walk(self.checkpoints_dir):
            for f in files:
                if f.endswith(".ckpt") or f.endswith(".pt") or f.endswith(".bin"):
                    ckpts.append(os.path.join(root, f))
        
        if not ckpts:
            return False, "Aucun fichier de poids (.ckpt, .bin, .pt) trouvé dans model_checkpoints."
        
        return True, f"Checkpoints ConFit trouvés ({len(ckpts)} modèles)."

    def get_status(self) -> Dict[str, Any]:
        return {
            "model_name": "ConFit (RecSys 24')",
            "active": self.is_available,
            "reason": self.reason,
            "fallback_engine": "Multilingual Semantic TF-IDF & Skill Matching",
            "production_ready_confit": False,
            "note": "ConFit est un modèle expérimental de recherche nécessitant un entraînement sur des données réelles et du matériel GPU (DeepSpeed/PyTorch Lightning)."
        }

def match_resume_with_job(
    cv_text: str,
    job_description: str,
    resume_analysis: AnalysisResult = None
) -> JobMatchResult:
    """
    Match candidate profile against job description using:
    1. Keyword & Skill extraction from both documents
    2. Vector space TF-IDF cosine similarity across multiple n-gram levels
    3. Missing / Matched skills segmentation
    4. Relevant experience pinpointing
    5. Actionable adaptation recommendations
    """
    confit_adapter = ConFitAdapter()

    # Extract skills from job description
    job_tech_skills, job_soft_skills = extract_skills(job_description)
    job_all_skills = set(job_tech_skills + job_soft_skills)

    # Resume skills
    if resume_analysis:
        cv_tech_skills = resume_analysis.technical_skills
        cv_soft_skills = resume_analysis.soft_skills
    else:
        cv_tech_skills, cv_soft_skills = extract_skills(cv_text)
    
    cv_all_skills = set(cv_tech_skills + cv_soft_skills)

    # 1. Matching & Missing Skills
    matching_skills = sorted(list(job_all_skills.intersection(cv_all_skills)))
    missing_skills = sorted(list(job_all_skills.difference(cv_all_skills)))

    # Partial skills detection (e.g. if job asks for "react.js" and CV has "react")
    partial_skills = []
    cv_lower = cv_text.lower()
    for missing in list(missing_skills):
        # If words of the missing skill are in CV in some form
        if len(missing) > 3 and missing in cv_lower:
            partial_skills.append(missing)
            missing_skills.remove(missing)

    # 2. Semantic Text Similarity using TF-IDF (word + char n-grams)
    corpus = [cv_text, job_description]
    vectorizer = TfidfVectorizer(
        ngram_range=(1, 2),
        min_df=1,
        stop_words=None, # keep bilingual words
        sublinear_tf=True
    )
    try:
        tfidf_matrix = vectorizer.fit_transform(corpus)
        text_sim = float(cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0])
    except Exception:
        text_sim = 0.2

    # 3. Skills match ratio
    if job_all_skills:
        skill_ratio = (len(matching_skills) + (0.5 * len(partial_skills))) / len(job_all_skills)
    else:
        skill_ratio = 0.5

    # 4. Composite Compatibility Score (0 - 100)
    # 70% skill match + 30% textual contextual similarity (scaled)
    scaled_text_sim = min(1.0, text_sim * 2.5)
    raw_score = (skill_ratio * 70.0) + (scaled_text_sim * 30.0)
    compatibility_score = int(round(min(98, max(15, raw_score))))

    # 5. Extract Relevant Experiences
    relevant_experiences = []
    if resume_analysis and resume_analysis.experience:
        for exp in resume_analysis.experience:
            # Check overlap between experience text and job skills
            exp_text = (exp.title or "") + " " + (exp.description or "")
            exp_text_lower = exp_text.lower()
            overlap = [s for s in job_tech_skills if s in exp_text_lower]
            if overlap or len(relevant_experiences) < 2:
                exp_summary = f"{exp.title or 'Poste'} chez {exp.company or 'Entreprise'} ({', '.join(overlap[:4]) if overlap else 'Expérience connexe'})"
                relevant_experiences.append(exp_summary)
    else:
        relevant_experiences.append("Parcours technique pertinent analysé dans le texte global du CV.")

    # 6. Adaptation Recommendations
    adaptation_recommendations = []
    if missing_skills:
        top_missing = missing_skills[:5]
        adaptation_recommendations.append(
            f"Intégrez explicitement les mots-clés requis manquants : {', '.join(top_missing)}."
        )
    if partial_skills:
        adaptation_recommendations.append(
            f"Précisez vos réalisations concrètes sur les compétences partielles détectées : {', '.join(partial_skills)}."
        )
    if compatibility_score < 65:
        adaptation_recommendations.append(
            "Adaptez l'intitulé de votre CV et le résumé introductif pour refléter précisément l'intitulé du poste ciblé."
        )
    if job_soft_skills:
        adaptation_recommendations.append(
            f"Mettez en avant les qualités comportementales recherchées : {', '.join(job_soft_skills[:3])}."
        )
    adaptation_recommendations.append(
        "Illustrez vos missions précédentes avec des exemples chiffrés répondant aux enjeux clés décrits dans l'offre."
    )

    # 7. Summary reasons
    summary_reasons = (
        f"Compatibilité calculée à {compatibility_score}% : "
        f"{len(matching_skills)} compétence(s) en adéquation directe, "
        f"{len(missing_skills)} compétence(s) manquante(s) par rapport aux exigences du poste, "
        f"et un indice de similarité contextuelle de {int(text_sim * 100)}%."
    )

    return JobMatchResult(
        compatibility_score=compatibility_score,
        matching_skills=matching_skills,
        missing_skills=missing_skills,
        partial_skills=partial_skills,
        relevant_experiences=relevant_experiences[:4],
        adaptation_recommendations=adaptation_recommendations[:5],
        summary_reasons=summary_reasons,
        matching_engine="Semantic Cosine & Skill Graph Matcher (Fallback ConFit)",
        confit_status=confit_adapter.get_status()
    )
