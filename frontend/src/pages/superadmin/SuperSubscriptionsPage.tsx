import React, { useEffect, useState } from 'react';
import { CreditCard } from 'lucide-react';
import { api } from '../../api/client';
import { StatusBadge } from '../../components/common/Badges';
import { formatFCFA, formatDate } from '../../utils/format';
import type { Subscription } from '../../types';

export const SuperSubscriptionsPage: React.FC = () => {
  const [subs, setSubs] = useState<Subscription[]>([]);

  useEffect(() => {
    api.get('/super/subscriptions').then((res) => setSubs(res.data.subscriptions || []));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
          <CreditCard className="h-6 w-6 text-teal-400" /> Abonnements globaux
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">Suivi des dates d’expiration, périodes de tolérance et renouvellements</p>
      </div>

      <div className="cf-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-[#1F3560]/70 bg-slate-50 dark:bg-[#060D1E] text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Organisation</th>
                <th className="px-4 py-3">Formule</th>
                <th className="px-4 py-3">Montant total</th>
                <th className="px-4 py-3">Début</th>
                <th className="px-4 py-3">Expiration</th>
                <th className="px-4 py-3">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-[#1F3560]/50">
              {subs.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-[#101E3A]/50">
                  <td className="px-4 py-3 font-bold">{s.organization_name}</td>
                  <td className="px-4 py-3 font-semibold text-teal-600 dark:text-teal-300">{s.plan_name}</td>
                  <td className="px-4 py-3 font-mono font-bold">{formatFCFA(s.total_fcfa)}</td>
                  <td className="px-4 py-3">{formatDate(s.starts_at)}</td>
                  <td className="px-4 py-3 font-semibold">{formatDate(s.expires_at)}</td>
                  <td className="px-4 py-3"><StatusBadge status={s.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
