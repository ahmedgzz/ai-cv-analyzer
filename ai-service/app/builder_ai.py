"""
AI CV Builder Assistant
Reuses the existing FastAPI AI microservice to:
1. Generate a professional profile paragraph from complementary Q&A.
2. Correct spelling/grammar & professionalize raw user text for any section
   (profile, experience, project, education) without inventing facts.
3. Suggest relevant skills by category & detect missing important fields.
"""

import re
from typing import Dict, Any, List, Optional
from app.improver import TECH_EXTENSIONS, SOFT_SKILLS_SUGGESTIONS


COMMON_FR_CORRECTIONS: List[tuple] = [
    (r"\bdevelopement\b", "développement"),
    (r"\bdeveloppement\b", "développement"),
    (r"\bdevelopeur\b", "développeur"),
    (r"\bprogrammeur\b", "développeur"),
    (r"\bexperience\b", "expérience"),
    (r"\bcompetence\b", "compétence"),
    (r"\bcompetences\b", "compétences"),
    (r"\buniversitaire\b", "universitaire"),
    (r"\bapplication\s+web\b", "application web"),
    (r"\bbase\s+de\s+donnee\b", "base de données"),
    (r"\bbase\s+de\s+donnees\b", "base de données"),
    (r"\bgerer\b", "gérer"),
    (r"\bcreer\b", "créer"),
    (r"\btravaille\b", "travail"),
    (r"\bequipe\b", "équipe"),
    (r"\betudiant\b", "étudiant"),
    (r"\binformatique\b", "informatique"),
    (r"\bpassionne\b", "passionné"),
    (r"\bmotive\b", "motivé"),
    (r"\bserieux\b", "sérieux"),
    (r"\bresultat\b", "résultat"),
    (r"\bresultats\b", "résultats"),
    (r"\brealisation\b", "réalisation"),
    (r"\bamélioration\b", "amélioration"),
    (r"\bamelioration\b", "amélioration"),
    (r"\bameliorer\b", "améliorer"),
    (r"\borganise\b", "organisé"),
    (r"\bresponsabilite\b", "responsabilité"),
    (r"\bresponsabilites\b", "responsabilités"),
    (r"\bfonctionnalite\b", "fonctionnalité"),
    (r"\bfonctionnalites\b", "fonctionnalités"),
    (r"\bsecurite\b", "sécurité"),
    (r"\bclient\b", "client"),
]


SKILL_CATEGORIES_CATALOG: Dict[str, List[str]] = {
    "Langages de programmation": ["Python", "Java", "JavaScript", "TypeScript", "PHP", "C", "C++", "C#", "SQL"],
    "Développement web": ["HTML5", "CSS3", "Tailwind CSS", "Bootstrap", "Sass", "REST API", "GraphQL"],
    "Bases de données": ["MySQL", "PostgreSQL", "MongoDB", "SQLite", "Redis", "Oracle"],
    "Frameworks": ["React", "Laravel", "Django", "Flask", "FastAPI", "Spring Boot", "Node.js", "Next.js", "Vue.js", "Angular"],
    "Outils informatiques": ["Git", "GitHub", "Docker", "VS Code", "Postman", "Figma", "Jira"],
    "Réseaux et systèmes": ["Linux", "Bash", "TCP/IP", "DNS", "Nginx", "Apache"],
}


def _fix_spelling(text: str) -> str:
    """Apply lightweight French spelling & punctuation cleanup."""
    out = re.sub(r"\s+", " ", text).strip()
    for pattern, replacement in COMMON_FR_CORRECTIONS:
        out = re.sub(pattern, replacement, out, flags=re.I)
    if out:
        out = out[0].upper() + out[1:]
    if out and out[-1] not in ".!?":
        out += "."
    return out


