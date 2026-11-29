import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  TrendingUp,
  Award,
  Scale,
  ArrowRight,
  PlusCircle,
  Clock,
  Sparkles,
  ChevronRight,
  Cpu,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import type { DashboardStats } from '../types';
import { api } from '../services/api';
import { DashboardSkeleton } from '../components/Skeleton';

export const DashboardPage: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await api.get<DashboardStats>('/dashboard/stats');
        setStats(data);
      } catch (err: any) {
        setError(err.message || 'Impossible de charger les statistiques.');
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="p-6 sm:p-8 max-w-7xl mx-auto">
        <div className="mb-8 space-y-2">
          <div className="h-8 w-48 bg-slate-200 animate-pulse rounded-lg" />
          <div className="h-4 w-72 bg-slate-200 animate-pulse rounded-lg" />
        </div>
        <DashboardSkeleton />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="p-8 text-center max-w-md mx-auto mt-12 bg-white rounded-2xl border border-rose-200 p-6">
        <p className="text-sm text-rose-600 mb-4">{error || 'Erreur inconnue'}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-semibold"
        >
          Réessayer
        </button>
      </div>
    );
  }

  const { metrics, recent_analyses, score_history, top_skills, ai_health } = stats;
  const hasAnalyses = metrics.total_analyses > 0;

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-8">
      {/* Top Banner / Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Tableau de bord
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Supervisez la performance ATS de vos CV et l'adéquation avec vos offres cibles.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Link
            to="/upload"
            className="inline-flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs shadow-sm shadow-brand-500/20 transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Analyser un nouveau CV</span>
          </Link>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* Metric 1 */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              CVs Analysés
            </p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">
              {metrics.total_resumes}
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              {metrics.total_analyses} audit(s) réalisé(s)
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
            <FileText className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Dernier Score
            </p>
            <p className="text-2xl font-extrabold text-brand-600 mt-1">
              {metrics.latest_score !== null ? `${metrics.latest_score}/100` : '—'}
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Moyenne : {metrics.average_score}/100
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-600">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Meilleur Score
            </p>
            <p className="text-2xl font-extrabold text-emerald-600 mt-1">
              {metrics.best_score > 0 ? `${metrics.best_score}/100` : '—'}
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Niveau ATS maximal atteint
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
            <Award className="w-6 h-6" />
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Comparaisons Offres
            </p>
            <p className="text-2xl font-extrabold text-indigo-600 mt-1">
              {metrics.total_matches}
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              {metrics.latest_match_score !== null ? `Dernier fit : ${metrics.latest_match_score}%` : 'Aucune offre comparée'}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
            <Scale className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {!hasAnalyses ? (
        /* Empty State */
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-xs max-w-2xl mx-auto space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-brand-50 border border-brand-200/60 flex items-center justify-center text-brand-600 shadow-sm">
            <FileText className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-slate-900">
            Aucun CV analysé pour le moment
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
            Importez votre premier document au format PDF ou DOCX pour débloquer votre score global, vos sous-scores détaillés et vos recommandations d'optimisation.
          </p>
          <div className="pt-2">
            <Link
              to="/upload"
              className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-brand-600 text-white font-semibold text-sm hover:bg-brand-700 shadow-sm transition-all"
            >
              <span>Importer mon premier CV</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Score Evolution & Top Skills (8 cols) */}
          <div className="lg:col-span-8 space-y-8">
            
            {/* Chart Card */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Évolution de vos Scores de CV
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Historique chronologique des audits réalisés sur vos versions de CV
                  </p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                  {score_history.length} audit(s)
                </span>
              </div>

              {score_history.length > 1 ? (
                <div className="h-64 w-full pt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={score_history} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} tickLine={false} />
                      <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} tickLine={false} />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="bg-slate-900 text-white p-3 rounded-xl text-xs shadow-lg space-y-1">
                                <p className="font-semibold">{data.filename}</p>
                                <p className="text-indigo-300 font-bold">Score : {data.score}/100</p>
                                <p className="text-[10px] text-slate-400">{data.full_date}</p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="score"
                        stroke="#4f46e5"
                        strokeWidth={2.5}
                        fillOpacity={1}
                        fill="url(#colorScore)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-100">
                  <p className="text-xs text-slate-500">
                    Importez une deuxième version de CV pour afficher la courbe d'évolution de vos scores dans le temps.
                  </p>
                </div>
              )}
            </div>

            {/* Recent Analyses List */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-slate-900">
                  Dernières Analyses de CV
                </h3>
                <Link to="/history" className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center space-x-1">
                  <span>Voir tout l'historique</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="divide-y divide-slate-100">
                {recent_analyses.map((analysis) => (
                  <div
                    key={analysis.id}
                    onClick={() => navigate(`/analysis/${analysis.id}`)}
                    className="py-3.5 flex items-center justify-between hover:bg-slate-50/80 px-2 rounded-xl cursor-pointer transition-colors"
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-brand-50 text-brand-600 flex items-center justify-center font-bold text-xs shrink-0">
                        {analysis.score}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 truncate">
                          {analysis.resume?.original_filename || 'Document CV'}
                        </p>
                        <p className="text-[11px] text-slate-400 flex items-center space-x-1 mt-0.5">
                          <Clock className="w-3 h-3" />
                          <span>{new Date(analysis.created_at).toLocaleDateString('fr-FR')}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      <span className="text-xs font-semibold text-brand-600">
                        Consulter
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Right Column: Engine Status & Top Skills (4 cols) */}
          <div className="lg:col-span-4 space-y-8">
            
            {/* AI Engine Status Card */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center space-x-2.5 pb-3 border-b border-slate-100">
                <Cpu className="w-5 h-5 text-brand-600" />
                <h4 className="text-sm font-bold text-slate-900">
                  Moteur d'Intelligence Artificielle
                </h4>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Statut du Service :</span>
                  <span className="inline-flex items-center space-x-1 text-emerald-600 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>En ligne (FastAPI)</span>
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Moteur de Matching :</span>
                  <span className="font-semibold text-slate-700 text-right truncate max-w-[150px]">
                    TF-IDF & Embeddings
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Architecture ConFit :</span>
                  <span className="font-semibold text-indigo-600">
                    Couche d'abstraction prête
                  </span>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-[11px] text-slate-500 leading-relaxed">
                  <Info className="w-3.5 h-3.5 inline text-brand-600 mr-1" />
                  {ai_health.confit?.note || 'ConFit est modélisé comme couche d\'inférence extensible dès que des poids personnalisés sont entraînés.'}
                </div>
              </div>
            </div>

            {/* Top Skills Cloud */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
              <h4 className="text-sm font-bold text-slate-900">
                Vos Compétences Phares
              </h4>
              <p className="text-xs text-slate-400">
                Les termes techniques les plus récurrents détectés sur vos profils.
              </p>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {Object.keys(top_skills).length > 0 ? (
                  Object.entries(top_skills).map(([skill, count]) => (
                    <span
                      key={skill}
                      className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-indigo-50/80 border border-indigo-200/50 text-brand-700 text-xs font-medium"
                    >
                      <span>{skill}</span>
                      <span className="text-[10px] bg-white px-1.5 py-0.2 rounded-full text-brand-900 font-bold">
                        {count}
                      </span>
                    </span>
                  ))
                ) : (
                  <p className="text-xs text-slate-400">Aucune compétence détectée.</p>
                )}
              </div>
            </div>

            {/* Quick Matching Action */}
            <div className="bg-gradient-to-br from-brand-900 to-indigo-950 text-white rounded-2xl p-6 space-y-3">
              <h4 className="text-sm font-bold flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-brand-300" />
                <span>Tester une Offre d'Emploi</span>
              </h4>
              <p className="text-xs text-indigo-200 leading-relaxed">
                Collez la fiche de poste de votre prochaine opportunité et vérifiez immédiatement si votre CV remplit tous les critères.
              </p>
              <Link
                to="/match"
                className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-white text-slate-900 text-xs font-bold hover:bg-indigo-50 transition-colors shadow-sm"
              >
                <span>Lancer le Matching</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

          </div>

        </div>
      )}
    </div>
  );
};
