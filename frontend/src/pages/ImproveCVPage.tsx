import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  Loader2,
  ChevronDown,
  ChevronUp,
  Plus,
  Trash2,
  Wand2,
  Check,
  Edit3,
  User,
  Code2,
  Heart,
  Briefcase,
  GraduationCap,
  Globe,
  Award,
  AlertCircle,
  FileText,
} from 'lucide-react';
import type {
  Analysis,
  ImproveSuggestionsResponse,
  UserAnswers,
} from '../types';
import { api } from '../services/api';

// ─── Helper components ──────────────────────────────────────────────────────

const Tip: React.FC<{ text: string }> = ({ text }) => (
  <div className="flex items-start space-x-2 text-xs text-brand-700 bg-brand-50 border border-brand-200/60 rounded-xl p-3 mt-2">
    <Sparkles className="w-3.5 h-3.5 mt-0.5 shrink-0 text-brand-500" />
    <span>{text}</span>
  </div>
);

const SectionHeader: React.FC<{
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  step: number;
  total: number;
  completed: boolean;
  open: boolean;
  onToggle: () => void;
}> = ({ icon, title, subtitle, step, total, completed, open, onToggle }) => (
  <button
    onClick={onToggle}
    className="w-full flex items-center justify-between p-5 text-left hover:bg-slate-50/80 transition-colors rounded-t-2xl"
  >
    <div className="flex items-center space-x-4">
      <div
        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
          completed
            ? 'bg-emerald-100 text-emerald-600'
            : 'bg-brand-100 text-brand-600'
        }`}
      >
        {completed ? <CheckCircle2 className="w-5 h-5" /> : icon}
      </div>
      <div>
        <div className="flex items-center space-x-2">
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Étape {step}/{total}
          </span>
          {completed && (
            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              Complété
            </span>
          )}
        </div>
        <h3 className="text-sm font-bold text-slate-900 mt-0.5">{title}</h3>
        <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
      </div>
    </div>
    <div className="text-slate-400 ml-4 shrink-0">
      {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
    </div>
  </button>
);

// ─── Main Page ───────────────────────────────────────────────────────────────

export const ImproveCVPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [data, setData] = useState<ImproveSuggestionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Which section is open
  const [openSection, setOpenSection] = useState<number>(0);

  // User answers state
  const [answers, setAnswers] = useState<UserAnswers>({
    personal_info: {},
    technical_skills: [],
    soft_skills: [],
    languages: [],
    education: [],
    experience: [],
    certifications: [],
    projects: [],
  });

  // Professionalize state: { [expIndex]: { loading, improved, accepted } }
  const [profState, setProfState] = useState<
    Record<number, { loading: boolean; improved?: string; accepted?: boolean }>
  >({});

  // Generation state
  const [generating, setGenerating] = useState(false);
  const [generatedCvText, setGeneratedCvText] = useState<string | null>(null);
  const [genError, setGenError] = useState<string | null>(null);

  // New skill / cert / language input refs
  const [newSkill, setNewSkill] = useState('');
  const [newCert, setNewCert] = useState('');
  const [newLang, setNewLang] = useState('');
  const [newLangLevel, setNewLangLevel] = useState('');

  // ── Load analysis + suggestions ──────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      try {
        const [res, sug] = await Promise.all([
          api.get<{ analysis: Analysis }>(`/analyses/${id}`),
          api.get<ImproveSuggestionsResponse>(`/analyses/${id}/improve/suggestions`),
        ]);

        // Pre-fill answers using recovered original CV details + analysis
        const a = res.analysis;
        const curPi = sug.current_data?.personal_info || a.personal_info || {};
        const rawLangMap: Record<string, { language: string; level: string }> =
          (sug.current_data as any)?.extras?.languages_with_levels || {};

        setAnswers({
          personal_info: { ...a.personal_info, ...curPi },
          technical_skills: [...(a.technical_skills || [])],
          soft_skills: [...(a.soft_skills || [])],
          languages: (a.languages || []).map((l) => {
            const found = rawLangMap[l.toLowerCase()];
            return {
              language: found?.language || l,
              level: found?.level || '',
            };
          }),
          education: (a.education || []).map((e) => ({ ...e })),
          experience: (a.experience || []).map((e) => ({ ...e })),
          certifications: [...(a.certifications || [])],
          projects: (a.projects || []).map((p) => ({ ...p })),
        });

        setData(sug);
      } catch (err: any) {
        setError(err.message || 'Impossible de charger les données.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  // ── Helpers ───────────────────────────────────────────────────────────────

  const updatePI = (key: keyof UserAnswers['personal_info'], val: string) => {
    setAnswers((prev) => ({
      ...prev,
      personal_info: { ...prev.personal_info, [key]: val },
    }));
  };

  const toggleSoftSkill = (skill: string) => {
    setAnswers((prev) => {
      const has = prev.soft_skills.includes(skill);
      return {
        ...prev,
        soft_skills: has
          ? prev.soft_skills.filter((s) => s !== skill)
          : [...prev.soft_skills, skill],
      };
    });
  };

  const addSkill = () => {
    const s = newSkill.trim();
    if (!s) return;
    setAnswers((prev) => ({
      ...prev,
      technical_skills: prev.technical_skills.includes(s)
        ? prev.technical_skills
        : [...prev.technical_skills, s],
    }));
    setNewSkill('');
  };

  const removeSkill = (s: string) =>
    setAnswers((prev) => ({
      ...prev,
      technical_skills: prev.technical_skills.filter((x) => x !== s),
    }));

  const addSuggestedSkill = (s: string) => {
    setAnswers((prev) => ({
      ...prev,
      technical_skills: prev.technical_skills.includes(s)
        ? prev.technical_skills
        : [...prev.technical_skills, s],
    }));
  };

  const addCert = () => {
    const c = newCert.trim();
    if (!c) return;
    setAnswers((prev) => ({
      ...prev,
      certifications: prev.certifications.includes(c)
        ? prev.certifications
        : [...prev.certifications, c],
    }));
    setNewCert('');
  };

  const removeCert = (c: string) =>
    setAnswers((prev) => ({
      ...prev,
      certifications: prev.certifications.filter((x) => x !== c),
    }));

  const addLanguage = () => {
    const l = newLang.trim();
    if (!l) return;
    setAnswers((prev) => ({
      ...prev,
      languages: [...prev.languages, { language: l, level: newLangLevel }],
    }));
    setNewLang('');
    setNewLangLevel('');
  };

  const removeLanguage = (idx: number) =>
    setAnswers((prev) => ({
      ...prev,
      languages: prev.languages.filter((_, i) => i !== idx),
    }));

  const updateExpField = (
    idx: number,
    key: keyof UserAnswers['experience'][0],
    val: string
  ) => {
    setAnswers((prev) => {
      const exps = [...prev.experience];
      exps[idx] = { ...exps[idx], [key]: val };
      return { ...prev, experience: exps };
    });
  };

  const addExperience = () =>
    setAnswers((prev) => ({
      ...prev,
      experience: [
        ...prev.experience,
        { title: '', company: '', start_date: '', end_date: '', description: '' },
      ],
    }));

  const removeExperience = (idx: number) =>
    setAnswers((prev) => ({
      ...prev,
      experience: prev.experience.filter((_, i) => i !== idx),
    }));

  const updateEduField = (
    idx: number,
    key: keyof UserAnswers['education'][0],
    val: string
  ) => {
    setAnswers((prev) => {
      const edus = [...prev.education];
      edus[idx] = { ...edus[idx], [key]: val };
      return { ...prev, education: edus };
    });
  };

  const addEducation = () =>
    setAnswers((prev) => ({
      ...prev,
      education: [
        ...prev.education,
        { degree: '', institution: '', start_year: '', end_year: '', description: '' },
      ],
    }));

  const removeEducation = (idx: number) =>
    setAnswers((prev) => ({
      ...prev,
      education: prev.education.filter((_, i) => i !== idx),
    }));

  // ── Professionalize experience ───────────────────────────────────────────
  const handleProfessionalize = useCallback(
    async (idx: number) => {
      const exp = answers.experience[idx];
      if (!exp?.description?.trim()) return;
      setProfState((prev) => ({ ...prev, [idx]: { loading: true } }));
      try {
        const res = await api.post<{ original: string; improved: string }>(
          `/analyses/${id}/improve/professionalize`,
          {
            raw_text: exp.description,
            role: exp.title || '',
            technologies: (exp as any).technologies || '',
          }
        );
        setProfState((prev) => ({
          ...prev,
          [idx]: { loading: false, improved: res.improved, accepted: false },
        }));
      } catch (e: any) {
        setProfState((prev) => ({ ...prev, [idx]: { loading: false } }));
        alert(e.message || 'Erreur lors de la reformulation.');
      }
    },
    [answers.experience, id]
  );

  const acceptSuggestion = (idx: number) => {
    const improved = profState[idx]?.improved;
    if (!improved) return;
    updateExpField(idx, 'description', improved);
    setProfState((prev) => ({ ...prev, [idx]: { ...prev[idx], accepted: true } }));
  };

  // ── Generate improved CV ─────────────────────────────────────────────────
  const handleGenerate = async () => {
    setGenerating(true);
    setGenError(null);
    try {
      const res = await api.post<{ cv_text: string; word_count: number }>(
        `/analyses/${id}/improve/generate`,
        { user_answers: answers }
      );
      setGeneratedCvText(res.cv_text);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setGenError(err.message || 'Erreur lors de la génération du CV.');
    } finally {
      setGenerating(false);
    }
  };

  // ── Export PDF ───────────────────────────────────────────────────────────
  const handleExportPdf = async () => {
    if (!generatedCvText) return;
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(`/api/analyses/${id}/improve/export`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/html',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ cv_text: generatedCvText, user_answers: answers }),
      });
      if (!response.ok) throw new Error('Erreur export');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const win = window.open(url, '_blank');
      if (!win) {
        const a = document.createElement('a');
        a.href = url;
        a.download = `cv-ameliore-${id}.html`;
        a.click();
      }
    } catch (e: any) {
      alert(e.message || "Erreur lors de l'export.");
    }
  };

  // ── Completion detection ─────────────────────────────────────────────────
  const sections = [
    { id: 0, completed: !!(answers.personal_info.name || answers.personal_info.email) },
    { id: 1, completed: answers.technical_skills.length > 0 },
    { id: 2, completed: answers.soft_skills.length > 0 },
    { id: 3, completed: answers.experience.some((e) => e.description || e.title) },
    { id: 4, completed: answers.education.some((e) => e.degree || e.institution) },
    { id: 5, completed: answers.languages.length > 0 },
  ];
  const completedCount = sections.filter((s) => s.completed).length;

  // ── Loading / Error states ────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="p-8 max-w-4xl mx-auto space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-24 rounded-2xl bg-slate-200/60 animate-pulse" />
        ))}
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 max-w-md mx-auto mt-12 bg-white rounded-2xl border border-rose-200 p-6 text-center">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
        <p className="text-sm text-rose-600 mb-4">{error || 'Données introuvables.'}</p>
        <button
          onClick={() => navigate(`/analysis/${id}`)}
          className="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-semibold"
        >
          Retour à l'analyse
        </button>
      </div>
    );
  }

  const { suggestions } = data;
  const levels = suggestions.languages.levels;

  // ── If CV is generated, show preview ────────────────────────────────────
  if (generatedCvText) {
    return (
      <div className="p-6 sm:p-8 max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setGeneratedCvText(null)}
              className="p-2 rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">CV Amélioré — Prévisualisation</h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Vérifiez votre CV avant de le télécharger en PDF
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setGeneratedCvText(null)}
              className="inline-flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Modifier</span>
            </button>
            <button
              onClick={handleExportPdf}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm"
            >
              <FileText className="w-4 h-4" />
              <span>Télécharger en PDF</span>
            </button>
          </div>
        </div>

        {/* Success Banner */}
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start space-x-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-emerald-800">CV amélioré généré avec succès !</p>
            <p className="text-xs text-emerald-700 mt-0.5">
              Cliquez sur « Télécharger en PDF » pour obtenir une version imprimable. Toutes les informations proviennent de vos réponses.
            </p>
          </div>
        </div>

        {/* CV Preview */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="bg-brand-600 px-6 py-3 flex items-center space-x-2">
            <FileText className="w-4 h-4 text-white/80" />
            <span className="text-xs font-semibold text-white/90">Aperçu du CV</span>
          </div>
          <pre className="p-6 sm:p-8 text-xs text-slate-800 font-mono leading-relaxed whitespace-pre-wrap overflow-x-auto">
            {generatedCvText}
          </pre>
        </div>

        {/* Compare link */}
        <div className="text-center">
          <Link
            to={`/analysis/${id}`}
            className="text-xs text-brand-600 hover:underline"
          >
            ← Consulter l'analyse originale pour comparer
          </Link>
        </div>
      </div>
    );
  }

  // ── Main form UI ─────────────────────────────────────────────────────────
  return (
    <div className="p-6 sm:p-8 max-w-4xl mx-auto space-y-6">
      {/* Page header */}
      <div className="flex items-center space-x-3">
        <Link
          to={`/analysis/${id}`}
          className="p-2 rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-brand-600" />
            <span>Améliorer mon CV avec l'IA</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Remplissez chaque section pour obtenir un CV professionnel personnalisé
          </p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-semibold text-slate-700">
            Progression — {completedCount}/{sections.length} sections complétées
          </span>
          <span className="text-xs font-bold text-brand-600">
            {Math.round((completedCount / sections.length) * 100)}%
          </span>
        </div>
        <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-brand-600 rounded-full transition-all duration-500"
            style={{ width: `${(completedCount / sections.length) * 100}%` }}
          />
        </div>
        <div className="flex justify-between mt-2">
          {sections.map((s, i) => (
            <div
              key={i}
              className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-colors ${
                s.completed
                  ? 'bg-brand-600 text-white'
                  : openSection === i
                  ? 'bg-brand-100 text-brand-700 border border-brand-300'
                  : 'bg-slate-100 text-slate-400'
              }`}
            >
              {s.completed ? '✓' : i + 1}
            </div>
          ))}
        </div>
      </div>

      {/* ── Section 1: Personal Info ────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <SectionHeader
          icon={<User className="w-5 h-5" />}
          title="Informations personnelles & présence en ligne"
          subtitle="Coordonnées, LinkedIn, GitHub, résumé de profil"
          step={1}
          total={6}
          completed={sections[0].completed}
          open={openSection === 0}
          onToggle={() => setOpenSection(openSection === 0 ? -1 : 0)}
        />
        {openSection === 0 && (
          <div className="border-t border-slate-100 p-5 space-y-4">
            {suggestions.online_presence.tips.map((t, i) => (
              <Tip key={i} text={t} />
            ))}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(
                [
                  { key: 'name', label: 'Nom complet', placeholder: 'Ahmed Gazzeh' },
                  { key: 'email', label: 'Email professionnel', placeholder: 'prenom.nom@email.com' },
                  { key: 'phone', label: 'Téléphone', placeholder: '+216 52 880 074' },
                  { key: 'location', label: 'Ville / Pays', placeholder: 'Sousse, Tunisie' },
                  { key: 'linkedin', label: 'Profil LinkedIn', placeholder: 'https://linkedin.com/in/...' },
                  { key: 'github', label: 'GitHub / Portfolio', placeholder: 'https://github.com/...' },
                ] as { key: keyof UserAnswers['personal_info']; label: string; placeholder: string }[]
              ).map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {label}
                    {(key === 'linkedin' || key === 'github') &&
                      suggestions.online_presence[`${key}_missing` as 'linkedin_missing' | 'github_missing'] && (
                        <span className="ml-2 text-amber-600 text-[10px] font-bold">⚠ Absent de votre CV</span>
                      )}
                  </label>
                  <input
                    type="text"
                    value={(answers.personal_info[key] as string) || ''}
                    onChange={(e) => updatePI(key, e.target.value)}
                    placeholder={placeholder}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-300 focus:border-brand-400"
                  />
                </div>
              ))}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Résumé / Objectif professionnel
              </label>
              <p className="text-[11px] text-slate-400 mb-1">
                En 2–3 phrases, décrivez votre profil et votre objectif professionnel.
              </p>
              <textarea
                value={answers.personal_info.summary || ''}
                onChange={(e) => updatePI('summary', e.target.value)}
                rows={3}
                placeholder="Étudiant en 2ème année Licence Informatique, passionné par le développement web, à la recherche d'un stage pour développer mes compétences techniques."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-300 focus:border-brand-400 resize-none"
              />
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => setOpenSection(1)}
                className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition-all"
              >
                <span>Section suivante</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Section 2: Technical Skills ─────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <SectionHeader
          icon={<Code2 className="w-5 h-5" />}
          title="Compétences techniques (Hard Skills)"
          subtitle="Langages, frameworks, outils et logiciels"
          step={2}
          total={6}
          completed={sections[1].completed}
          open={openSection === 1}
          onToggle={() => setOpenSection(openSection === 1 ? -1 : 1)}
        />
        {openSection === 1 && (
          <div className="border-t border-slate-100 p-5 space-y-4">
            {suggestions.skills.tips.map((t, i) => (
              <Tip key={i} text={t} />
            ))}

            {/* Current skills */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Vos compétences actuelles
              </label>
              <div className="flex flex-wrap gap-1.5">
                {answers.technical_skills.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200/50 text-xs font-medium"
                  >
                    <span>{s}</span>
                    <button onClick={() => removeSkill(s)} className="text-indigo-400 hover:text-rose-500">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Add skill */}
            <div className="flex space-x-2">
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addSkill()}
                placeholder="Ex : React, Docker, PostgreSQL..."
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-300"
              />
              <button
                onClick={addSkill}
                className="inline-flex items-center space-x-1 px-3 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ajouter</span>
              </button>
            </div>

            {/* AI suggestions */}
            {suggestions.skills.suggested_additions.length > 0 && (
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-2">
                <p className="text-xs font-bold text-slate-700 flex items-center space-x-1.5">
                  <Wand2 className="w-3.5 h-3.5 text-brand-600" />
                  <span>Compétences suggérées par l'IA (basées sur votre profil)</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {suggestions.skills.suggested_additions.map((s) => (
                    <button
                      key={s}
                      onClick={() => addSuggestedSkill(s)}
                      disabled={answers.technical_skills.includes(s)}
                      className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
                        answers.technical_skills.includes(s)
                          ? 'bg-indigo-50 text-indigo-400 border-indigo-200/50 cursor-default'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-brand-50 hover:text-brand-700 hover:border-brand-300'
                      }`}
                    >
                      {answers.technical_skills.includes(s) ? '✓ ' : '+ '}
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="flex justify-between">
              <button onClick={() => setOpenSection(0)} className="text-xs text-slate-400 hover:text-slate-700">← Précédent</button>
              <button onClick={() => setOpenSection(2)} className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold">
                <span>Section suivante</span><ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Section 3: Soft Skills ───────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <SectionHeader
          icon={<Heart className="w-5 h-5" />}
          title="Compétences comportementales (Soft Skills)"
          subtitle="Qualités personnelles et professionnelles"
          step={3}
          total={6}
          completed={sections[2].completed}
          open={openSection === 2}
          onToggle={() => setOpenSection(openSection === 2 ? -1 : 2)}
        />
        {openSection === 2 && (
          <div className="border-t border-slate-100 p-5 space-y-4">
            {suggestions.soft_skills.tips.map((t, i) => (
              <Tip key={i} text={t} />
            ))}
            <p className="text-xs text-slate-500">
              Cochez les soft skills qui vous correspondent. Vous pouvez en sélectionner plusieurs.
            </p>
            <div className="flex flex-wrap gap-2">
              {suggestions.soft_skills.available_soft_skills.map((skill) => {
                const selected = answers.soft_skills.includes(skill);
                return (
                  <button
                    key={skill}
                    onClick={() => toggleSoftSkill(skill)}
                    className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-all ${
                      selected
                        ? 'bg-brand-600 text-white border-brand-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-brand-300 hover:text-brand-700'
                    }`}
                  >
                    {selected && <Check className="w-3 h-3" />}
                    <span>{skill}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex justify-between">
              <button onClick={() => setOpenSection(1)} className="text-xs text-slate-400 hover:text-slate-700">← Précédent</button>
              <button onClick={() => setOpenSection(3)} className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold">
                <span>Section suivante</span><ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Section 4: Experience ────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <SectionHeader
          icon={<Briefcase className="w-5 h-5" />}
          title="Expériences professionnelles & projets"
          subtitle="Stages, emplois, projets académiques et personnels"
          step={4}
          total={6}
          completed={sections[3].completed}
          open={openSection === 3}
          onToggle={() => setOpenSection(openSection === 3 ? -1 : 3)}
        />
        {openSection === 3 && (
          <div className="border-t border-slate-100 p-5 space-y-5">
            {suggestions.experience.tips.map((t, i) => (
              <Tip key={i} text={t} />
            ))}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 text-xs text-slate-600">
              <span className="font-semibold text-slate-700">Exemple de formulation professionnelle : </span>
              {suggestions.experience.example}
            </div>

            {answers.experience.map((exp, idx) => (
              <div key={idx} className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">Expérience {idx + 1}</span>
                  <button
                    onClick={() => removeExperience(idx)}
                    className="text-xs text-rose-400 hover:text-rose-600 flex items-center space-x-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Supprimer</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Intitulé du poste</label>
                    <input
                      type="text"
                      value={exp.title || ''}
                      onChange={(e) => updateExpField(idx, 'title', e.target.value)}
                      placeholder="Ex : Développeur Web Stagiaire"
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Entreprise / Organisation</label>
                    <input
                      type="text"
                      value={exp.company || ''}
                      onChange={(e) => updateExpField(idx, 'company', e.target.value)}
                      placeholder="Ex : Axia Solution"
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Date début</label>
                    <input
                      type="text"
                      value={exp.start_date || ''}
                      onChange={(e) => updateExpField(idx, 'start_date', e.target.value)}
                      placeholder="Juin 2026"
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Date fin</label>
                    <input
                      type="text"
                      value={exp.end_date || ''}
                      onChange={(e) => updateExpField(idx, 'end_date', e.target.value)}
                      placeholder="Juillet 2026 ou En cours"
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-300"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Description de vos missions et réalisations
                  </label>
                  <textarea
                    value={exp.description || ''}
                    onChange={(e) => updateExpField(idx, 'description', e.target.value)}
                    rows={3}
                    placeholder="Décrivez ce que vous avez fait, les outils utilisés et les résultats obtenus..."
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-300 resize-none"
                  />
                </div>

                {/* AI rewrite button */}
                <div className="space-y-2">
                  <button
                    onClick={() => handleProfessionalize(idx)}
                    disabled={!exp.description?.trim() || profState[idx]?.loading}
                    className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 text-xs font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {profState[idx]?.loading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Wand2 className="w-3.5 h-3.5" />
                    )}
                    <span>✨ Reformuler avec l'IA</span>
                  </button>

                  {profState[idx]?.improved && !profState[idx]?.accepted && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2">
                      <p className="text-[11px] font-bold text-emerald-800">Reformulation suggérée :</p>
                      <p className="text-xs text-emerald-900 whitespace-pre-line leading-relaxed">
                        {profState[idx].improved}
                      </p>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => acceptSuggestion(idx)}
                          className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          <Check className="w-3 h-3" />
                          <span>Accepter</span>
                        </button>
                        <button
                          onClick={() =>
                            setProfState((prev) => ({ ...prev, [idx]: { loading: false } }))
                          }
                          className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50"
                        >
                          Garder ma version
                        </button>
                      </div>
                    </div>
                  )}

                  {profState[idx]?.accepted && (
                    <p className="text-xs text-emerald-600 font-semibold flex items-center space-x-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Reformulation acceptée</span>
                    </p>
                  )}
                </div>
              </div>
            ))}

            <button
              onClick={addExperience}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl border border-dashed border-slate-300 text-slate-600 hover:border-brand-400 hover:text-brand-700 text-xs font-semibold transition-all w-full justify-center"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Ajouter une expérience</span>
            </button>

            <div className="flex justify-between">
              <button onClick={() => setOpenSection(2)} className="text-xs text-slate-400 hover:text-slate-700">← Précédent</button>
              <button onClick={() => setOpenSection(4)} className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold">
                <span>Section suivante</span><ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Section 5: Education ─────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <SectionHeader
          icon={<GraduationCap className="w-5 h-5" />}
          title="Formation & Certifications"
          subtitle="Diplômes, établissements, formations en ligne"
          step={5}
          total={6}
          completed={sections[4].completed}
          open={openSection === 4}
          onToggle={() => setOpenSection(openSection === 4 ? -1 : 4)}
        />
        {openSection === 4 && (
          <div className="border-t border-slate-100 p-5 space-y-5">
            {suggestions.education.tips.map((t, i) => (
              <Tip key={i} text={t} />
            ))}

            {answers.education.map((edu, idx) => (
              <div key={idx} className="p-4 bg-slate-50 rounded-2xl border border-slate-200/60 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700">Formation {idx + 1}</span>
                  <button onClick={() => removeEducation(idx)} className="text-xs text-rose-400 hover:text-rose-600 flex items-center space-x-1">
                    <Trash2 className="w-3 h-3" /><span>Supprimer</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Diplôme / Titre</label>
                    <input
                      type="text"
                      value={edu.degree || ''}
                      onChange={(e) => updateEduField(idx, 'degree', e.target.value)}
                      placeholder="Licence Sciences Informatiques"
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Établissement</label>
                    <input
                      type="text"
                      value={edu.institution || ''}
                      onChange={(e) => updateEduField(idx, 'institution', e.target.value)}
                      placeholder="ISSATso, Sousse"
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Année début</label>
                    <input
                      type="text"
                      value={edu.start_year || ''}
                      onChange={(e) => updateEduField(idx, 'start_year', e.target.value)}
                      placeholder="2024"
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-300"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Année fin</label>
                    <input
                      type="text"
                      value={edu.end_year || ''}
                      onChange={(e) => updateEduField(idx, 'end_year', e.target.value)}
                      placeholder="2027"
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-300"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Description / Mention</label>
                  <input
                    type="text"
                    value={edu.description || ''}
                    onChange={(e) => updateEduField(idx, 'description', e.target.value)}
                    placeholder="Mention Bien, spécialisation IA..."
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-300"
                  />
                </div>
              </div>
            ))}

            <button
              onClick={addEducation}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl border border-dashed border-slate-300 text-slate-600 hover:border-brand-400 hover:text-brand-700 text-xs font-semibold transition-all w-full justify-center"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Ajouter une formation</span>
            </button>

            {/* Certifications */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2 flex items-center space-x-1.5">
                <Award className="w-3.5 h-3.5 text-amber-500" />
                <span>Certifications</span>
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {answers.certifications.map((c) => (
                  <span key={c} className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200/50 text-xs font-medium">
                    <span>{c}</span>
                    <button onClick={() => removeCert(c)} className="text-amber-400 hover:text-rose-500"><Trash2 className="w-3 h-3" /></button>
                  </span>
                ))}
              </div>
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={newCert}
                  onChange={(e) => setNewCert(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addCert()}
                  placeholder="Ex : CCNA, AWS Cloud Practitioner, DELF B2..."
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-300"
                />
                <button onClick={addCert} className="inline-flex items-center space-x-1 px-3 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold">
                  <Plus className="w-3.5 h-3.5" /><span>Ajouter</span>
                </button>
              </div>
            </div>

            <div className="flex justify-between">
              <button onClick={() => setOpenSection(3)} className="text-xs text-slate-400 hover:text-slate-700">← Précédent</button>
              <button onClick={() => setOpenSection(5)} className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold">
                <span>Section suivante</span><ChevronDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Section 6: Languages ─────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <SectionHeader
          icon={<Globe className="w-5 h-5" />}
          title="Langues"
          subtitle="Vos compétences linguistiques et niveaux"
          step={6}
          total={6}
          completed={sections[5].completed}
          open={openSection === 5}
          onToggle={() => setOpenSection(openSection === 5 ? -1 : 5)}
        />
        {openSection === 5 && (
          <div className="border-t border-slate-100 p-5 space-y-4">
            {suggestions.languages.tips.map((t, i) => (
              <Tip key={i} text={t} />
            ))}
            <div className="space-y-2">
              {answers.languages.map((l, idx) => (
                <div key={idx} className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={l.language}
                    onChange={(e) => {
                      const langs = [...answers.languages];
                      langs[idx] = { ...langs[idx], language: e.target.value };
                      setAnswers((prev) => ({ ...prev, languages: langs }));
                    }}
                    placeholder="Français"
                    className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-300"
                  />
                  <select
                    value={l.level}
                    onChange={(e) => {
                      const langs = [...answers.languages];
                      langs[idx] = { ...langs[idx], level: e.target.value };
                      setAnswers((prev) => ({ ...prev, languages: langs }));
                    }}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-300 bg-white"
                  >
                    <option value="">Niveau</option>
                    {levels.map((lv) => (
                      <option key={lv} value={lv}>{lv}</option>
                    ))}
                  </select>
                  <button onClick={() => removeLanguage(idx)} className="text-rose-400 hover:text-rose-600">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex space-x-2">
              <input
                type="text"
                value={newLang}
                onChange={(e) => setNewLang(e.target.value)}
                placeholder="Langue (ex: Anglais)"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-brand-300"
              />
              <select
                value={newLangLevel}
                onChange={(e) => setNewLangLevel(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-brand-300"
              >
                <option value="">Niveau</option>
                {levels.map((lv) => <option key={lv} value={lv}>{lv}</option>)}
              </select>
              <button onClick={addLanguage} className="inline-flex items-center space-x-1 px-3 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold">
                <Plus className="w-3.5 h-3.5" /><span>Ajouter</span>
              </button>
            </div>
            <div className="flex justify-start">
              <button onClick={() => setOpenSection(4)} className="text-xs text-slate-400 hover:text-slate-700">← Précédent</button>
            </div>
          </div>
        )}
      </div>

      {/* ── Generation CTA ───────────────────────────────────────────────── */}
      {genError && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
          <p className="text-xs text-rose-700">{genError}</p>
        </div>
      )}

      <div className="bg-gradient-to-br from-brand-600 to-indigo-700 rounded-3xl p-6 sm:p-8 text-white space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-extrabold">Prêt à générer votre CV amélioré ?</h2>
          <p className="text-sm text-brand-100/80">
            L'IA va assembler toutes vos réponses et créer un CV professionnel structuré.
            {completedCount < sections.length && (
              <span className="ml-1 font-semibold text-amber-200">
                ({sections.length - completedCount} section(s) non complétée(s) — ce n'est pas obligatoire)
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center justify-center space-x-2 px-6 py-3 rounded-xl bg-white text-brand-700 font-bold text-sm hover:bg-brand-50 shadow-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Génération en cours...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>✨ Générer mon CV amélioré</span>
              </>
            )}
          </button>
          <p className="text-xs text-brand-200">
            Aucune information n'est inventée. Seules vos réponses sont utilisées.
          </p>
        </div>
      </div>
    </div>
  );
};