def generate_profile_summary(
    field_of_study: str = "",
    key_skills: str = "",
    target_role: str = "",
    qualities: str = "",
    existing_text: str = "",
) -> Dict[str, Any]:
    """
    Build a cohesive, professional French profile paragraph strictly from the
    user's answers (never inventing skills, degrees, or roles).
    """
    field = field_of_study.strip()
    skills = key_skills.strip()
    role = target_role.strip()
    quals = qualities.strip()

    if not any([field, skills, role, quals]) and existing_text.strip():
        return {
            "improved": _fix_spelling(existing_text),
            "tips": [
                "Précisez votre domaine d'études ou de travail, vos 3 compétences clés et le poste recherché."
            ],
        }

    sentences: List[str] = []
    if field:
        sentences.append(f"Profil issu du domaine {field}, motivé et rigoureux.")
    if skills:
        sentences.append(f"Je maîtrise notamment {skills}.")
    if quals and role:
        sentences.append(
            f"Doté(e) d'un esprit {quals.lower()}, je souhaite mettre mes compétences au service d'un poste de {role}."
        )
    elif role:
        sentences.append(
            f"Je recherche activement une opportunité en tant que {role} afin de contribuer à des projets concrets et développer mon expertise."
        )
    elif quals:
        sentences.append(f"Reconnu(e) pour mon {quals.lower()}, je m'intègre facilement au sein d'une équipe.")

    if not sentences:
        return {
            "improved": "",
            "tips": ["Renseignez au moins votre domaine ou le poste recherché pour générer un paragraphe adapté."],
        }

    return {
        "improved": " ".join(sentences),
        "tips": [
            "Vous pouvez ajuster le ton ou ajouter un objectif précis pour votre candidature.",
        ],
    }


