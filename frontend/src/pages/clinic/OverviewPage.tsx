import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  CalendarClock,
  ListOrdered,
  CheckCircle2,
  ArrowRight,
  Stethoscope,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';
import { api } from '../../api/client';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge, TypeBadge, PriorityBadge } from '../../components/common/Badges';
import { useAuth } from '../../context/AuthContext';
import type { Appointment, QueueTicket } from '../../types';

interface OverviewStats {
  patients_today: number;
  upcoming_appointments: number;
  waiting_patients: number;
  completed_consultations: number;
  total_patients: number;
  delayed_tickets: number;
  weekly_activity: Array<{ day: string; appointments: number; walk_ins: number; completed: number }>;
  by_service: Array<{ name: string; count: number }>;
  upcoming_list: Appointment[];
  queue_preview: QueueTicket[];
}

export const OverviewPage: React.FC = () => {
  const { activeClinic, user } = useAuth();
  const [data, setData] = useState<OverviewStats | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/clinic/dashboard');
      setData(res.data);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const handler = () => load();
    window.addEventListener('clinicflow:clinic-changed', handler);
    return () => window.removeEventListener('clinicflow:clinic-changed', handler);
  }, [load, activeClinic?.id]);

  if (loading || !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-64 rounded-xl bg-slate-200 dark:bg-[#101E3A]" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-slate-200 dark:bg-[#101E3A]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Bonjour, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Vue d’ensemble de l’activité · <span className="text-teal-500 font-semibold">{activeClinic?.name}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/app/queue" className="cf-btn-primary text-xs">
            <ListOrdered className="h-4 w-4" /> Gérer la file d’attente
          </Link>
          <Link to="/app/appointments" className="cf-btn-secondary text-xs">
            <CalendarClock className="h-4 w-4" /> Nouveau RDV
          </Link>
        </div>
      </div>

      {data.delayed_tickets > 0 && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />
            <div className="text-xs sm:text-sm">
              <strong className="text-amber-700 dark:text-amber-300">
                {data.delayed_tickets} patient(s) avec retard détecté
              </strong>{' '}
              <span className="text-slate-600 dark:text-slate-300">
                — Les temps d’attente estimés ont été recalculés automatiquement.
              </span>
            </div>
          </div>
          <Link to="/app/queue" className="text-xs font-bold text-amber-600 dark:text-amber-300 hover:underline whitespace-nowrap">
            Voir la file →
          </Link>
        </div>
      )}

      {/* KPIs */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Patients du jour"
          value={data.patients_today}
          subtitle={`${data.total_patients} dossiers actifs`}
          trend="+12%"
          icon={<Users className="h-5 w-5" />}
          accent="teal"
        />
        <StatCard
          title="Rendez-vous à venir"
          value={data.upcoming_appointments}
          subtitle="Confirmés & en attente"
          icon={<CalendarClock className="h-5 w-5" />}
          accent="cyan"
        />
        <StatCard
          title="Patients en attente"
          value={data.waiting_patients}
          subtitle="RDV + sans rendez-vous"
          icon={<Clock className="h-5 w-5" />}
          accent="amber"
        />
        <StatCard
          title="Consultations terminées"
          value={data.completed_consultations}
          subtitle="Aujourd’hui"
          trend="+8%"
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="emerald"
        />
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="cf-card p-5 lg:col-span-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-bold">Flux de consultations (7 derniers jours)</h2>
              <p className="text-xs text-slate-500">Comparaison Rendez-vous vs Sans RDV</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.weekly_activity}>
                <defs>
                  <linearGradient id="gRdv" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14B8A6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#14B8A6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gWalk" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#06B6D4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F3560" opacity={0.25} />
                <XAxis dataKey="day" stroke="#64748B" fontSize={12} />
                <YAxis stroke="#64748B" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B152B',
                    borderColor: '#1F3560',
                    borderRadius: 12,
                    color: '#fff',
                    fontSize: 12,
                  }}
                />
                <Area type="monotone" dataKey="appointments" name="Rendez-vous" stroke="#14B8A6" strokeWidth={2.5} fill="url(#gRdv)" />
                <Area type="monotone" dataKey="walk_ins" name="Sans RDV" stroke="#06B6D4" strokeWidth={2} fill="url(#gWalk)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cf-card p-5 lg:col-span-4">
          <h2 className="font-display text-base font-bold mb-1">Par spécialité</h2>
          <p className="text-xs text-slate-500 mb-4">Répartition des passages</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.by_service} layout="vertical" margin={{ left: 10 }}>
                <XAxis type="number" stroke="#64748B" fontSize={11} />
                <YAxis type="category" dataKey="name" stroke="#64748B" fontSize={11} width={110} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B152B',
                    borderColor: '#1F3560',
                    borderRadius: 12,
                    color: '#fff',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" name="Patients" fill="#14B8A6" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Hybrid Queue Preview & Upcoming Appointments */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="cf-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold flex items-center gap-2">
              <ListOrdered className="h-4 w-4 text-teal-400" /> File d’attente commune
            </h2>
            <Link to="/app/queue" className="text-xs font-semibold text-teal-500 hover:underline flex items-center gap-1">
              Ouvrir <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.queue_preview.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">Aucun patient en file pour le moment.</p>
            ) : (
              data.queue_preview.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-[#1F3560]/60 bg-slate-50/70 dark:bg-[#060D1E]/70 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-xs font-bold text-teal-600 dark:text-teal-300 bg-teal-500/10 px-2 py-1 rounded-lg">
                      {t.ticket_number}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{t.patient_name}</div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <TypeBadge type={t.type} />
                        <span className="text-[11px] text-slate-500">
                          {t.type === 'walk_in' ? `~${t.estimated_time}` : t.estimated_time}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <StatusBadge status={t.status} />
                    {t.priority_medical !== 'normal' && (
                      <PriorityBadge medical={t.priority_medical} admin={t.priority_admin} />
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="cf-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold flex items-center gap-2">
              <Stethoscope className="h-4 w-4 text-cyan-400" /> Prochains rendez-vous
            </h2>
            <Link to="/app/appointments" className="text-xs font-semibold text-teal-500 hover:underline flex items-center gap-1">
              Calendrier <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.upcoming_list.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">Aucun rendez-vous à venir.</p>
            ) : (
              data.upcoming_list.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-[#1F3560]/60 bg-slate-50/70 dark:bg-[#060D1E]/70 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-cyan-600 dark:text-cyan-400">
                        {a.booking_code}
                      </span>
                      <span className="text-xs font-bold truncate">{a.patient_name}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {a.doctor_name} · {a.service_name}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-xs font-bold">{a.scheduled_time}</div>
                    <StatusBadge status={a.status} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
