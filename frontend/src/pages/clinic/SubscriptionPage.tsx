import React, { useEffect, useState, useCallback } from 'react';
import { CreditCard, Check, ShieldAlert, Receipt, Plus } from 'lucide-react';
import { api, getApiError } from '../../api/client';
import { StatusBadge } from '../../components/common/Badges';
import { Modal } from '../../components/common/Modal';
import { useToast } from '../../components/common/Toast';
import { formatFCFA, formatDate, PAYMENT_METHOD_LABELS } from '../../utils/format';
import type { Subscription, SubscriptionPlan, SubscriptionAddon, Payment, Invoice } from '../../types';

export const SubscriptionPage: React.FC = () => {
  const { notify } = useToast();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [addons, setAddons] = useState<SubscriptionAddon[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payOpen, setPayOpen] = useState(false);

  const [payForm, setPayForm] = useState({
    plan_id: '',
    method: 'wave',
    provider_transaction_id: '',
    proof_note: '',
  });

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/subscription');
      setSubscription(data.subscription);
      setPlans(data.plans || []);
      setAddons(data.addons || []);
      setPayments(data.payments || []);
      setInvoices(data.invoices || []);
      if (data.subscription?.plan_id) {
        setPayForm((prev) => ({ ...prev, plan_id: String(data.subscription.plan_id) }));
      }
    } catch (err) {
      notify(getApiError(err), 'error');
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/subscription/payments', payForm);
      notify(data.message || 'Paiement soumis pour vérification sécurisée.', 'success');
      setPayOpen(false);
      load();
    } catch (err) {
      notify(getApiError(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
            <CreditCard className="h-6 w-6 text-teal-400" /> Abonnement & facturation
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Modèle hybride : abonnement mensuel + options SMS / WhatsApp / Stockage · Paiements Wave, Orange Money, Carte
          </p>
        </div>
        <button onClick={() => setPayOpen(true)} className="cf-btn-primary text-xs">
          <Plus className="h-4 w-4" /> Renouveler / Payer
        </button>
      </div>

      {/* Active Subscription Banner */}
      {subscription && (
        <div className="cf-card p-6 bg-gradient-to-br from-white via-white to-teal-50/40 dark:from-[#0B152B] dark:via-[#0B152B] dark:to-[#0D2B3E]/70">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-500">Formule actuelle</span>
                <StatusBadge status={subscription.status} />
              </div>
              <h2 className="font-display text-3xl font-extrabold mt-1">
                Plan {subscription.plan_name}{' '}
                <span className="text-lg font-semibold text-teal-500">
                  ({formatFCFA(subscription.total_fcfa)} / mois)
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Valide du {formatDate(subscription.starts_at)} au <strong>{formatDate(subscription.expires_at)}</strong>
              </p>
            </div>
            <div className="rounded-xl border border-teal-500/25 bg-teal-500/10 px-4 py-3 text-xs max-w-xs flex items-start gap-2">
              <ShieldAlert className="h-4 w-4 text-teal-400 shrink-0 mt-0.5" />
              <span>
                En cas d’expiration, vos données médicales ne sont <strong>jamais supprimées</strong>. Une période de tolérance s’applique.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Plans */}
      <div className="grid md:grid-cols-3 gap-4">
        {plans.map((p) => (
          <div
            key={p.id}
            className={`cf-card p-5 flex flex-col ${
              subscription?.plan_id === p.id ? 'border-teal-500 ring-1 ring-teal-500/30' : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">{p.name}</h3>
              {subscription?.plan_id === p.id && <StatusBadge status="active" label="Actuel" />}
            </div>
            <div className="mt-2 font-display text-2xl font-extrabold text-teal-500">
              {formatFCFA(p.price_fcfa)} <span className="text-xs text-slate-500">/ mois</span>
            </div>
            <ul className="mt-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300 flex-1">
              {p.features.map((f) => (
                <li key={f} className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-teal-500" /> {f}</li>
              ))}
            </ul>
            <button
              onClick={() => {
                setPayForm({ ...payForm, plan_id: String(p.id) });
                setPayOpen(true);
              }}
              className="cf-btn-secondary mt-4 text-xs"
            >
              {subscription?.plan_id === p.id ? 'Renouveler' : 'Choisir cette formule'}
            </button>
          </div>
        ))}
      </div>

      {/* Add-ons */}
      <div className="cf-card p-5">
        <h3 className="font-display text-base font-bold mb-3">Options payantes complémentaires</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {addons.map((a) => (
            <div key={a.id} className="rounded-xl border border-slate-200 dark:border-[#1F3560]/70 p-3.5 text-xs">
              <div className="font-bold">{a.name}</div>
              <div className="text-teal-500 font-semibold mt-1">{formatFCFA(a.price_fcfa)} / {a.unit}</div>
              <div className="text-[11px] text-slate-500 mt-1">{a.description}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Payments & Invoices */}
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="cf-card p-5">
          <h3 className="font-display text-base font-bold mb-3">Historique des paiements</h3>
          <div className="space-y-2 text-xs">
            {payments.map((pay) => (
              <div key={pay.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-[#1F3560]/60 px-3.5 py-2.5">
                <div>
                  <div className="font-mono font-bold text-teal-600 dark:text-teal-300">{pay.reference}</div>
                  <div className="text-[11px] text-slate-500">{PAYMENT_METHOD_LABELS[pay.method]} · {formatDate(pay.created_at)}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold">{formatFCFA(pay.amount_fcfa)}</div>
                  <StatusBadge status={pay.status} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="cf-card p-5">
          <h3 className="font-display text-base font-bold mb-3 flex items-center gap-2">
            <Receipt className="h-4 w-4 text-cyan-400" /> Factures & reçus
          </h3>
          <div className="space-y-2 text-xs">
            {invoices.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-[#1F3560]/60 px-3.5 py-2.5">
                <div>
                  <div className="font-mono font-bold">{inv.invoice_number}</div>
                  <div className="text-[11px] text-slate-500">{inv.description} · {formatDate(inv.issued_at)}</div>
                </div>
                <div className="text-right">
                  <div className="font-bold">{formatFCFA(inv.amount_fcfa)}</div>
                  <StatusBadge status={inv.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Payment Modal */}
      <Modal
        open={payOpen}
        onClose={() => setPayOpen(false)}
        title="Régler mon abonnement ClinicFlow"
        subtitle="Sécurité : un abonnement n’est jamais activé sur une simple capture d’écran."
      >
        <form onSubmit={handlePay} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Formule</label>
            <select required value={payForm.plan_id} onChange={(e) => setPayForm({ ...payForm, plan_id: e.target.value })} className="cf-input text-xs">
              {plans.map((p) => (
                <option key={p.id} value={p.id}>{p.name} — {formatFCFA(p.price_fcfa)} / mois</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Moyen de paiement</label>
            <select value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })} className="cf-input text-xs">
              <option value="wave">Wave (paiement mobile)</option>
              <option value="orange_money">Orange Money</option>
              <option value="card">Visa / Mastercard</option>
              <option value="bank_transfer">Virement bancaire</option>
              <option value="manual">Dépôt / transfert manuel (validation Super Admin)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Référence transaction / opérateur *</label>
            <input
              required
              value={payForm.provider_transaction_id}
              onChange={(e) => setPayForm({ ...payForm, provider_transaction_id: e.target.value })}
              className="cf-input text-xs font-mono"
              placeholder="Ex : WAVE-TX-994820"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Note de vérification</label>
            <textarea
              rows={2}
              value={payForm.proof_note}
              onChange={(e) => setPayForm({ ...payForm, proof_note: e.target.value })}
              className="cf-input text-xs"
              placeholder="Nom de l’expéditeur ou détail du virement..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPayOpen(false)} className="cf-btn-secondary text-xs">Annuler</button>
            <button type="submit" className="cf-btn-primary text-xs">Soumettre le paiement</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
