import React from 'react';
import { AlertTriangle, CheckCircle2, Clock, XCircle, Stethoscope, BellRing } from 'lucide-react';

const STATUS_STYLES: Record<string, { label: string; className: string; icon?: React.ReactNode }> = {
  // Appointment / Queue statuses
  pending: { label: 'En attente', className: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30', icon: <Clock className="h-3 w-3" /> },
  waiting: { label: 'En attente', className: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30', icon: <Clock className="h-3 w-3" /> },
  confirmed: { label: 'Confirmé', className: 'bg-teal-500/15 text-teal-600 dark:text-teal-300 border-teal-500/30', icon: <CheckCircle2 className="h-3 w-3" /> },
  arrived: { label: 'Présent', className: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border-cyan-500/30', icon: <CheckCircle2 className="h-3 w-3" /> },
  called: { label: 'Appelé', className: 'bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-500/30', icon: <BellRing className="h-3 w-3" /> },
  in_consultation: { label: 'En consultation', className: 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/30', icon: <Stethoscope className="h-3 w-3" /> },
  in_progress: { label: 'En cours', className: 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/30', icon: <Stethoscope className="h-3 w-3" /> },
  completed: { label: 'Terminé', className: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30', icon: <CheckCircle2 className="h-3 w-3" /> },
  cancelled: { label: 'Annulé', className: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30', icon: <XCircle className="h-3 w-3" /> },
  rescheduled: { label: 'Reporté', className: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/30', icon: <Clock className="h-3 w-3" /> },
  no_show: { label: 'Absent', className: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30' },
  // Subscriptions / Orgs
  active: { label: 'Actif', className: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30' },
  trial: { label: 'Essai', className: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border-cyan-500/30' },
  grace: { label: 'Période tolérance', className: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30' },
  suspended: { label: 'Suspendu', className: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30' },
  expired: { label: 'Expiré', className: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30' },
  // Payments
  pending_verification: { label: 'À vérifier', className: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30', icon: <AlertTriangle className="h-3 w-3" /> },
  rejected: { label: 'Refusé', className: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30' },
  refunded: { label: 'Remboursé', className: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30' },
  paid: { label: 'Payée', className: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30' },
  issued: { label: 'Émise', className: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border-cyan-500/30' },
  // Notifications
  sent: { label: 'Envoyé', className: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300 border-cyan-500/30' },
  delivered: { label: 'Délivré', className: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30' },
  failed: { label: 'Échoué', className: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30' },
  // Schedules
  approved: { label: 'Approuvé', className: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30' },
};

export const StatusBadge: React.FC<{ status: string; label?: string }> = ({ status, label }) => {
  const cfg = STATUS_STYLES[status] || {
    label: label || status,
    className: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30',
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${cfg.className}`}>
      {cfg.icon}
      {label || cfg.label}
    </span>
  );
};

export const PriorityBadge: React.FC<{ medical: string; admin?: string }> = ({ medical, admin }) => {
  if (medical === 'urgent') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/50 bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-bold text-rose-500 dark:text-rose-300 animate-pulse">
        <AlertTriangle className="h-3 w-3" />
        URGENCE MÉD.
      </span>
    );
  }
  if (medical === 'priority') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-orange-500/40 bg-orange-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-orange-600 dark:text-orange-300">
        Priorité méd.
      </span>
    );
  }
  if (admin && admin !== 'normal') {
    const labels: Record<string, string> = {
      vip: 'VIP (admin)',
      elderly: 'Senior (admin)',
      pregnant: 'Femme enceinte',
    };
    return (
      <span className="inline-flex items-center rounded-full border border-indigo-500/30 bg-indigo-500/15 px-2 py-0.5 text-[10px] font-medium text-indigo-600 dark:text-indigo-300">
        {labels[admin] || admin}
      </span>
    );
  }
  return <span className="text-[11px] text-slate-400">Standard</span>;
};

export const TypeBadge: React.FC<{ type: 'appointment' | 'walk_in' }> = ({ type }) => {
  return type === 'appointment' ? (
    <span className="inline-flex items-center rounded-lg border border-teal-500/30 bg-teal-500/10 px-2 py-0.5 text-[11px] font-semibold text-teal-600 dark:text-teal-300">
      Rendez-vous
    </span>
  ) : (
    <span className="inline-flex items-center rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-300">
      Sans RDV
    </span>
  );
};
