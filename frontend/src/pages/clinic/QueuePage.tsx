import React, { useEffect, useState, useCallback } from 'react';
import {
  ListOrdered,
  Ticket,
  BellRing,
  Play,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { api, getApiError } from '../../api/client';
import { StatusBadge, TypeBadge, PriorityBadge } from '../../components/common/Badges';
import { Modal } from '../../components/common/Modal';
import { useToast } from '../../components/common/Toast';
import { useAuth } from '../../context/AuthContext';
import type { QueueTicket, Service, Doctor, Patient } from '../../types';

export const QueuePage: React.FC = () => {
  const { activeClinic, hasRole } = useAuth();
  const { notify } = useToast();

  const [tickets, setTickets] = useState<QueueTicket[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [serviceFilter, setServiceFilter] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const [walkinOpen, setWalkinOpen] = useState(false);
  const [delayOpen, setDelayOpen] = useState(false);
  const [delayForm, setDelayForm] = useState({ doctor_id: '', delay_minutes: '20', reason: 'Consultation précédente prolongée' });
  const [walkinForm, setWalkinForm] = useState({
    patient_id: '',
    new_first_name: '',
    new_last_name: '',
    new_phone: '',
    service_id: '',
    doctor_id: '',
    priority_medical: 'normal',
    priority_admin: 'normal',
    notes: '',
  });
  const [createNewPatient, setCreateNewPatient] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [qRes, dRes, pRes] = await Promise.all([
        api.get('/queue', { params: { service_id: serviceFilter || undefined } }),
        api.get('/staff/doctors'),
        api.get('/patients', { params: { per_page: 50 } }),
      ]);
      setTickets(qRes.data.tickets || []);
      setServices(dRes.data.services || []);
      setDoctors(dRes.data.doctors || []);
      setPatients(pRes.data.patients || []);
    } catch (err) {
      notify(getApiError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [serviceFilter, notify]);

  useEffect(() => {
    load();
    const h = () => load();
    window.addEventListener('clinicflow:clinic-changed', h);
    return () => window.removeEventListener('clinicflow:clinic-changed', h);
  }, [load, activeClinic?.id]);

  const handleCreateWalkin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = createNewPatient
        ? {
            create_patient: true,
            first_name: walkinForm.new_first_name,
            last_name: walkinForm.new_last_name,
            phone: walkinForm.new_phone,
            service_id: walkinForm.service_id,
            doctor_id: walkinForm.doctor_id || undefined,
            priority_medical: walkinForm.priority_medical,
            priority_admin: walkinForm.priority_admin,
            notes: walkinForm.notes,
          }
        : {
            patient_id: walkinForm.patient_id,
            service_id: walkinForm.service_id,
            doctor_id: walkinForm.doctor_id || undefined,
            priority_medical: walkinForm.priority_medical,
            priority_admin: walkinForm.priority_admin,
            notes: walkinForm.notes,
          };
      const { data } = await api.post('/queue/tickets', payload);
      notify(
        `Ticket ${data.ticket.ticket_number} généré ! Estimation : ~${data.ticket.estimated_time} (${data.ticket.patients_ahead} devant).`,
        'success'
      );
      setWalkinOpen(false);
      load();
    } catch (err) {
      notify(getApiError(err), 'error');
    }
  };

  const handleCallNext = async () => {
    try {
      const { data } = await api.post('/queue/call-next', {
        service_id: serviceFilter || undefined,
      });
      notify(`Patient appelé : ${data.ticket.ticket_number} — ${data.ticket.patient_name}`, 'success');
      load();
    } catch (err) {
      notify(getApiError(err, 'Aucun patient en attente.'), 'info');
    }
  };

  const handleTicketAction = async (id: number, action: 'start' | 'complete' | 'call') => {
    try {
      await api.post(`/queue/tickets/${id}/${action}`);
      const msgs = {
        call: 'Patient appelé.',
        start: 'Consultation démarrée.',
        complete: 'Consultation terminée — file recalculée.',
      };
      notify(msgs[action], 'success');
      load();
    } catch (err) {
      notify(getApiError(err), 'error');
    }
  };

  const handleReportDelay = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/queue/report-delay', {
        doctor_id: delayForm.doctor_id,
        delay_minutes: Number(delayForm.delay_minutes),
        reason: delayForm.reason,
      });
      notify(`Retard propagé : ${data.affected_count} ticket(s) recalculé(s) et patients notifiés.`, 'info');
      setDelayOpen(false);
      load();
    } catch (err) {
      notify(getApiError(err), 'error');
    }
  };

  const stats = {
    waiting: tickets.filter((t) => t.status === 'waiting').length,
    called: tickets.filter((t) => t.status === 'called').length,
    inConsultation: tickets.filter((t) => t.status === 'in_consultation').length,
    urgent: tickets.filter((t) => t.priority_medical === 'urgent' && t.status !== 'completed').length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
            <ListOrdered className="h-6 w-6 text-teal-400" /> File d’attente intelligente
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Tableau commun RDV & Sans RDV · Insertion intelligente · Priorité médicale distincte de la priorité admin
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setDelayOpen(true)} className="cf-btn-secondary text-xs">
            <Clock className="h-4 w-4 text-amber-400" /> Signaler un retard
          </button>
          <button onClick={() => setWalkinOpen(true)} className="cf-btn-secondary text-xs">
            <Ticket className="h-4 w-4 text-cyan-400" /> Ticket sans RDV
          </button>
          <button onClick={handleCallNext} className="cf-btn-primary text-xs">
            <BellRing className="h-4 w-4" /> Appeler le suivant
          </button>
        </div>
      </div>

      {/* Live counters */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'En attente', val: stats.waiting, cls: 'text-amber-500' },
          { label: 'Appelés', val: stats.called, cls: 'text-violet-400' },
          { label: 'En consultation', val: stats.inConsultation, cls: 'text-sky-400' },
          { label: 'Urgences médicales', val: stats.urgent, cls: 'text-rose-500' },
        ].map((c) => (
          <div key={c.label} className="cf-card p-4">
            <div className="text-[11px] uppercase tracking-wider text-slate-500">{c.label}</div>
            <div className={`mt-1 font-display text-2xl font-extrabold ${c.cls}`}>{c.val}</div>
          </div>
        ))}
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setServiceFilter('')}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              serviceFilter === '' ? 'cf-btn-primary !py-1.5' : 'cf-btn-secondary !py-1.5'
            }`}
          >
            Tous les services
          </button>
          {services.map((s) => (
            <button
              key={s.id}
              onClick={() => setServiceFilter(String(s.id))}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                serviceFilter === String(s.id) ? 'cf-btn-primary !py-1.5' : 'cf-btn-secondary !py-1.5'
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>
        <button onClick={load} className="cf-btn-secondary !py-1.5 !px-3 text-xs">
          <RefreshCw className="h-3.5 w-3.5" /> Actualiser
        </button>
      </div>

      {/* Unified Queue Table */}
      <div className="cf-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-[#1F3560]/70 bg-slate-50 dark:bg-[#060D1E] text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Ticket</th>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Service / Médecin</th>
                <th className="px-4 py-3">Heure / Estimation</th>
                <th className="px-4 py-3">Priorité</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-[#1F3560]/50">
              {loading ? (
                <tr><td colSpan={8} className="px-4 py-10 text-center text-slate-500">Chargement de la file...</td></tr>
              ) : tickets.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-10 text-center text-slate-500">Aucun ticket dans la file aujourd’hui.</td></tr>
              ) : (
                tickets.map((t) => (
                  <tr
                    key={t.id}
                    className={`transition-colors ${
                      t.priority_medical === 'urgent' && t.status !== 'completed'
                        ? 'bg-rose-500/5 hover:bg-rose-500/10'
                        : 'hover:bg-slate-50/70 dark:hover:bg-[#101E3A]/50'
                    }`}
                  >
                    <td className="px-4 py-3">
                      <span className="font-mono text-sm font-extrabold text-teal-600 dark:text-teal-300 bg-teal-500/10 border border-teal-500/20 px-2.5 py-1 rounded-lg">
                        {t.ticket_number}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900 dark:text-white">{t.patient_name}</div>
                      <div className="text-[11px] text-slate-500">{t.patient_record_number}</div>
                    </td>
                    <td className="px-4 py-3"><TypeBadge type={t.type} /></td>
                    <td className="px-4 py-3">
                      <div className="font-semibold">{t.service_name}</div>
                      <div className="text-[11px] text-slate-500">{t.doctor_name || 'Prochain médecin dispo.'}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-mono font-bold">
                        {t.type === 'walk_in' ? `~${t.estimated_time}` : t.estimated_time}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {t.type === 'walk_in' ? 'Estimation dynamique' : 'Créneau RDV'}
                        {t.delay_minutes > 0 && (
                          <span className="ml-1 text-amber-500 font-bold">(+{t.delay_minutes} min)</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <PriorityBadge medical={t.priority_medical} admin={t.priority_admin} />
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {t.status === 'waiting' && (
                          <button
                            onClick={() => handleTicketAction(t.id, 'call')}
                            className="cf-btn-secondary !px-2.5 !py-1 text-[11px]"
                          >
                            <BellRing className="h-3.5 w-3.5" /> Appeler
                          </button>
                        )}
                        {['waiting', 'called'].includes(t.status) && (
                          <button
                            onClick={() => handleTicketAction(t.id, 'start')}
                            className="cf-btn-primary !px-2.5 !py-1 text-[11px]"
                          >
                            <Play className="h-3.5 w-3.5" /> Démarrer
                          </button>
                        )}
                        {t.status === 'in_consultation' && (
                          <button
                            onClick={() => handleTicketAction(t.id, 'complete')}
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Terminer
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-[#1F3560]/60 bg-white/60 dark:bg-[#0B152B]/60 p-3.5 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 text-teal-400 shrink-0" />
        <span>
          <strong>Règle métier :</strong> ClinicFlow ne promet jamais une heure exacte aux patients sans rendez-vous. L’heure affichée (~) est une estimation recalculée automatiquement selon l’avancement des consultations et les urgences médicales.
        </span>
      </div>

      {/* Create Walk-in Ticket Modal */}
      <Modal
        open={walkinOpen}
        onClose={() => setWalkinOpen(false)}
        title="Créer un ticket numérique (Sans RDV)"
        subtitle="Attribution automatique du numéro selon le service"
      >
        <form onSubmit={handleCreateWalkin} className="space-y-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setCreateNewPatient(false)}
              className={`flex-1 rounded-xl py-2 text-xs font-semibold cursor-pointer ${!createNewPatient ? 'cf-btn-primary' : 'cf-btn-secondary'}`}
            >
              Patient existant
            </button>
            <button
              type="button"
              onClick={() => setCreateNewPatient(true)}
              className={`flex-1 rounded-xl py-2 text-xs font-semibold cursor-pointer ${createNewPatient ? 'cf-btn-primary' : 'cf-btn-secondary'}`}
            >
              Nouveau patient
            </button>
          </div>

          {!createNewPatient ? (
            <div>
              <label className="block text-xs font-semibold mb-1">Rechercher / choisir le patient *</label>
              <select
                required
                value={walkinForm.patient_id}
                onChange={(e) => setWalkinForm({ ...walkinForm, patient_id: e.target.value })}
                className="cf-input text-xs"
              >
                <option value="">Sélectionner un dossier</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>{p.record_number} — {p.full_name} ({p.phone})</option>
                ))}
              </select>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              <input required placeholder="Prénom *" value={walkinForm.new_first_name} onChange={(e) => setWalkinForm({ ...walkinForm, new_first_name: e.target.value })} className="cf-input text-xs" />
              <input required placeholder="Nom *" value={walkinForm.new_last_name} onChange={(e) => setWalkinForm({ ...walkinForm, new_last_name: e.target.value })} className="cf-input text-xs" />
              <input required placeholder="Téléphone *" value={walkinForm.new_phone} onChange={(e) => setWalkinForm({ ...walkinForm, new_phone: e.target.value })} className="cf-input text-xs sm:col-span-2" />
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Service demandé *</label>
              <select
                required
                value={walkinForm.service_id}
                onChange={(e) => setWalkinForm({ ...walkinForm, service_id: e.target.value })}
                className="cf-input text-xs"
              >
                <option value="">Choisir</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} (Préfixe {s.prefix})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Médecin (optionnel)</label>
              <select
                value={walkinForm.doctor_id}
                onChange={(e) => setWalkinForm({ ...walkinForm, doctor_id: e.target.value })}
                className="cf-input text-xs"
              >
                <option value="">Premier médecin disponible</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Priorité médicale {hasRole('doctor', 'clinic_admin', 'org_admin') ? '' : '(décidée par soignant)'}</label>
              <select
                value={walkinForm.priority_medical}
                onChange={(e) => setWalkinForm({ ...walkinForm, priority_medical: e.target.value })}
                className="cf-input text-xs"
              >
                <option value="normal">Standard</option>
                <option value="priority">Priorité médicale</option>
                <option value="urgent">Urgence médicale</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Priorité administrative</label>
              <select
                value={walkinForm.priority_admin}
                onChange={(e) => setWalkinForm({ ...walkinForm, priority_admin: e.target.value })}
                className="cf-input text-xs"
              >
                <option value="normal">Standard</option>
                <option value="elderly">Personne âgée</option>
                <option value="pregnant">Femme enceinte</option>
                <option value="vip">VIP</option>
              </select>
            </div>
          </div>

          <textarea
            rows={2}
            placeholder="Notes d'accueil..."
            value={walkinForm.notes}
            onChange={(e) => setWalkinForm({ ...walkinForm, notes: e.target.value })}
            className="cf-input text-xs"
          />

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setWalkinOpen(false)} className="cf-btn-secondary text-xs">Annuler</button>
            <button type="submit" className="cf-btn-primary text-xs">Générer le ticket</button>
          </div>
        </form>
      </Modal>

      {/* Delay modal */}
      <Modal
        open={delayOpen}
        onClose={() => setDelayOpen(false)}
        title="Signaler un retard médecin"
        subtitle="Recalcule les estimations et notifie automatiquement les patients concernés"
      >
        <form onSubmit={handleReportDelay} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Médecin *</label>
            <select required value={delayForm.doctor_id} onChange={(e) => setDelayForm({ ...delayForm, doctor_id: e.target.value })} className="cf-input text-xs">
              <option value="">Sélectionner</option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Retard estimé (minutes) *</label>
            <input type="number" min={5} max={180} required value={delayForm.delay_minutes} onChange={(e) => setDelayForm({ ...delayForm, delay_minutes: e.target.value })} className="cf-input text-xs" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Motif communiqué</label>
            <input value={delayForm.reason} onChange={(e) => setDelayForm({ ...delayForm, reason: e.target.value })} className="cf-input text-xs" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDelayOpen(false)} className="cf-btn-secondary text-xs">Annuler</button>
            <button type="submit" className="cf-btn-primary text-xs">Propager & notifier</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
