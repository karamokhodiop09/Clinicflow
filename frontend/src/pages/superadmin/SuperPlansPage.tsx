import React, { useEffect, useState } from 'react';
import { Layers, Check } from 'lucide-react';
import { api } from '../../api/client';
import { formatFCFA } from '../../utils/format';
import type { SubscriptionPlan, SubscriptionAddon } from '../../types';

export const SuperPlansPage: React.FC = () => {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [addons, setAddons] = useState<SubscriptionAddon[]>([]);

  useEffect(() => {
    api.get('/super/plans').then((res) => {
      setPlans(res.data.plans || []);
      setAddons(res.data.addons || []);
    });
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
          <Layers className="h-6 w-6 text-teal-400" /> Plans tarifaires & options (FCFA)
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">Grille commerciale mensuelle multi-sites + modules payants</p>
      </div>

      <div className="grid md:grid-cols-3 gap-5">
        {plans.map((p) => (
          <div key={p.id} className={`cf-card p-6 ${p.is_popular ? 'border-teal-500 ring-1 ring-teal-500/30' : ''}`}>
            <h3 className="font-display text-xl font-bold">{p.name}</h3>
            <div className="mt-2 font-display text-3xl font-extrabold text-teal-500">
              {formatFCFA(p.price_fcfa)}
              <span className="text-xs font-medium text-slate-500"> / mois</span>
            </div>
            <div className="mt-3 text-[11px] text-slate-500 space-y-1">
              <div>Sites max : <strong>{p.max_clinics}</strong></div>
              <div>Médecins max : <strong>{p.max_doctors >= 999 ? 'Illimité' : p.max_doctors}</strong></div>
              <div>Stockage inclus : <strong>{p.storage_gb} Go</strong></div>
              <div>SMS inclus : <strong>{p.included_sms} / mois</strong></div>
            </div>
            <ul className="mt-4 pt-4 border-t border-slate-200 dark:border-[#1F3560]/60 space-y-1.5 text-xs">
              {p.features.map((f) => (
                <li key={f} className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-teal-400" /> {f}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="cf-card p-5">
        <h2 className="font-display text-base font-bold mb-3">Options à la carte</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {addons.map((a) => (
            <div key={a.id} className="rounded-xl border border-slate-200 dark:border-[#1F3560]/60 p-4">
              <div className="font-bold">{a.name}</div>
              <div className="text-teal-500 font-bold mt-1">{formatFCFA(a.price_fcfa)} / {a.unit}</div>
              <p className="text-[11px] text-slate-500 mt-1">{a.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
