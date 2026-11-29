"""
CV Improvement Engine
Generates AI-guided suggestions to help users improve their CVs,
then assembles an enhanced professional CV text from user answers
while preserving the original CV structure and details.
"""

import re
from typing import Dict, Any, List, Optional


# ---------------------------------------------------------------------------
# Skill suggestions engine
# ---------------------------------------------------------------------------

TECH_EXTENSIONS: Dict[str, List[str]] = {
    "html": ["CSS", "JavaScript", "Bootstrap", "Tailwind CSS", "Responsive Design"],
    "css": ["Sass", "Bootstrap", "Tailwind CSS", "Flexbox", "CSS Grid"],
    "javascript": ["React", "Vue.js", "Node.js", "TypeScript", "AJAX"],
    "php": ["Laravel", "Symfony", "Composer", "REST API", "MVC"],
    "python": ["Django", "Flask", "FastAPI", "Pandas", "NumPy", "Scikit-Learn"],
    "java": ["Spring Boot", "Maven", "Hibernate", "JUnit"],
    "sql": ["MySQL", "PostgreSQL", "MongoDB", "Redis", "NoSQL"],
    "mysql": ["SQL", "PostgreSQL", "phpMyAdmin", "ORM"],
    "react": ["Next.js", "Redux", "TypeScript", "Jest", "Tailwind CSS"],
    "node.js": ["Express.js", "npm", "REST API", "MongoDB"],
    "git": ["GitHub", "GitLab", "CI/CD", "Docker"],
    "docker": ["Kubernetes", "CI/CD", "Linux", "DevOps", "Git"],
    "linux": ["Bash", "Shell Scripting", "Git", "SSH"],
}

SOFT_SKILLS_SUGGESTIONS = [
    "Travail en équipe",
    "Communication",
    "Résolution de problèmes",
    "Adaptabilité",
    "Autonomie",
    "Rigueur",
    "Gestion du temps",
    "Esprit analytique",
    "Créativité",
    "Leadership",
    "Écoute active",
    "Curiosité intellectuelle",
]

LANGUAGE_LEVELS = [
    "Débutant (A1-A2)",
    "Intermédiaire (B1-B2)",
    "Bon niveau (B2)",
    "Avancé (C1)",
    "Courant (C2)",
    "Langue maternelle",
]


def _strip_bullet(text: str) -> str:
    """Remove leading bullet characters and extra whitespace."""
    if not text:
        return ""
    return re.sub(r"^[\s•\-*–·]+", "", text).strip()


def extract_raw_cv_extras(raw_text: str) -> Dict[str, Any]:
    """
    Recover original CV details from raw_text that may not have been
    preserved in structured parser fields (real name, address, birth date,
    objectif professionnel, language levels, centres d'intérêt).
    """
    extras: Dict[str, Any] = {
        "name": None,
        "address": None,
        "birth_date": None,
        "summary": None,
        "languages_with_levels": {},
        "interests": [],
    }
    if not raw_text:
        return extras

    # Normalize lines
    lines = [l.strip() for l in raw_text.splitlines()]

    def _find_label_value(patterns: List[str]) -> Optional[str]:
        for idx, line in enumerate(lines):
            for pat in patterns:
                m = re.match(rf"^(?:{pat})\s*:?\s*(.*)$", line, re.I)
                if m:
                    val = m.group(1).strip()
                    if val:
                        return val
                    # Value might be on the next non-empty line
                    if idx + 1 < len(lines) and lines[idx + 1]:
                        return lines[idx + 1]
        return None

    extras["name"] = _find_label_value([r"Nom\s+et\s+pr[ée]nom", r"Nom\s+complet"])
    extras["address"] = _find_label_value([r"Adresse", r"Domicile"])
    extras["birth_date"] = _find_label_value([r"Date\s+de\s+naissance", r"N[ée]\(e\)\s+le"])

    # Section extractor
    section_headers = [
        ("summary", r"^(?:Objectif\s+professionnel|Profil|R[ée]sum[ée]|[ÀA]\s+propos)$"),
        ("education", r"^(?:Formation|Formations|Éducation|Dipl[ôo]mes)$"),
        ("experience", r"^(?:Exp[ée]rience\s+professionnelle|Exp[ée]riences\s+professionnelles|Exp[ée]riences)$"),
        ("projects", r"^(?:Projets\s+et\s+activit[ée]s|Projets|Activit[ée]s)$"),
        ("skills", r"^(?:Comp[ée]tences\s+techniques|Comp[ée]tences)$"),
        ("languages", r"^(?:Comp[ée]tences\s+linguistiques|Langues)$"),
        ("interests", r"^(?:Centres\s+d['’]int[ée]r[êe]t|Loisirs|Int[ée]r[êe]ts)$"),
    ]

    current_sec: Optional[str] = None
    sec_lines: Dict[str, List[str]] = {}
    for line in lines:
        if not line:
            continue
        matched_sec = None
        for sec_key, pat in section_headers:
            if re.match(pat, line, re.I):
                matched_sec = sec_key
                break
        if matched_sec:
            current_sec = matched_sec
            sec_lines.setdefault(current_sec, [])
        elif current_sec:
            sec_lines[current_sec].append(line)

    if sec_lines.get("summary"):
        extras["summary"] = " ".join(sec_lines["summary"]).strip()

    if sec_lines.get("languages"):
        for l_line in sec_lines["languages"]:
            clean = _strip_bullet(l_line)
            if ":" in clean:
                lang_part, level_part = clean.split(":", 1)
                lang_name = lang_part.strip()
                level_name = level_part.strip()
                if lang_name:
                    extras["languages_with_levels"][lang_name.lower()] = {
                        "language": lang_name,
                        "level": level_name,
                    }

    if sec_lines.get("interests"):
        extras["interests"] = [_strip_bullet(i) for i in sec_lines["interests"] if _strip_bullet(i)]

    return extras


