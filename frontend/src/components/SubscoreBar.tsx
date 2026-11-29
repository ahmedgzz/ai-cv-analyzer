import React from 'react';

interface SubscoreBarProps {
  label: string;
  score: number;
  maxScore: number;
  description?: string;
}

export const SubscoreBar: React.FC<SubscoreBarProps> = ({
  label,
  score,
  maxScore,
  description,
}) => {
  const percentage = Math.min(100, Math.max(0, Math.round((score / maxScore) * 100)));

  const getBarColor = (pct: number) => {
    if (pct >= 80) return 'bg-emerald-500';
    if (pct >= 60) return 'bg-indigo-600';
    if (pct >= 40) return 'bg-amber-500';
    return 'bg-rose-500';
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <div>
          <span className="font-semibold text-slate-800">{label}</span>
          {description && <span className="text-slate-400 ml-1.5 hidden sm:inline text-[11px]">({description})</span>}
        </div>
        <div className="font-bold text-slate-900">
          <span>{score}</span>
          <span className="text-slate-400 font-normal"> / {maxScore}</span>
        </div>
      </div>

      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full ${getBarColor(percentage)} transition-all duration-700 ease-out rounded-full`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};
