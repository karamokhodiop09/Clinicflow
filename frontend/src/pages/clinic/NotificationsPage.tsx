import React, { useEffect, useState, useCallback } from 'react';
import { Bell, Send, RefreshCw, MessageSquare, Mail, Smartphone, BellRing } from 'lucide-react';
import { api, getApiError } from '../../api/client';
import { StatusBadge } from '../../components/common/Badges';
import { Modal } from '../../components/common/Modal';
import { useToast } from '../../components/common/Toast';
import { CHANNEL_LABELS, EVENT_TYPE_LABELS, formatDateTime } from '../../utils/format';
import type { NotificationItem } from '../../types';

export const NotificationsPage: React.FC = () => {
  const { notify } = useToast();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [channelFilter, setChannelFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [sendOpen, setSendOpen] = useState(false);

  const [form, setForm] = useState({
    recipient_name: '',
    recipient_contact: '',
    channel: 'whatsapp',
    event_type: 'appointment_reminder',
    message: 'Bonjour, rappel de votre rendez-vous demain à la clinique. Merci de vous présenter quelques minutes avant.',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/notifications', {
        params: { channel: channelFilter || undefined },
      });
      setItems(data.notifications || []);
    } catch (err) {
      notify(getApiError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [channelFilter, notify]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/notifications/send', form);
      notify(`Notification mise en file d’envoi (${CHANNEL_LABELS[form.channel]}).`, 'success');
      setSendOpen(false);
      load();
    } catch (err) {
      notify(getApiError(err), 'error');
    }
  };

  const getChannelIcon = (ch: string) => {
    if (ch === 'whatsapp') return <MessageSquare className="h-3.5 w-3.5 text-emerald-400" />;
    if (ch === 'sms') return <Smartphone className="h-3.5 w-3.5 text-cyan-400" />;
    if (ch === 'email') return <Mail className="h-3.5 w-3.5 text-indigo-400" />;
    return <BellRing className="h-3.5 w-3.5 text-amber-400" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Bell className="h-6 w-6 text-teal-400" /> Notifications automatiques
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            4 canaux intégrés : SMS, WhatsApp, Email & In-App · Envoi asynchrone via Laravel Queue
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="cf-btn-secondary text-xs">
            <RefreshCw className="h-3.5 w-3.5" /> Actualiser
          </button>
          <button onClick={() => setSendOpen(true)} className="cf-btn-primary text-xs">
            <Send className="h-3.5 w-3.5" /> Envoyer un message
          </button>
        </div>
      </div>

      {/* Channel filters */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: '', label: 'Tous les canaux' },
          { key: 'whatsapp', label: 'WhatsApp' },
          { key: 'sms', label: 'SMS' },
          { key: 'email', label: 'Email' },
          { key: 'app', label: 'In-App' },
        ].map((f) => (
          <button
            key={f.key}
            onClick={() => setChannelFilter(f.key)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              channelFilter === f.key ? 'cf-btn-primary !py-1.5' : 'cf-btn-secondary !py-1.5'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="cf-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-[#1F3560]/70 bg-slate-50 dark:bg-[#060D1E] text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Destinataire</th>
                <th className="px-4 py-3">Événement</th>
                <th className="px-4 py-3">Canal</th>
                <th className="px-4 py-3">Message</th>
                <th className="px-4 py-3">Tentatives</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-[#1F3560]/50">
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-500">Chargement...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-500">Aucune notification enregistrée.</td></tr>
              ) : (
                items.map((n) => (
                  <tr key={n.id} className="hover:bg-slate-50/70 dark:hover:bg-[#101E3A]/50">
                    <td className="px-4 py-3">
                      <div className="font-bold">{n.recipient_name}</div>
                      <div className="text-[11px] text-slate-500 font-mono">{n.recipient_contact}</div>
                    </td>
                    <td className="px-4 py-3 font-medium">{EVENT_TYPE_LABELS[n.event_type] || n.event_type}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        {getChannelIcon(n.channel)} {CHANNEL_LABELS[n.channel]}
                      </span>
                    </td>
                    <td className="px-4 py-3 max-w-xs truncate text-slate-600 dark:text-slate-300" title={n.message}>
                      {n.message}
                    </td>
                    <td className="px-4 py-3 font-mono text-center">{n.attempts}</td>
                    <td className="px-4 py-3"><StatusBadge status={n.status} /></td>
                    <td className="px-4 py-3 text-[11px] text-slate-500 whitespace-nowrap">{formatDateTime(n.created_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={sendOpen} onClose={() => setSendOpen(false)} title="Envoyer une notification manuelle">
        <form onSubmit={handleSend} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="Nom du patient *" value={form.recipient_name} onChange={(e) => setForm({ ...form, recipient_name: e.target.value })} className="cf-input text-xs" />
            <input required placeholder="Téléphone ou Email *" value={form.recipient_contact} onChange={(e) => setForm({ ...form, recipient_contact: e.target.value })} className="cf-input text-xs" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })} className="cf-input text-xs">
              <option value="whatsapp">WhatsApp</option>
              <option value="sms">SMS</option>
              <option value="email">Email</option>
              <option value="app">In-App</option>
            </select>
            <select value={form.event_type} onChange={(e) => setForm({ ...form, event_type: e.target.value })} className="cf-input text-xs">
              <option value="appointment_reminder">Rappel RDV</option>
              <option value="appointment_confirmed">Confirmation RDV</option>
              <option value="doctor_delay">Retard médecin</option>
              <option value="appointment_cancelled">Annulation</option>
            </select>
          </div>
          <textarea required rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="cf-input text-xs" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setSendOpen(false)} className="cf-btn-secondary text-xs">Annuler</button>
            <button type="submit" className="cf-btn-primary text-xs">Mettre en file d’envoi</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
