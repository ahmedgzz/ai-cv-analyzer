import re
from typing import List, Tuple
from app.schemas import Subscores, Recommendation, PersonalInfo, EducationItem, ExperienceItem, ProjectItem

def compute_subscores(
    text: str,
    personal_info: PersonalInfo,
    education: List[EducationItem],
    experience: List[ExperienceItem],
    tech_skills: List[str],
    soft_skills: List[str],
    languages: List[str],
    certifications: List[str],
    projects: List[ProjectItem],
    word_count: int
) -> Tuple[Subscores, int, List[str], List[str], List[Recommendation]]:
    """
    Deterministically score the resume out of 100 with 5 weighted criteria:
    - Structure: 20 pts
    - Compétences: 25 pts
    - Expérience: 25 pts
    - Formation: 15 pts
    - Lisibilité: 15 pts
    """
    strengths = []
    weaknesses = []
    recommendations = []

    # 1. Structure (Max 20)
    structure_score = 0
    if personal_info.email:
        structure_score += 4
    else:
        weaknesses.append("Adresse email introuvable ou non reconnue.")
        recommendations.append(Recommendation(
            category="Coordonnées",
            priority="high",
            title="Ajouter une adresse email professionnelle",
            observation="Aucune adresse email valide n'a été détectée dans le document.",
            suggestion="Placez une adresse email claire et professionnelle (ex: prenom.nom@email.com) en tête de votre CV."
        ))

    if personal_info.phone:
        structure_score += 4
    else:
        weaknesses.append("Numéro de téléphone absent.")
        recommendations.append(Recommendation(
            category="Coordonnées",
            priority="medium",
            title="Ajouter un numéro de téléphone",
            observation="Le recruteur ne dispose pas d'un numéro de téléphone direct pour vous joindre.",
            suggestion="Indiquez votre numéro avec l'indicatif téléphonique international si applicable."
        ))

    if personal_info.linkedin or personal_info.github:
        structure_score += 4
        strengths.append("Liens professionnels (LinkedIn / GitHub) présents.")
    else:
        weaknesses.append("Absence de lien vers un profil en ligne (LinkedIn ou GitHub).")
        recommendations.append(Recommendation(
            category="Visibilité en ligne",
            priority="medium",
            title="Intégrer vos profils LinkedIn et GitHub",
            observation="Les profils en ligne permettent aux recruteurs de valider vos réalisations et votre réseau.",
            suggestion="Ajoutez un lien cliquable vers votre compte LinkedIn et votre dépôt GitHub si vous êtes dans la tech."
        ))

    # Section balance
    present_sections = 0
    if len(education) > 0: present_sections += 1
    if len(experience) > 0: present_sections += 1
    if len(tech_skills) > 0: present_sections += 1
    if len(languages) > 0: present_sections += 1
    if len(projects) > 0 or len(certifications) > 0: present_sections += 1

    if present_sections >= 4:
        structure_score += 8
        strengths.append("Structure globale équilibrée couvrant les sections clés du CV.")
    elif present_sections >= 3:
        structure_score += 5
    else:
        structure_score += 2
        weaknesses.append("Structure incomplète : plusieurs sections fondamentales sont manquantes.")
        recommendations.append(Recommendation(
            category="Structure",
            priority="high",
            title="Structurer votre CV en sections distinctes",
            observation="Le document manque de sections clairement identifiables par les outils ATS.",
            suggestion="Découpez explicitement votre CV en rubriques : Expériences, Formations, Compétences et Langues."
        ))

    structure_score = min(20, max(0, structure_score))

    # 2. Compétences (Max 25)
    skills_score = 0
    num_tech = len(tech_skills)
    num_soft = len(soft_skills)

    if num_tech >= 8:
        skills_score += 15
        strengths.append(f"Excellente richesse technique avec {num_tech} compétences identifiées.")
    elif num_tech >= 4:
        skills_score += 10
        strengths.append(f"Stack technique bien amorcée ({num_tech} compétences détectées).")
    elif num_tech >= 1:
        skills_score += 5
        weaknesses.append("Nombre de compétences techniques un peu limité.")
        recommendations.append(Recommendation(
            category="Compétences",
            priority="high",
            title="Détailler davantage votre boîte à outils technique",
            observation=f"Seulement {num_tech} compétences techniques ont été repérées.",
            suggestion="Explicitez les frameworks, langages, bases de données et outils que vous maîtrisez."
        ))
    else:
        skills_score += 0
        weaknesses.append("Aucune compétence technique majeure détectée.")
        recommendations.append(Recommendation(
            category="Compétences",
            priority="high",
            title="Créer une rubrique Compétences Techniques",
            observation="Les systèmes ATS filtrent en priorité sur les mots-clés techniques.",
            suggestion="Consacrez un paragraphe ou un bloc dédié listant vos compétences techniques clés."
        ))

    if num_soft >= 3:
        skills_score += 7
        strengths.append("Compétences comportementales (soft skills) bien valorisées.")
    elif num_soft >= 1:
        skills_score += 4
    else:
        weaknesses.append("Peu ou pas de compétences comportementales (soft skills) mentionnées.")
        recommendations.append(Recommendation(
            category="Soft Skills",
            priority="low",
            title="Valoriser vos compétences relationnelles",
            observation="Les recruteurs recherchent également des qualités humaines (travail en équipe, autonomie, adaptabilité).",
            suggestion="Mentionnez 2 à 4 compétences douces pertinentes pour vos postes visés."
        ))

    if len(languages) >= 2:
        skills_score += 3
        strengths.append(f"Profil multilingue ({', '.join(languages)}).")
    elif len(languages) == 1:
        skills_score += 2

    skills_score = min(25, max(0, skills_score))

    # 3. Expérience (Max 25)
    exp_score = 0
    if len(experience) >= 3:
        exp_score += 12
        strengths.append(f"Parcours professionnel étoffé avec {len(experience)} expériences repérées.")
    elif len(experience) >= 1:
        exp_score += 8
        strengths.append("Expérience professionnelle concrète mise en avant.")
    else:
        weaknesses.append("Aucune expérience professionnelle clairement identifiée.")
        recommendations.append(Recommendation(
            category="Expérience",
            priority="high",
            title="Détailler vos expériences professionnelles ou associatives",
            observation="L'expérience professionnelle constitue le cœur de décision des recruteurs.",
            suggestion="Détaillez vos stages, projets freelance, alternances ou emplois avec dates et intitulés précis."
        ))

    # Check for quantified achievements (numbers, %, €, $)
    quantified_count = len(re.findall(r"\b(\d+[%€$]|\d+\s*(?:utilisateurs|clients|requêtes|millions|k€))\b", text, re.I))
    if quantified_count >= 2:
        exp_score += 8
        strengths.append("Résultats et réalisations chiffrés observés dans le parcours.")
    elif quantified_count == 1:
        exp_score += 5
    else:
        weaknesses.append("Manque de métriques d'impact chiffrées dans vos descriptions.")
        recommendations.append(Recommendation(
            category="Impact",
            priority="medium",
            title="Quantifier vos réalisations avec des chiffres concrets",
            observation="Un recruteur retient 3 fois mieux une réalisation mesurée qu'une simple tâche.",
            suggestion="Indiquez des pourcentages d'amélioration, volumes traités, budgets ou gains de performance."
        ))

    # Check for action verbs and current status
    if any(e.highlights for e in experience):
        exp_score += 5
    elif len(experience) > 0:
        exp_score += 3

    exp_score = min(25, max(0, exp_score))

    # 4. Formation (Max 15)
    edu_score = 0
    if len(education) >= 2:
        edu_score += 10
        strengths.append("Formation académique continue et diversifiée.")
    elif len(education) == 1:
        edu_score += 8
        strengths.append("Niveau de formation clairement renseigné.")
    else:
        weaknesses.append("Section formation peu claire ou absente.")
        recommendations.append(Recommendation(
            category="Formation",
            priority="medium",
            title="Préciser vos diplômes et établissements",
            observation="Le niveau d'études ou les certifications académiques ne sont pas faciles à repérer.",
            suggestion="Mentionnez votre diplôme le plus élevé, l'école/université et l'année d'obtention."
        ))

    if any(e.start_year or e.end_year for e in education):
        edu_score += 3
    if len(certifications) > 0:
        edu_score += 2
        strengths.append(f"{len(certifications)} certification(s) professionnelle(s) identifiée(s).")

    edu_score = min(15, max(0, edu_score))

    # 5. Lisibilité (Max 15)
    readability_score = 0
    if 250 <= word_count <= 850:
        readability_score += 8
        strengths.append(f"Volume textuel idéal ({word_count} mots), adapté à un CV synthétique d'1 à 2 pages.")
    elif word_count < 250:
        readability_score += 4
        weaknesses.append("Contenu textuel trop court, risque de manquer de mots-clés essentiels.")
        recommendations.append(Recommendation(
            category="Contenu",
            priority="medium",
            title="Enrichir le descriptif de vos expériences",
            observation=f"Le document ne compte que {word_count} mots, ce qui est très succinct.",
            suggestion="Développez le contexte technique et les responsabilités confiées sur vos postes."
        ))
    else:
        readability_score += 5
        weaknesses.append("Contenu textuel dense, attention à ne pas surcharger la lecture.")

    # Bullet points and clarity
    bullet_matches = len(re.findall(r"^[•\-*–]\s+", text, re.M))
    if bullet_matches >= 4:
        readability_score += 7
        strengths.append("Usage pertinent de listes à puces pour structurer la lecture rapide.")
    elif bullet_matches >= 1:
        readability_score += 4
    else:
        readability_score += 2
        recommendations.append(Recommendation(
            category="Mise en page",
            priority="low",
            title="Utiliser des listes à puces pour rythmer la lecture",
            observation="De longs blocs de texte brut découragent les recruteurs pressés.",
            suggestion="Transformez vos paragraphes en listes de 3 à 5 puces concises débutant par des verbes d'action."
        ))

    readability_score = min(15, max(0, readability_score))

    # Total Score
    total_score = structure_score + skills_score + exp_score + edu_score + readability_score
    total_score = max(5, min(100, total_score))

    subscores = Subscores(
        structure=structure_score,
        skills=skills_score,
        experience=exp_score,
        education=edu_score,
        readability=readability_score
    )

    return subscores, total_score, strengths, weaknesses, recommendations
