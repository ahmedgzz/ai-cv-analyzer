import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  AlertCircle,
  Loader2,
  CheckCircle2,
  ArrowRight,
  Shield,
} from 'lucide-react';
import { Dropzone } from '../components/Dropzone';
import { api } from '../services/api';

export const UploadPage: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progressStep, setProgressStep] = useState<string>('');
  const [progressPercent, setProgressPercent] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleStartAnalysis = async () => {
    if (!selectedFile) return;

    setError(null);
    setIsAnalyzing(true);
    setProgressPercent(15);
    setProgressStep('Vérification et chiffrement du document...');

    try {
      // Step simulation for good UX while request is sent
      const timer1 = setTimeout(() => {
        setProgressPercent(45);
        setProgressStep('Extraction PyMuPDF / python-docx du contenu...');
      }, 700);

      const timer2 = setTimeout(() => {
        setProgressPercent(75);
        setProgressStep('Segmentation des rubriques & calcul des scores ATS...');
      }, 1600);

      // Perform real backend upload and analysis
      const response = await api.upload<{ message: string; analysis: { id: number } }>(
        '/resumes/analyze',
        selectedFile
      );

      clearTimeout(timer1);
      clearTimeout(timer2);

      setProgressPercent(100);
      setProgressStep('Analyse complétée avec succès ! Redirection...');

      // Redirect to result page
      setTimeout(() => {
        navigate(`/analysis/${response.analysis.id}`);
      }, 500);
    } catch (err: any) {
      setError(err.message || 'Une erreur est survenue lors de l\'analyse de votre CV.');
      setIsAnalyzing(false);
      setProgressPercent(0);
      setProgressStep('');
    }
  };

  return (
    <div className="p-6 sm:p-8 max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Analyser un CV
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Importez votre document pour recevoir un diagnostic complet de lisibilité ATS et d'impact recruteur.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start space-x-3 text-sm text-rose-700">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">Erreur d'analyse</p>
            <p className="text-xs mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Upload Box Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-6">
        <Dropzone
          onFileSelected={(file) => {
            setSelectedFile(file);
            setError(null);
          }}
          selectedFile={selectedFile}
          onClear={() => {
            setSelectedFile(null);
            setError(null);
          }}
          disabled={isAnalyzing}
        />

        {/* Progress Display */}
        {isAnalyzing && (
          <div className="p-5 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-3 animate-in fade-in duration-200">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 flex items-center space-x-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-600" />
                <span>{progressStep}</span>
              </span>
              <span className="font-bold text-brand-700">{progressPercent}%</span>
            </div>

            <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-brand-600 transition-all duration-300 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        {/* Action button */}
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center space-x-2 text-xs text-slate-400">
            <Shield className="w-4 h-4 text-slate-400" />
            <span>Fichier traité de manière privée et sécurisée</span>
          </div>

          <button
            onClick={handleStartAnalysis}
            disabled={!selectedFile || isAnalyzing}
            className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-sm shadow-brand-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Traitement en cours...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Analyser mon CV</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Explanatory Info Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-600">
        <div className="bg-white p-4 rounded-xl border border-slate-200/60 flex items-start space-x-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-slate-800">Scoring Explicable</p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              5 dimensions notées : Structure, Compétences, Expérience, Formation et Lisibilité.
            </p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/60 flex items-start space-x-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-slate-800">Détection des Compétences</p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Reconnaissance automatique des hard skills, soft skills et langues vivantes.
            </p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200/60 flex items-start space-x-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-slate-800">Recommandations ATS</p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Conseils concrets pour franchir les filtres automatiques des recruteurs.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
