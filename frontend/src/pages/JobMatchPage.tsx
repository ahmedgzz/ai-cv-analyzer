import React, { useEffect, useState } from 'react';
import {
  Scale,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Briefcase,
  Loader2,
  Lightbulb,
  Info,
} from 'lucide-react';
import type { Resume, JobMatch } from '../types';
import { api } from '../services/api';
import { ScoreGauge } from '../components/ScoreGauge';

export const JobMatchPage: React.FC = () => {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<number | ''>('');
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [isMatching, setIsMatching] = useState(false);
  const [matchResult, setMatchResult] = useState<JobMatch | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchResumes = async () => {
      try {
        const res = await api.get<{ resumes: Resume[] }>('/resumes');
        setResumes(res.resumes);
        if (res.resumes.length > 0) {
          setSelectedResumeId(res.resumes[0].id);
        }
      } catch (err: any) {
        setError(err.message || 'Impossible de récupérer vos CVs.');
      }
    };
    fetchResumes();
  }, []);

  const handleRunMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResumeId) {
      setError('Veuillez sélectionner un CV à comparer.');
      return;
    }
    if (!jobDescription.trim() || jobDescription.trim().length < 20) {
      setError('Veuillez fournir une description de poste d\'au moins 20 caractères.');
      return;
    }

    setError(null);
    setIsMatching(true);
    setMatchResult(null);

    try {
      const res = await api.post<{ match: JobMatch }>('/matches', {
        resume_id: Number(selectedResumeId),
        job_description: jobDescription,
        job_title: jobTitle || undefined,
        company: company || undefined,
      });
      setMatchResult(res.match);
    } catch (err: any) {
      setError(err.message || 'Erreur lors du calcul de la compatibilité.');
    } finally {
      setIsMatching(false);
    }
  };

  const handleFillSampleJob = () => {
    setJobTitle('Lead Développeur Full-Stack (React / Node / Cloud)');
    setCompany('InnovTech Solutions');
    setJobDescription(`Nous recherchons un Lead Développeur Full-Stack pour piloter notre nouvelle plateforme Cloud.

Responsabilités :
- Développer des interfaces réactives et modernes en React et TypeScript
- Concevoir des APIs robustes avec Node.js et PostgreSQL
- Déployer sur infrastructure Cloud AWS et conteneuriser avec Docker et Kubernetes
- Mener les rituels agiles et mentorer les développeurs juniors

Compétences exigées :
React, TypeScript, Node.js, PostgreSQL, Docker, AWS, Kubernetes, Git, CI/CD, Agile.
Soft skills : Leadership, Esprit d'équipe, Rigueur.`);
    setError(null);
  };

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Comparer avec une offre d'emploi
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Évaluez la compatibilité sémantique entre votre CV et une fiche de poste pour identifier les mots-clés manquants.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start space-x-3 text-sm text-rose-700">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Input Form Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
        <form onSubmit={handleRunMatch} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Select CV */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                1. Sélectionner le CV à évaluer
              </label>
              {resumes.length > 0 ? (
                <select
                  value={selectedResumeId}
                  onChange={(e) => setSelectedResumeId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 bg-white"
                >
                  {resumes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.original_filename} (Score CV : {r.analysis?.score ?? '—'}/100)
                    </option>
                  ))}
                </select>
              ) : (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
                  Aucun CV disponible.{' '}
                  <a href="/upload" className="font-semibold underline">
                    Importez-en un d'abord
                  </a>.
                </div>
              )}
            </div>

            {/* Optional Title */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                2. Intitulé du poste (facultatif)
              </label>
              <input
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="ex: Développeur Full-Stack Senior"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500"
              />
            </div>

            {/* Optional Company */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                3. Entreprise (facultatif)
              </label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="ex: InnovTech Solutions"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>

          {/* Job Description Textarea */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-semibold text-slate-700">
                4. Description complète de l'offre d'emploi
              </label>
              <button
                type="button"
                onClick={handleFillSampleJob}
                className="text-xs font-semibold text-brand-600 hover:text-brand-700 underline underline-offset-2"
              >
                Coller un exemple d'offre type
              </button>
            </div>
            <textarea
              rows={6}
              required
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Collez ici le texte intégral de l'annonce : responsabilités, compétences requises, stack technique..."
              className="w-full px-4 py-3 rounded-2xl border border-slate-300 text-sm focus:ring-2 focus:ring-brand-500 placeholder:text-slate-400"
            />
          </div>

          {/* Submit */}
          <div className="flex items-center justify-end">
            <button
              type="submit"
              disabled={isMatching || resumes.length === 0}
              className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-sm shadow-brand-500/20 transition-all disabled:opacity-50"
            >
              {isMatching ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Calcul du matching sémantique en cours...</span>
                </>
              ) : (
                <>
                  <Scale className="w-4 h-4" />
                  <span>Comparer mon profil</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Results Section */}
      {matchResult && (
        <div className="space-y-8 animate-in fade-in duration-300">
          
          {/* Top Result Banner */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-4 flex justify-center">
              <ScoreGauge
                score={matchResult.compatibility_score}
                size={160}
                label="Score de Compatibilité"
              />
            </div>

            <div className="md:col-span-8 space-y-3">
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold uppercase tracking-wider text-brand-600">
                  Diagnostic de Correspondance
                </span>
                <span className="text-xs text-slate-400">•</span>
                <span className="text-xs text-slate-500 font-medium">
                  {matchResult.job_description?.title || 'Offre d\'emploi'}
                </span>
              </div>

              <h3 className="text-lg font-bold text-slate-900 leading-snug">
                {matchResult.summary_reasons}
              </h3>

              <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-500 flex items-start space-x-2">
                <Info className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <strong>Transparence méthodologique :</strong> Ce score est calculé par similarité sémantique (TF-IDF vectoriel et réseau de compétences), pondéré par les exigences réelles formulées dans l'offre. Il n'engage pas une décision d'embauche humaine.
                </p>
              </div>
            </div>
          </div>

          {/* Skills Breakdown Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Matching Skills */}
            <div className="bg-emerald-50/50 border border-emerald-200 rounded-3xl p-6 space-y-3">
              <div className="flex items-center justify-between text-emerald-800">
                <h4 className="text-xs font-bold uppercase tracking-wider flex items-center space-x-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Compétences Validées ({matchResult.matching_skills?.length || 0})</span>
                </h4>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {matchResult.matching_skills?.length ? (
                  matchResult.matching_skills.map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-1 rounded-lg bg-emerald-100/80 text-emerald-900 text-xs font-medium"
                    >
                      {s}
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-emerald-700">Aucune compétence commune trouvée.</p>
                )}
              </div>
            </div>

            {/* Missing Skills */}
            <div className="bg-rose-50/50 border border-rose-200 rounded-3xl p-6 space-y-3">
              <div className="flex items-center justify-between text-rose-800">
                <h4 className="text-xs font-bold uppercase tracking-wider flex items-center space-x-1.5">
                  <XCircle className="w-4 h-4 text-rose-600" />
                  <span>Compétences Manquantes ({matchResult.missing_skills?.length || 0})</span>
                </h4>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {matchResult.missing_skills?.length ? (
                  matchResult.missing_skills.map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-900 text-xs font-medium"
                    >
                      {s}
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-rose-700">Aucune compétence clé manquante !</p>
                )}
              </div>
            </div>

            {/* Partial Skills */}
            <div className="bg-amber-50/50 border border-amber-200 rounded-3xl p-6 space-y-3">
              <div className="flex items-center justify-between text-amber-800">
                <h4 className="text-xs font-bold uppercase tracking-wider flex items-center space-x-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span>Exigences Partielles ({matchResult.partial_skills?.length || 0})</span>
                </h4>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {matchResult.partial_skills?.length ? (
                  matchResult.partial_skills.map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 text-xs font-medium"
                    >
                      {s}
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-amber-700">Pas d'ambiguïté détectée.</p>
                )}
              </div>
            </div>

          </div>

          {/* Adaptation Recommendations & Relevant Experiences */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Recommendations to tailor CV */}
            <div className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center space-x-2">
                <Lightbulb className="w-5 h-5 text-brand-600" />
                <h4 className="text-base font-bold text-slate-900">
                  Comment Adapter votre CV pour cette Offre
                </h4>
              </div>

              <ul className="space-y-3 pt-1">
                {matchResult.adaptation_recommendations?.map((rec, idx) => (
                  <li key={idx} className="p-3.5 bg-slate-50 border border-slate-200/60 rounded-xl text-xs text-slate-700 flex items-start space-x-2.5">
                    <span className="w-5 h-5 rounded-full bg-brand-100 text-brand-700 font-bold flex items-center justify-center shrink-0 text-[10px]">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{rec}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Relevant Experiences Pinpointed */}
            <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center space-x-2">
                <Briefcase className="w-5 h-5 text-indigo-600" />
                <h4 className="text-base font-bold text-slate-900">
                  Expériences les Plus Pertinentes
                </h4>
              </div>

              <div className="space-y-2.5 pt-1">
                {matchResult.relevant_experiences?.map((exp, idx) => (
                  <div key={idx} className="p-3 bg-indigo-50/50 border border-indigo-100 rounded-xl text-xs text-indigo-950">
                    {exp}
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      )}
    </div>
  );
};