def suggest_additional_skills(existing_tech_skills: List[str]) -> List[str]:
    """Propose relevant skills based on those already present in the CV."""
    suggestions = set()
    for skill in existing_tech_skills:
        for s_low, extensions in TECH_EXTENSIONS.items():
            if s_low in skill.lower():
                for ext in extensions:
                    if not any(ext.lower() in es.lower() for es in existing_tech_skills):
                        suggestions.add(ext)
    return sorted(list(suggestions))[:8]


def professionalize_experience(raw_text: str, role: Optional[str] = None, tech: Optional[str] = None) -> str:
    """
    Transform a raw, informal description of experience into a professional bullet-point summary.
    """
    if not raw_text or not raw_text.strip():
        return ""

    text = raw_text.strip()

    action_verbs_fr = [
        "développer", "concevoir", "implémenter", "réaliser", "créer", "construire",
        "gérer", "analyser", "améliorer", "optimiser", "mettre en place", "participer",
        "contribuer", "collaborer", "déployer", "tester", "maintenir", "conception",
        "développement", "participation", "utilisation",
    ]
    has_action = any(v in text.lower() for v in action_verbs_fr)

    if re.search(r"^(j'ai|j ai|j')\s+", text, re.I):
        text = re.sub(r"^(j'ai|j ai|j')\s+", "", text, flags=re.I).strip()
        text = text[0].upper() + text[1:] if text else text

    if len(text.split()) < 10:
        role_part = f"dans le cadre de mon rôle de {role}" if role else ""
        tech_part = f"en utilisant {tech}" if tech else ""
        parts = [p for p in [role_part, tech_part] if p]
        suffix = (" " + ", ".join(parts) + ".") if parts else "."
        if not text.endswith("."):
            text += suffix

    lines = [_strip_bullet(l) for l in text.splitlines() if _strip_bullet(l)]
    improved_lines = []
    for line in lines:
        if not has_action and line:
            improved_lines.append("Développement et mise en œuvre de " + line[0].lower() + line[1:])
        else:
            improved_lines.append(line)

    return "\n".join(improved_lines)


