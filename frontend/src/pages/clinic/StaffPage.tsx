import React, { useEffect, useState, useCallback } from 'react';
import { UserCog, Plus, CalendarClock, Shield, Camera } from 'lucide-react';
import { api, getApiError } from '../../api/client';
import { StatusBadge } from '../../components/common/Badges';
import { Modal } from '../../components/common/Modal';
import { UserAvatar } from '../../components/common/UserAvatar';
import { ProfilePhotoModal } from '../../components/common/ProfilePhotoModal';
import { useToast } from '../../components/common/Toast';
import { useAuth } from '../../context/AuthContext';
import { DAY_NAMES, ROLE_LABELS } from '../../utils/format';
import type { Doctor, Service, User, Schedule, ScheduleException } from '../../types';

export const StaffPage: React.FC = () => {
  const { hasRole } = useAuth();
  const { notify } = useToast();

  const [tab, setTab] = useState<'doctors' | 'staff' | 'schedules'>('doctors');
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [staff, setStaff] = useState<User[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [exceptions, setExceptions] = useState<ScheduleException[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<number | ''>('');

  const [createStaffOpen, setCreateStaffOpen] = useState(false);
  const [excOpen, setExcOpen] = useState(false);
  const [avatarTarget, setAvatarTarget] = useState<{ id: number; name: string; role: string; avatar_url?: string | null } | null>(null);

  const [staffForm, setStaffForm] = useState({
    name: '', email: '', phone: '', password: 'password', role: 'doctor', specialty: 'Médecine générale', consultation_duration: 20, service_id: '',
  });
  const [excForm, setExcForm] = useState({
    doctor_id: '', date: new Date().toISOString().slice(0, 10), type: 'absence', reason: '',
  });

  const load = useCallback(async () => {
    try {
      const [dRes, sRes, exRes] = await Promise.all([
        api.get('/staff/doctors'),
        api.get('/staff'),
        api.get('/schedules/exceptions'),
      ]);
      const docList: Doctor[] = dRes.data.doctors || [];
      setDoctors(docList);
      setServices(dRes.data.services || []);
      setStaff(sRes.data.users || []);
      setExceptions(exRes.data.exceptions || []);
      if (docList.length && !selectedDocId) {
        setSelectedDocId(docList[0].id);
      }
    } catch (err) {
      notify(getApiError(err), 'error');
    }
  }, [notify, selectedDocId]);

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!selectedDocId) return;
    api.get('/schedules', { params: { doctor_id: selectedDocId } }).then(({ data }) => {
      setSchedules(data.schedules || []);
    });
  }, [selectedDocId]);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/staff', staffForm);
      notify('Compte personnel créé avec succès.', 'success');
      setCreateStaffOpen(false);
      load();
    } catch (err) {
      notify(getApiError(err), 'error');
    }
  };

  const handleCreateException = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/schedules/exceptions', {
        ...excForm,
        doctor_id: excForm.doctor_id || selectedDocId,
      });
      notify('Absence / blocage enregistré dans le planning hybride.', 'success');
      setExcOpen(false);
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
            <UserCog className="h-6 w-6 text-teal-400" /> Médecins, personnel & planning hybride
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Horaires généraux définis par l’administrateur · Disponibilités ajustables par chaque médecin
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setExcOpen(true)} className="cf-btn-secondary text-xs">
            <CalendarClock className="h-4 w-4 text-amber-400" /> Signaler une absence
          </button>
          {hasRole('org_admin', 'clinic_admin') && (
            <button onClick={() => setCreateStaffOpen(true)} className="cf-btn-primary text-xs">
              <Plus className="h-4 w-4" /> Ajouter un compte
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-2">
        {[
          { key: 'doctors', label: 'Médecins' },
          { key: 'schedules', label: 'Planning hebdomadaire' },
          { key: 'staff', label: 'Tous les comptes & rôles' },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as typeof tab)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer ${
              tab === t.key ? 'cf-btn-primary' : 'cf-btn-secondary'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'doctors' && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {doctors.map((d) => (
            <div key={d.id} className="cf-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  {hasRole('org_admin', 'clinic_admin') ? (
                    <button
                      type="button"
                      onClick={() => setAvatarTarget({ id: d.user_id, name: d.name, role: 'doctor', avatar_url: d.avatar_url })}
                      className="group cursor-pointer rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                      title="Modifier la photo du médecin"
                    >
                      <UserAvatar name={d.name} src={d.avatar_url} size="lg" editable />
                    </button>
                  ) : (
                    <UserAvatar name={d.name} src={d.avatar_url} size="lg" />
                  )}
                  <div>
                    <h3 className="font-display font-bold text-sm">{d.name}</h3>
                    <div className="text-xs text-teal-600 dark:text-teal-400">{d.specialty}</div>
                  </div>
                </div>
                <StatusBadge status={d.is_active ? 'active' : 'suspended'} label={d.is_active ? 'Actif' : 'Inactif'} />
              </div>
              <div className="text-xs text-slate-500 space-y-1">
                <div>{d.email} · {d.phone || '—'}</div>
                <div>Durée standard : <strong>{d.consultation_duration} min</strong></div>
                <div>Services : {d.services.map((s) => s.name).join(', ') || '—'}</div>
                <div>Sites : {d.clinics.map((c) => c.city).join(', ') || '—'}</div>
              </div>
              <button
                onClick={() => {
                  setSelectedDocId(d.id);
                  setTab('schedules');
                }}
                className="cf-btn-secondary w-full !py-2 text-xs"
              >
                Voir le planning
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'schedules' && (
        <div className="space-y-4">
          <div className="cf-card p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm font-bold">Planning hebdomadaire</div>
            <select
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(Number(e.target.value))}
              className="cf-input !w-auto text-xs font-semibold"
            >
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>{d.name} — {d.specialty}</option>
              ))}
            </select>
          </div>
          <div className="cf-card overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-[#1F3560]/70 bg-slate-50 dark:bg-[#060D1E] text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Jour</th>
                  <th className="px-4 py-3">Matin</th>
                  <th className="px-4 py-3">Après-midi</th>
                  <th className="px-4 py-3">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-[#1F3560]/50">
                {schedules.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">Aucun horaire défini.</td></tr>
                ) : (
                  schedules.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-3 font-bold">{DAY_NAMES[s.day_of_week]}</td>
                      <td className="px-4 py-3 font-mono">
                        {s.morning_start && s.morning_end ? `${s.morning_start} – ${s.morning_end}` : '—'}
                      </td>
                      <td className="px-4 py-3 font-mono">
                        {s.afternoon_start && s.afternoon_end ? `${s.afternoon_start} – ${s.afternoon_end}` : '—'}
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={s.status} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {exceptions.length > 0 && (
            <div className="cf-card p-5">
              <h3 className="font-display text-sm font-bold mb-3">Congés, réunions & absences signalées</h3>
              <div className="space-y-2 text-xs">
                {exceptions.map((ex) => (
                  <div key={ex.id} className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-[#1F3560]/60 px-3.5 py-2.5">
                    <div>
                      <strong>{ex.doctor_name}</strong> · {ex.date} ({ex.type}) — {ex.reason || 'Non précisé'}
                    </div>
                    <StatusBadge status={ex.status} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'staff' && (
        <div className="cf-card overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-[#1F3560]/70 bg-slate-50 dark:bg-[#060D1E] text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Nom</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Rôle</th>
                <th className="px-4 py-3">Téléphone</th>
                <th className="px-4 py-3">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-[#1F3560]/50">
              {staff.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-bold">
                    <div className="flex items-center gap-2.5">
                      <UserAvatar name={u.name} src={u.avatar_url} size="sm" />
                      <span>{u.name}</span>
                      {hasRole('org_admin', 'clinic_admin') && (
                        <button
                          type="button"
                          onClick={() => setAvatarTarget({ id: u.id, name: u.name, role: u.role, avatar_url: u.avatar_url })}
                          title="Modifier la photo"
                          className="ml-1 rounded-lg p-1 text-slate-400 hover:bg-teal-500/15 hover:text-teal-500 transition-colors cursor-pointer"
                        >
                          <Camera className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/10 border border-teal-500/25 px-2.5 py-0.5 text-[11px] font-semibold text-teal-600 dark:text-teal-300">
                      <Shield className="h-3 w-3" /> {ROLE_LABELS[u.role] || u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3">{u.phone || '—'}</td>
                  <td className="px-4 py-3"><StatusBadge status={u.is_active ? 'active' : 'suspended'} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Staff Modal */}
      <Modal open={createStaffOpen} onClose={() => setCreateStaffOpen(false)} title="Ajouter un membre du personnel">
        <form onSubmit={handleCreateStaff} className="space-y-3">
          <input required placeholder="Nom complet *" value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} className="cf-input text-xs" />
          <div className="grid grid-cols-2 gap-3">
            <input required type="email" placeholder="Email *" value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} className="cf-input text-xs" />
            <input placeholder="Téléphone" value={staffForm.phone} onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })} className="cf-input text-xs" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select value={staffForm.role} onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })} className="cf-input text-xs">
              <option value="doctor">Médecin</option>
              <option value="secretary">Secrétaire</option>
              <option value="clinic_admin">Admin clinique</option>
            </select>
            <input required type="password" minLength={8} placeholder="Mot de passe" value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} className="cf-input text-xs" />
          </div>
          {staffForm.role === 'doctor' && (
            <div className="grid grid-cols-2 gap-3">
              <input placeholder="Spécialité" value={staffForm.specialty} onChange={(e) => setStaffForm({ ...staffForm, specialty: e.target.value })} className="cf-input text-xs" />
              <select value={staffForm.service_id} onChange={(e) => setStaffForm({ ...staffForm, service_id: e.target.value })} className="cf-input text-xs">
                <option value="">Service principal</option>
                {services.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateStaffOpen(false)} className="cf-btn-secondary text-xs">Annuler</button>
            <button type="submit" className="cf-btn-primary text-xs">Créer le compte</button>
          </div>
        </form>
      </Modal>

      {/* Exception Modal */}
      <Modal open={excOpen} onClose={() => setExcOpen(false)} title="Signaler une absence / bloquer une période">
        <form onSubmit={handleCreateException} className="space-y-3">
          <select value={excForm.doctor_id || selectedDocId} onChange={(e) => setExcForm({ ...excForm, doctor_id: e.target.value })} className="cf-input text-xs">
            {doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input type="date" required value={excForm.date} onChange={(e) => setExcForm({ ...excForm, date: e.target.value })} className="cf-input text-xs" />
            <select value={excForm.type} onChange={(e) => setExcForm({ ...excForm, type: e.target.value })} className="cf-input text-xs">
              <option value="absence">Absence</option>
              <option value="leave">Congé</option>
              <option value="meeting">Réunion</option>
              <option value="block">Blocage perso</option>
            </select>
          </div>
          <input placeholder="Motif..." value={excForm.reason} onChange={(e) => setExcForm({ ...excForm, reason: e.target.value })} className="cf-input text-xs" />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setExcOpen(false)} className="cf-btn-secondary text-xs">Annuler</button>
            <button type="submit" className="cf-btn-primary text-xs">Enregistrer</button>
          </div>
        </form>
      </Modal>

      <ProfilePhotoModal
        open={!!avatarTarget}
        onClose={() => setAvatarTarget(null)}
        targetUser={avatarTarget}
        onUpdated={() => {
          load();
          setAvatarTarget(null);
        }}
      />
    </div>
  );
};
