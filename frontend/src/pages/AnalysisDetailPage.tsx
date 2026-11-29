import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Scale,
  Download,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Briefcase,
  GraduationCap,
  Award,
  Globe,
  Mail,
  Phone,
  MapPin,
  Calendar,
  ExternalLink,
  Loader2,
  Sparkles,
} from 'lucide-react';
import type { Analysis } from '../types';
import { api } from '../services/api';
import { ScoreGauge } from '../components/ScoreGauge';
import { SubscoreBar } from '../components/SubscoreBar';
import { Skeleton } from '../components/Skeleton';

export const AnalysisDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAnalysis = async () => {
      try {
        const res = await api.get<{ analysis: Analysis }>(`/analyses/${id}`);
        setAnalysis(res.analysis);
      } catch (err: any) {
        setError(err.message || 'Impossible de charger les détails de cette analyse.');
      } finally {
        setLoading(false);
      }
    };
    fetchAnalysis();
  }, [id]);

  if (loading) {
    return (
      <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-6">
        <Skeleton className="h-6 w-32" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl md:col-span-2" />
        </div>
      </div>
    );
  }

  if (error || !analysis) {
    return (
      <div className="p-8 text-center max-w-md mx-auto mt-12 bg-white rounded-2xl border border-rose-200 p-6">
        <p className="text-sm text-rose-600 mb-4">{error || 'Analyse introuvable'}</p>
        <button
          onClick={() => navigate('/history')}
          className="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-semibold"
        >
          Retour à l'historique
        </button>
      </div>
    );
  }

  const {
    score,
    subscores,
    personal_info,
    technical_skills,
    soft_skills,
    education,
    experience,
    languages,
    certifications,
    projects,
    strengths,
    weaknesses,
    recommendations,
    resume,
  } = analysis;

  const handleExport = async () => {
    if (!analysis) return;
    try {
      setExporting(true);
      const blob = await api.getBlob(`/analyses/${analysis.id}/export`);
      const url = URL.createObjectURL(blob);
      const win = window.open(url, '_blank');
      if (!win) {
        // Fallback for popup blocker
        const link = document.createElement('a');
        link.href = url;
        link.download = `rapport-analyse-${analysis.id}.html`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (err: any) {
      alert(err.message || "Erreur lors de l'exportation du rapport.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-8">
      {/* Top Navigation & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <Link
            to="/history"
            className="p-2 rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                {resume?.original_filename || 'Audit de CV'}
              </h1>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 font-semibold border border-brand-200/60">
                {resume?.file_type?.toUpperCase()}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Analysé le {new Date(analysis.created_at).toLocaleDateString('fr-FR', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleExport}
            disabled={exporting}
            className="inline-flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-60 text-xs font-semibold shadow-xs transition-colors cursor-pointer"
          >
            {exporting ? (
              <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>{exporting ? 'Génération...' : 'Télécharger le rapport'}</span>
          </button>

          <Link
            to={`/analysis/${analysis.id}/improve`}
            className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm shadow-emerald-500/20 transition-all"
          >
            <Sparkles className="w-4 h-4" />
            <span>✨ Améliorer mon CV</span>
          </Link>

          <Link
            to="/match"
            className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold shadow-sm shadow-brand-500/20 transition-all"
          >
            <Scale className="w-4 h-4" />
            <span>Comparer avec une offre</span>
          </Link>
        </div>
      </div>

      {/* Hero Score & Subscores Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Score Gauge Card */}
        <div className="lg:col-span-4 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs flex flex-col items-center justify-center">
          <ScoreGauge score={score} size={160} label="Score Global de Performance" />
          <p className="text-xs text-slate-400 text-center mt-3 max-w-xs leading-relaxed">
            Note pondérée sur la structure, les compétences, l'expérience, la formation et la lisibilité ATS.
          </p>
        </div>

        {/* 5 Subscores Breakdown Card */}
        <div className="lg:col-span-8 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Détail des 5 Piliers d'Évaluation
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Sous-scores calculés de manière transparente pour chaque dimension clé de votre document.
            </p>
          </div>

          <div className="space-y-4 pt-2">
            <SubscoreBar
              label="Structure & Contact"
              score={subscores?.structure || 0}
              maxScore={20}
              description="Coordonnées, liens pros, équilibre des sections"
            />
            <SubscoreBar
              label="Compétences Techniques & Douces"
              score={subscores?.skills || 0}
              maxScore={25}
              description="Diversité et pertinence des mots-clés"
            />
            <SubscoreBar
              label="Parcours Professionnel"
              score={subscores?.experience || 0}
              maxScore={25}
              description="Impact, chiffres clés et clarté des missions"
            />
            <SubscoreBar
              label="Formation Académique"
              score={subscores?.education || 0}
              maxScore={15}
              description="Diplômes, établissements et certifications"
            />
            <SubscoreBar
              label="Lisibilité & Mise en page"
              score={subscores?.readability || 0}
              maxScore={15}
              description="Volume textuel, clarté et puces d'action"
            />
          </div>
        </div>
      </div>

      {/* Strengths & Weaknesses 2-Column Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Strengths */}
        <div className="bg-emerald-50/40 border border-emerald-200/70 rounded-3xl p-6 space-y-3">
          <div className="flex items-center space-x-2 text-emerald-800">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <h3 className="text-sm font-bold uppercase tracking-wider">
              Points Forts Identifiés ({strengths?.length || 0})
            </h3>
          </div>
          <ul className="space-y-2">
            {strengths?.map((str, idx) => (
              <li key={idx} className="flex items-start space-x-2 text-xs text-emerald-900 leading-relaxed">
                <span className="text-emerald-500 font-bold">•</span>
                <span>{str}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Weaknesses */}
        <div className="bg-amber-50/40 border border-amber-200/70 rounded-3xl p-6 space-y-3">
          <div className="flex items-center space-x-2 text-amber-800">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            <h3 className="text-sm font-bold uppercase tracking-wider">
              Axes d'Amélioration ({weaknesses?.length || 0})
            </h3>
          </div>
          <ul className="space-y-2">
            {weaknesses?.map((wk, idx) => (
              <li key={idx} className="flex items-start space-x-2 text-xs text-amber-900 leading-relaxed">
                <span className="text-amber-500 font-bold">•</span>
                <span>{wk}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Prioritized Recommendations */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
            <Lightbulb className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Recommandations Sur-Mesure Priorisées
            </h3>
            <p className="text-xs text-slate-400">
              Actions recommandées pour maximiser votre taux de réponse auprès des recruteurs.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 pt-2">
          {recommendations?.map((rec, idx) => {
            const isHigh = rec.priority === 'high';
            const isMed = rec.priority === 'medium';
            return (
              <div
                key={idx}
                className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-slate-50 transition-colors space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        isHigh
                          ? 'bg-rose-100 text-rose-800'
                          : isMed
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-indigo-100 text-brand-800'
                      }`}
                    >
                      Priorité {rec.priority}
                    </span>
                    <span className="text-xs font-bold text-slate-800">{rec.title}</span>
                  </div>
                  <span className="text-[11px] font-medium text-slate-400">
                    {rec.category}
                  </span>
                </div>

                <p className="text-xs text-slate-600">
                  <strong className="text-slate-700">Constat : </strong>
                  {rec.observation}
                </p>

                <p className="text-xs text-brand-700 font-medium">
                  <strong className="text-brand-900">Conseil : </strong>
                  {rec.suggestion}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Extracted Data Sections Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Personal Info & Skills (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Personal Info Card */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <span>Coordonnées Détectées</span>
            </h3>

            <div className="space-y-2.5 text-xs text-slate-600">
              <div className="flex items-center space-x-2">
                <span className="font-semibold text-slate-800 text-sm">
                  {personal_info?.name || 'Candidat'}
                </span>
              </div>
              {personal_info?.email && (
                <div className="flex items-center space-x-2 text-slate-600">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span>{personal_info.email}</span>
                </div>
              )}
              {personal_info?.phone && (
                <div className="flex items-center space-x-2 text-slate-600">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>{personal_info.phone}</span>
                </div>
              )}
              {personal_info?.location && (
                <div className="flex items-center space-x-2 text-slate-600">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span>{personal_info.location}</span>
                </div>
              )}
              {personal_info?.linkedin && (
                <div className="flex items-center space-x-2 text-indigo-600">
                  <ExternalLink className="w-3.5 h-3.5 text-indigo-500" />
                  <a href={personal_info.linkedin} target="_blank" rel="noreferrer" className="truncate hover:underline">
                    {personal_info.linkedin}
                  </a>
                </div>
              )}
              {personal_info?.github && (
                <div className="flex items-center space-x-2 text-slate-800">
                  <ExternalLink className="w-3.5 h-3.5 text-slate-600" />
                  <a href={personal_info.github} target="_blank" rel="noreferrer" className="truncate hover:underline">
                    {personal_info.github}
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Technical Skills Card */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              Compétences Techniques ({technical_skills?.length || 0})
            </h3>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {technical_skills?.map((s) => (
                <span
                  key={s}
                  className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200/50 text-xs font-medium"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>

          {/* Soft Skills & Languages Card */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-2">
                Compétences Comportementales ({soft_skills?.length || 0})
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {soft_skills?.length ? (
                  soft_skills.map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium"
                    >
                      {s}
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-slate-400">Aucune compétence comportementale détectée.</p>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 mb-2 flex items-center space-x-1.5">
                <Globe className="w-3.5 h-3.5 text-slate-400" />
                <span>Langues Vivantes</span>
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {languages?.length ? (
                  languages.map((l) => (
                    <span
                      key={l}
                      className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200/40 text-xs font-medium"
                    >
                      {l}
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-slate-400">Aucune langue spécifiée.</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Experience, Education, Projects (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Professional Experience */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-5">
            <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <Briefcase className="w-4 h-4 text-brand-600" />
              <span>Expériences Professionnelles ({experience?.length || 0})</span>
            </h3>

            <div className="space-y-4 divide-y divide-slate-100">
              {experience?.length ? (
                experience.map((exp, idx) => (
                  <div key={idx} className="pt-4 first:pt-0 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-slate-800">{exp.title}</h4>
                      {(exp.start_date || exp.end_date) && (
                        <span className="text-[11px] text-slate-400 flex items-center space-x-1">
                          <Calendar className="w-3 h-3" />
                          <span>
                            {exp.start_date || ''} - {exp.end_date || 'Présent'}
                          </span>
                        </span>
                      )}
                    </div>
                    {exp.company && (
                      <p className="text-xs font-medium text-brand-600">{exp.company}</p>
                    )}
                    {exp.description && (
                      <p className="text-xs text-slate-600 whitespace-pre-line leading-relaxed">
                        {exp.description}
                      </p>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400">Aucune expérience distincte n'a pu être extraite.</p>
              )}
            </div>
          </div>

          {/* Education & Certifications */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-5">
            <h3 className="text-base font-bold text-slate-900 flex items-center space-x-2">
              <GraduationCap className="w-4 h-4 text-brand-600" />
              <span>Formations & Diplômes ({education?.length || 0})</span>
            </h3>

            <div className="space-y-3">
              {education?.length ? (
                education.map((edu, idx) => (
                  <div key={idx} className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 space-y-1">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-slate-800">{edu.degree}</p>
                      {edu.end_year && (
                        <span className="text-[11px] text-slate-400">{edu.end_year}</span>
                      )}
                    </div>
                    {edu.institution && (
                      <p className="text-xs text-slate-500">{edu.institution}</p>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400">Aucune formation explicitement détectée.</p>
              )}
            </div>

            {certifications && certifications.length > 0 && (
              <div className="pt-4 border-t border-slate-100">
                <h4 className="text-xs font-bold text-slate-800 mb-2 flex items-center space-x-1.5">
                  <Award className="w-3.5 h-3.5 text-amber-500" />
                  <span>Certifications Professionnelles</span>
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {certifications.map((cert, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200/50 text-xs font-medium"
                    >
                      {cert}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {projects && projects.length > 0 && (
              <div className="pt-4 border-t border-slate-100">
                <h4 className="text-xs font-bold text-slate-800 mb-2 flex items-center space-x-1.5">
                  <span>Projets Réalisés ({projects.length})</span>
                </h4>
                <div className="space-y-2">
                  {projects.map((proj, idx) => (
                    <div key={idx} className="p-2.5 bg-slate-50 rounded-xl text-xs space-y-0.5">
                      <p className="font-bold text-slate-800">{proj.name}</p>
                      {proj.description && <p className="text-slate-500 text-[11px]">{proj.description}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
