import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  CheckCircle2,
  FileCheck,
  Scale,
  TrendingUp,
  ShieldCheck,
  Zap,
  Target,
  FileText,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { ScoreGauge } from '../components/ScoreGauge';
import { SubscoreBar } from '../components/SubscoreBar';

export const LandingPage: React.FC = () => {

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200/60 text-xs font-semibold text-brand-700">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Nouvelle version 2026 • IA d'analyse et de matching ATS</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.15]">
                Optimisez votre CV.{' '}
                <span className="bg-gradient-to-r from-brand-600 via-indigo-600 to-indigo-800 bg-clip-text text-transparent">
                  Décrochez vos entretiens.
                </span>
              </h1>

              <p className="text-lg text-slate-600 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                Importez votre CV au format PDF ou DOCX. Obtenez un audit ATS complet, un score précis sur 100, des recommandations sur-mesure et comparez votre profil avec n'importe quelle offre d'emploi.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
                <Link
                  to="/register"
                  className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-6 py-3.5 rounded-xl bg-brand-600 text-white font-semibold text-sm shadow-md shadow-brand-500/25 hover:bg-brand-700 hover:shadow-lg hover:shadow-brand-500/30 transition-all duration-200"
                >
                  <span>Analyser mon CV gratuitement</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  to="/login"
                  className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-6 py-3.5 rounded-xl bg-white text-slate-700 font-semibold text-sm border border-slate-200 hover:bg-slate-50 transition-colors shadow-sm"
                >
                  <span>Tester le compte de démo</span>
                </Link>
              </div>

              {/* Guarantees */}
              <div className="pt-4 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs font-medium text-slate-500">
                <div className="flex items-center space-x-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>Analyse instantanée & explicable</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>Compatible PDF & DOCX</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>Données 100% confidentielles</span>
                </div>
              </div>
            </div>

            {/* Right Visual Card */}
            <div className="lg:col-span-5">
              <div className="relative mx-auto max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-xl shadow-slate-200/60 border border-slate-200/80">
                {/* Header of card */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-200/50 flex items-center justify-center text-brand-600">
                      <FileCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 leading-none">
                        CV_Alexandre_FullStack.pdf
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-1">Audit ATS complété</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                    Performant
                  </span>
                </div>

                {/* Gauge and Subscores */}
                <div className="py-6 flex flex-col sm:flex-row items-center justify-around gap-6">
                  <ScoreGauge score={84} size={130} label="Score Global ATS" />
                  <div className="w-full sm:w-48 space-y-2.5">
                    <SubscoreBar label="Structure" score={18} maxScore={20} />
                    <SubscoreBar label="Compétences" score={22} maxScore={25} />
                    <SubscoreBar label="Expérience" score={20} maxScore={25} />
                    <SubscoreBar label="Lisibilité" score={12} maxScore={15} />
                  </div>
                </div>

                {/* Skills tags preview */}
                <div className="pt-3 border-t border-slate-100">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Compétences Détectées
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {['React', 'TypeScript', 'Laravel', 'Docker', 'PostgreSQL', 'Python'].map((s) => (
                      <span key={s} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-medium">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Job match banner */}
                <div className="mt-4 p-3 rounded-xl bg-brand-50/80 border border-brand-100 flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-xs font-semibold text-brand-900">
                    <Scale className="w-4 h-4 text-brand-600" />
                    <span>Matching Offre Lead Tech</span>
                  </div>
                  <span className="text-xs font-bold text-brand-700 bg-white px-2 py-0.5 rounded-md shadow-xs">
                    86% compatible
                  </span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20 bg-white border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-xs font-bold text-brand-600 tracking-wider uppercase mb-2">
              Fonctionnalités Clés
            </h2>
            <p className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Tout ce dont vous avez besoin pour maximiser vos candidatures
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="bg-slate-50 rounded-2xl p-7 border border-slate-200/80 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center mb-5">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                Extraction & Parsing Intelligent
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Notre pipeline traite vos fichiers PDF et DOCX pour isoler automatiquement coordonnées, expériences, formations, certifications et compétences.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="bg-slate-50 rounded-2xl p-7 border border-slate-200/80 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center mb-5">
                <Target className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                Score Global Explicable sur 100
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Découvrez votre note calculée selon 5 critères déterminants : Structure (20 pts), Compétences (25 pts), Expérience (25 pts), Formation (15 pts) et Lisibilité (15 pts).
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-slate-50 rounded-2xl p-7 border border-slate-200/80 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-5">
                <Scale className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                Matching avec Offre d'Emploi
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Collez la description d'un poste ciblé. Notre algorithme identifie les compétences communes, les manques critiques et les points à valoriser.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="bg-slate-50 rounded-2xl p-7 border border-slate-200/80 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-5">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                Recommandations Priorisées
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Recevez des conseils d'action concrets classés par priorité (Haute, Moyenne, Basse) pour corriger les faiblesses repérées dans votre document.
              </p>
            </div>

            {/* Feature 5 */}
            <div className="bg-slate-50 rounded-2xl p-7 border border-slate-200/80 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-5">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                Rapports d'Audit Téléchargeables
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Exportez un rapport complet, propre et prêt à imprimer pour conserver ou partager l'audit professionnel de votre CV.
              </p>
            </div>

            {/* Feature 6 */}
            <div className="bg-slate-50 rounded-2xl p-7 border border-slate-200/80 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center mb-5">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">
                Confidentialité & RGPD
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Vos documents et données personnelles vous appartiennent. Supprimez vos analyses ou votre compte complet en un clic à tout instant.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-xs font-bold text-brand-600 tracking-wider uppercase mb-2">
              Processus Simple
            </h2>
            <p className="text-3xl font-extrabold text-slate-900">
              Comment utiliser AI CV Analyzer en 3 étapes
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div className="bg-white rounded-2xl p-8 border border-slate-200/80 shadow-xs relative">
              <div className="w-10 h-10 rounded-full bg-brand-600 text-white font-bold flex items-center justify-center mx-auto mb-5 text-sm">
                1
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">Importez votre document</h3>
              <p className="text-sm text-slate-600">
                Déposez simplement votre CV au format PDF ou Word. Le système vérifie instantanément l'intégrité du fichier.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-8 border border-slate-200/80 shadow-xs relative">
              <div className="w-10 h-10 rounded-full bg-brand-600 text-white font-bold flex items-center justify-center mx-auto mb-5 text-sm">
                2
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">Audit instantané par l'IA</h3>
              <p className="text-sm text-slate-600">
                Nos modèles segmentent les rubriques, évaluent l'adéquation ATS et attribuent les sous-scores détaillés.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-8 border border-slate-200/80 shadow-xs relative">
              <div className="w-10 h-10 rounded-full bg-brand-600 text-white font-bold flex items-center justify-center mx-auto mb-5 text-sm">
                3
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">Comparez avec vos offres</h3>
              <p className="text-sm text-slate-600">
                Mesurez votre compatibilité avec les offres ciblées et adaptez votre CV avant chaque envoi pour maximiser vos chances.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Footer Section */}
      <section className="py-16 bg-slate-900 text-white">
        <div className="max-w-5xl mx-auto px-4 text-center space-y-6">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Prêt à donner un coup d'accélérateur à votre carrière ?
          </h2>
          <p className="text-slate-400 max-w-xl mx-auto text-sm leading-relaxed">
            Créez votre compte en quelques secondes ou testez directement la démonstration pré-configurée.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/register"
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-brand-600 text-white font-semibold text-sm hover:bg-brand-500 shadow-md shadow-brand-500/20 transition-all"
            >
              Créer mon compte gratuit
            </Link>
            <Link
              to="/login"
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-slate-800 text-slate-300 font-semibold text-sm hover:bg-slate-700 transition-colors border border-slate-700"
            >
              Se connecter
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-950 text-slate-500 py-8 border-t border-slate-900 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-brand-500" />
            <span className="font-semibold text-slate-300">AI CV Analyzer</span>
            <span>— Plateforme intelligente d'audit de CV et de matching</span>
          </div>
          <div>
            <span>© 2026 AI CV Analyzer. Développé pour des candidatures performantes.</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
