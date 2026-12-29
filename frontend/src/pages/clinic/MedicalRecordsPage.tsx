import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FolderLock, ShieldCheck, FileText, Lock, Stethoscope, Calendar, AlertTriangle } from 'lucide-react';
import { api, getApiError } from '../../api/client';
import { StatusBadge } from '../../components/common/Badges';
import { UserAvatar } from '../../components/common/UserAvatar';
import { ProfilePhotoModal } from '../../components/common/ProfilePhotoModal';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/Toast';
import { formatDate, formatDateTime } from '../../utils/format';
import type { Patient, Consultation, Appointment, MedicalDocument, AuditLog } from '../../types';

interface RecordPayload {
  patient: Patient;
  access_level: 'full_medical' | 'administrative_only';
  consultations: Consultation[];
  appointments: Appointment[];
  documents: MedicalDocument[];
  audit_trail: AuditLog[];
}

export const MedicalRecordsPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const { notify } = useToast();

  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedId, setSelectedId] = useState<string>(params.get('patient_id') || '');
  const [record, setRecord] = useState<RecordPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);

  useEffect(() => {
    api.get('/patients', { params: { per_page: 50 } }).then(({ data }) => {
      const list = data.patients || [];
      setPatients(list);
      if (!selectedId && list.length > 0) {
        setSelectedId(String(list[0].id));
      }
    });
  }, []);

  const loadRecord = useCallback(async (id: string) => {
    if (!id) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/patients/${id}/record`);
      setRecord(data);
    } catch (err) {
      notify(getApiError(err, 'Accès refusé au dossier médical.'), 'error');
      setRecord(null);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    if (selectedId) {
      loadRecord(selectedId);
      setParams({ patient_id: selectedId }, { replace: true });
    }
  }, [selectedId, loadRecord, setParams]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
            <FolderLock className="h-6 w-6 text-teal-400" /> Dossiers médicaux sécurisés
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Dossier centralisé multi-sites · Chaque consultation et modification est journalisée
          </p>
        </div>
        <select
          value={selectedId}
          onChange={(e) => setSelectedId(e.target.value)}
          className="cf-input sm:w-80 text-xs font-semibold"
        >
          {patients.map((p) => (
            <option key={p.id} value={p.id}>
              {p.record_number} — {p.full_name}
            </option>
          ))}
        </select>
      </div>

      {loading || !record ? (
        <div className="cf-card p-10 text-center text-sm text-slate-500">
          {loading ? 'Chargement sécurisé & journalisation...' : 'Sélectionnez un patient.'}
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-5">
          {/* Patient Summary Card */}
          <div className="lg:col-span-4 space-y-4">
            <div className="cf-card p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-teal-600 dark:text-teal-300 bg-teal-500/10 border border-teal-500/20 px-2.5 py-1 rounded-lg">
                  {record.patient.record_number}
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-500 bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-full">
                  <ShieldCheck className="h-3 w-3" /> Chiffré & tracé
                </span>
              </div>
              <div className="flex items-center gap-3.5 mt-3">
                <button
                  type="button"
                  onClick={() => setAvatarOpen(true)}
                  className="group cursor-pointer rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                  title="Modifier la photo du patient"
                >
                  <UserAvatar name={record.patient.full_name} src={record.patient.avatar_url} size="lg" editable />
                </button>
                <h2 className="font-display text-xl font-extrabold">{record.patient.full_name}</h2>
              </div>
              <div className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <div><strong>Téléphone :</strong> {record.patient.phone}</div>
                <div><strong>Naissance :</strong> {formatDate(record.patient.birth_date)}</div>
                <div><strong>Adresse :</strong> {record.patient.address || '—'} ({record.patient.city})</div>
                <div><strong>Établissement d’origine :</strong> {record.patient.primary_clinic_name}</div>
                {record.access_level === 'full_medical' && (
                  <>
                    <div><strong>Groupe sanguin :</strong> {record.patient.blood_group || 'Non renseigné'}</div>
                    <div><strong>Allergies :</strong> {record.patient.allergies || 'Aucune signalée'}</div>
                  </>
                )}
              </div>
            </div>

            {record.access_level === 'administrative_only' && (
              <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs flex items-start gap-2.5">
                <Lock className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-amber-700 dark:text-amber-300">Accès administratif limité</strong>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">
                    Votre rôle ({user?.role}) ne permet pas de consulter les diagnostics, prescriptions et observations médicales.
                  </p>
                </div>
              </div>
            )}

            {/* Audit Trail */}
            <div className="cf-card p-5">
              <h3 className="font-display text-sm font-bold mb-3 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-cyan-400" /> Traçabilité des accès
              </h3>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {record.audit_trail.length === 0 ? (
                  <p className="text-xs text-slate-500">Aucun accès journalisé.</p>
                ) : (
                  record.audit_trail.map((log) => (
                    <div key={log.id} className="rounded-xl border border-slate-200/70 dark:border-[#1F3560]/60 p-2.5 text-[11px]">
                      <div className="font-bold text-slate-800 dark:text-slate-200">{log.user_name}</div>
                      <div className="text-slate-500">{log.description}</div>
                      <div className="mt-1 text-[10px] font-mono text-teal-500">
                        {formatDateTime(log.created_at)} · {log.clinic_name || 'Plateforme'}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Medical History & Appointments */}
          <div className="lg:col-span-8 space-y-5">
            {record.access_level === 'full_medical' && (
              <div className="cf-card p-5">
                <h3 className="font-display text-base font-bold mb-4 flex items-center gap-2">
                  <Stethoscope className="h-4 w-4 text-teal-400" /> Historique des consultations (inter-sites)
                </h3>
                {record.consultations.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">Aucune consultation enregistrée.</p>
                ) : (
                  <div className="space-y-3">
                    {record.consultations.map((c) => (
                      <div key={c.id} className="rounded-xl border border-slate-200 dark:border-[#1F3560]/70 bg-slate-50/70 dark:bg-[#060D1E] p-4 text-xs space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-teal-600 dark:text-teal-300">
                            {c.doctor_name} · {c.clinic_name}
                          </span>
                          <span className="text-[11px] text-slate-500 font-mono">{formatDateTime(c.consultation_date)}</span>
                        </div>
                        <div><strong>Motif :</strong> {c.chief_complaint}</div>
                        <div className="text-slate-600 dark:text-slate-300">{c.symptoms}</div>
                        {c.diagnoses.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {c.diagnoses.map((d, i) => (
                              <span key={i} className="rounded bg-teal-500/15 px-2 py-0.5 text-[11px] font-semibold text-teal-600 dark:text-teal-300">
                                {d.label}
                              </span>
                            ))}
                          </div>
                        )}
                        {c.prescriptions.length > 0 && (
                          <div className="text-[11px] text-indigo-600 dark:text-indigo-300">
                            <strong>Traitement :</strong>{' '}
                            {c.prescriptions.map((p) => `${p.medication} (${p.dosage})`).join(', ')}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Documents */}
            {record.access_level === 'full_medical' && (
              <div className="cf-card p-5">
                <h3 className="font-display text-base font-bold mb-3 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-cyan-400" /> Documents médicaux
                </h3>
                {record.documents.length === 0 ? (
                  <p className="text-xs text-slate-500">Aucun document archivé pour ce patient.</p>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {record.documents.map((doc) => (
                      <div key={doc.id} className="rounded-xl border border-slate-200 dark:border-[#1F3560]/70 p-3 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-bold truncate">{doc.title}</div>
                          <div className="text-[10px] text-slate-500">{doc.file_name} · {doc.size_kb} Ko</div>
                        </div>
                        <span className="text-[10px] uppercase font-mono text-teal-500">{doc.category}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Appointments */}
            <div className="cf-card p-5">
              <h3 className="font-display text-base font-bold mb-3 flex items-center gap-2">
                <Calendar className="h-4 w-4 text-teal-400" /> Historique des rendez-vous
              </h3>
              <div className="space-y-2">
                {record.appointments.length === 0 ? (
                  <p className="text-xs text-slate-500">Aucun rendez-vous enregistré.</p>
                ) : (
                  record.appointments.map((a) => (
                    <div key={a.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-[#1F3560]/60 px-3.5 py-2.5 text-xs">
                      <div>
                        <span className="font-mono font-bold text-teal-600 dark:text-teal-300 mr-2">{a.booking_code}</span>
                        <span className="font-semibold">{a.doctor_name}</span> · <span className="text-slate-500">{a.clinic_name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px]">{formatDate(a.scheduled_date)} {a.scheduled_time}</span>
                        <StatusBadge status={a.status} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <ProfilePhotoModal
        open={avatarOpen}
        onClose={() => setAvatarOpen(false)}
        targetUser={record ? { id: record.patient.id, name: record.patient.full_name, role: 'patient', avatar_url: record.patient.avatar_url } : null}
        customEndpoint={record ? `/patients/${record.patient.id}/avatar` : undefined}
        onUpdated={() => {
          if (selectedId) loadRecord(selectedId);
          setAvatarOpen(false);
        }}
      />
    </div>
  );
};
