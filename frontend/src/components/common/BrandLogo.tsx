import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
  subtitle?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false, subtitle }) => {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-cyan-600 shadow-lg shadow-teal-500/30">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#04121F]" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 5v14M5 12h14" />
          <circle cx="12" cy="12" r="9" strokeOpacity="0.35" strokeWidth="1.8" />
        </svg>
        <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#060D1E] dark:ring-[#060D1E]" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
            Clinic<span className="text-teal-500 dark:text-teal-400">Flow</span>
          </div>
          {subtitle && (
            <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
