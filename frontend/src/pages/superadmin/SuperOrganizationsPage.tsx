import React, { useEffect, useState, useCallback } from 'react';
import { Building2, ShieldAlert, CheckCircle2, Ban } from 'lucide-react';
import { api, getApiError } from '../../api/client';
import { StatusBadge } from '../../components/common/Badges';
import { useToast } from '../../components/common/Toast';
import { formatFCFA } from '../../utils/format';
import type { Organization } from '../../types';

export const SuperOrganizationsPage: React.FC = () => {
  const { notify } = useToast();
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/super/organizations');
      setOrgs(data.organizations || []);
    } catch (err) {
      notify(getApiError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleStatus = async (org: Organization) => {
    const next = org.status === 'suspended' ? 'active' : 'suspended';
    try {
      await api.post(`/super/organizations/${org.id}/status`, { status: next });
      notify(`Organisation ${org.name} passée en statut « ${next} ». Données médicales préservées.`, 'info');
      load();
    } catch (err) {
      notify(getApiError(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
          <Building2 className="h-6 w-6 text-teal-400" /> Organisations & établissements
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Activer ou suspendre une clinique (les données médicales ne sont jamais supprimées en cas de suspension)
        </p>
      </div>

      <div className="cf-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-[#1F3560]/70 bg-slate-50 dark:bg-[#060D1E] text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Organisation</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Sites</th>
                <th className="px-4 py-3">Utilisateurs</th>
                <th className="px-4 py-3">Formule</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-[#1F3560]/50">
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-500">Chargement...</td></tr>
              ) : (
                orgs.map((org) => (
                  <tr key={org.id} className="hover:bg-slate-50/70 dark:hover:bg-[#101E3A]/50">
                    <td className="px-4 py-3">
                      <div className="font-bold">{org.name}</div>
                      <div className="text-[11px] text-slate-500">{org.city}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div>{org.email}</div>
                      <div className="text-[11px] text-slate-500">{org.phone}</div>
                    </td>
                    <td className="px-4 py-3 font-mono font-bold">{org.clinics_count}</td>
                    <td className="px-4 py-3 font-mono">{org.users_count}</td>
                    <td className="px-4 py-3">
                      {org.active_subscription ? (
                        <div>
                          <div className="font-semibold text-teal-600 dark:text-teal-300">{org.active_subscription.plan_name}</div>
                          <div className="text-[10px] text-slate-500">{formatFCFA(org.active_subscription.total_fcfa)}</div>
                        </div>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={org.status} /></td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => toggleStatus(org)}
                        className={org.status === 'suspended' ? 'cf-btn-primary !py-1.5 !px-3 text-[11px]' : 'cf-btn-danger !py-1.5 !px-3 text-[11px]'}
                      >
                        {org.status === 'suspended' ? (
                          <><CheckCircle2 className="h-3.5 w-3.5" /> Activer</>
                        ) : (
                          <><Ban className="h-3.5 w-3.5" /> Suspendre</>
                        )}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-teal-500/30 bg-teal-500/10 p-3.5 text-xs flex items-center gap-2 text-teal-700 dark:text-teal-300">
        <ShieldAlert className="h-4 w-4 shrink-0" />
        Conformément aux règles de confidentialité ClinicFlow, le Super Administrateur ne consulte que les métadonnées administratives et d’abonnement (jamais les dossiers médicaux).
      </div>
    </div>
  );
};