def generate_ai_suggestions(analysis_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Given the stored analysis result, produce guided suggestions for each section.
    """
    raw_text = analysis_data.get("raw_text") or ""
    extras = extract_raw_cv_extras(raw_text)

    personal_info = dict(analysis_data.get("personal_info", {}) or {})
    # Fix placeholder name "Curriculum Vitae" if real name exists in raw_text
    if (not personal_info.get("name") or personal_info.get("name", "").strip().lower() == "curriculum vitae") and extras.get("name"):
        personal_info["name"] = extras["name"]
    if not personal_info.get("location") and extras.get("address"):
        personal_info["location"] = extras["address"]
    if not personal_info.get("summary") and extras.get("summary"):
        personal_info["summary"] = extras["summary"]

    tech_skills = analysis_data.get("technical_skills", []) or []
    soft_skills = analysis_data.get("soft_skills", []) or []
    languages = analysis_data.get("languages", []) or []
    education = analysis_data.get("education", []) or []
    experience = analysis_data.get("experience", []) or []
    certifications = analysis_data.get("certifications", []) or []
    projects = analysis_data.get("projects", []) or []
    weaknesses = analysis_data.get("weaknesses", []) or []
    recommendations = analysis_data.get("recommendations", []) or []

    suggested_tech = suggest_additional_skills(tech_skills)

    tips_by_section: Dict[str, List[str]] = {
        "online_presence": [],
        "skills": [],
        "soft_skills": [],
        "experience": [],
        "education": [],
        "languages": [],
    }

    for rec in recommendations:
        cat = (rec.get("category") or "").lower()
        suggestion = rec.get("suggestion", "")
        if "visib" in cat or "linkedin" in cat or "github" in cat:
            tips_by_section["online_presence"].append(suggestion)
        elif "comp" in cat and "soft" not in cat:
            tips_by_section["skills"].append(suggestion)
        elif "soft" in cat:
            tips_by_section["soft_skills"].append(suggestion)
        elif "exp" in cat or "impact" in cat or "contenu" in cat:
            tips_by_section["experience"].append(suggestion)
        elif "form" in cat or "diplôm" in cat:
            tips_by_section["education"].append(suggestion)

    return {
        "current_data": {
            "personal_info": personal_info,
            "technical_skills": tech_skills,
            "soft_skills": soft_skills,
            "languages": languages,
            "education": education,
            "experience": experience,
            "certifications": certifications,
            "projects": projects,
            "extras": extras,
        },
        "suggestions": {
            "online_presence": {
                "linkedin_missing": not personal_info.get("linkedin"),
                "github_missing": not personal_info.get("github"),
                "tips": tips_by_section["online_presence"] or [
                    "Ajoutez un lien cliquable vers votre compte LinkedIn et votre dépôt GitHub."
                ],
            },
            "skills": {
                "suggested_additions": suggested_tech,
                "tips": tips_by_section["skills"] or [
                    "Listez explicitement les frameworks, bases de données et outils que vous maîtrisez."
                ],
            },
            "soft_skills": {
                "available_soft_skills": SOFT_SKILLS_SUGGESTIONS,
                "currently_detected": soft_skills,
                "tips": tips_by_section["soft_skills"] or [
                    "Mentionnez 3 à 5 qualités comportementales pertinentes pour votre domaine."
                ],
            },
            "experience": {
                "tips": tips_by_section["experience"] or [
                    "Rédigez chaque poste avec un verbe d'action, le contexte et un résultat mesurable si possible."
                ],
                "example": "Développement d'une application web de gestion des étudiants avec PHP, MySQL et Bootstrap — participation à la conception de la base de données et aux fonctionnalités CRUD principales.",
            },
            "education": {
                "tips": tips_by_section["education"] or [
                    "Mentionnez le diplôme le plus élevé, l'établissement et l'année d'obtention."
                ],
            },
            "languages": {
                "levels": LANGUAGE_LEVELS,
                "tips": ["Indiquez précisément votre niveau (débutant, intermédiaire, courant, langue maternelle)."],
            },
        },
        "weaknesses": weaknesses,
    }


# ---------------------------------------------------------------------------
# Professional CV text assembler (preserving original structure)
# ---------------------------------------------------------------------------

def assemble_improved_cv(
    original_analysis: Dict[str, Any],
    user_answers: Dict[str, Any],
) -> str:
    """
    Merge the original CV structure & content with the user's additions/edits
    without duplicating bullets, losing original sections, or altering formatting.
    """
    raw_text = original_analysis.get("raw_text") or ""
    extras = extract_raw_cv_extras(raw_text)

    orig_pi = original_analysis.get("personal_info", {}) or {}
    ans_pi = user_answers.get("personal_info", {}) or {}

    raw_name = ans_pi.get("name") or orig_pi.get("name") or ""
    if (not raw_name or raw_name.strip().lower() == "curriculum vitae") and extras.get("name"):
        name = extras["name"]
    else:
        name = raw_name or "Candidat"

    email = ans_pi.get("email") or orig_pi.get("email") or ""
    phone = ans_pi.get("phone") or orig_pi.get("phone") or ""
    location = ans_pi.get("location") or orig_pi.get("location") or extras.get("address") or ""
    birth_date = extras.get("birth_date") or ""
    linkedin = ans_pi.get("linkedin") or orig_pi.get("linkedin") or ""
    github = ans_pi.get("github") or orig_pi.get("github") or ""
    portfolio = ans_pi.get("portfolio") or orig_pi.get("portfolio") or ""
    summary = ans_pi.get("summary") or orig_pi.get("summary") or extras.get("summary") or ""

    # Skills: prefer user_answers if provided (since form is pre-filled)
    if "technical_skills" in user_answers and user_answers["technical_skills"] is not None:
        all_tech = [s.strip() for s in user_answers["technical_skills"] if s and s.strip()]
    else:
        all_tech = list(original_analysis.get("technical_skills", []) or [])

    if "soft_skills" in user_answers and user_answers["soft_skills"] is not None:
        all_soft = [s.strip() for s in user_answers["soft_skills"] if s and s.strip()]
    else:
        all_soft = list(original_analysis.get("soft_skills", []) or [])

    # Languages: preserve original levels from raw_text if user didn't pick one
    raw_lang_map = extras.get("languages_with_levels", {})
    all_langs: List[str] = []
    if "languages" in user_answers and user_answers["languages"] is not None:
        for l in user_answers["languages"]:
            if isinstance(l, dict):
                lang_name = (l.get("language") or "").strip()
                lang_level = (l.get("level") or "").strip()
                if not lang_level and lang_name.lower() in raw_lang_map:
                    lang_level = raw_lang_map[lang_name.lower()]["level"]
                if lang_name:
                    all_langs.append(f"{lang_name} : {lang_level}" if lang_level else lang_name)
            elif isinstance(l, str) and l.strip():
                all_langs.append(_strip_bullet(l))
    else:
        for l in original_analysis.get("languages", []) or []:
            low = l.lower()
            if low in raw_lang_map:
                all_langs.append(f"{raw_lang_map[low]['language']} : {raw_lang_map[low]['level']}")
            else:
                all_langs.append(l)

    # Education
    ans_edu = user_answers.get("education")
    all_edu = ans_edu if ans_edu is not None else (original_analysis.get("education", []) or [])

    # Experience
    ans_exp = user_answers.get("experience")
    all_exp = ans_exp if ans_exp is not None else (original_analysis.get("experience", []) or [])

    # Certifications
    ans_certs = user_answers.get("certifications")
    all_certs = [c for c in (ans_certs if ans_certs is not None else (original_analysis.get("certifications", []) or [])) if c]

    # Projects
    ans_projs = user_answers.get("projects")
    all_projs = ans_projs if ans_projs is not None else (original_analysis.get("projects", []) or [])

    # Interests (preserved from original CV)
    interests = extras.get("interests", [])

    # --- Build clean structured plain-text CV matching original section order ---
    lines: List[str] = []

    lines.append("CURRICULUM VITAE")
    lines.append(f"Nom et prénom : {name}")
    if location:
        lines.append(f"Adresse : {location}")
    if phone:
        lines.append(f"Téléphone : {phone}")
    if email:
        lines.append(f"E-mail : {email}")
    if birth_date:
        lines.append(f"Date de naissance : {birth_date}")
    if linkedin:
        lines.append(f"LinkedIn : {linkedin}")
    if github:
        lines.append(f"GitHub : {github}")
    if portfolio:
        lines.append(f"Portfolio : {portfolio}")
    lines.append("")

    if summary:
        lines.append("Objectif professionnel")
        lines.append(summary.strip())
        lines.append("")

    if all_edu:
        lines.append("Formation")
        seen_edu = set()
        for edu in all_edu:
            if not isinstance(edu, dict):
                continue
            desc = (edu.get("description") or "").strip()
            if desc and ("\n" in desc or desc.startswith("•")):
                for d_line in desc.splitlines():
                    clean = _strip_bullet(d_line)
                    if clean and clean.lower() not in seen_edu:
                        seen_edu.add(clean.lower())
                        lines.append(f"• {clean}")
            else:
                degree = _strip_bullet(edu.get("degree") or "")
                inst = _strip_bullet(edu.get("institution") or "")
                start_yr = (edu.get("start_year") or "").strip()
                end_yr = (edu.get("end_year") or "").strip()
                period = " - ".join(p for p in [start_yr, end_yr] if p)
                # Avoid repeating degree/year if institution already contains full line
                if inst and (degree.lower() in inst.lower() or any(ch.isdigit() for ch in inst[:6])):
                    entry = inst
                else:
                    parts = [p for p in [period, degree, inst] if p]
                    entry = " : ".join(parts[:2]) + (f" – {parts[2]}" if len(parts) > 2 else "")
                if entry and entry.lower() not in seen_edu:
                    seen_edu.add(entry.lower())
                    lines.append(f"• {entry}")
        lines.append("")

    if all_exp:
        lines.append("Expérience professionnelle")
        for exp in all_exp:
            if not isinstance(exp, dict):
                continue
            title = _strip_bullet(exp.get("title") or "")
            company = _strip_bullet(exp.get("company") or "")
            start = (exp.get("start_date") or "").strip()
            end = (exp.get("end_date") or "").strip()
            period = " – ".join(p for p in [start, end] if p)

            # Avoid putting a bullet line as company if it came from parser fallback
            if company and company in (exp.get("description") or "") and company not in title:
                # Check if company is actually a bullet inside description
                if any(company == _strip_bullet(dl) for dl in (exp.get("description") or "").splitlines()):
                    company = ""

            header_parts = [p for p in [title, company, period] if p]
            if header_parts:
                lines.append(" — ".join(header_parts))

            seen_bullets = set()
            desc = (exp.get("description") or "").strip()
            if desc:
                for d_line in desc.splitlines():
                    clean = _strip_bullet(d_line)
                    if clean and clean != title and clean.lower() not in seen_bullets:
                        seen_bullets.add(clean.lower())
                        lines.append(f"• {clean}")

            for h in (exp.get("highlights") or []):
                clean_h = _strip_bullet(h)
                if clean_h and clean_h != title and clean_h.lower() not in seen_bullets:
                    seen_bullets.add(clean_h.lower())
                    lines.append(f"• {clean_h}")
        lines.append("")

    if all_projs:
        lines.append("Projets et activités")
        seen_proj = set()
        for proj in all_projs:
            if isinstance(proj, dict):
                p_name = _strip_bullet(proj.get("name") or "")
                p_desc = _strip_bullet(proj.get("description") or "")
                p_techs = proj.get("technologies") or []
                tech_str = f" ({', '.join(p_techs)})" if p_techs else ""
                if p_name and p_name.lower() not in seen_proj:
                    seen_proj.add(p_name.lower())
                    lines.append(f"• {p_name}{tech_str}")
                if p_desc and p_desc.lower() not in seen_proj and p_desc.lower() != p_name.lower():
                    seen_proj.add(p_desc.lower())
                    lines.append(f"• {p_desc}")
            elif isinstance(proj, str):
                clean = _strip_bullet(proj)
                if clean and clean.lower() not in seen_proj:
                    seen_proj.add(clean.lower())
                    lines.append(f"• {clean}")
        lines.append("")

    if all_tech:
        lines.append("Compétences techniques")
        for s in all_tech:
            clean = _strip_bullet(s)
            if clean:
                lines.append(f"• {clean}")
        lines.append("")

    if all_soft:
        lines.append("Compétences comportementales")
        for s in all_soft:
            clean = _strip_bullet(s)
            if clean:
                lines.append(f"• {clean}")
        lines.append("")

    if all_langs:
        lines.append("Compétences linguistiques")
        for lang in all_langs:
            clean = _strip_bullet(lang)
            if clean:
                lines.append(f"• {clean}")
        lines.append("")

    if all_certs:
        lines.append("Certifications")
        for cert in all_certs:
            clean = _strip_bullet(cert)
            if clean:
                lines.append(f"• {clean}")
        lines.append("")

    if interests:
        lines.append("Centres d'intérêt")
        for item in interests:
            clean = _strip_bullet(item)
            if clean:
                lines.append(f"• {clean}")
        lines.append("")

    return "\n".join(lines).strip()
