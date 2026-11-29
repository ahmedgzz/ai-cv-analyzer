import React from 'react';

interface ScoreGaugeProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

export const ScoreGauge: React.FC<ScoreGaugeProps> = ({
  score,
  size = 140,
  strokeWidth = 10,
  label = 'Score Global',
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;

  const getColor = (val: number) => {
    if (val >= 80) return { stroke: '#10b981', bg: 'text-emerald-500', pill: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    if (val >= 65) return { stroke: '#4f46e5', bg: 'text-indigo-600', pill: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
    if (val >= 45) return { stroke: '#f59e0b', bg: 'text-amber-500', pill: 'bg-amber-50 text-amber-700 border-amber-200' };
    return { stroke: '#ef4444', bg: 'text-rose-500', pill: 'bg-rose-50 text-rose-700 border-rose-200' };
  };

  const getVerdict = (val: number) => {
    if (val >= 80) return 'Excellent profil ATS';
    if (val >= 65) return 'Bon niveau général';
    if (val >= 45) return 'Moyen, à optimiser';
    return 'Insuffisant, refonte conseillée';
  };

  const colorInfo = getColor(score);

  return (
    <div className="flex flex-col items-center justify-center text-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="transform -rotate-90">
          {/* Background Circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="#f1f5f9"
            strokeWidth={strokeWidth}
          />
          {/* Progress Circle */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={colorInfo.stroke}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-out"
          />
        </svg>

        {/* Center Content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-extrabold text-slate-900 leading-none tracking-tight">
            {score}
          </span>
          <span className="text-[11px] font-semibold text-slate-400 mt-0.5">/ 100</span>
        </div>
      </div>

      <div className="mt-2 text-center">
        <p className="text-xs font-semibold text-slate-700">{label}</p>
        <span className={`inline-block mt-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${colorInfo.pill}`}>
          {getVerdict(score)}
        </span>
      </div>
    </div>
  );
};
