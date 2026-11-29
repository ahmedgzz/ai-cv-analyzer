import React, { useEffect, useState, useRef } from 'react';
import {
  Sparkles,
  FilePlus2,
  User,
  FileText,
  GraduationCap,
  Briefcase,
  FolderGit2,
  Code2,
  Heart,
  Globe,
  Award,
  Plus,
  Trash2,
  Wand2,
  Check,
  Edit3,
  RotateCcw,
  Save,
  Download,
  Eye,
  ArrowUp,
  ArrowDown,
  EyeOff,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Palette,
} from 'lucide-react';
import type {
  BuilderCvData,
  CreatedCvRecord,
  CvSectionKey,
  CvTemplateId,
} from '../types';
import { api } from '../services/api';
import { CvPreviewPane } from '../components/CvPreviewPane';

const DEFAULT_ORDER: Exclude<CvSectionKey, 'personal'>[] = [
  'profile',
  'education',
  'experience',
  'projects',
  'technical_skills',
  'soft_skills',
  'languages',
  'certifications',
];

const EMPTY_DATA = (): BuilderCvData => ({
  personal_info: {
    full_name: '',
    email: '',
    phone: '',
    location: '',
    photo: '',
    linkedin: '',
    github: '',
    portfolio: '',
  },
  profile_summary: '',
  education: [{ degree: '', institution: '', location: '', start_date: '', end_date: '', description: '' }],
  experience: [],
  projects: [{ name: '', role: '', technologies: '', goal: '', description: '', results: '', link: '' }],
  technical_skills: [],
  soft_skills: [],
  languages: [{ language: '', level: 'Intermédiaire (B1)' }],
  certifications: [],
  section_order: [...DEFAULT_ORDER],
  hidden_sections: [],
});

const s = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);

/**
 * Merge saved DB data with safe defaults so no field is ever null/undefined.
 * Guards against Laravel ConvertEmptyStringsToNull turning "" into null inside JSON arrays.
 */
const normalizeDraftData = (raw: Partial<BuilderCvData>): BuilderCvData => {
  const empty = EMPTY_DATA();
  const pi = (raw.personal_info ?? {}) as Partial<BuilderCvData['personal_info']>;
  return {
    personal_info: {
      full_name:  s(pi.full_name),
      email:      s(pi.email),
      phone:      s(pi.phone),
      location:   s(pi.location),
      photo:      s(pi.photo),
      linkedin:   s(pi.linkedin),
      github:     s(pi.github),
      portfolio:  s(pi.portfolio),
    },
    profile_summary: s(raw.profile_summary),
    education: Array.isArray(raw.education)
      ? raw.education.map((e) => ({
          degree:      s(e?.degree),
          institution: s(e?.institution),
          location:    s(e?.location),
          start_date:  s(e?.start_date),
          end_date:    s(e?.end_date),
          description: s(e?.description),
        }))
      : empty.education,
    experience: Array.isArray(raw.experience)
      ? raw.experience.map((e) => ({
          title:       s(e?.title),
          company:     s(e?.company),
          location:    s(e?.location),
          start_date:  s(e?.start_date),
          end_date:    s(e?.end_date),
          description: s(e?.description),
          results:     s(e?.results),
        }))
      : [],
    projects: Array.isArray(raw.projects)
      ? raw.projects.map((p) => ({
          name:         s(p?.name),
          role:         s(p?.role),
          technologies: s(p?.technologies),
          goal:         s(p?.goal),
          description:  s(p?.description),
          results:      s(p?.results),
          link:         s(p?.link),
        }))
      : empty.projects,
    technical_skills: Array.isArray(raw.technical_skills)
      ? raw.technical_skills.map((sk) => ({
          name:     s(sk?.name),
          category: s(sk?.category, SKILL_CATEGORIES[0]),
          level:    (sk?.level || 'Intermédiaire') as BuilderCvData['technical_skills'][number]['level'],
        }))
      : [],
    soft_skills: Array.isArray(raw.soft_skills)
      ? raw.soft_skills.map((sk) => s(sk)).filter(Boolean)
      : [],
    languages: Array.isArray(raw.languages)
      ? raw.languages.map((l) => ({
          language: s(l?.language),
          level:    s(l?.level, 'Intermédiaire (B1)'),
        }))
      : empty.languages,
    certifications: Array.isArray(raw.certifications)
      ? raw.certifications.map((c) => ({
          name:   s(c?.name),
          issuer: s(c?.issuer),
          date:   s(c?.date),
          link:   s(c?.link),
        }))
      : [],
    section_order: Array.isArray(raw.section_order) && raw.section_order.length > 0
      ? raw.section_order
      : [...DEFAULT_ORDER],
    hidden_sections: Array.isArray(raw.hidden_sections) ? raw.hidden_sections : [],
  };
};

const TEMPLATES: Array<{ id: CvTemplateId; name: string; desc: string; accent: string }> = [
  { id: 'classic', name: 'Classique & Professionnel', desc: 'Titres bleu foncé, sobre et structuré', accent: 'border-blue-900 bg-blue-50/40' },
  { id: 'modern', name: 'Moderne', desc: 'En-tête structuré, badges violet/indigo', accent: 'border-brand-600 bg-brand-50/40' },
  { id: 'minimal', name: 'Minimaliste', desc: 'Épuré, typographie nette et aérée', accent: 'border-slate-700 bg-slate-50' },
  { id: 'creative', name: 'Créatif', desc: 'Bannière dégradée et cartes arrondies', accent: 'border-violet-600 bg-violet-50/50' },
];

const SKILL_CATEGORIES = [
  'Langages de programmation',
  'Développement web',
  'Bases de données',
  'Frameworks',
  'Outils informatiques',
  'Réseaux et systèmes',
  'Autres compétences techniques',
];

const SOFT_SKILLS_LIST = [
  'Travail en équipe',
  'Communication',
  'Résolution de problèmes',
  'Adaptabilité',
  'Gestion du temps',
  'Autonomie',
  "Esprit d'analyse",
  'Rigueur',
  'Créativité',
];

const LANG_LEVELS = [
  'Débutant (A1)',
  'Élémentaire (A2)',
  'Intermédiaire (B1)',
  'Intermédiaire avancé (B2)',
  'Avancé (C1)',
  'Maîtrise (C2)',
  'Langue maternelle',
];

