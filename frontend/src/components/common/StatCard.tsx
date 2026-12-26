import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: string;
  trendUp?: boolean;
  accent?: 'teal' | 'cyan' | 'emerald' | 'amber' | 'rose' | 'indigo';
}

const ACCENTS = {
  teal: 'from-teal-500/20 to-cyan-500/5 text-teal-600 dark:text-teal-300 border-teal-500/20',
  cyan: 'from-cyan-500/20 to-sky-500/5 text-cyan-600 dark:text-cyan-300 border-cyan-500/20',
  emerald: 'from-emerald-500/20 to-teal-500/5 text-emerald-600 dark:text-emerald-300 border-emerald-500/20',
  amber: 'from-amber-500/20 to-orange-500/5 text-amber-600 dark:text-amber-300 border-amber-500/20',
  rose: 'from-rose-500/20 to-pink-500/5 text-rose-600 dark:text-rose-300 border-rose-500/20',
  indigo: 'from-indigo-500/20 to-violet-500/5 text-indigo-600 dark:text-indigo-300 border-indigo-500/20',
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  trend,
  trendUp = true,
  accent = 'teal',
}) => {
  return (
    <div className="cf-card p-5 hover:border-teal-500/40 dark:hover:border-teal-400/40">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {value}
          </p>
        </div>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-gradient-to-br ${ACCENTS[accent]}`}>
          {icon}
        </div>
      </div>
      {(subtitle || trend) && (
        <div className="mt-3 flex items-center gap-2 text-xs">
          {trend && (
            <span
              className={`inline-flex items-center gap-1 font-semibold ${
                trendUp ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {trendUp ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
              {trend}
            </span>
          )}
          {subtitle && <span className="text-slate-500 dark:text-slate-400">{subtitle}</span>}
        </div>
      )}
    </div>
  );
};
