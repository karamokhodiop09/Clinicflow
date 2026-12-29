import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Users, Plus, Search, FolderOpen, Phone, Calendar, MapPin, ShieldCheck } from 'lucide-react';
import { api, getApiError } from '../../api/client';
import { Modal } from '../../components/common/Modal';
import { UserAvatar } from '../../components/common/UserAvatar';
import { ProfilePhotoModal } from '../../components/common/ProfilePhotoModal';
import { useToast } from '../../components/common/Toast';
import { formatDate } from '../../utils/format';
import type { Patient } from '../../types';

export const PatientsPage: React.FC = () => {
  const { notify } = useToast();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState('');
  const [birthDateFilter, setBirthDateFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [avatarTarget, setAvatarTarget] = useState<Patient | null>(null);

  const [form, setForm] = useState({
    first_name: '',
    last_name: '',
    birth_date: '',
    gender: 'M',
    phone: '',
    email: '',
    address: '',
    city: 'Dakar',
    blood_group: '',
    allergies: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    consent_shared_record: true,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/patients', {
        params: {
          search: search || undefined,
          birth_date: birthDateFilter || undefined,
        },
      });
      setPatients(data.patients || []);
    } catch (err) {
      notify(getApiError(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, birthDateFilter, notify]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/patients', form);
      notify(`Dossier patient créé : ${data.patient.record_number}`, 'success');
      setCreateOpen(false);
      setForm({
        first_name: '', last_name: '', birth_date: '', gender: 'M', phone: '',
        email: '', address: '', city: 'Dakar', blood_group: '', allergies: '',
        emergency_contact_name: '', emergency_contact_phone: '', consent_shared_record: true,
      });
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
            <Users className="h-6 w-6 text-teal-400" /> Gestion des patients
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Dossier numérique unique au niveau de l’organisation · Accès contrôlé & traçabilité
          </p>
        </div>
        <button onClick={() => setCreateOpen(true)} className="cf-btn-primary text-xs">
          <Plus className="h-4 w-4" /> Nouveau dossier patient
        </button>
      </div>

      {/* Multi-criteria Search */}
      <div className="cf-card p-4 grid sm:grid-cols-12 gap-3">
        <div className="relative sm:col-span-8">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            placeholder="Rechercher par nom, prénom, téléphone ou numéro de dossier (ex: PAT-000125)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="cf-input !pl-10 text-xs"
          />
        </div>
        <div className="sm:col-span-4 flex items-center gap-2">
          <input
            type="date"
            value={birthDateFilter}
            onChange={(e) => setBirthDateFilter(e.target.value)}
            className="cf-input text-xs"
            title="Filtrer par date de naissance"
          />
          {birthDateFilter && (
            <button onClick={() => setBirthDateFilter('')} className="cf-btn-secondary !px-2.5 !py-2 text-xs">
              Effacer
            </button>
          )}
        </div>
      </div>

      {/* Patients Grid */}
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full py-12 text-center text-sm text-slate-500">Chargement des dossiers...</div>
        ) : patients.length === 0 ? (
          <div className="col-span-full cf-card py-12 text-center text-sm text-slate-500">
            Aucun patient trouvé pour ces critères.
          </div>
        ) : (
          patients.map((p) => (
            <div key={p.id} className="cf-card p-5 flex flex-col justify-between hover:border-teal-500/40">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => setAvatarTarget(p)}
                      className="group cursor-pointer rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                      title="Modifier la photo du patient"
                    >
                      <UserAvatar name={p.full_name} src={p.avatar_url} size="lg" editable />
                    </button>
                    <div className="min-w-0">
                      <span className="font-mono text-[11px] font-bold text-teal-600 dark:text-teal-300 bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 rounded-md">
                        {p.record_number}
                      </span>
                      <h3 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white truncate">
                        {p.full_name}
                      </h3>
                    </div>
                  </div>
                  {p.consent_shared_record && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-500 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-full shrink-0">
                      <ShieldCheck className="h-3 w-3" /> Multi-sites
                    </span>
                  )}
                </div>
                <div className="mt-3 space-y-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-teal-500" /> {p.phone}</div>
                  <div className="flex items-center gap-2"><Calendar className="h-3.5 w-3.5 text-teal-500" /> Né(e) le {formatDate(p.birth_date)} ({p.gender === 'M' ? 'H' : p.gender === 'F' ? 'F' : 'Autre'})</div>
                  <div className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-teal-500" /> {p.primary_clinic_name || p.city || 'Site principal'}</div>
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-[#1F3560]/60 flex items-center justify-between">
                <span className="text-[11px] text-slate-500">
                  <strong>{p.consultations_count ?? 0}</strong> consultation(s) · <strong>{p.appointments_count ?? 0}</strong> RDV
                </span>
                <Link
                  to={`/app/records?patient_id=${p.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline"
                >
                  <FolderOpen className="h-3.5 w-3.5" /> Dossier
                </Link>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Patient Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Créer un dossier patient unique"
        subtitle="Le numéro PAT-XXXXXX sera généré automatiquement."
        maxWidth="2xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <input required placeholder="Prénom *" value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} className="cf-input text-xs" />
            <input required placeholder="Nom *" value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} className="cf-input text-xs" />
            <input required type="date" value={form.birth_date} onChange={(e) => setForm({ ...form, birth_date: e.target.value })} className="cf-input text-xs" />
            <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="cf-input text-xs">
              <option value="M">Homme</option>
              <option value="F">Femme</option>
              <option value="O">Autre</option>
            </select>
            <input required placeholder="Téléphone *" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="cf-input text-xs" />
            <input type="email" placeholder="Email (optionnel)" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="cf-input text-xs" />
            <input placeholder="Adresse" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="cf-input text-xs" />
            <input placeholder="Ville" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="cf-input text-xs" />
            <input placeholder="Groupe sanguin (ex: O+)" value={form.blood_group} onChange={(e) => setForm({ ...form, blood_group: e.target.value })} className="cf-input text-xs" />
            <input placeholder="Allergies connues" value={form.allergies} onChange={(e) => setForm({ ...form, allergies: e.target.value })} className="cf-input text-xs" />
            <input placeholder="Contact d'urgence (nom)" value={form.emergency_contact_name} onChange={(e) => setForm({ ...form, emergency_contact_name: e.target.value })} className="cf-input text-xs" />
            <input placeholder="Contact d'urgence (tél.)" value={form.emergency_contact_phone} onChange={(e) => setForm({ ...form, emergency_contact_phone: e.target.value })} className="cf-input text-xs" />
          </div>
          <label className="flex items-start gap-2.5 rounded-xl border border-teal-500/30 bg-teal-500/5 p-3 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={form.consent_shared_record}
              onChange={(e) => setForm({ ...form, consent_shared_record: e.target.checked })}
              className="mt-0.5 accent-teal-500"
            />
            <span>
              <strong>Consentement partage inter-sites :</strong> autoriser les médecins habilités des autres établissements de l’organisation à consulter ce dossier (chaque accès est journalisé).
            </span>
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="cf-btn-secondary text-xs">Annuler</button>
            <button type="submit" className="cf-btn-primary text-xs">Créer le dossier</button>
          </div>
        </form>
      </Modal>

      <ProfilePhotoModal
        open={!!avatarTarget}
        onClose={() => setAvatarTarget(null)}
        targetUser={avatarTarget ? { id: avatarTarget.id, name: avatarTarget.full_name, role: 'patient', avatar_url: avatarTarget.avatar_url } : null}
        customEndpoint={avatarTarget ? `/patients/${avatarTarget.id}/avatar` : undefined}
        onUpdated={() => {
          load();
          setAvatarTarget(null);
        }}
      />
    </div>
  );
};
