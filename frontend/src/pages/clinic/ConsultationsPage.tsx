import React, { useEffect, useState, useCallback } from 'react';
import {
  Stethoscope,
  Plus,
  Trash2,
  Thermometer,
  HeartPulse,
  Weight,
  Activity,
  Pill,
  FileText,
  Upload,
} from 'lucide-react';
import { api, getApiError } from '../../api/client';
import { StatusBadge } from '../../components/common/Badges';
import { Modal } from '../../components/common/Modal';
import { useToast } from '../../components/common/Toast';
import { formatDateTime } from '../../utils/format';
import type { Consultation, Patient, Diagnosis, Prescription } from '../../types';

export const ConsultationsPage: React.FC = () => {
  const { notify } = useToast();
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [viewItem, setViewItem] = useState<Consultation | null>(null);

  const [form, setForm] = useState({
    patient_id: '',
    chief_complaint: '',
    symptoms: '',
    vitals: { temperature: '37.2', blood_pressure: '120/80', heart_rate: '76', weight: '72', spo2: '98' },
    clinical_summary: '',
    follow_up_date: '',
    status: 'completed' as 'in_progress' | 'completed',
    diagnoses: [{ label: '', severity: 'moderate' as const, code: '' }] as Diagnosis[],
    prescriptions: [{ medication: '', dosage: '', frequency: '', duration: '' }] as Prescription[],
  });

  const [docFile, setDocFile] = useState<File | null>(null);
  const [docTitle, setDocTitle] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, pRes] = await Promise.all([
        api.get('/consultations'),
        api.get('/patients', { params: { per_page: 50 } }),
      ]);
      setConsultations(cRes.data.consultations || []);
      setPatients(pRes.data.patients || []);
    } catch (err) {
      notify(getApiError(err, 'Accès restreint aux professionnels médicaux.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        diagnoses: form.diagnoses.filter((d) => d.label.trim() !== ''),
        prescriptions: form.prescriptions.filter((p) => p.medication.trim() !== ''),
      };
      await api.post('/consultations', payload);
      notify('Consultation structurée enregistrée et ajoutée au dossier patient.', 'success');
      setCreateOpen(false);
      load();
    } catch (err) {
      notify(getApiError(err), 'error');
    }
  };

  const handleUploadDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!viewItem || !docFile) return;
    const fd = new FormData();
    fd.append('file', docFile);
    fd.append('title', docTitle || docFile.name);
    fd.append('category', 'report');
    fd.append('consultation_id', String(viewItem.id));
    try {
      await api.post(`/patients/${viewItem.patient_id}/documents`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      notify('Document médical téléversé en espace sécurisé.', 'success');
      setDocFile(null);
      setDocTitle('');
      load();
      setViewItem(null);
    } catch (err) {
      notify(getApiError(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Stethoscope className="h-6 w-6 text-teal-400" /> Consultations structurées
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Motif · Symptômes · Constantes · Diagnostic · Traitement & ordonnance · Compte rendu
          </p>
        </div>
        <button onClick={() => setCreateOpen(true)} className="cf-btn-primary text-xs">
          <Plus className="h-4 w-4" /> Nouvelle consultation
        </button>
      </div>

      {/* Consultations List */}
      <div className="space-y-3">
        {loading ? (
          <div className="cf-card p-10 text-center text-sm text-slate-500">Chargement...</div>
        ) : consultations.length === 0 ? (
          <div className="cf-card p-10 text-center text-sm text-slate-500">Aucune consultation enregistrée.</div>
        ) : (
          consultations.map((c) => (
            <div key={c.id} className="cf-card p-5 hover:border-teal-500/40 transition-all">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-teal-600 dark:text-teal-300 bg-teal-500/10 px-2 py-0.5 rounded">
                      {c.patient_record_number}
                    </span>
                    <span className="font-display text-base font-bold">{c.patient_name}</span>
                    <StatusBadge status={c.status} />
                  </div>
                  <div className="text-xs text-slate-500">
                    {c.doctor_name} · {c.clinic_name} · {formatDateTime(c.consultation_date)}
                  </div>
                  <div className="pt-1 text-sm">
                    <strong className="text-slate-700 dark:text-slate-200">Motif :</strong>{' '}
                    <span className="text-slate-600 dark:text-slate-300">{c.chief_complaint}</span>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2">
                    {c.vitals?.temperature && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#1F3560] px-2 py-1 text-[11px] font-mono">
                        <Thermometer className="h-3 w-3 text-amber-400" /> {c.vitals.temperature}°C
                      </span>
                    )}
                    {c.vitals?.blood_pressure && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#1F3560] px-2 py-1 text-[11px] font-mono">
                        <HeartPulse className="h-3 w-3 text-rose-400" /> {c.vitals.blood_pressure} mmHg
                      </span>
                    )}
                    {c.vitals?.weight && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#1F3560] px-2 py-1 text-[11px] font-mono">
                        <Weight className="h-3 w-3 text-cyan-400" /> {c.vitals.weight} kg
                      </span>
                    )}
                    {c.diagnoses.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-teal-500/10 border border-teal-500/25 px-2 py-1 text-[11px] text-teal-600 dark:text-teal-300 font-semibold">
                        <Activity className="h-3 w-3" /> {c.diagnoses[0].label}
                      </span>
                    )}
                    {c.prescriptions.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/10 border border-indigo-500/25 px-2 py-1 text-[11px] text-indigo-600 dark:text-indigo-300 font-semibold">
                        <Pill className="h-3 w-3" /> {c.prescriptions.length} traitement(s)
                      </span>
                    )}
                  </div>
                </div>
                <button onClick={() => setViewItem(c)} className="cf-btn-secondary !py-2 !px-3.5 text-xs shrink-0">
                  <FileText className="h-3.5 w-3.5" /> Compte rendu
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Structured Consultation Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Rédiger une consultation structurée"
        subtitle="Enregistrement sécurisé dans le dossier patient (journalisé)"
        maxWidth="3xl"
      >
        <form onSubmit={handleCreate} className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Patient *</label>
              <select
                required
                value={form.patient_id}
                onChange={(e) => setForm({ ...form, patient_id: e.target.value })}
                className="cf-input text-xs"
              >
                <option value="">Choisir un patient</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>{p.record_number} — {p.full_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Motif de consultation *</label>
              <input
                required
                value={form.chief_complaint}
                onChange={(e) => setForm({ ...form, chief_complaint: e.target.value })}
                className="cf-input text-xs"
                placeholder="Ex : Fièvre persistante et céphalées"
              />
            </div>
          </div>

          {/* Vitals */}
          <div className="rounded-xl border border-slate-200 dark:border-[#1F3560]/70 bg-slate-50/70 dark:bg-[#060D1E] p-4">
            <h4 className="text-xs font-bold text-teal-600 dark:text-teal-400 uppercase tracking-wider mb-3">
              Constantes vitales
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div>
                <label className="block text-[10px] text-slate-500 mb-1">Temp. (°C)</label>
                <input value={form.vitals.temperature} onChange={(e) => setForm({ ...form, vitals: { ...form.vitals, temperature: e.target.value } })} className="cf-input !py-1.5 text-xs font-mono" />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-1">Tension (mmHg)</label>
                <input value={form.vitals.blood_pressure} onChange={(e) => setForm({ ...form, vitals: { ...form.vitals, blood_pressure: e.target.value } })} className="cf-input !py-1.5 text-xs font-mono" />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-1">Pouls (bpm)</label>
                <input value={form.vitals.heart_rate} onChange={(e) => setForm({ ...form, vitals: { ...form.vitals, heart_rate: e.target.value } })} className="cf-input !py-1.5 text-xs font-mono" />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-1">Poids (kg)</label>
                <input value={form.vitals.weight} onChange={(e) => setForm({ ...form, vitals: { ...form.vitals, weight: e.target.value } })} className="cf-input !py-1.5 text-xs font-mono" />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 mb-1">SpO2 (%)</label>
                <input value={form.vitals.spo2} onChange={(e) => setForm({ ...form, vitals: { ...form.vitals, spo2: e.target.value } })} className="cf-input !py-1.5 text-xs font-mono" />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Symptômes et observations cliniques *</label>
            <textarea
              required
              rows={3}
              value={form.symptoms}
              onChange={(e) => setForm({ ...form, symptoms: e.target.value })}
              className="cf-input text-xs"
              placeholder="Observations de l'examen clinique..."
            />
          </div>

          {/* Diagnoses */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-teal-600 dark:text-teal-400">Diagnostics</label>
              <button
                type="button"
                onClick={() => setForm({ ...form, diagnoses: [...form.diagnoses, { label: '', severity: 'moderate', code: '' }] })}
                className="text-xs font-semibold text-teal-500 hover:underline cursor-pointer"
              >
                + Ajouter un diagnostic
              </button>
            </div>
            <div className="space-y-2">
              {form.diagnoses.map((d, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2">
                  <input
                    placeholder="Diagnostic (ex : Paludisme simple)"
                    value={d.label}
                    onChange={(e) => {
                      const next = [...form.diagnoses];
                      next[idx] = { ...next[idx], label: e.target.value };
                      setForm({ ...form, diagnoses: next });
                    }}
                    className="cf-input text-xs col-span-6"
                  />
                  <input
                    placeholder="Code (ex : B54)"
                    value={d.code || ''}
                    onChange={(e) => {
                      const next = [...form.diagnoses];
                      next[idx] = { ...next[idx], code: e.target.value };
                      setForm({ ...form, diagnoses: next });
                    }}
                    className="cf-input text-xs col-span-2 font-mono"
                  />
                  <select
                    value={d.severity || 'moderate'}
                    onChange={(e) => {
                      const next = [...form.diagnoses];
                      next[idx] = { ...next[idx], severity: e.target.value as Diagnosis['severity'] };
                      setForm({ ...form, diagnoses: next });
                    }}
                    className="cf-input text-xs col-span-3"
                  >
                    <option value="mild">Léger</option>
                    <option value="moderate">Modéré</option>
                    <option value="severe">Sévère</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, diagnoses: form.diagnoses.filter((_, i) => i !== idx) })}
                    className="col-span-1 flex items-center justify-center text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Prescriptions */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-indigo-500 dark:text-indigo-300">Traitement / Ordonnance</label>
              <button
                type="button"
                onClick={() => setForm({ ...form, prescriptions: [...form.prescriptions, { medication: '', dosage: '', frequency: '', duration: '' }] })}
                className="text-xs font-semibold text-teal-500 hover:underline cursor-pointer"
              >
                + Ajouter un médicament
              </button>
            </div>
            <div className="space-y-2">
              {form.prescriptions.map((p, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2">
                  <input
                    placeholder="Médicament"
                    value={p.medication}
                    onChange={(e) => {
                      const next = [...form.prescriptions];
                      next[idx] = { ...next[idx], medication: e.target.value };
                      setForm({ ...form, prescriptions: next });
                    }}
                    className="cf-input text-xs col-span-4"
                  />
                  <input
                    placeholder="Dosage"
                    value={p.dosage}
                    onChange={(e) => {
                      const next = [...form.prescriptions];
                      next[idx] = { ...next[idx], dosage: e.target.value };
                      setForm({ ...form, prescriptions: next });
                    }}
                    className="cf-input text-xs col-span-2"
                  />
                  <input
                    placeholder="Fréquence"
                    value={p.frequency}
                    onChange={(e) => {
                      const next = [...form.prescriptions];
                      next[idx] = { ...next[idx], frequency: e.target.value };
                      setForm({ ...form, prescriptions: next });
                    }}
                    className="cf-input text-xs col-span-3"
                  />
                  <input
                    placeholder="Durée"
                    value={p.duration}
                    onChange={(e) => {
                      const next = [...form.prescriptions];
                      next[idx] = { ...next[idx], duration: e.target.value };
                      setForm({ ...form, prescriptions: next });
                    }}
                    className="cf-input text-xs col-span-2"
                  />
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, prescriptions: form.prescriptions.filter((_, i) => i !== idx) })}
                    className="col-span-1 flex items-center justify-center text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Compte rendu de consultation</label>
              <textarea
                rows={2}
                value={form.clinical_summary}
                onChange={(e) => setForm({ ...form, clinical_summary: e.target.value })}
                className="cf-input text-xs"
                placeholder="Synthèse et recommandations..."
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Prochain suivi (optionnel)</label>
              <input
                type="date"
                value={form.follow_up_date}
                onChange={(e) => setForm({ ...form, follow_up_date: e.target.value })}
                className="cf-input text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="cf-btn-secondary text-xs">Annuler</button>
            <button type="submit" className="cf-btn-primary text-xs">Enregistrer la consultation</button>
          </div>
        </form>
      </Modal>

      {/* Detail modal */}
      <Modal
        open={!!viewItem}
        onClose={() => setViewItem(null)}
        title={`Compte rendu — ${viewItem?.patient_name || ''}`}
        subtitle={`${viewItem?.doctor_name || ''} · ${formatDateTime(viewItem?.consultation_date)}`}
        maxWidth="2xl"
      >
        {viewItem && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-slate-200 dark:border-[#1F3560]/70 p-3.5">
              <div className="font-bold text-teal-600 dark:text-teal-400 mb-1">Motif & Symptômes</div>
              <p className="font-semibold">{viewItem.chief_complaint}</p>
              <p className="mt-1 text-slate-600 dark:text-slate-300">{viewItem.symptoms}</p>
            </div>

            <div className="grid grid-cols-5 gap-2 text-center">
              {[
                { k: 'Temp.', v: viewItem.vitals?.temperature ? `${viewItem.vitals.temperature}°C` : '—' },
                { k: 'Tension', v: viewItem.vitals?.blood_pressure || '—' },
                { k: 'Pouls', v: viewItem.vitals?.heart_rate ? `${viewItem.vitals.heart_rate} bpm` : '—' },
                { k: 'Poids', v: viewItem.vitals?.weight ? `${viewItem.vitals.weight} kg` : '—' },
                { k: 'SpO2', v: viewItem.vitals?.spo2 ? `${viewItem.vitals.spo2}%` : '—' },
              ].map((v) => (
                <div key={v.k} className="rounded-xl border border-slate-200 dark:border-[#1F3560]/70 p-2">
                  <div className="text-[10px] text-slate-500">{v.k}</div>
                  <div className="font-mono font-bold mt-0.5">{v.v}</div>
                </div>
              ))}
            </div>

            {viewItem.diagnoses.length > 0 && (
              <div>
                <div className="font-bold mb-1.5">Diagnostics</div>
                <ul className="space-y-1">
                  {viewItem.diagnoses.map((d, i) => (
                    <li key={i} className="rounded-lg bg-teal-500/10 border border-teal-500/20 px-3 py-1.5">
                      <strong>{d.code ? `[${d.code}] ` : ''}{d.label}</strong> ({d.severity})
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {viewItem.prescriptions.length > 0 && (
              <div>
                <div className="font-bold mb-1.5">Ordonnance</div>
                <ul className="space-y-1">
                  {viewItem.prescriptions.map((p, i) => (
                    <li key={i} className="rounded-lg bg-indigo-500/10 border border-indigo-500/20 px-3 py-1.5">
                      <strong>{p.medication}</strong> — {p.dosage} · {p.frequency} · {p.duration}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {viewItem.clinical_summary && (
              <div className="rounded-xl border border-slate-200 dark:border-[#1F3560]/70 p-3.5">
                <div className="font-bold mb-1">Compte rendu</div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{viewItem.clinical_summary}</p>
              </div>
            )}

            {/* Upload document */}
            <form onSubmit={handleUploadDoc} className="border-t border-slate-200 dark:border-[#1F3560]/70 pt-4 space-y-2">
              <div className="font-bold flex items-center gap-1.5"><Upload className="h-3.5 w-3.5 text-teal-400" /> Joindre un document médical sécurisé</div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  placeholder="Titre du document (ex: Analyse NFS)"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  className="cf-input text-xs flex-1"
                />
                <input
                  type="file"
                  required
                  onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                  className="text-xs file:mr-2 file:rounded-lg file:border-0 file:bg-teal-500/20 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-teal-500"
                />
                <button type="submit" className="cf-btn-primary !py-1.5 !px-3 text-xs">Ajouter</button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
};
