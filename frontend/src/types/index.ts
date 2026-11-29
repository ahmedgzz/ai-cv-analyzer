export interface User {
  id: number;
  name: string;
  email: string;
  created_at: string;
}

export interface AuthResponse {
  message: string;
  user: User;
  token: string;
}

export interface PersonalInfo {
  name?: string;
  email?: string;
  phone?: string;
  location?: string;
  linkedin?: string;
  github?: string;
  portfolio?: string;
  summary?: string;
}

export interface EducationItem {
  degree?: string;
  institution?: string;
  field_of_study?: string;
  start_year?: string;
  end_year?: string;
  description?: string;
}

export interface ExperienceItem {
  title?: string;
  company?: string;
  location?: string;
  start_date?: string;
  end_date?: string;
  current?: boolean;
  description?: string;
  highlights?: string[];
}

export interface ProjectItem {
  name: string;
  description?: string;
  technologies?: string[];
  link?: string;
}

export interface Subscores {
  structure: number;
  skills: number;
  experience: number;
  education: number;
  readability: number;
}

export interface Recommendation {
  category: string;
  priority: 'high' | 'medium' | 'low';
  title: string;
  observation: string;
  suggestion: string;
}

export interface Resume {
  id: number;
  user_id: number;
  original_filename: string;
  stored_path: string;
  file_type: string;
  file_size: number;
  extracted_text?: string;
  created_at: string;
  analysis?: {
    id: number;
    score: number;
    created_at: string;
  };
}

export interface Analysis {
  id: number;
  resume_id: number;
  user_id: number;
  score: number;
  subscores: Subscores;
  personal_info: PersonalInfo;
  technical_skills: string[];
  soft_skills: string[];
  education: EducationItem[];
  experience: ExperienceItem[];
  languages: string[];
  certifications: string[];
  projects: ProjectItem[];
  strengths: string[];
  weaknesses: string[];
  recommendations: Recommendation[];
  created_at: string;
  resume?: Resume;
  job_matches?: JobMatch[];
}

export interface JobDescription {
  id: number;
  title?: string;
  company?: string;
  content: string;
  created_at: string;
}

export interface JobMatch {
  id: number;
  user_id: number;
  resume_id: number;
  resume_analysis_id?: number;
  job_description_id: number;
  compatibility_score: number;
  matching_skills: string[];
  missing_skills: string[];
  partial_skills: string[];
  relevant_experiences: string[];
  adaptation_recommendations: string[];
  summary_reasons: string;
  matching_engine: string;
  created_at: string;
  resume?: Resume;
  job_description?: JobDescription;
  resume_analysis?: Analysis;
}

// ---- CV Improvement ----

export interface OnlinePresenceSuggestion {
  linkedin_missing: boolean;
  github_missing: boolean;
  tips: string[];
}

export interface SkillsSuggestion {
  suggested_additions: string[];
  tips: string[];
}

export interface SoftSkillsSuggestion {
  available_soft_skills: string[];
  currently_detected: string[];
  tips: string[];
}

export interface ExperienceSuggestion {
  tips: string[];
  example: string;
}

export interface LanguageSuggestion {
  levels: string[];
  tips: string[];
}

export interface ImprovementSuggestions {
  online_presence: OnlinePresenceSuggestion;
  skills: SkillsSuggestion;
  soft_skills: SoftSkillsSuggestion;
  experience: ExperienceSuggestion;
  education: { tips: string[] };
  languages: LanguageSuggestion;
}

export interface ImproveSuggestionsResponse {
  analysis_id: number;
  score: number;
  suggestions: ImprovementSuggestions;
  current_data: {
    personal_info: PersonalInfo;
    technical_skills: string[];
    soft_skills: string[];
    languages: string[];
    education: EducationItem[];
    experience: ExperienceItem[];
    certifications: string[];
    projects: ProjectItem[];
  };
  weaknesses: string[];
}

export interface UserAnswers {
  personal_info: {
    name?: string;
    email?: string;
    phone?: string;
    location?: string;
    linkedin?: string;
    github?: string;
    portfolio?: string;
    summary?: string;
  };
  technical_skills: string[];
  soft_skills: string[];
  languages: Array<{ language: string; level: string }>;
  education: Array<{
    degree?: string;
    institution?: string;
    start_year?: string;
    end_year?: string;
    description?: string;
  }>;
  experience: Array<{
    title?: string;
    company?: string;
    start_date?: string;
    end_date?: string;
    description?: string;
    highlights?: string[];
  }>;
  certifications: string[];
  projects: Array<{
    name: string;
    description?: string;
    technologies?: string[];
  }>;
}

// ---- CV Builder ----

export type CvTemplateId = 'classic' | 'modern' | 'minimal' | 'creative';

export type CvSectionKey =
  | 'personal'
  | 'profile'
  | 'education'
  | 'experience'
  | 'projects'
  | 'technical_skills'
  | 'soft_skills'
  | 'languages'
  | 'certifications';

export interface BuilderEducationItem {
  degree: string;
  institution: string;
  location: string;
  start_date: string;
  end_date: string;
  description: string;
}

export interface BuilderExperienceItem {
  title: string;
  company: string;
  location: string;
  start_date: string;
  end_date: string;
  description: string;
  results: string;
}

export interface BuilderProjectItem {
  name: string;
  role: string;
  technologies: string;
  goal: string;
  description: string;
  results: string;
  link: string;
}

export interface BuilderTechSkillItem {
  name: string;
  category: string;
  level: 'Débutant' | 'Intermédiaire' | 'Avancé';
}

export interface BuilderLanguageItem {
  language: string;
  level: string;
}

export interface BuilderCertificationItem {
  name: string;
  issuer: string;
  date: string;
  link: string;
}

export interface BuilderCvData {
  personal_info: {
    full_name: string;
    email: string;
    phone: string;
    location: string;
    photo: string;
    linkedin: string;
    github: string;
    portfolio: string;
  };
  profile_summary: string;
  education: BuilderEducationItem[];
  experience: BuilderExperienceItem[];
  projects: BuilderProjectItem[];
  technical_skills: BuilderTechSkillItem[];
  soft_skills: string[];
  languages: BuilderLanguageItem[];
  certifications: BuilderCertificationItem[];
  section_order: Exclude<CvSectionKey, 'personal'>[];
  hidden_sections: Exclude<CvSectionKey, 'personal'>[];
}

export interface CreatedCvRecord {
  id: number;
  user_id: number;
  title: string;
  template: CvTemplateId;
  status: 'draft' | 'generated';
  data: BuilderCvData;
  updated_at: string;
  created_at: string;
}

// ---- Dashboard ----

export interface DashboardMetrics {
  total_resumes: number;
  total_analyses: number;
  total_matches: number;
  latest_score: number | null;
  best_score: number;
  average_score: number;
  latest_match_score: number | null;
}

export interface DashboardStats {
  metrics: DashboardMetrics;
  recent_analyses: Analysis[];
  latest_match: JobMatch | null;
  score_history: Array<{
    id: number;
    date: string;
    full_date: string;
    score: number;
    filename: string;
  }>;
  top_skills: Record<string, number>;
  ai_health: {
    status: string;
    confit?: {
      model_name: string;
      active: boolean;
      reason: string;
      fallback_engine: string;
      production_ready_confit: boolean;
      note: string;
    };
  };
}
