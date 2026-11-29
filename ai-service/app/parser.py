import re
from typing import Dict, List, Any, Optional, Tuple
from app.schemas import PersonalInfo, EducationItem, ExperienceItem, ProjectItem

# Comprehensive Skills Dictionary (Tech & Soft)
TECH_SKILLS_CATALOG = [
    # Languages
    "python", "javascript", "typescript", "php", "java", "c++", "c#", "c", "ruby", "go", "golang",
    "rust", "swift", "kotlin", "scala", "r", "dart", "sql", "html", "html5", "css", "css3", "sass", "scss",
    "bash", "shell", "powershell",
    # Frameworks & Libraries
    "react", "react.js", "vue", "vue.js", "angular", "next.js", "nuxt", "svelte",
    "laravel", "symfony", "django", "fastapi", "flask", "spring", "spring boot", "express", "express.js",
    "nest.js", "nestjs", "asp.net", "node.js", "nodejs", "tailwind", "tailwindcss", "bootstrap",
    # AI & Data
    "machine learning", "deep learning", "nlp", "computer vision", "llm", "transformers", "pytorch",
    "tensorflow", "keras", "scikit-learn", "pandas", "numpy", "matplotlib", "seaborn", "hugging face",
    "langchain", "llamaindex", "faiss", "opencv", "bert", "gpt", "rag", "spacy", "nltk",
    # Databases
    "postgresql", "mysql", "sqlite", "mongodb", "redis", "elasticsearch", "cassandra", "oracle",
    "mariadb", "neo4j", "supabase", "firebase",
    # DevOps & Cloud
    "docker", "kubernetes", "aws", "azure", "gcp", "google cloud", "ci/cd", "github actions", "gitlab ci",
    "jenkins", "terraform", "ansible", "linux", "nginx", "apache",
    # Tools & Methodologies
    "git", "github", "gitlab", "jira", "agile", "scrum", "kanban", "rest api", "graphql", "microservices",
    "unit testing", "tdd", "postman", "vite", "webpack"
]

SOFT_SKILLS_CATALOG = [
    # French
    "communication", "travail d'équipe", "esprit d'équipe", "résolution de problèmes", "adaptabilité",
    "autonomie", "créativité", "gestion du temps", "leadership", "rigueur", "esprit critique",
    "gestion du stress", "organisation", "empathie", "proactivité", "curiosité", "négociation",
    # English
    "teamwork", "problem solving", "adaptability", "autonomy", "creativity", "time management",
    "leadership", "critical thinking", "organization", "curiosity", "flexibility", "active listening"
]

LANGUAGES_CATALOG = [
    "français", "francais", "french", "anglais", "english", "espagnol", "spanish", "allemand", "german",
    "italien", "italian", "arabe", "arabic", "chinois", "mandarin", "chinese", "portugais", "portuguese",
    "russe", "russian", "japonais", "japanese"
]

SECTION_HEADERS = {
    "education": [
        "formation", "formations", "education", "études", "etudes", "diplômes", "diplomes",
        "parcours académique", "academic background", "qualifications"
    ],
    "experience": [
        "expérience", "expériences", "experience", "experiences", "parcours professionnel",
        "work experience", "emploi", "stages", "professional experience"
    ],
    "skills": [
        "compétence", "compétences", "skills", "technical skills", "compétences techniques",
        "connaissances", "stack technique", "outils", "tools", "technologies"
    ],
    "languages": [
        "langue", "langues", "languages", "langues vivantes", "language skills"
    ],
    "certifications": [
        "certification", "certifications", "certificats", "licences", "credentials", "attestations"
    ],
    "projects": [
        "projet", "projets", "projects", "projets personnels", "réalisations", "portfolio"
    ],
    "summary": [
        "profil", "profile", "résumé", "resume", "à propos", "a propos", "about me", "summary"
    ]
}

