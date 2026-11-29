import React from 'react';
import type { BuilderCvData, CvTemplateId } from '../types';

interface CvPreviewPaneProps {
  template: CvTemplateId;
  data: BuilderCvData;
}

export const CvPreviewPane: React.FC<CvPreviewPaneProps> = ({ template, data }) => {
  const { personal_info: pi } = data;
  const contactParts = [pi.email, pi.phone, pi.location].filter(Boolean);
  const links = [pi.linkedin, pi.github, pi.portfolio].filter(Boolean);

  const renderSection = (key: string) => {
    switch (key) {
      case 'profile':
        if (!data.profile_summary.trim()) return null;
        return (
          <div key={key} className={sectionBoxClass}>
            <h3 className={headingClass}>Profil professionnel</h3>
            <p className="text-[11px] leading-relaxed text-slate-700 whitespace-pre-line">
              {data.profile_summary}
            </p>
          </div>
        );

      case 'education': {
        const items = data.education.filter((e) => e.degree || e.institution);
        if (!items.length) return null;
        return (
          <div key={key} className={sectionBoxClass}>
            <h3 className={headingClass}>Formation académique</h3>
            <div className="space-y-2">
              {items.map((e, i) => (
                <div key={i}>
                  <div className="flex justify-between items-baseline gap-2">
                    <span className="text-[11px] font-bold text-slate-900">{e.degree || 'Diplôme'}</span>
                    {(e.start_date || e.end_date) && (
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {[e.start_date, e.end_date].filter(Boolean).join(' – ')}
                      </span>
                    )}
                  </div>
                  {(e.institution || e.location) && (
                    <p className="text-[10.5px] text-slate-500">
                      {[e.institution, e.location].filter(Boolean).join(' • ')}
                    </p>
                  )}
                  {e.description && (
                    <p className="text-[10.5px] text-slate-600 mt-0.5">{e.description}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'experience': {
        const items = data.experience.filter((e) => e.title || e.description);
        if (!items.length) return null;
        return (
          <div key={key} className={sectionBoxClass}>
            <h3 className={headingClass}>Expériences professionnelles</h3>
            <div className="space-y-2.5">
              {items.map((e, i) => (
                <div key={i}>
                  <div className="flex justify-between items-baseline gap-2">
                    <span className="text-[11px] font-bold text-slate-900">{e.title || 'Poste'}</span>
                    {(e.start_date || e.end_date) && (
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {[e.start_date, e.end_date].filter(Boolean).join(' – ')}
                      </span>
                    )}
                  </div>
                  {(e.company || e.location) && (
                    <p className="text-[10.5px] text-slate-500 font-medium">
                      {[e.company, e.location].filter(Boolean).join(' • ')}
                    </p>
                  )}
                  {e.description && (
                    <p className="text-[10.5px] text-slate-700 mt-0.5 whitespace-pre-line">{e.description}</p>
                  )}
                  {e.results && (
                    <p className="text-[10.5px] text-brand-700 mt-0.5">
                      <strong>Résultat :</strong> {e.results}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'projects': {
        const items = data.projects.filter((p) => p.name || p.description);
        if (!items.length) return null;
        return (
          <div key={key} className={sectionBoxClass}>
            <h3 className={headingClass}>Projets personnels et universitaires</h3>
            <div className="space-y-2">
              {items.map((p, i) => (
                <div key={i}>
                  <div className="flex justify-between items-baseline gap-2">
                    <span className="text-[11px] font-bold text-slate-900">{p.name || 'Projet'}</span>
                    {p.role && <span className="text-[10px] text-slate-400">{p.role}</span>}
                  </div>
                  {p.technologies && (
                    <p className="text-[10px] text-indigo-600 font-medium">Technologies : {p.technologies}</p>
                  )}
                  {p.description && (
                    <p className="text-[10.5px] text-slate-700 mt-0.5 whitespace-pre-line">{p.description}</p>
                  )}
                  {p.results && (
                    <p className="text-[10.5px] text-slate-600 mt-0.5">
                      <strong>Résultat :</strong> {p.results}
                    </p>
                  )}
                  {p.link && <p className="text-[10px] text-brand-600 truncate">{p.link}</p>}
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'technical_skills': {
        const items = data.technical_skills.filter((s) => s.name);
        if (!items.length) return null;
        return (
          <div key={key} className={sectionBoxClass}>
            <h3 className={headingClass}>Compétences techniques</h3>
            <div className={template === 'classic' ? 'space-y-0.5' : 'flex flex-wrap gap-1'}>
              {items.map((s, i) =>
                template === 'classic' ? (
                  <p key={i} className="text-[10.5px] text-slate-800">
                    • {s.name} ({s.level})
                  </p>
                ) : (
                  <span key={i} className={pillClass}>
                    {s.name} · {s.level}
                  </span>
                )
              )}
            </div>
          </div>
        );
      }

      case 'soft_skills':
        if (!data.soft_skills.length) return null;
        return (
          <div key={key} className={sectionBoxClass}>
            <h3 className={headingClass}>Compétences comportementales</h3>
            <div className={template === 'classic' ? 'space-y-0.5' : 'flex flex-wrap gap-1'}>
              {data.soft_skills.map((s, i) =>
                template === 'classic' ? (
                  <p key={i} className="text-[10.5px] text-slate-800">• {s}</p>
                ) : (
                  <span key={i} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-medium">
                    {s}
                  </span>
                )
              )}
            </div>
          </div>
        );

      case 'languages': {
        const items = data.languages.filter((l) => l.language);
        if (!items.length) return null;
        return (
          <div key={key} className={sectionBoxClass}>
            <h3 className={headingClass}>Langues</h3>
            <ul className="space-y-0.5">
              {items.map((l, i) => (
                <li key={i} className="text-[10.5px] text-slate-800">
                  • {l.language}{l.level ? ` : ${l.level}` : ''}
                </li>
              ))}
            </ul>
          </div>
        );
      }

      case 'certifications': {
        const items = data.certifications.filter((c) => c.name);
        if (!items.length) return null;
        return (
          <div key={key} className={sectionBoxClass}>
            <h3 className={headingClass}>Certifications</h3>
            <ul className="space-y-0.5">
              {items.map((c, i) => (
                <li key={i} className="text-[10.5px] text-slate-800">
                  • {[c.name, c.issuer, c.date].filter(Boolean).join(' — ')}
                </li>
              ))}
            </ul>
          </div>
        );
      }

      default:
        return null;
    }
  };

  const headingClass =
    template === 'classic'
      ? 'text-xs font-bold text-blue-900 mb-1.5'
      : template === 'modern'
      ? 'text-[11px] font-extrabold uppercase tracking-wider text-brand-700 border-b border-brand-100 pb-1 mb-1.5'
      : template === 'minimal'
      ? 'text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1.5'
      : 'text-xs font-extrabold text-violet-700 mb-1.5';

  const sectionBoxClass =
    template === 'creative'
      ? 'p-3 rounded-xl bg-indigo-50/40 border border-indigo-100'
      : 'pb-2';

  const pillClass =
    template === 'creative'
      ? 'px-2 py-0.5 rounded-full bg-violet-100 text-violet-800 text-[10px] font-semibold'
      : template === 'minimal'
      ? 'px-1.5 py-0.5 rounded border border-slate-200 text-slate-700 text-[10px]'
      : 'px-2 py-0.5 rounded bg-brand-50 text-brand-700 border border-brand-200/60 text-[10px] font-semibold';

  const headerClass =
    template === 'classic'
      ? 'text-center border-b-2 border-blue-900 pb-3 mb-4'
      : template === 'modern'
      ? 'flex items-center gap-3 border-b-2 border-brand-600 pb-3 mb-4'
      : template === 'minimal'
      ? 'flex items-center gap-3 border-b border-slate-200 pb-3 mb-4'
      : 'flex items-center gap-3 bg-gradient-to-r from-brand-600 to-violet-600 text-white p-4 rounded-xl mb-4';

  const hasAnyContent =
    pi.full_name ||
    pi.email ||
    data.profile_summary ||
    data.education.some((e) => e.degree || e.institution) ||
    data.experience.some((e) => e.title || e.description) ||
    data.projects.some((p) => p.name || p.description) ||
    data.technical_skills.length > 0 ||
    data.soft_skills.length > 0 ||
    data.languages.length > 0 ||
    data.certifications.some((c) => c.name);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 min-h-[540px]">
      <div className={headerClass}>
        {pi.photo && (
          <img
            src={pi.photo}
            alt="Avatar"
            className={`w-12 h-12 object-cover shrink-0 ${
              template === 'creative' || template === 'minimal' ? 'rounded-full' : 'rounded-xl'
            } ${template === 'classic' ? 'mx-auto mb-2' : ''}`}
          />
        )}
        <div className="min-w-0 flex-1">
          <h2
            className={`font-extrabold truncate ${
              template === 'creative'
                ? 'text-base text-white'
                : template === 'classic'
                ? 'text-base text-blue-900'
                : 'text-base text-slate-900'
            }`}
          >
            {pi.full_name || 'Votre Nom et Prénom'}
          </h2>
          {contactParts.length > 0 && (
            <p className={`text-[10.5px] mt-0.5 ${template === 'creative' ? 'text-indigo-100' : 'text-slate-500'}`}>
              {contactParts.join(' • ')}
            </p>
          )}
          {links.length > 0 && (
            <p className={`text-[10px] mt-0.5 truncate ${template === 'creative' ? 'text-white/90' : 'text-brand-600'}`}>
              {links.join(' • ')}
            </p>
          )}
        </div>
      </div>

      {!hasAnyContent ? (
        <div className="text-center py-16 text-xs text-slate-400">
          Commencez à remplir les champs à gauche pour voir votre CV se construire en temps réel.
        </div>
      ) : (
        <div className="space-y-3">
          {data.section_order
            .filter((k) => !data.hidden_sections.includes(k))
            .map((k) => renderSection(k))}
        </div>
      )}
    </div>
  );
};
