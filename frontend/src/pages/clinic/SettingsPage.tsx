import React, { useEffect, useState, useCallback } from 'react';
import { Settings, Building2, Plus, Save, ExternalLink } from 'lucide-react';
import { api, getApiError } from '../../api/client';
import { StatusBadge } from '../../components/common/Badges';
import { Modal } from '../../components/common/Modal';
import { useToast } from '../../components/common/Toast';
import { useAuth } from '../../context/AuthContext';
import type { Clinic } from '../../types';

export const SettingsPage: React.FC = () => {
  const { refreshUser } = useAuth();
  const { notify } = useToast();

  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [settings, setSettings] = useState({
    reminder_hours_before_1: 24,
    reminder_hours_before_2: 2,
    cancellation_notice_hours: 4,
    auto_sms_reminders: true,
    auto_whatsapp_reminders: true,
    auto_email_reminders: true,
    delay_alert_threshold_minutes: 15,
  });
  const [addSiteOpen, setAddSiteOpen] = useState(false);
  const [siteForm, setSiteForm] = useState({
    name: '', city: 'Saint-Louis', address: '', phone: '', email: '', opening_hours: '08h00 - 18h00',
  });

  const load = useCallback(async () => {
    try {
      const [cRes, sRes] = await Promise.all([
        api.get('/organization/clinics'),
        api.get('/clinic/settings'),
      ]);
      setClinics(cRes.data.clinics || []);
      if (sRes.data.settings) setSettings((prev) => ({ ...prev, ...sRes.data.settings }));
    } catch (err) {
      notify(getApiError(err), 'error');
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/clinic/settings', settings);
      notify('Paramètres de la clinique mis à jour.', 'success');
    } catch (err) {
      notify(getApiError(err), 'error');
    }
  };

  const handleAddSite = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/organization/clinics', siteForm);
      notify('Nouvel établissement ajouté à votre organisation !', 'success');
      setAddSiteOpen(false);
      await load();
      await refreshUser();
    } catch (err) {
      notify(getApiError(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
          <Settings className="h-6 w-6 text-teal-400" /> Paramètres & multi-établissements
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Gérez les annexes de votre groupe médical et les règles de rappels automatiques
        </p>
      </div>

      {/* Multi-site management */}
      <div className="cf-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="font-display text-base font-bold flex items-center gap-2">
            <Building2 className="h-5 w-5 text-teal-400" /> Établissements de l’organisation
          </h2>
          <button onClick={() => setAddSiteOpen(true)} className="cf-btn-primary !py-2 text-xs">
            <Plus className="h-4 w-4" /> Ajouter un établissement
          </button>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {clinics.map((c) => (
            <div key={c.id} className="rounded-xl border border-slate-200 dark:border-[#1F3560]/70 p-4 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-display font-bold text-sm">{c.name}</div>
                  <div className="text-xs text-teal-600 dark:text-teal-400">{c.city}</div>
                </div>
                <StatusBadge status={c.is_active ? 'active' : 'suspended'} label={c.is_main ? 'Principal' : c.is_active ? 'Actif' : 'Inactif'} />
              </div>
              <div className="text-[11px] text-slate-500 space-y-0.5">
                <div>{c.address}</div>
                <div>{c.phone} · {c.opening_hours}</div>
              </div>
              <a
                href={`/portal/${c.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-500 hover:underline pt-1"
              >
                /portal/{c.slug} <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ))}
        </div>
      </div>

      {/* Clinic Rules */}
      <form onSubmit={handleSaveSettings} className="cf-card p-6 space-y-5">
        <h2 className="font-display text-base font-bold">Règles de rappels & délais de réservation</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="block font-semibold mb-1">1er rappel (heures avant)</label>
            <input type="number" min={1} max={72} value={settings.reminder_hours_before_1} onChange={(e) => setSettings({ ...settings, reminder_hours_before_1: Number(e.target.value) })} className="cf-input text-xs" />
          </div>
          <div>
            <label className="block font-semibold mb-1">2e rappel (heures avant)</label>
            <input type="number" min={1} max={24} value={settings.reminder_hours_before_2} onChange={(e) => setSettings({ ...settings, reminder_hours_before_2: Number(e.target.value) })} className="cf-input text-xs" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Délai min. annulation (h)</label>
            <input type="number" min={0} max={48} value={settings.cancellation_notice_hours} onChange={(e) => setSettings({ ...settings, cancellation_notice_hours: Number(e.target.value) })} className="cf-input text-xs" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Seuil alerte retard (min)</label>
            <input type="number" min={5} max={120} value={settings.delay_alert_threshold_minutes} onChange={(e) => setSettings({ ...settings, delay_alert_threshold_minutes: Number(e.target.value) })} className="cf-input text-xs" />
          </div>
        </div>
        <div className="flex flex-wrap gap-5 text-xs">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={settings.auto_sms_reminders} onChange={(e) => setSettings({ ...settings, auto_sms_reminders: e.target.checked })} className="accent-teal-500" />
            Rappels SMS automatiques
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={settings.auto_whatsapp_reminders} onChange={(e) => setSettings({ ...settings, auto_whatsapp_reminders: e.target.checked })} className="accent-teal-500" />
            Rappels WhatsApp automatiques
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={settings.auto_email_reminders} onChange={(e) => setSettings({ ...settings, auto_email_reminders: e.target.checked })} className="accent-teal-500" />
            Rappels Email automatiques
          </label>
        </div>
        <button type="submit" className="cf-btn-primary text-xs">
          <Save className="h-4 w-4" /> Enregistrer les paramètres
        </button>
      </form>

      <Modal open={addSiteOpen} onClose={() => setAddSiteOpen(false)} title="Ajouter un établissement / annexe">
        <form onSubmit={handleAddSite} className="space-y-3">
          <input required placeholder="Nom de l'établissement *" value={siteForm.name} onChange={(e) => setSiteForm({ ...siteForm, name: e.target.value })} className="cf-input text-xs" />
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="Ville *" value={siteForm.city} onChange={(e) => setSiteForm({ ...siteForm, city: e.target.value })} className="cf-input text-xs" />
            <input required placeholder="Téléphone *" value={siteForm.phone} onChange={(e) => setSiteForm({ ...siteForm, phone: e.target.value })} className="cf-input text-xs" />
          </div>
          <input required placeholder="Adresse *" value={siteForm.address} onChange={(e) => setSiteForm({ ...siteForm, address: e.target.value })} className="cf-input text-xs" />
          <input placeholder="Horaires (ex: 08h00 - 18h00)" value={siteForm.opening_hours} onChange={(e) => setSiteForm({ ...siteForm, opening_hours: e.target.value })} className="cf-input text-xs" />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddSiteOpen(false)} className="cf-btn-secondary text-xs">Annuler</button>
            <button type="submit" className="cf-btn-primary text-xs">Créer le site</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