const SECTION_META: Record<CvSectionKey, { label: string; icon: React.ReactNode }> = {
  personal: { label: '1. Informations personnelles', icon: <User className="w-4 h-4" /> },
  profile: { label: '2. Profil professionnel', icon: <FileText className="w-4 h-4" /> },
  education: { label: '3. Formation académique', icon: <GraduationCap className="w-4 h-4" /> },
  experience: { label: '4. Expériences professionnelles', icon: <Briefcase className="w-4 h-4" /> },
  projects: { label: '5. Projets personnels & univ.', icon: <FolderGit2 className="w-4 h-4" /> },
  technical_skills: { label: '6. Compétences techniques', icon: <Code2 className="w-4 h-4" /> },
  soft_skills: { label: '7. Compétences comportementales', icon: <Heart className="w-4 h-4" /> },
  languages: { label: '8. Langues', icon: <Globe className="w-4 h-4" /> },
  certifications: { label: '9. Certifications & formations', icon: <Award className="w-4 h-4" /> },
};

interface AiBoxState {
  loading: boolean;
  improved?: string;
  tips?: string[];
  editing?: boolean;
  draftEdit?: string;
}

export const CreateCvPage: React.FC = () => {
  const [template, setTemplate] = useState<CvTemplateId>('modern');
  const [data, setData] = useState<BuilderCvData>(EMPTY_DATA);
  const [activeSection, setActiveSection] = useState<CvSectionKey>('personal');
  const [mobileView, setMobileView] = useState<'form' | 'preview'>('form');

  // Saved drafts & persistence
  const [draftId, setDraftId] = useState<number | null>(null);
  const [drafts, setDrafts] = useState<CreatedCvRecord[]>([]);
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasInteracted = useRef(false);

  // Complementary profile Q&A
  const [profQa, setProfQa] = useState({ field: '', skills: '', role: '', qualities: '' });

  // AI assistance states keyed by e.g. "profile", "exp-0", "proj-0", "edu-0"
  const [aiBoxes, setAiBoxes] = useState<Record<string, AiBoxState>>({});

  // Skill inputs & AI suggested skills
  const [newSkill, setNewSkill] = useState({ name: '', category: SKILL_CATEGORIES[0], level: 'Intermédiaire' as const });
  const [suggestedSkills, setSuggestedSkills] = useState<string[]>([]);

  // Final generation state
  const [finalMode, setFinalMode] = useState(false);
  const [checking, setChecking] = useState(false);
  const [checkResult, setCheckResult] = useState<{
    ready: boolean;
    missing_required: string[];
    missing_recommended: string[];
  } | null>(null);
  const [exporting, setExporting] = useState(false);

  // Load user's saved drafts on mount
  useEffect(() => {
    api.get<{ cvs: CreatedCvRecord[] }>('/cv-builder')
      .then((res) => setDrafts(res.cvs || []))
      .catch(() => {});
  }, []);

  // Auto-save debounced whenever user edits data/template
  useEffect(() => {
    if (!hasInteracted.current) return;
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      saveDraft('draft', true);
    }, 1800);
    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, [data, template]);

  const markDirty = () => {
    hasInteracted.current = true;
  };

  const saveDraft = async (status: 'draft' | 'generated' = 'draft', silent = false) => {
    if (!silent) setSaving(true);
    try {
      const title = data.personal_info.full_name.trim() || 'Mon Nouveau CV';
      if (draftId) {
        const res = await api.put<{ cv: CreatedCvRecord }>(`/cv-builder/${draftId}`, {
          title,
          template,
          status,
          data,
        });
        setDrafts((prev) => prev.map((d) => (d.id === res.cv.id ? res.cv : d)));
      } else {
        const res = await api.post<{ cv: CreatedCvRecord }>('/cv-builder', {
          title,
          template,
          status,
          data,
        });
        setDraftId(res.cv.id);
        setDrafts((prev) => [res.cv, ...prev]);
      }
      setLastSavedAt(new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }));
    } catch {
      // keep silent during auto-save
    } finally {
      if (!silent) setSaving(false);
    }
  };

  const loadDraft = (rec: CreatedCvRecord) => {
    hasInteracted.current = false;
    setDraftId(rec.id);
    setTemplate(rec.template ?? 'modern');
    setData(normalizeDraftData(rec.data ?? {}));
    setFinalMode(false);
    setCheckResult(null);
    setAiBoxes({});
    setActiveSection('personal');
  };

  const handleRestart = () => {
    hasInteracted.current = false;
    setDraftId(null);
    setData(EMPTY_DATA());
    setAiBoxes({});
    setCheckResult(null);
    setFinalMode(false);
    setActiveSection('personal');
  };

  // ── AI Assistance Calls ────────────────────────────────────────────────────
  const runAiAssist = async (
    key: string,
    section: string,
    rawText: string,
    context: Record<string, string> = {}
  ) => {
    setAiBoxes((prev) => ({ ...prev, [key]: { loading: true } }));
    try {
      // Send empty string when user hasn't typed yet — backend accepts nullable
      const res = await api.post<{ improved: string; tips: string[] }>('/cv-builder/ai/assist', {
        section,
        raw_text: rawText.trim(),   // empty string is fine, backend now accepts nullable
        context,
      });
      setAiBoxes((prev) => ({
        ...prev,
        [key]: { loading: false, improved: res.improved, tips: res.tips, draftEdit: res.improved },
      }));
    } catch (e: any) {
      setAiBoxes((prev) => ({ ...prev, [key]: { loading: false } }));
      alert(e.message || "Erreur lors de l'appel à l'assistant IA.");
    }
  };

  const handleGenerateProfile = async () => {
    setAiBoxes((prev) => ({ ...prev, profile: { loading: true } }));
    try {
      const res = await api.post<{ improved: string; tips: string[] }>('/cv-builder/ai/profile', {
        field_of_study: profQa.field,
        key_skills: profQa.skills,
        target_role: profQa.role,
        qualities: profQa.qualities,
        existing_text: data.profile_summary,
      });
      setAiBoxes((prev) => ({
        ...prev,
        profile: { loading: false, improved: res.improved, tips: res.tips, draftEdit: res.improved },
      }));
    } catch (e: any) {
      setAiBoxes((prev) => ({ ...prev, profile: { loading: false } }));
      alert(e.message || 'Erreur lors de la génération du profil.');
    }
  };

  const refreshSkillSuggestions = async (nextData: BuilderCvData) => {
    try {
      const res = await api.post<{ suggested_skills: string[] }>('/cv-builder/ai/check', {
        cv_data: nextData,
      });
      setSuggestedSkills(res.suggested_skills || []);
    } catch {
      // non-blocking
    }
  };

  // ── Final Generation & PDF Export ──────────────────────────────────────────
  const handleGenerateFinal = async () => {
    setChecking(true);
    try {
      const res = await api.post<{
        ready: boolean;
        missing_required: string[];
        missing_recommended: string[];
      }>('/cv-builder/ai/check', { cv_data: data });
      setCheckResult(res);
      await saveDraft('generated', false);
      setFinalMode(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e: any) {
      alert(e.message || 'Erreur lors de la vérification du CV.');
    } finally {
      setChecking(false);
    }
  };

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch('/api/cv-builder/export', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/html',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ template, data }),
      });
      if (!response.ok) throw new Error("Impossible de générer le PDF.");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const win = window.open(url, '_blank');
      if (!win) {
        const a = document.createElement('a');
        a.href = url;
        a.download = 'mon-cv-professionnel.html';
        a.click();
      }
    } catch (e: any) {
      alert(e.message || "Erreur lors de l'export PDF.");
    } finally {
      setExporting(false);
    }
  };

  // ── Section order & visibility helpers ─────────────────────────────────────
  const moveSection = (key: Exclude<CvSectionKey, 'personal'>, dir: -1 | 1) => {
    markDirty();
    setData((prev) => {
      const arr = [...prev.section_order];
      const idx = arr.indexOf(key);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= arr.length) return prev;
      [arr[idx], arr[target]] = [arr[target], arr[idx]];
      return { ...prev, section_order: arr };
    });
  };

  const toggleHideSection = (key: Exclude<CvSectionKey, 'personal'>) => {
    markDirty();
    setData((prev) => {
      const hidden = prev.hidden_sections.includes(key)
        ? prev.hidden_sections.filter((k) => k !== key)
        : [...prev.hidden_sections, key];
      return { ...prev, hidden_sections: hidden };
    });
  };

  // ── Progress calculation ───────────────────────────────────────────────────
  const completionMap: Record<CvSectionKey, boolean> = {
    personal: !!(s(data.personal_info?.full_name).trim() && s(data.personal_info?.email).trim()),
    profile: !!s(data.profile_summary).trim(),
    education: (data.education || []).some((e) => s(e?.degree).trim() || s(e?.institution).trim()),
    experience: (data.experience || []).some((e) => s(e?.title).trim() || s(e?.description).trim()),
    projects: (data.projects || []).some((p) => s(p?.name).trim() || s(p?.description).trim()),
    technical_skills: (data.technical_skills || []).length > 0,
    soft_skills: (data.soft_skills || []).length > 0,
    languages: (data.languages || []).some((l) => s(l?.language).trim()),
    certifications: (data.certifications || []).some((c) => s(c?.name).trim()),
  };
  const completedCount = Object.values(completionMap).filter(Boolean).length;
  const progressPercent = Math.round((completedCount / 9) * 100);

  // Reusable AI suggestion box
  const renderAiBox = (boxKey: string, onAccept: (text: string) => void) => {
    const box = aiBoxes[boxKey];
    if (!box) return null;
    if (box.loading) {
      return (
        <div className="mt-3 p-3 bg-brand-50 border border-brand-200 rounded-xl flex items-center space-x-2 text-xs text-brand-700">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>L'assistant IA analyse et améliore votre texte...</span>
        </div>
      );
    }
    // Show tips even when improved text is empty (e.g. user clicked with blank field)
    const hasTips = box.tips && box.tips.length > 0;
    const hasImproved = !!box.improved;
    if (!hasImproved && !hasTips) return null;
    return (
      <div className="mt-3 p-4 bg-brand-50/70 border border-brand-200 rounded-2xl space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-brand-800 flex items-center space-x-1.5">
            <Sparkles className="w-3.5 h-3.5 text-brand-600" />
            <span>{hasImproved ? 'Suggestion de l\'assistant IA' : 'Conseils de l\'assistant IA'}</span>
          </span>
        </div>

        {/* Show improved text only when available */}
        {hasImproved && (
          box.editing ? (
            <textarea
              rows={3}
              value={box.draftEdit ?? box.improved}
              onChange={(e) =>
                setAiBoxes((prev) => ({
                  ...prev,
                  [boxKey]: { ...prev[boxKey], draftEdit: e.target.value },
                }))
              }
              className="w-full px-3 py-2 rounded-xl border border-brand-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-brand-400"
            />
          ) : (
            <p className="text-xs text-slate-800 bg-white p-3 rounded-xl border border-brand-100 leading-relaxed">
              {box.improved}
            </p>
          )
        )}

        {/* Tips always shown */}
        {hasTips && (
          <ul className="text-[11px] text-brand-700 space-y-1 pl-1">
            {box.tips!.map((t, i) => (
              <li key={i} className="flex items-start space-x-1">
                <span className="text-brand-500 mt-0.5">💡</span>
                <span>{t}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap gap-2 pt-1">
          {hasImproved && (
            <>
              <button
                type="button"
                onClick={() => {
                  onAccept(box.editing ? (box.draftEdit ?? box.improved!) : box.improved!);
                  setAiBoxes((prev) => ({ ...prev, [boxKey]: { loading: false } }));
                }}
                className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Accepter la suggestion</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setAiBoxes((prev) => ({
                    ...prev,
                    [boxKey]: { ...prev[boxKey], editing: !prev[boxKey].editing },
                  }))
                }
                className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-white border border-brand-200 text-brand-700 hover:bg-brand-50 text-xs font-semibold"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{box.editing ? 'Aperçu' : 'Modifier la suggestion'}</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setAiBoxes((prev) => ({ ...prev, [boxKey]: { loading: false } }))}
            className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold"
          >
            {hasImproved ? 'Garder ma réponse originale' : 'Fermer'}
          </button>
        </div>
      </div>
    );
  };

  // ── Final Generated Screen ─────────────────────────────────────────────────
  if (finalMode) {
    return (
      <div className="p-6 sm:p-8 max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 flex items-center space-x-2">
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              <span>Votre CV professionnel est prêt !</span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Modèle actif : <strong className="text-brand-700">{TEMPLATES.find((t) => t.id === template)?.name}</strong>
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={handleExportPdf}
              disabled={exporting}
              className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm"
            >
              {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span>Télécharger en PDF</span>
            </button>
            <button
              onClick={() => setFinalMode(false)}
              className="inline-flex items-center space-x-2 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold"
            >
              <Edit3 className="w-4 h-4" />
              <span>Modifier mon CV</span>
            </button>
            <button
              onClick={handleRestart}
              className="inline-flex items-center space-x-2 px-3.5 py-2.5 rounded-xl bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Recommencer la création</span>
            </button>
          </div>
        </div>

        {/* Missing important fields alert */}
        {checkResult && (checkResult.missing_required.length > 0 || checkResult.missing_recommended.length > 0) && (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl space-y-1.5">
            <p className="text-xs font-bold text-amber-800 flex items-center space-x-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Points détectés par l'IA à compléter si possible :</span>
            </p>
            {checkResult.missing_required.length > 0 && (
              <p className="text-xs text-rose-700">
                <strong>Champs essentiels manquants :</strong> {checkResult.missing_required.join(', ')}
              </p>
            )}
            {checkResult.missing_recommended.length > 0 && (
              <p className="text-xs text-amber-800">
                <strong>Recommandés :</strong> {checkResult.missing_recommended.join(', ')}
              </p>
            )}
          </div>
        )}

        {/* Quick template switcher */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold text-slate-700 flex items-center space-x-1.5">
            <Palette className="w-4 h-4 text-brand-600" />
            <span>Changer le modèle :</span>
          </span>
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                markDirty();
                setTemplate(t.id);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                template === t.id
                  ? 'bg-brand-600 text-white border-brand-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-brand-300'
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>

        <CvPreviewPane template={template} data={data} />
      </div>
    );
  }

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
      {/* Page Title & Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2.5">
            <FilePlus2 className="w-7 h-7 text-brand-600" />
            <span>Créez votre CV professionnel avec l'IA</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1 max-w-2xl">
            Répondez à quelques questions et laissez notre assistant IA vous aider à créer un CV professionnel, clair et adapté à votre profil.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {lastSavedAt && (
            <span className="text-[11px] text-emerald-600 font-medium bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              Enregistré à {lastSavedAt}
            </span>
          )}
          <button
            onClick={() => saveDraft('draft', false)}
            disabled={saving}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>Sauvegarder brouillon</span>
          </button>
          <button
            onClick={handleRestart}
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-rose-600 hover:border-rose-200 text-xs font-semibold"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Nouveau</span>
          </button>
        </div>
      </div>

      {/* Saved drafts selector */}
      {drafts.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-600 mr-1">Brouillons sauvegardés :</span>
          {drafts.map((d) => (
            <button
              key={d.id}
              onClick={() => loadDraft(d)}
              className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
                draftId === d.id
                  ? 'bg-brand-50 border-brand-300 text-brand-700 font-semibold'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {d.title} ({d.template})
            </button>
          ))}
        </div>
      )}

      {/* Template Selector */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
            <Palette className="w-4 h-4 text-brand-600" />
            <span>Choisissez un modèle de CV (modifiable à tout moment)</span>
          </h2>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                markDirty();
                setTemplate(t.id);
              }}
              className={`text-left p-3.5 rounded-2xl border-2 transition-all ${
                template === t.id
                  ? 'border-brand-600 bg-brand-50/50 shadow-sm'
                  : 'border-slate-200 hover:border-brand-300 bg-white'
              }`}
            >
              <div className={`h-10 rounded-lg border mb-2.5 flex items-center px-2.5 ${t.accent}`}>
                <div className="space-y-1 w-full">
                  <div className="h-1.5 w-1/2 bg-current opacity-30 rounded" />
                  <div className="h-1 w-3/4 bg-current opacity-20 rounded" />
                </div>
              </div>
              <p className="text-xs font-bold text-slate-900">{t.name}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">{t.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-700">
            Progression globale : {completedCount}/9 sections renseignées
          </span>
          <span className="font-bold text-brand-600">{progressPercent}%</span>
        </div>
        <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-brand-600 to-violet-500 rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Mobile Tab Switcher */}
      <div className="flex lg:hidden bg-white rounded-xl border border-slate-200 p-1">
        <button
          onClick={() => setMobileView('form')}
          className={`flex-1 py-2 rounded-lg text-xs font-bold ${
            mobileView === 'form' ? 'bg-brand-600 text-white' : 'text-slate-600'
          }`}
        >
          Formulaire
        </button>
        <button
          onClick={() => setMobileView('preview')}
          className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center space-x-1 ${
            mobileView === 'preview' ? 'bg-brand-600 text-white' : 'text-slate-600'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Aperçu du CV</span>
        </button>
      </div>

      {/* Split Workspace: Form (Left) + Live Preview (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Form */}
        <div className={`lg:col-span-7 space-y-5 ${mobileView === 'preview' ? 'hidden lg:block' : ''}`}>
          {/* Section Navigation Pills + Order/Visibility */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-3 flex flex-wrap gap-1.5">
            <button
              onClick={() => setActiveSection('personal')}
              className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                activeSection === 'personal'
                  ? 'bg-brand-600 text-white'
                  : completionMap.personal
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {SECTION_META.personal.icon}
              <span>{SECTION_META.personal.label}</span>
            </button>

            {data.section_order.map((secKey) => {
              const hidden = data.hidden_sections.includes(secKey);
              return (
                <button
                  key={secKey}
                  onClick={() => setActiveSection(secKey)}
                  className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    activeSection === secKey
                      ? 'bg-brand-600 text-white'
                      : hidden
                      ? 'bg-slate-100 text-slate-400 line-through'
                      : completionMap[secKey]
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {SECTION_META[secKey].icon}
                  <span>{SECTION_META[secKey].label}</span>
                </button>
              );
            })}
          </div>

          {/* Active Section Card */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-5">
            {/* Section order & hide controls for non-personal sections */}
            {activeSection !== 'personal' && (
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                  {SECTION_META[activeSection].icon}
                  <span>{SECTION_META[activeSection].label}</span>
                </span>
                <div className="flex items-center space-x-1.5">
                  <button
                    type="button"
                    title="Monter la section"
                    onClick={() => moveSection(activeSection, -1)}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Descendre la section"
                    onClick={() => moveSection(activeSection, 1)}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleHideSection(activeSection)}
                    className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>{data.hidden_sections.includes(activeSection) ? 'Afficher' : 'Masquer'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* ── SECTION 1: PERSONAL INFO ───────────────────────────────── */}
            {activeSection === 'personal' && (
              <div className="space-y-4">
                <h2 className="text-base font-bold text-slate-900">1. Informations personnelles</h2>
                <div className="p-3.5 bg-brand-50/70 border border-brand-200/70 rounded-2xl text-xs text-brand-800 space-y-1">
                  <p className="font-bold">💡 Conseil de l'assistant IA</p>
                  <p>
                    <strong>Indispensables :</strong> Nom complet, e-mail professionnel et numéro de téléphone.
                    <br />
                    <strong>Facultatifs mais valorisants :</strong> Ville/pays, photo sobre, LinkedIn, GitHub (très apprécié en informatique) et portfolio.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {(
                    [
                      { k: 'full_name', l: 'Nom et prénom *', p: 'Ex : Ahmed Gazzeh' },
                      { k: 'email', l: 'Adresse e-mail *', p: 'Ex : ahmed.gazzeh@email.com' },
                      { k: 'phone', l: 'Numéro de téléphone', p: 'Ex : +216 52 880 074' },
                      { k: 'location', l: 'Ville et pays', p: 'Ex : Sousse, Tunisie' },
                      { k: 'linkedin', l: 'LinkedIn', p: 'https://linkedin.com/in/...' },
                      { k: 'github', l: 'GitHub', p: 'https://github.com/...' },
                      { k: 'portfolio', l: 'Portfolio / Site personnel', p: 'https://monportfolio.dev' },
                    ] as const
                  ).map(({ k, l, p }) => (
                    <div key={k}>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">{l}</label>
                      <input
                        type="text"
                        value={data.personal_info[k]}
                        onChange={(e) => {
                          markDirty();
                          setData((prev) => ({
                            ...prev,
                            personal_info: { ...prev.personal_info, [k]: e.target.value },
                          }));
                        }}
                        placeholder={p}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-300"
                      />
                    </div>
                  ))}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Photo de profil (facultative)</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          markDirty();
                          setData((prev) => ({
                            ...prev,
                            personal_info: { ...prev.personal_info, photo: String(reader.result || '') },
                          }));
                        };
                        reader.readAsDataURL(file);
                      }}
                      className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-brand-50 file:text-brand-700 file:font-semibold"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ── SECTION 2: PROFILE SUMMARY ─────────────────────────────── */}
            {activeSection === 'profile' && (
              <div className="space-y-4">
                <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs space-y-1.5">
                  <p className="font-bold text-slate-800">
                    Question : « Comment te présenterais-tu à un recruteur en quelques phrases ? »
                  </p>
                  <p className="text-slate-600">
                    Cette partie est un petit paragraphe qui présente ton profil, tes compétences, tes objectifs et ce que tu peux apporter à une entreprise.
                  </p>
                  <p className="text-brand-700 italic">
                    Exemple : « Étudiant en informatique passionné par le développement web et les nouvelles technologies. Je possède des connaissances en Python, Java et SQL. Motivé, sérieux et capable de travailler en équipe, je souhaite développer mes compétences à travers une première expérience professionnelle. »
                  </p>
                </div>

                <div className="p-4 bg-brand-50/50 border border-brand-200/70 rounded-2xl space-y-3">
                  <p className="text-xs font-bold text-brand-800">Questions complémentaires pour générer votre profil :</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={profQa.field}
                      onChange={(e) => setProfQa({ ...profQa, field: e.target.value })}
                      placeholder="Domaine d'études ou de travail (ex: Licence Informatique)"
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={profQa.skills}
                      onChange={(e) => setProfQa({ ...profQa, skills: e.target.value })}
                      placeholder="Principales compétences (ex: Python, React, SQL)"
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={profQa.role}
                      onChange={(e) => setProfQa({ ...profQa, role: e.target.value })}
                      placeholder="Poste recherché (ex: Stagiaire développeur web)"
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={profQa.qualities}
                      onChange={(e) => setProfQa({ ...profQa, qualities: e.target.value })}
                      placeholder="Qualités principales (ex: rigoureux, esprit d'équipe)"
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleGenerateProfile}
                      className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Générer mon profil avec l'IA</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => runAiAssist('profile', 'profile', data.profile_summary)}
                      className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white border border-brand-200 text-brand-700 hover:bg-brand-50 text-xs font-semibold"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Aidez-moi avec l'IA</span>
                    </button>
                  </div>
                </div>

                <textarea
                  rows={4}
                  value={data.profile_summary}
                  onChange={(e) => {
                    markDirty();
                    setData((prev) => ({ ...prev, profile_summary: e.target.value }));
                  }}
                  placeholder="Rédigez votre présentation ici ou utilisez le générateur IA ci-dessus..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-300"
                />

                {renderAiBox('profile', (text) => {
                  markDirty();
                  setData((prev) => ({ ...prev, profile_summary: text }));
                })}
              </div>
            )}

            {/* ── SECTION 3: EDUCATION ───────────────────────────────────── */}
            {activeSection === 'education' && (
              <div className="space-y-4">
                <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs space-y-1">
                  <p className="font-bold text-slate-800">Questions d'aide :</p>
                  <p className="text-slate-600">
                    • Quel diplôme prépares-tu actuellement ? • Dans quel établissement ? • Quelles sont tes spécialisations ou mentions ?
                  </p>
                  <p className="text-brand-700 italic">
                    Exemple : Licence en Sciences Informatiques — ISSATso, Sousse (2024 – En cours)
                  </p>
                </div>

                {data.education.map((edu, idx) => (
                  <div key={idx} className="p-4 bg-slate-50/80 border border-slate-200/70 rounded-2xl space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-slate-700">Formation {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => {
                          markDirty();
                          setData((p) => ({ ...p, education: p.education.filter((_, i) => i !== idx) }));
                        }}
                        className="text-xs text-rose-500 hover:text-rose-700 flex items-center space-x-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /><span>Supprimer</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={edu.degree}
                        onChange={(e) => {
                          markDirty();
                          const list = [...data.education];
                          list[idx] = { ...list[idx], degree: e.target.value };
                          setData((p) => ({ ...p, education: list }));
                        }}
                        placeholder="Nom du diplôme (ex: Licence Informatique)"
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                      />
                      <input
                        type="text"
                        value={edu.institution}
                        onChange={(e) => {
                          markDirty();
                          const list = [...data.education];
                          list[idx] = { ...list[idx], institution: e.target.value };
                          setData((p) => ({ ...p, education: list }));
                        }}
                        placeholder="Établissement (ex: ISSATso)"
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                      />
                      <input
                        type="text"
                        value={edu.location}
                        onChange={(e) => {
                          markDirty();
                          const list = [...data.education];
                          list[idx] = { ...list[idx], location: e.target.value };
                          setData((p) => ({ ...p, education: list }));
                        }}
                        placeholder="Ville et pays (ex: Sousse, Tunisie)"
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={edu.start_date}
                          onChange={(e) => {
                            markDirty();
                            const list = [...data.education];
                            list[idx] = { ...list[idx], start_date: e.target.value };
                            setData((p) => ({ ...p, education: list }));
                          }}
                          placeholder="Début (ex: 2024)"
                          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                        <input
                          type="text"
                          value={edu.end_date}
                          onChange={(e) => {
                            markDirty();
                            const list = [...data.education];
                            list[idx] = { ...list[idx], end_date: e.target.value };
                            setData((p) => ({ ...p, education: list }));
                          }}
                          placeholder="Fin ou En cours"
                          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                      </div>
                    </div>
                    <textarea
                      rows={2}
                      value={edu.description}
                      onChange={(e) => {
                        markDirty();
                        const list = [...data.education];
                        list[idx] = { ...list[idx], description: e.target.value };
                        setData((p) => ({ ...p, education: list }));
                      }}
                      placeholder="Description facultative (spécialisation, mention, matières clés)..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => runAiAssist(`edu-${idx}`, 'education', edu.description)}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-brand-50 text-brand-700 border border-brand-200 text-xs font-semibold"
                    >
                      <Wand2 className="w-3.5 h-3.5" /><span>Aidez-moi avec l'IA</span>
                    </button>
                    {renderAiBox(`edu-${idx}`, (text) => {
                      markDirty();
                      const list = [...data.education];
                      list[idx] = { ...list[idx], description: text };
                      setData((p) => ({ ...p, education: list }));
                    })}
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    markDirty();
                    setData((p) => ({
                      ...p,
                      education: [...p.education, { degree: '', institution: '', location: '', start_date: '', end_date: '', description: '' }],
                    }));
                  }}
                  className="w-full py-2.5 rounded-xl border border-dashed border-slate-300 text-xs font-semibold text-slate-600 hover:border-brand-400 hover:text-brand-700 flex items-center justify-center space-x-1.5"
                >
                  <Plus className="w-4 h-4" /><span>Ajouter une formation</span>
                </button>
              </div>
            )}

            {/* ── SECTION 4: EXPERIENCE ──────────────────────────────────── */}
            {activeSection === 'experience' && (
              <div className="space-y-4">
                <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs space-y-1.5">
                  <p className="font-bold text-slate-800">
                    Questions guides : Quelles étaient tes responsabilités ? Quelles tâches réalisais-tu ? Quels outils utilisais-tu ? Quels résultats as-tu obtenus ?
                  </p>
                  <p className="text-brand-700 italic">
                    Exemple : « J'ai travaillé dans une entreprise et j'ai aidé à gérer les clients. » → « Participation à la gestion de la relation client, au suivi des demandes et à l'amélioration de la satisfaction des clients. »
                  </p>
                  <p className="text-slate-500">
                    Pas encore d'expérience professionnelle ? C'est tout à fait normal : passez directement à la section <strong>Projets personnels & universitaires</strong> pour valoriser votre parcours !
                  </p>
                </div>

                {data.experience.map((exp, idx) => (
                  <div key={idx} className="p-4 bg-slate-50/80 border border-slate-200/70 rounded-2xl space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-slate-700">Expérience {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => {
                          markDirty();
                          setData((p) => ({ ...p, experience: p.experience.filter((_, i) => i !== idx) }));
                        }}
                        className="text-xs text-rose-500 hover:text-rose-700 flex items-center space-x-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /><span>Supprimer</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={exp.title}
                        onChange={(e) => {
                          markDirty();
                          const list = [...data.experience];
                          list[idx] = { ...list[idx], title: e.target.value };
                          setData((p) => ({ ...p, experience: list }));
                        }}
                        placeholder="Poste occupé (ex: Stagiaire Développeur Web)"
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                      />
                      <input
                        type="text"
                        value={exp.company}
                        onChange={(e) => {
                          markDirty();
                          const list = [...data.experience];
                          list[idx] = { ...list[idx], company: e.target.value };
                          setData((p) => ({ ...p, experience: list }));
                        }}
                        placeholder="Nom de l'entreprise"
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                      />
                      <input
                        type="text"
                        value={exp.location}
                        onChange={(e) => {
                          markDirty();
                          const list = [...data.experience];
                          list[idx] = { ...list[idx], location: e.target.value };
                          setData((p) => ({ ...p, experience: list }));
                        }}
                        placeholder="Lieu (ex: Tunis)"
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={exp.start_date}
                          onChange={(e) => {
                            markDirty();
                            const list = [...data.experience];
                            list[idx] = { ...list[idx], start_date: e.target.value };
                            setData((p) => ({ ...p, experience: list }));
                          }}
                          placeholder="Début"
                          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                        <input
                          type="text"
                          value={exp.end_date}
                          onChange={(e) => {
                            markDirty();
                            const list = [...data.experience];
                            list[idx] = { ...list[idx], end_date: e.target.value };
                            setData((p) => ({ ...p, experience: list }));
                          }}
                          placeholder="Fin"
                          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                      </div>
                    </div>
                    <textarea
                      rows={3}
                      value={exp.description}
                      onChange={(e) => {
                        markDirty();
                        const list = [...data.experience];
                        list[idx] = { ...list[idx], description: e.target.value };
                        setData((p) => ({ ...p, experience: list }));
                      }}
                      placeholder="Décrivez simplement vos missions (ex: J'ai travaillé dans une entreprise et j'ai aidé à gérer les clients)..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={exp.results}
                      onChange={(e) => {
                        markDirty();
                        const list = [...data.experience];
                        list[idx] = { ...list[idx], results: e.target.value };
                        setData((p) => ({ ...p, experience: list }));
                      }}
                      placeholder="Résultats obtenus (facultatif)"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        runAiAssist(`exp-${idx}`, 'experience', exp.description, {
                          role: exp.title,
                          results: exp.results,
                        })
                      }
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-brand-50 text-brand-700 border border-brand-200 text-xs font-semibold"
                    >
                      <Wand2 className="w-3.5 h-3.5" /><span>Aidez-moi avec l'IA</span>
                    </button>
                    {renderAiBox(`exp-${idx}`, (text) => {
                      markDirty();
                      const list = [...data.experience];
                      list[idx] = { ...list[idx], description: text };
                      setData((p) => ({ ...p, experience: list }));
                    })}
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    markDirty();
                    setData((p) => ({
                      ...p,
                      experience: [...p.experience, { title: '', company: '', location: '', start_date: '', end_date: '', description: '', results: '' }],
                    }));
                  }}
                  className="w-full py-2.5 rounded-xl border border-dashed border-slate-300 text-xs font-semibold text-slate-600 hover:border-brand-400 hover:text-brand-700 flex items-center justify-center space-x-1.5"
                >
                  <Plus className="w-4 h-4" /><span>Ajouter une expérience</span>
                </button>
              </div>
            )}

            {/* ── SECTION 5: PROJECTS ────────────────────────────────────── */}
            {activeSection === 'projects' && (
              <div className="space-y-4">
                <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs space-y-1.5">
                  <p className="font-bold text-slate-800">
                    Questions IA : Quel problème ton projet résout-il ? Qu'as-tu développé ? Avec quelles technologies ?
                  </p>
                  <p className="text-brand-700 italic">
                    Exemple : « J'ai créé un programme Python pour gérer les étudiants. » → « Conception et développement d'une application Python de gestion des étudiants permettant d'organiser et de gérer efficacement les informations étudiantes. »
                  </p>
                </div>

                {data.projects.map((proj, idx) => (
                  <div key={idx} className="p-4 bg-slate-50/80 border border-slate-200/70 rounded-2xl space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-slate-700">Projet {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => {
                          markDirty();
                          setData((p) => ({ ...p, projects: p.projects.filter((_, i) => i !== idx) }));
                        }}
                        className="text-xs text-rose-500 hover:text-rose-700 flex items-center space-x-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /><span>Supprimer</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={proj.name}
                        onChange={(e) => {
                          markDirty();
                          const list = [...data.projects];
                          list[idx] = { ...list[idx], name: e.target.value };
                          setData((p) => ({ ...p, projects: list }));
                        }}
                        placeholder="Nom du projet"
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                      />
                      <input
                        type="text"
                        value={proj.role}
                        onChange={(e) => {
                          markDirty();
                          const list = [...data.projects];
                          list[idx] = { ...list[idx], role: e.target.value };
                          setData((p) => ({ ...p, projects: list }));
                        }}
                        placeholder="Votre rôle (ex: Développeur Full-Stack)"
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                      />
                      <input
                        type="text"
                        value={proj.technologies}
                        onChange={(e) => {
                          markDirty();
                          const list = [...data.projects];
                          list[idx] = { ...list[idx], technologies: e.target.value };
                          setData((p) => ({ ...p, projects: list }));
                        }}
                        placeholder="Technologies utilisées (ex: PHP, MySQL, React)"
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                      />
                      <input
                        type="text"
                        value={proj.link}
                        onChange={(e) => {
                          markDirty();
                          const list = [...data.projects];
                          list[idx] = { ...list[idx], link: e.target.value };
                          setData((p) => ({ ...p, projects: list }));
                        }}
                        placeholder="Lien GitHub (facultatif)"
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                      />
                    </div>
                    <input
                      type="text"
                      value={proj.goal}
                      onChange={(e) => {
                        markDirty();
                        const list = [...data.projects];
                        list[idx] = { ...list[idx], goal: e.target.value };
                        setData((p) => ({ ...p, projects: list }));
                      }}
                      placeholder="Objectif du projet (ex: centraliser les notes et absences)"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                    <textarea
                      rows={3}
                      value={proj.description}
                      onChange={(e) => {
                        markDirty();
                        const list = [...data.projects];
                        list[idx] = { ...list[idx], description: e.target.value };
                        setData((p) => ({ ...p, projects: list }));
                      }}
                      placeholder="Décrivez simplement ce que vous avez fait (ex: J'ai créé un programme Python pour gérer les étudiants)..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={proj.results}
                      onChange={(e) => {
                        markDirty();
                        const list = [...data.projects];
                        list[idx] = { ...list[idx], results: e.target.value };
                        setData((p) => ({ ...p, projects: list }));
                      }}
                      placeholder="Résultats obtenus (facultatif)"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        runAiAssist(`proj-${idx}`, 'project', proj.description, {
                          role: proj.role,
                          technologies: proj.technologies,
                          goal: proj.goal,
                          results: proj.results,
                        })
                      }
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-brand-50 text-brand-700 border border-brand-200 text-xs font-semibold"
                    >
                      <Wand2 className="w-3.5 h-3.5" /><span>Aidez-moi avec l'IA</span>
                    </button>
                    {renderAiBox(`proj-${idx}`, (text) => {
                      markDirty();
                      const list = [...data.projects];
                      list[idx] = { ...list[idx], description: text };
                      setData((p) => ({ ...p, projects: list }));
                    })}
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    markDirty();
                    setData((p) => ({
                      ...p,
                      projects: [...p.projects, { name: '', role: '', technologies: '', goal: '', description: '', results: '', link: '' }],
                    }));
                  }}
                  className="w-full py-2.5 rounded-xl border border-dashed border-slate-300 text-xs font-semibold text-slate-600 hover:border-brand-400 hover:text-brand-700 flex items-center justify-center space-x-1.5"
                >
                  <Plus className="w-4 h-4" /><span>Ajouter un projet</span>
                </button>
              </div>
            )}

            {/* ── SECTION 6: TECHNICAL SKILLS ────────────────────────────── */}
            {activeSection === 'technical_skills' && (
              <div className="space-y-4">
                <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs space-y-1">
                  <p className="font-bold text-slate-800">
                    Questions : Quels langages connais-tu ? Quels frameworks et logiciels maîtrises-tu ?
                  </p>
                  <p className="text-slate-600">
                    Ajoutez uniquement les compétences que vous maîtrisez réellement, avec votre niveau exact.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={newSkill.name}
                    onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
                    placeholder="Compétence (ex: Python, React...)"
                    className="sm:col-span-4 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <select
                    value={newSkill.category}
                    onChange={(e) => setNewSkill({ ...newSkill, category: e.target.value })}
                    className="sm:col-span-4 px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                  >
                    {SKILL_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <select
                    value={newSkill.level}
                    onChange={(e) => setNewSkill({ ...newSkill, level: e.target.value as any })}
                    className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                  >
                    <option value="Débutant">Débutant</option>
                    <option value="Intermédiaire">Intermédiaire</option>
                    <option value="Avancé">Avancé</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const n = newSkill.name.trim();
                      if (!n) return;
                      markDirty();
                      const next = {
                        ...data,
                        technical_skills: [...data.technical_skills, { ...newSkill, name: n }],
                      };
                      setData(next);
                      setNewSkill({ ...newSkill, name: '' });
                      refreshSkillSuggestions(next);
                    }}
                    className="sm:col-span-2 px-3 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold flex items-center justify-center space-x-1"
                  >
                    <Plus className="w-3.5 h-3.5" /><span>Ajouter</span>
                  </button>
                </div>

                {data.technical_skills.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {data.technical_skills.map((s, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-800 border border-indigo-200/70 text-xs font-medium"
                      >
                        <span>{s.name} · <strong>{s.level}</strong></span>
                        <button
                          type="button"
                          onClick={() => {
                            markDirty();
                            setData((p) => ({
                              ...p,
                              technical_skills: p.technical_skills.filter((_, i) => i !== idx),
                            }));
                          }}
                          className="text-indigo-400 hover:text-rose-500"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => refreshSkillSuggestions(data)}
                    className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-brand-50 text-brand-700 border border-brand-200 text-xs font-semibold"
                  >
                    <Wand2 className="w-3.5 h-3.5" /><span>Aidez-moi avec l'IA (suggérer selon mon profil)</span>
                  </button>
                  {suggestedSkills.length > 0 && (
                    <div className="mt-3 p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                      <p className="text-[11px] font-bold text-slate-700">
                        Compétences complémentaires à envisager (cliquez uniquement si vous les maîtrisez) :
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {suggestedSkills.map((sk) => (
                          <button
                            key={sk}
                            type="button"
                            onClick={() => {
                              if (data.technical_skills.some((x) => x.name.toLowerCase() === sk.toLowerCase())) return;
                              markDirty();
                              setData((p) => ({
                                ...p,
                                technical_skills: [
                                  ...p.technical_skills,
                                  { name: sk, category: 'Autres compétences techniques', level: 'Intermédiaire' },
                                ],
                              }));
                            }}
                            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-brand-400 hover:text-brand-700 text-xs font-medium"
                          >
                            + {sk}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── SECTION 7: SOFT SKILLS ─────────────────────────────────── */}
            {activeSection === 'soft_skills' && (
              <div className="space-y-4">
                <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs space-y-1">
                  <p className="font-bold text-slate-800">
                    Questions : Quelles sont tes principales qualités ? Sais-tu travailler en équipe ? Comment gères-tu les problèmes et les délais ?
                  </p>
                  <p className="text-slate-600">Sélectionnez uniquement les qualités qui vous correspondent vraiment.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {SOFT_SKILLS_LIST.map((skill) => {
                    const active = data.soft_skills.includes(skill);
                    return (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => {
                          markDirty();
                          setData((p) => ({
                            ...p,
                            soft_skills: active
                              ? p.soft_skills.filter((s) => s !== skill)
                              : [...p.soft_skills, skill],
                          }));
                        }}
                        className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                          active
                            ? 'bg-brand-600 text-white border-brand-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-brand-300'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5" />}
                        <span>{skill}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ── SECTION 8: LANGUAGES ───────────────────────────────────── */}
            {activeSection === 'languages' && (
              <div className="space-y-4">
                <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs">
                  <p className="font-bold text-slate-800">Indiquez les langues que vous parlez et votre niveau (A1 à C2 ou langue maternelle).</p>
                </div>
                <div className="space-y-2.5">
                  {data.languages.map((lang, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={lang.language}
                        onChange={(e) => {
                          markDirty();
                          const list = [...data.languages];
                          list[idx] = { ...list[idx], language: e.target.value };
                          setData((p) => ({ ...p, languages: list }));
                        }}
                        placeholder="Ex : Français, Anglais, Arabe"
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                      <select
                        value={lang.level}
                        onChange={(e) => {
                          markDirty();
                          const list = [...data.languages];
                          list[idx] = { ...list[idx], level: e.target.value };
                          setData((p) => ({ ...p, languages: list }));
                        }}
                        className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                      >
                        {LANG_LEVELS.map((lv) => <option key={lv} value={lv}>{lv}</option>)}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          markDirty();
                          setData((p) => ({ ...p, languages: p.languages.filter((_, i) => i !== idx) }));
                        }}
                        className="p-2 text-rose-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    markDirty();
                    setData((p) => ({
                      ...p,
                      languages: [...p.languages, { language: '', level: 'Intermédiaire (B1)' }],
                    }));
                  }}
                  className="w-full py-2.5 rounded-xl border border-dashed border-slate-300 text-xs font-semibold text-slate-600 hover:border-brand-400 hover:text-brand-700 flex items-center justify-center space-x-1.5"
                >
                  <Plus className="w-4 h-4" /><span>Ajouter une langue</span>
                </button>
              </div>
            )}

            {/* ── SECTION 9: CERTIFICATIONS ──────────────────────────────── */}
            {activeSection === 'certifications' && (
              <div className="space-y-4">
                <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl text-xs">
                  <p className="font-bold text-slate-800">
                    Questions : As-tu suivi des formations en ligne (Coursera, Udemy, etc.), obtenu des certifications ou participé à des ateliers ?
                  </p>
                </div>
                {data.certifications.map((cert, idx) => (
                  <div key={idx} className="p-4 bg-slate-50/80 border border-slate-200/70 rounded-2xl space-y-2.5">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-slate-700">Certification {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => {
                          markDirty();
                          setData((p) => ({ ...p, certifications: p.certifications.filter((_, i) => i !== idx) }));
                        }}
                        className="text-xs text-rose-500 hover:text-rose-700 flex items-center space-x-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /><span>Supprimer</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={cert.name}
                        onChange={(e) => {
                          markDirty();
                          const list = [...data.certifications];
                          list[idx] = { ...list[idx], name: e.target.value };
                          setData((p) => ({ ...p, certifications: list }));
                        }}
                        placeholder="Nom de la certification"
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                      />
                      <input
                        type="text"
                        value={cert.issuer}
                        onChange={(e) => {
                          markDirty();
                          const list = [...data.certifications];
                          list[idx] = { ...list[idx], issuer: e.target.value };
                          setData((p) => ({ ...p, certifications: list }));
                        }}
                        placeholder="Organisme (ex: Cisco, Google, Coursera)"
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                      />
                      <input
                        type="text"
                        value={cert.date}
                        onChange={(e) => {
                          markDirty();
                          const list = [...data.certifications];
                          list[idx] = { ...list[idx], date: e.target.value };
                          setData((p) => ({ ...p, certifications: list }));
                        }}
                        placeholder="Date d'obtention (ex: 2026)"
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                      />
                      <input
                        type="text"
                        value={cert.link}
                        onChange={(e) => {
                          markDirty();
                          const list = [...data.certifications];
                          list[idx] = { ...list[idx], link: e.target.value };
                          setData((p) => ({ ...p, certifications: list }));
                        }}
                        placeholder="Lien / justificatif facultatif"
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                      />
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    markDirty();
                    setData((p) => ({
                      ...p,
                      certifications: [...p.certifications, { name: '', issuer: '', date: '', link: '' }],
                    }));
                  }}
                  className="w-full py-2.5 rounded-xl border border-dashed border-slate-300 text-xs font-semibold text-slate-600 hover:border-brand-400 hover:text-brand-700 flex items-center justify-center space-x-1.5"
                >
                  <Plus className="w-4 h-4" /><span>Ajouter une certification</span>
                </button>
              </div>
            )}
          </div>

          {/* Final Generate CTA */}
          <div className="bg-gradient-to-br from-brand-600 to-indigo-700 rounded-3xl p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-extrabold">Prêt à finaliser votre nouveau CV ?</h3>
              <p className="text-xs text-brand-100 mt-0.5">
                L'IA vérifie les champs importants, applique le modèle choisi et prépare le PDF.
              </p>
            </div>
            <button
              type="button"
              onClick={handleGenerateFinal}
              disabled={checking}
              className="inline-flex items-center justify-center space-x-2 px-5 py-3 rounded-xl bg-white text-brand-700 hover:bg-brand-50 font-bold text-xs shadow-sm shrink-0"
            >
              {checking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>✨ Générer mon CV professionnel</span>
            </button>
          </div>
        </div>

        {/* Right: Live CV Preview */}
        <div className={`lg:col-span-5 lg:sticky lg:top-6 space-y-3 ${mobileView === 'form' ? 'hidden lg:block' : ''}`}>
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-slate-700 flex items-center space-x-1.5">
              <Eye className="w-4 h-4 text-brand-600" />
              <span>Prévisualisation en temps réel</span>
            </span>
            <span className="text-[11px] font-semibold text-brand-600">
              {TEMPLATES.find((t) => t.id === template)?.name}
            </span>
          </div>
          <CvPreviewPane template={template} data={data} />
        </div>
      </div>
    </div>
  );
};