def assist_section_text(
    section: str,
    raw_text: str,
    context: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Correct grammar/spelling and rewrite informal user input into professional CV phrasing.
    Strictly preserves user-provided facts without inventing anything.
    """
    context = context or {}
    text = (raw_text or "").strip()
    if not text:
        return {
            "original": raw_text,
            "improved": "",
            "tips": ["Saisissez quelques mots simples (ex: ce que vous avez fait, avec quels outils) puis cliquez sur l'assistant IA."],
        }

    cleaned = _fix_spelling(text)

    # Strip conversational prefixes like "J'ai créé...", "J'ai travaillé...", "Nous avons fait..."
    core = re.sub(
        r"^(?:j'ai|j ai|je suis|nous avons|on a)\s+",
        "",
        cleaned,
        flags=re.I,
    ).strip()

    role = (context.get("role") or context.get("title") or "").strip()
    techs = (context.get("technologies") or "").strip()
    goal = (context.get("goal") or "").strip()
    results = (context.get("results") or "").strip()

    improved = cleaned
    tips: List[str] = []

    if section in ("experience", "project"):
        # Transform informal past tense into nominal/action-oriented CV phrasing
        replacements = [
            (r"^cr[ée]{1,2}\s+(?:un|une)\s+", "Conception et développement d'un(e) "),
            (r"^d[ée]velopp[ée]\s+(?:un|une)\s+", "Développement d'un(e) "),
            (r"^travaill[ée]\s+dans\s+(?:une|un)\s+entreprise\s+et\s+(?:j'ai\s+)?aid[ée]\s+[àa]\s+", "Participation à "),
            (r"^aid[ée]\s+[àa]\s+", "Contribution à "),
            (r"^fait\s+(?:un|une)\s+", "Réalisation d'un(e) "),
            (r"^r[ée]alis[ée]\s+(?:un|une)\s+", "Réalisation d'un(e) "),
            (r"^mis\s+en\s+place\s+", "Mise en place de "),
            (r"^g[ée]r[ée]\s+", "Gestion de "),
        ]
        transformed = core
        matched = False
        for pat, rep in replacements:
            if re.search(pat, transformed, flags=re.I):
                transformed = re.sub(pat, rep, transformed, count=1, flags=re.I)
                matched = True
                break
        if not matched and transformed:
            transformed = transformed[0].upper() + transformed[1:]

        # Clean up "d'un(e) site" -> "d'un site" / "d'une application"
        transformed = re.sub(r"d'un\(e\)\s+(application|interface|plateforme|base|solution|gestion)", r"d'une \1", transformed, flags=re.I)
        transformed = re.sub(r"d'un\(e\)\s+", "d'un ", transformed, flags=re.I)

        parts = [transformed.rstrip(".")]
        if techs and techs.lower() not in transformed.lower():
            parts.append(f"avec {techs}")
        if role and role.lower() not in transformed.lower() and section == "project":
            parts.append(f"en tant que {role}")
        if goal and goal.lower() not in transformed.lower():
            parts.append(f"afin de {goal[0].lower() + goal[1:]}" if len(goal) > 1 else f"({goal})")
        if results and results.lower() not in transformed.lower():
            parts.append(f"— {results}")

        improved = " ".join(parts).strip()
        if not improved.endswith("."):
            improved += "."

        tips.append("Utilisez des verbes d'action (Conception, Développement, Gestion, Participation) plutôt que « J'ai... ».")
        if not techs:
            tips.append("Indiquez les outils ou technologies utilisés si applicable.")
        if not results:
            tips.append("Si vous avez un résultat concret (gain de temps, note, utilisateurs), ajoutez-le.")

    elif section == "education":
        improved = cleaned
        tips.append("Précisez la spécialité, les matières principales ou une mention si vous en avez obtenu une.")
    elif section == "profile":
        improved = cleaned
        tips.append("Mettez en avant votre domaine, vos compétences clés et le poste visé en 2 à 3 phrases.")
    else:
        improved = cleaned

    return {
        "original": raw_text,
        "improved": improved,
        "tips": tips,
    }


def analyze_builder_completeness(cv_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Check required/recommended fields and suggest relevant technical skills
    based on what the user already entered (without auto-adding anything).
    """
    pi = cv_data.get("personal_info") or {}
    profile = (cv_data.get("profile_summary") or "").strip()
    education = cv_data.get("education") or []
    experience = cv_data.get("experience") or []
    projects = cv_data.get("projects") or []
    tech_skills = cv_data.get("technical_skills") or []
    soft_skills = cv_data.get("soft_skills") or []
    languages = cv_data.get("languages") or []

    missing_required: List[str] = []
    missing_recommended: List[str] = []

    if not (pi.get("full_name") or "").strip():
        missing_required.append("Nom et prénom")
    if not (pi.get("email") or "").strip():
        missing_required.append("Adresse e-mail")
    if not (pi.get("phone") or "").strip():
        missing_recommended.append("Numéro de téléphone")
    if not profile:
        missing_recommended.append("Profil professionnel (résumé)")
    if not education:
        missing_recommended.append("Formation académique")
    if not experience and not projects:
        missing_recommended.append("Au moins une expérience professionnelle ou un projet")
    if not tech_skills:
        missing_recommended.append("Compétences techniques")
    if not soft_skills:
        missing_recommended.append("Compétences comportementales")
    if not languages:
        missing_recommended.append("Langues")

    existing_names = [
        (s.get("name") if isinstance(s, dict) else str(s)).strip().lower()
        for s in tech_skills
        if s
    ]
    suggested_skills: List[str] = []
    for name in existing_names:
        for key, exts in TECH_EXTENSIONS.items():
            if key in name:
                for ext in exts:
                    if ext.lower() not in existing_names and ext not in suggested_skills:
                        suggested_skills.append(ext)

    return {
        "ready": len(missing_required) == 0,
        "missing_required": missing_required,
        "missing_recommended": missing_recommended,
        "suggested_skills": suggested_skills[:10],
        "soft_skills_catalog": SOFT_SKILLS_SUGGESTIONS,
        "skill_categories": SKILL_CATEGORIES_CATALOG,
    }