def extract_personal_info(text: str) -> PersonalInfo:
    """Extract contact information and identity using regex patterns."""
    lines = [l.strip() for l in text.split("\n") if l.strip()]
    info = PersonalInfo()

    # Candidate Name heuristic: often 1st or 2nd non-empty short line without special symbols
    name_candidate = None
    for line in lines[:5]:
        if 2 <= len(line.split()) <= 4 and not re.search(r"[@:/\\0-9]", line) and len(line) < 40:
            if not any(header in line.lower() for headers in SECTION_HEADERS.values() for header in headers):
                name_candidate = line.title()
                break
    info.name = name_candidate or "Candidat"

    # Email
    email_match = re.search(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+", text)
    if email_match:
        info.email = email_match.group(0).lower()

    # Phone number (International + French format)
    phone_match = re.search(r"(\+?\d{1,3}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{2,4}[-.\s]?\d{2,4}([-.\s]?\d{2,4})?", text)
    if phone_match and len(phone_match.group(0).strip()) >= 8:
        info.phone = phone_match.group(0).strip()

    # LinkedIn
    linkedin_match = re.search(r"(?:https?://)?(?:www\.)?linkedin\.com/in/[a-zA-Z0-9-_%]+/?", text, re.I)
    if linkedin_match:
        info.linkedin = linkedin_match.group(0)

    # GitHub
    github_match = re.search(r"(?:https?://)?(?:www\.)?github\.com/[a-zA-Z0-9-_]+/?", text, re.I)
    if github_match:
        info.github = github_match.group(0)

    # Location heuristic (French cities or international keywords)
    loc_match = re.search(r"\b(Paris|Lyon|Marseille|Toulouse|Bordeaux|Lille|Nantes|Strasbourg|Montpellier|Rennes|Tunis|Casablanca|Alger|Bruxelles|Genève|Remote|Télétravail|France)\b", text, re.I)
    if loc_match:
        info.location = loc_match.group(0)

    return info

def split_into_sections(text: str) -> Dict[str, str]:
    """Segment document text into recognized sections based on headers."""
    lines = text.split("\n")
    sections: Dict[str, List[str]] = {key: [] for key in SECTION_HEADERS}
    sections["general"] = []

    current_section = "general"

    for line in lines:
        stripped = line.strip()
        lower_line = stripped.lower()
        
        # Check if line looks like a header (short line matching known keywords)
        matched_section = None
        if len(stripped) < 45:
            # Clean punctuation
            clean_hdr = re.sub(r"[:\-_#=*]+", "", lower_line).strip()
            for sec_name, keywords in SECTION_HEADERS.items():
                if any(clean_hdr == kw or clean_hdr.startswith(kw + " ") for kw in keywords):
                    matched_section = sec_name
                    break

        if matched_section:
            current_section = matched_section
        else:
            sections[current_section].append(stripped)

    return {k: "\n".join(v).strip() for k, v in sections.items() if v}

def extract_skills(text: str) -> Tuple[List[str], List[str]]:
    """Identify technical and soft skills present in the resume."""
    lower_text = text.lower()
    
    found_tech = []
    for skill in TECH_SKILLS_CATALOG:
        # Use word boundaries or exact punctuation boundary
        pattern = r"(?:\b|_)" + re.escape(skill) + r"(?:\b|_)"
        if re.search(pattern, lower_text):
            found_tech.append(skill)

    found_soft = []
    for skill in SOFT_SKILLS_CATALOG:
        pattern = r"\b" + re.escape(skill) + r"\b"
        if re.search(pattern, lower_text):
            found_soft.append(skill)

    # Clean duplicates & format
    found_tech = sorted(list(set(found_tech)), key=lambda s: s.lower())
    found_soft = sorted(list(set(found_soft)), key=lambda s: s.lower())

    return found_tech, found_soft

def extract_languages(text: str) -> List[str]:
    """Extract spoken/written languages with optional proficiency."""
    lower_text = text.lower()
    found = []
    for lang in LANGUAGES_CATALOG:
        if re.search(r"\b" + re.escape(lang) + r"\b", lower_text):
            # Format nicely
            capitalized = lang.capitalize()
            if capitalized not in found:
                found.append(capitalized)
    return found

def extract_education(sec_text: str) -> List[EducationItem]:
    """Parse educational history from education section or general text."""
    items = []
    blocks = [b.strip() for b in sec_text.split("\n\n") if b.strip()]
    if not blocks:
        blocks = [l.strip() for l in sec_text.split("\n") if l.strip()]

    degree_keywords = [
        "master", "licence", "baccalauréat", "bac", "doctorat", "phd", "bachelor",
        "ingénieur", "ingenieur", "bts", "dut", "deug", "diplôme", "diplome", "bootcamp"
    ]

    for block in blocks:
        degree_found = None
        for dk in degree_keywords:
            if re.search(r"\b" + re.escape(dk) + r"\b", block, re.I):
                degree_found = dk.capitalize()
                break

        years = re.findall(r"\b(20\d{2}|19\d{2})\b", block)
        start_y = years[0] if len(years) >= 1 else None
        end_y = years[1] if len(years) >= 2 else (start_y if start_y else None)

        if degree_found or start_y:
            lines = [l for l in block.split("\n") if l.strip()]
            inst = lines[0] if lines else "Établissement"
            items.append(EducationItem(
                degree=degree_found or (lines[0] if len(lines) > 0 else "Diplôme"),
                institution=lines[1] if len(lines) > 1 else inst,
                start_year=start_y,
                end_year=end_y,
                description=block
            ))

    return items

def extract_experiences(sec_text: str) -> List[ExperienceItem]:
    """Parse professional experiences from experience section."""
    items = []
    blocks = [b.strip() for b in sec_text.split("\n\n") if b.strip()]
    if not blocks:
        blocks = [l.strip() for l in sec_text.split("\n") if l.strip()]

    for block in blocks:
        lines = [l.strip() for l in block.split("\n") if l.strip()]
        if not lines:
            continue
        
        # Check for date ranges (e.g., 2021 - 2023 or Jan 2020 - Présent)
        date_pattern = r"(20\d{2}|19\d{2})\s*[-–àa]\s*(20\d{2}|présent|present|actuel|aujourd'hui)"
        date_match = re.search(date_pattern, block, re.I)

        title = lines[0]
        company = lines[1] if len(lines) > 1 else None
        
        highlights = [l.lstrip("•-*• ") for l in lines if l.startswith(("-", "*", "•", "–"))]

        items.append(ExperienceItem(
            title=title,
            company=company,
            start_date=date_match.group(1) if date_match else None,
            end_date=date_match.group(2) if date_match else None,
            current=bool(re.search(r"(présent|present|actuel|aujourd'hui)", block, re.I)),
            description="\n".join(lines),
            highlights=highlights
        ))

    return items

def extract_certifications(sec_text: str) -> List[str]:
    """Extract list of certifications."""
    if not sec_text:
        return []
    lines = [l.strip("•-*– \t") for l in sec_text.split("\n") if len(l.strip()) > 3]
    return lines[:10]

def extract_projects(sec_text: str) -> List[ProjectItem]:
    """Extract project titles and descriptions."""
    if not sec_text:
        return []
    blocks = [b.strip() for b in sec_text.split("\n\n") if b.strip()]
    projects = []
    for b in blocks:
        lines = [l.strip() for l in b.split("\n") if l.strip()]
        if lines:
            projects.append(ProjectItem(
                name=lines[0],
                description="\n".join(lines[1:]) if len(lines) > 1 else lines[0]
            ))
    return projects[:10]
