import React, { useEffect, useState, useCallback } from 'react';
import { Plus, CalendarDays, CheckCircle2, XCircle, RefreshCw, Search } from 'lucide-react';
import { api, getApiError } from '../../api/client';
import { StatusBadge } from '../../components/common/Badges';
import { Modal } from '../../components/common/Modal';
import { useToast } from '../../components/common/Toast';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/format';
import type { Appointment, Doctor, Service, Patient } from '../../types';

export const AppointmentsPage: React.FC = () => {
  const { activeClinic } = useAuth();
  const { notify } = useToast();

  const [view, setView] = useState<'day' | 'week' | 'month'>('day');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [search, setSearch] = useState('');
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [rescheduleForm, setRescheduleForm] = useState({ date: '', time: '' });

  const [form, setForm] = useState({
    patient_id: '',
    doctor_id: '',
    service_id: '',
    scheduled_date: new Date().toISOString().slice(0, 10),
    scheduled_time: '09:00',
    reason: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [aRes, dRes, pRes] = await Promise.all([
        api.get('/appointments', { params: { view, date, search: search || undefined } }),
        api.get('/staff/doctors'),
        api.get('/patients', { params: { per_page: 50 } }),
      ]);
      setAppointments(aRes.data.appointments || []);
      setDoctors(dRes.data.doctors || []);
      setServices(dRes.data.services || []);
      setPatients(pRes.data.patients || []);
    } catch (err) {
      notify(getApiError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [view, date, search, notify]);

  useEffect(() => {
    load();
    const h = () => load();
    window.addEventListener('clinicflow:clinic-changed', h);
    return () => window.removeEventListener('clinicflow:clinic-changed', h);
  }, [load, activeClinic?.id]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/appointments', form);
      notify(`Rendez-vous créé (${data.appointment.booking_code}) et confirmation envoyée.`, 'success');
      setCreateOpen(false);
      load();
    } catch (err) {
      notify(getApiError(err), 'error');
    }
  };

  const handleAction = async (id: number, action: 'confirm' | 'arrive' | 'cancel') => {
    try {
      await api.post(`/appointments/${id}/${action}`);
      const msgs = {
        confirm: 'Rendez-vous confirmé.',
        arrive: 'Présence confirmée — patient ajouté à la file d’attente !',
        cancel: 'Rendez-vous annulé et patient notifié.',
      };
      notify(msgs[action], action === 'cancel' ? 'info' : 'success');
      load();
    } catch (err) {
      notify(getApiError(err), 'error');
    }
  };

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget) return;
    try {
      await api.post(`/appointments/${rescheduleTarget.id}/reschedule`, {
        scheduled_date: rescheduleForm.date,
        scheduled_time: rescheduleForm.time,
      });
      notify('Rendez-vous reporté et notification envoyée.', 'success');
      setRescheduleTarget(null);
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
            <CalendarDays className="h-6 w-6 text-teal-400" /> Gestion des rendez-vous
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Planning centralisé · Anti-double réservation · Confirmation présence vers file d’attente
          </p>
        </div>
        <button onClick={() => setCreateOpen(true)} className="cf-btn-primary text-xs">
          <Plus className="h-4 w-4" /> Nouveau rendez-vous
        </button>
      </div>

      {/* Filters Bar */}
      <div className="cf-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(['day', 'week', 'month'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer transition-all ${
                view === v
                  ? 'bg-teal-500/20 text-teal-600 dark:text-teal-300 border border-teal-500/40'
                  : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-[#101E3A]'
              }`}
            >
              {v === 'day' ? 'Jour' : v === 'week' ? 'Semaine' : 'Mois'}
            </button>
          ))}
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="cf-input !w-auto !py-1.5 text-xs"
          />
        </div>
        <div className="relative md:w-72">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            placeholder="Code RDV, patient, téléphone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="cf-input !pl-9 !py-1.5 text-xs"
          />
        </div>
      </div>

      {/* Table */}
      <div className="cf-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-[#1F3560]/70 bg-slate-50 dark:bg-[#060D1E] text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Médecin / Service</th>
                <th className="px-4 py-3">Date & heure</th>
                <th className="px-4 py-3">Origine</th>
                <th className="px-4 py-3">Statut</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-[#1F3560]/50">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">Chargement...</td>
                </tr>
              ) : appointments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    Aucun rendez-vous sur cette période.
                  </td>
                </tr>
              ) : (
                appointments.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70 dark:hover:bg-[#101E3A]/50 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-teal-600 dark:text-teal-300">
                      {a.booking_code}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900 dark:text-white">{a.patient_name}</div>
                      <div className="text-[11px] text-slate-500">{a.patient_record_number} · {a.patient_phone}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold">{a.doctor_name}</div>
                      <div className="text-[11px] text-slate-500">{a.service_name}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-mono font-bold">{a.scheduled_time}</div>
                      <div className="text-[11px] text-slate-500">{formatDate(a.scheduled_date)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-[#101E3A] text-slate-600 dark:text-slate-300">
                        {a.source === 'online_guest'
                          ? 'Portail (invité)'
                          : a.source === 'online_account'
                          ? 'Portail (compte)'
                          : 'Secrétariat'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        {a.status === 'pending' && (
                          <button
                            onClick={() => handleAction(a.id, 'confirm')}
                            className="cf-btn-secondary !px-2.5 !py-1 text-[11px]"
                            title="Confirmer"
                          >
                            Confirmer
                          </button>
                        )}
                        {['pending', 'confirmed'].includes(a.status) && (
                          <>
                            <button
                              onClick={() => handleAction(a.id, 'arrive')}
                              className="cf-btn-primary !px-2.5 !py-1 text-[11px]"
                              title="Confirmer présence et envoyer en file"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Présent
                            </button>
                            <button
                              onClick={() => {
                                setRescheduleTarget(a);
                                setRescheduleForm({ date: a.scheduled_date, time: a.scheduled_time });
                              }}
                              className="cf-btn-secondary !p-1.5"
                              title="Reporter"
                            >
                              <RefreshCw className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleAction(a.id, 'cancel')}
                              className="cf-btn-danger !p-1.5"
                              title="Annuler"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                            </button>
                          </>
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

      {/* Create Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Nouveau rendez-vous">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Patient *</label>
            <select required value={form.patient_id} onChange={(e) => setForm({ ...form, patient_id: e.target.value })} className="cf-input text-xs">
              <option value="">Sélectionner un patient</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>{p.record_number} — {p.full_name} ({p.phone})</option>
              ))}
            </select>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Service *</label>
              <select required value={form.service_id} onChange={(e) => setForm({ ...form, service_id: e.target.value })} className="cf-input text-xs">
                <option value="">Choisir</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.duration_minutes} min)</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Médecin *</label>
              <select required value={form.doctor_id} onChange={(e) => setForm({ ...form, doctor_id: e.target.value })} className="cf-input text-xs">
                <option value="">Choisir</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>{d.name} ({d.specialty})</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Date *</label>
              <input type="date" required value={form.scheduled_date} onChange={(e) => setForm({ ...form, scheduled_date: e.target.value })} className="cf-input text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Heure *</label>
              <input type="time" required value={form.scheduled_time} onChange={(e) => setForm({ ...form, scheduled_time: e.target.value })} className="cf-input text-xs" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Motif</label>
            <input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} className="cf-input text-xs" placeholder="Ex : Contrôle annuel, fièvre..." />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="cf-btn-secondary text-xs">Annuler</button>
            <button type="submit" className="cf-btn-primary text-xs">Enregistrer & notifier</button>
          </div>
        </form>
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        open={!!rescheduleTarget}
        onClose={() => setRescheduleTarget(null)}
        title={`Reporter ${rescheduleTarget?.booking_code || ''}`}
      >
        <form onSubmit={handleReschedule} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Nouvelle date *</label>
              <input type="date" required value={rescheduleForm.date} onChange={(e) => setRescheduleForm({ ...rescheduleForm, date: e.target.value })} className="cf-input text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Nouvelle heure *</label>
              <input type="time" required value={rescheduleForm.time} onChange={(e) => setRescheduleForm({ ...rescheduleForm, time: e.target.value })} className="cf-input text-xs" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRescheduleTarget(null)} className="cf-btn-secondary text-xs">Annuler</button>
            <button type="submit" className="cf-btn-primary text-xs">Confirmer le report</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
