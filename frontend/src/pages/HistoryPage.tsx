import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  History as HistoryIcon,
  Search,
  Trash2,
  Eye,
  FileText,
  Calendar,
  AlertTriangle,
  Scale,
  Download,
} from 'lucide-react';
import type { Analysis } from '../types';
import { api } from '../services/api';
import { Modal } from '../components/Modal';
import { Skeleton } from '../components/Skeleton';

export const HistoryPage: React.FC = () => {
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [analysisToDelete, setAnalysisToDelete] = useState<Analysis | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const fetchAnalyses = async () => {
    try {
      const res = await api.get<{ data: Analysis[] }>('/analyses');
      setAnalyses(res.data);
    } catch (err: any) {
      setError(err.message || 'Impossible de charger l\'historique.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalyses();
  }, []);

  const handleDeleteConfirm = async () => {
    if (!analysisToDelete) return;
    setIsDeleting(true);
    try {
      await api.delete(`/analyses/${analysisToDelete.id}`);
      setAnalyses((prev) => prev.filter((a) => a.id !== analysisToDelete.id));
      setAnalysisToDelete(null);
    } catch (err: any) {
      alert(err.message || 'Erreur lors de la suppression.');
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredAnalyses = analyses.filter((a) => {
    const filename = a.resume?.original_filename?.toLowerCase() || '';
    return filename.includes(search.toLowerCase());
  });

  return (
    <div className="p-6 sm:p-8 max-w-7xl mx-auto space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Historique des Analyses
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Consultez, comparez ou supprimez vos audits de CV et historiques de matching.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom de fichier..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-brand-500 bg-white"
          />
        </div>
      </div>

      {error && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl flex items-center space-x-2 text-xs text-rose-700">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-20 w-full rounded-2xl" />
          ))}
        </div>
      ) : filteredAnalyses.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-xs max-w-lg mx-auto space-y-3">
          <HistoryIcon className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">Aucune analyse trouvée</h3>
          <p className="text-xs text-slate-400">
            {search ? 'Aucun résultat ne correspond à votre recherche.' : 'Vous n\'avez pas encore analysé de CV.'}
          </p>
          {!search && (
            <div className="pt-2">
              <Link
                to="/upload"
                className="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-semibold hover:bg-brand-700"
              >
                Analyser mon premier CV
              </Link>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="py-4 px-6">Document & Date</th>
                  <th className="py-4 px-6 text-center">Score Global</th>
                  <th className="py-4 px-6 text-center">Dernier Matching</th>
                  <th className="py-4 px-6">Compétences Clés</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAnalyses.map((item) => {
                  const latestMatch = item.job_matches && item.job_matches.length > 0 ? item.job_matches[0] : null;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                      {/* Document info */}
                      <td className="py-4 px-6">
                        <div className="flex items-center space-x-3">
                          <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="font-bold text-slate-800 truncate max-w-xs">
                              {item.resume?.original_filename || 'CV'}
                            </p>
                            <p className="text-[11px] text-slate-400 flex items-center space-x-1 mt-0.5">
                              <Calendar className="w-3 h-3" />
                              <span>{new Date(item.created_at).toLocaleDateString('fr-FR')}</span>
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Score */}
                      <td className="py-4 px-6 text-center">
                        <span
                          className={`inline-block px-3 py-1 rounded-full font-bold text-xs ${
                            item.score >= 75
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : item.score >= 55
                              ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {item.score} / 100
                        </span>
                      </td>

                      {/* Job Match */}
                      <td className="py-4 px-6 text-center">
                        {latestMatch ? (
                          <span className="inline-flex items-center space-x-1 text-xs font-semibold text-brand-700 bg-brand-50 px-2.5 py-1 rounded-full border border-brand-200/50">
                            <Scale className="w-3 h-3 text-brand-600" />
                            <span>{latestMatch.compatibility_score}%</span>
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[11px]">—</span>
                        )}
                      </td>

                      {/* Skills tags */}
                      <td className="py-4 px-6">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {item.technical_skills?.slice(0, 4).map((s) => (
                            <span
                              key={s}
                              className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-medium"
                            >
                              {s}
                            </span>
                          ))}
                          {(item.technical_skills?.length || 0) > 4 && (
                            <span className="text-[10px] text-slate-400 self-center">
                              +{item.technical_skills.length - 4}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => window.open(`/api/analyses/${item.id}/export`, '_blank')}
                            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                            title="Télécharger le rapport"
                          >
                            <Download className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => navigate(`/analysis/${item.id}`)}
                            className="p-2 text-brand-600 hover:text-brand-800 hover:bg-brand-50 rounded-lg transition-colors font-semibold flex items-center space-x-1"
                            title="Consulter le résultat"
                          >
                            <Eye className="w-4 h-4" />
                            <span>Détails</span>
                          </button>

                          <button
                            onClick={() => setAnalysisToDelete(item)}
                            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Supprimer cette analyse"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Deletion */}
      <Modal
        isOpen={!!analysisToDelete}
        onClose={() => setAnalysisToDelete(null)}
        title="Confirmer la suppression"
      >
        <div className="space-y-4">
          <div className="flex items-start space-x-3 text-xs text-slate-600">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <p>
              Êtes-vous sûr de vouloir supprimer définitivement l'analyse de{' '}
              <strong className="text-slate-800">
                {analysisToDelete?.resume?.original_filename || 'ce CV'}
              </strong>{' '}
              ? Les scores, recommandations et comparatifs associés seront effacés.
            </p>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3">
            <button
              onClick={() => setAnalysisToDelete(null)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Annuler
            </button>
            <button
              onClick={handleDeleteConfirm}
              disabled={isDeleting}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 transition-colors disabled:opacity-50"
            >
              {isDeleting ? 'Suppression...' : 'Supprimer définitivement'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
