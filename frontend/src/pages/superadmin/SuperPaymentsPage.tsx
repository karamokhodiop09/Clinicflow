import React, { useEffect, useState, useCallback } from 'react';
import { Receipt, CheckCircle2, XCircle, ShieldAlert } from 'lucide-react';
import { api, getApiError } from '../../api/client';
import { StatusBadge } from '../../components/common/Badges';
import { useToast } from '../../components/common/Toast';
import { formatFCFA, formatDate, PAYMENT_METHOD_LABELS } from '../../utils/format';
import type { Payment, Invoice } from '../../types';

export const SuperPaymentsPage: React.FC = () => {
  const { notify } = useToast();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  const load = useCallback(async () => {
    const { data } = await api.get('/super/payments');
    setPayments(data.payments || []);
    setInvoices(data.invoices || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleVerify = async (id: number, decision: 'approve' | 'reject') => {
    try {
      await api.post(`/super/payments/${id}/verify`, { decision });
      notify(
        decision === 'approve'
          ? 'Paiement confirmé, facture générée et abonnement activé automatiquement !'
          : 'Paiement refusé.',
        decision === 'approve' ? 'success' : 'info'
      );
      load();
    } catch (err) {
      notify(getApiError(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
          <Receipt className="h-6 w-6 text-teal-400" /> Paiements & facturation
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Vérifiez les références Wave, Orange Money, virements et paiements manuels avant d’activer un abonnement
        </p>
      </div>

      <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs flex items-center gap-2.5 text-amber-800 dark:text-amber-200">
        <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0" />
        <strong>Règle de sécurité financière :</strong> Un abonnement ne doit jamais être activé sur la seule base d’une capture d’écran client. Vérifiez toujours la transaction réelle dans l’interface opérateur.
      </div>

      <div className="cf-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-[#1F3560]/70 bg-slate-50 dark:bg-[#060D1E] text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Référence</th>
                <th className="px-4 py-3">Organisation</th>
                <th className="px-4 py-3">Moyen</th>
                <th className="px-4 py-3">ID Opérateur</th>
                <th className="px-4 py-3">Montant</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3 text-right">Validation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-[#1F3560]/50">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-[#101E3A]/50">
                  <td className="px-4 py-3 font-mono font-bold text-teal-600 dark:text-teal-300">{p.reference}</td>
                  <td className="px-4 py-3 font-semibold">{p.organization_name}</td>
                  <td className="px-4 py-3">{PAYMENT_METHOD_LABELS[p.method] || p.method}</td>
                  <td className="px-4 py-3 font-mono text-[11px]">{p.provider_transaction_id || '—'}</td>
                  <td className="px-4 py-3 font-bold">{formatFCFA(p.amount_fcfa)}</td>
                  <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                  <td className="px-4 py-3">
                    {['pending', 'pending_verification'].includes(p.status) ? (
                      <div className="flex justify-end gap-1.5">
                        <button onClick={() => handleVerify(p.id, 'approve')} className="cf-btn-primary !py-1 !px-2.5 text-[11px]">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Valider
                        </button>
                        <button onClick={() => handleVerify(p.id, 'reject')} className="cf-btn-danger !py-1 !px-2.5 text-[11px]">
                          <XCircle className="h-3.5 w-3.5" /> Refuser
                        </button>
                      </div>
                    ) : (
                      <span className="text-[11px] text-slate-500 float-right">{formatDate(p.paid_at || p.created_at)}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="cf-card p-5">
        <h2 className="font-display text-base font-bold mb-3">Factures émises</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {invoices.map((inv) => (
            <div key={inv.id} className="rounded-xl border border-slate-200 dark:border-[#1F3560]/60 p-3.5 flex justify-between items-center">
              <div>
                <div className="font-mono font-bold">{inv.invoice_number}</div>
                <div className="text-[11px] text-slate-500">{inv.organization_name}</div>
              </div>
              <div className="text-right">
                <div className="font-bold text-teal-500">{formatFCFA(inv.amount_fcfa)}</div>
                <StatusBadge status={inv.status} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
