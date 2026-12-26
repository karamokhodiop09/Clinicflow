import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CreditCard, Receipt, TrendingUp, ShieldCheck, ArrowRight } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { api } from '../../api/client';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/Badges';
import { formatFCFA, formatDate } from '../../utils/format';
import type { Organization, Payment } from '../../types';

interface SuperOverviewData {
  kpis: {
    total_organizations: number;
    active_organizations: number;
    total_clinics: number;
    mrr_fcfa: number;
    pending_payments: number;
  };
  revenue_series: Array<{ month: string; revenue: number }>;
  recent_organizations: Organization[];
  pending_payment_list: Payment[];
}

export const SuperOverviewPage: React.FC = () => {
  const [data, setData] = useState<SuperOverviewData | null>(null);

  useEffect(() => {
    api.get('/super/dashboard').then((res) => setData(res.data));
  }, []);

  if (!data) {
    return <div className="cf-card p-10 text-center text-sm text-slate-500">Chargement de la console Super Admin...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Tableau de bord Super Admin
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-teal-400" />
            Pilotage global SaaS · Aucun accès libre aux dossiers médicaux des cliniques
          </p>
        </div>
        <Link to="/super/payments" className="cf-btn-primary text-xs">
          <Receipt className="h-4 w-4" /> Vérifier les paiements ({data.kpis.pending_payments})
        </Link>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Organisations" value={data.kpis.total_organizations} subtitle={`${data.kpis.active_organizations} actives`} icon={<Building2 className="h-5 w-5" />} accent="teal" />
        <StatCard title="Établissements (sites)" value={data.kpis.total_clinics} subtitle="Toutes organisations" icon={<TrendingUp className="h-5 w-5" />} accent="cyan" />
        <StatCard title="MRR mensuel" value={formatFCFA(data.kpis.mrr_fcfa)} subtitle="Abonnements actifs" trend="+18%" icon={<CreditCard className="h-5 w-5" />} accent="emerald" />
        <StatCard title="Paiements à vérifier" value={data.kpis.pending_payments} subtitle="Validation manuelle" icon={<Receipt className="h-5 w-5" />} accent="amber" />
      </div>

      <div className="cf-card p-5">
        <h2 className="font-display text-base font-bold mb-4">Revenus mensuels récurrents (FCFA)</h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.revenue_series}>
              <defs>
                <linearGradient id="gRev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#14B8A6" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#14B8A6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F3560" opacity={0.25} />
              <XAxis dataKey="month" stroke="#64748B" fontSize={12} />
              <YAxis stroke="#64748B" fontSize={11} />
              <Tooltip
                formatter={(v) => formatFCFA(Number(v ?? 0))}
                contentStyle={{ backgroundColor: '#0B152B', borderColor: '#1F3560', borderRadius: 12, color: '#fff', fontSize: 12 }}
              />
              <Area type="monotone" dataKey="revenue" name="Revenu" stroke="#14B8A6" strokeWidth={2.5} fill="url(#gRev)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="cf-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold">Organisations récentes</h2>
            <Link to="/super/organizations" className="text-xs font-semibold text-teal-500 hover:underline flex items-center gap-1">
              Tout voir <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-2.5 text-xs">
            {data.recent_organizations.map((org) => (
              <div key={org.id} className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-[#1F3560]/60 px-3.5 py-2.5">
                <div>
                  <div className="font-bold">{org.name}</div>
                  <div className="text-[11px] text-slate-500">{org.city} · {org.clinics_count} site(s)</div>
                </div>
                <StatusBadge status={org.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="cf-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold">Paiements en attente de validation</h2>
            <Link to="/super/payments" className="text-xs font-semibold text-teal-500 hover:underline flex items-center gap-1">
              Traiter <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-2.5 text-xs">
            {data.pending_payment_list.length === 0 ? (
              <p className="text-slate-500 py-6 text-center">Aucun paiement en attente.</p>
            ) : (
              data.pending_payment_list.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/5 px-3.5 py-2.5">
                  <div>
                    <div className="font-bold">{p.organization_name}</div>
                    <div className="text-[11px] text-slate-500 font-mono">{p.reference} · {formatDate(p.created_at)}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-amber-500">{formatFCFA(p.amount_fcfa)}</div>
                    <StatusBadge status={p.status} />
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
