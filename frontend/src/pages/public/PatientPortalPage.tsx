import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  CheckCircle2,
  MapPin,
  Phone,
  Stethoscope,
  User,
  Lock,
  Ticket,
  ArrowRight,
  LogOut,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { api, getApiError } from '../../api/client';
import { BrandLogo } from '../../components/common/BrandLogo';
import { StatusBadge } from '../../components/common/Badges';
import { UserAvatar } from '../../components/common/UserAvatar';
import { ProfilePhotoModal } from '../../components/common/ProfilePhotoModal';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../components/common/Toast';
import { formatDate, formatFCFA } from '../../utils/format';
import type { Clinic, Service, Doctor, Appointment } from '../../types';

interface PortalData {
  clinic: Clinic & { organization_name: string };
  services: Service[];
  doctors: Doctor[];
  queue_summary: {
    waiting_count: number;
    estimated_wait_minutes: number;
  };
}

export const PatientPortalPage: React.FC = () => {
  const { clinicSlug = 'clinique-dakar' } = useParams();
  const { user, registerPatient, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { notify } = useToast();

  const [portal, setPortal] = useState<PortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'book' | 'my-rdv' | 'account'>('book');
  const [profileOpen, setProfileOpen] = useState(false);

  // Booking wizard state
  const [serviceId, setServiceId] = useState<number | ''>('');
  const [doctorId, setDoctorId] = useState<number | ''>('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slots, setSlots] = useState<Array<{ time: string; available: boolean }>>([]);
  const [selectedTime, setSelectedTime] = useState('');
  const [guestForm, setGuestForm] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    email: '',
    reason: '',
  });
  const [bookingResult, setBookingResult] = useState<Appointment | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Logged-in patient appointments
  const [myAppointments, setMyAppointments] = useState<Appointment[]>([]);

  // Quick patient account creation
  const [regForm, setRegForm] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    email: '',
    password: '',
    birth_date: '1992-05-14',
  });

  const loadPortal = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/public/clinics/${clinicSlug}`);
      setPortal(data);
      if (data.services?.length && !serviceId) {
        setServiceId(data.services[0].id);
      }
      if (data.doctors?.length && !doctorId) {
        setDoctorId(data.doctors[0].id);
      }
    } catch (err) {
      notify(getApiError(err, 'Clinique introuvable.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [clinicSlug, notify]);

  useEffect(() => {
    loadPortal();
  }, [clinicSlug]);

  // Fetch available slots when doctor + date change
  useEffect(() => {
    if (!doctorId || !date || !portal) return;
    api
      .get(`/public/clinics/${clinicSlug}/slots`, {
        params: { doctor_id: doctorId, date, service_id: serviceId || undefined },
      })
      .then(({ data }) => {
        setSlots(data.slots || []);
        setSelectedTime('');
      })
      .catch(() => setSlots([]));
  }, [doctorId, date, serviceId, clinicSlug, portal]);

  const loadMyAppointments = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/patient/appointments');
      setMyAppointments(data.appointments || []);
    } catch {
      setMyAppointments([]);
    }
  }, [user]);

  useEffect(() => {
    if (tab === 'my-rdv' && user) {
      loadMyAppointments();
    }
  }, [tab, user, loadMyAppointments]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceId || !doctorId || !selectedTime) {
      notify('Veuillez choisir un service, un médecin et un créneau horaire.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post(`/public/clinics/${clinicSlug}/book`, {
        service_id: serviceId,
        doctor_id: doctorId,
        scheduled_date: date,
        scheduled_time: selectedTime,
        first_name: user ? undefined : guestForm.first_name,
        last_name: user ? undefined : guestForm.last_name,
        phone: user ? undefined : guestForm.phone,
        email: user ? undefined : guestForm.email,
        reason: guestForm.reason,
      });
      setBookingResult(data.appointment);
      notify(`Rendez-vous confirmé : ${data.appointment.booking_code}`, 'success');
    } catch (err) {
      notify(getApiError(err, 'Ce créneau n’est plus disponible.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelMyRdv = async (id: number) => {
    try {
      await api.post(`/patient/appointments/${id}/cancel`);
      notify('Rendez-vous annulé.', 'info');
      loadMyAppointments();
    } catch (err) {
      notify(getApiError(err), 'error');
    }
  };

  const handleRegisterPatient = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await registerPatient({ ...regForm, clinic_slug: clinicSlug });
      notify('Compte patient créé ! Vous pouvez désormais suivre vos rendez-vous.', 'success');
      setTab('my-rdv');
    } catch (err) {
      notify(getApiError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredDoctors = portal?.doctors.filter(
    (d) => !serviceId || d.services.some((s) => s.id === Number(serviceId))
  ) || [];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F7FC] dark:bg-[#060D1E]">
        <div className="h-10 w-10 rounded-full border-2 border-teal-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!portal) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F4F7FC] dark:bg-[#060D1E] p-6 text-center">
        <BrandLogo />
        <h1 className="mt-6 font-display text-2xl font-bold text-slate-900 dark:text-white">Clinique introuvable</h1>
        <p className="mt-2 text-sm text-slate-500">Vérifiez le lien du portail ou revenez à l’accueil.</p>
        <Link to="/" className="cf-btn-primary mt-6">Retour à ClinicFlow</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F7FC] dark:bg-[#060D1E] text-slate-900 dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-[#1F3560]/60 bg-white/85 dark:bg-[#060D1E]/85 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/">
            <BrandLogo subtitle={portal.clinic.name} />
          </Link>
          <div className="flex items-center gap-2">
            <button onClick={toggleTheme} className="cf-btn-secondary !px-2.5 !py-2 text-xs">
              {theme === 'dark' ? 'Clair' : 'Sombre'}
            </button>
            {user ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setProfileOpen(true)}
                  className="group flex items-center gap-2 rounded-xl border border-slate-200 dark:border-[#1F3560] bg-slate-50 dark:bg-[#101E3A] pl-1.5 pr-3 py-1 hover:border-teal-500/40 transition-colors cursor-pointer"
                  title="Modifier mon profil et ma photo"
                >
                  <UserAvatar name={user.name} src={user.avatar_url} size="sm" editable />
                  <span className="hidden sm:inline text-xs font-semibold truncate max-w-[120px]">{user.name.split(' ')[0]}</span>
                </button>
                <button onClick={logout} className="cf-btn-secondary !py-2 !px-3 text-xs">
                  <LogOut className="h-3.5 w-3.5" /> <span className="hidden sm:inline">Déconnexion</span>
                </button>
              </div>
            ) : (
              <Link to="/login" className="cf-btn-secondary !py-2 !px-3 text-xs">
                Connexion
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {/* Clinic Banner */}
        <div className="cf-card p-6 bg-gradient-to-br from-white via-white to-teal-50/40 dark:from-[#0B152B] dark:via-[#0B152B] dark:to-[#0D2B3E]/70 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-teal-600 dark:text-teal-400">
                {portal.clinic.organization_name}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                {portal.clinic.name}
              </h1>
              <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-teal-500" /> {portal.clinic.address}, {portal.clinic.city}</span>
                <span className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5 text-teal-500" /> {portal.clinic.phone}</span>
                <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-teal-500" /> {portal.clinic.opening_hours || '08h00 - 18h00'}</span>
              </div>
            </div>
            <div className="rounded-xl border border-teal-500/30 bg-teal-500/10 px-4 py-3 text-center shrink-0">
              <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                <Ticket className="h-3.5 w-3.5" /> File en direct
              </div>
              <div className="mt-0.5 font-display text-xl font-extrabold text-slate-900 dark:text-white">
                {portal.queue_summary.waiting_count} en attente
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                Estimation sans RDV : ~{portal.queue_summary.estimated_wait_minutes} min
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
          <button
            onClick={() => setTab('book')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              tab === 'book' ? 'cf-btn-primary' : 'cf-btn-secondary'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" /> Prendre rendez-vous
          </button>
          <button
            onClick={() => setTab('my-rdv')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              tab === 'my-rdv' ? 'cf-btn-primary' : 'cf-btn-secondary'
            }`}
          >
            <Clock className="h-3.5 w-3.5" /> Mes rendez-vous
          </button>
          {user && (
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="cf-btn-secondary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <User className="h-3.5 w-3.5" /> Mon profil & photo
            </button>
          )}
          {!user && (
            <button
              onClick={() => setTab('account')}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                tab === 'account' ? 'cf-btn-primary' : 'cf-btn-secondary'
              }`}
            >
              <User className="h-3.5 w-3.5" /> Créer un compte patient
            </button>
          )}
        </div>

        {/* BOOKING TAB */}
        {tab === 'book' && (
          bookingResult ? (
            <div className="cf-card p-8 text-center max-w-lg mx-auto">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-500 border border-emerald-500/30">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h2 className="mt-4 font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                Rendez-vous confirmé !
              </h2>
              <div className="mt-4 rounded-2xl border border-teal-500/30 bg-teal-500/10 p-5 text-left space-y-2">
                <div className="font-mono text-xl font-extrabold text-teal-600 dark:text-teal-300">
                  {bookingResult.booking_code}
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {bookingResult.doctor_name} · {bookingResult.service_name}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  Date : <strong>{formatDate(bookingResult.scheduled_date)}</strong> à{' '}
                  <strong>{bookingResult.scheduled_time}</strong>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Patient : {bookingResult.patient_name}
                </div>
              </div>
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-teal-400" />
                Un rappel automatique vous sera envoyé avant la consultation.
              </p>
              <button
                onClick={() => setBookingResult(null)}
                className="cf-btn-primary mt-6"
              >
                Prendre un autre rendez-vous
              </button>
            </div>
          ) : (
            <form onSubmit={handleBook} className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-5">
                {/* Step 1: Service */}
                <div className="cf-card p-5">
                  <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white mb-3">
                    1. Choisir une spécialité / service
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {portal.services.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setServiceId(s.id);
                          const matchDoc = portal.doctors.find((d) => d.services.some((ds) => ds.id === s.id));
                          if (matchDoc) setDoctorId(matchDoc.id);
                        }}
                        className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                          Number(serviceId) === s.id
                            ? 'border-teal-500 bg-teal-500/10 ring-1 ring-teal-500/30'
                            : 'border-slate-200 dark:border-[#1F3560] hover:border-teal-500/40'
                        }`}
                      >
                        <div className="text-xs font-bold text-slate-900 dark:text-white">{s.name}</div>
                        <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                          <span>{s.duration_minutes} min</span>
                          <span className="font-semibold text-teal-600 dark:text-teal-400">{formatFCFA(s.price_fcfa)}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Step 2: Doctor */}
                <div className="cf-card p-5">
                  <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white mb-3">
                    2. Choisir un médecin
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {(filteredDoctors.length ? filteredDoctors : portal.doctors).map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setDoctorId(d.id)}
                        className={`rounded-xl border p-3 text-left flex items-center gap-3 transition-all cursor-pointer ${
                          Number(doctorId) === d.id
                            ? 'border-teal-500 bg-teal-500/10 ring-1 ring-teal-500/30'
                            : 'border-slate-200 dark:border-[#1F3560] hover:border-teal-500/40'
                        }`}
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-500/20 text-teal-600 dark:text-teal-300">
                          <Stethoscope className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{d.name}</div>
                          <div className="text-[11px] text-slate-500 truncate">{d.specialty}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Step 3: Date & Slots */}
                <div className="cf-card p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                    <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                      3. Date & créneau disponible
                    </h3>
                    <input
                      type="date"
                      value={date}
                      min={new Date().toISOString().slice(0, 10)}
                      onChange={(e) => setDate(e.target.value)}
                      className="cf-input !w-auto !py-1.5 text-xs"
                    />
                  </div>
                  {slots.length === 0 ? (
                    <div className="text-xs text-slate-500 py-4 text-center">
                      Aucun créneau configuré ce jour pour ce médecin. Essayez une autre date.
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                      {slots.map((slot) => (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={!slot.available}
                          onClick={() => setSelectedTime(slot.time)}
                          className={`rounded-xl py-2 text-xs font-mono font-semibold border transition-all ${
                            !slot.available
                              ? 'opacity-35 line-through cursor-not-allowed border-slate-200 dark:border-[#1F3560]'
                              : selectedTime === slot.time
                              ? 'bg-teal-500 text-[#04121F] border-teal-400 shadow-md cursor-pointer'
                              : 'border-slate-200 dark:border-[#1F3560] hover:border-teal-500/50 cursor-pointer'
                          }`}
                        >
                          {slot.time}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Step 4: Patient Info */}
              <div className="lg:col-span-5">
                <div className="cf-card p-5 sticky top-24 space-y-4">
                  <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                    4. Vos informations
                  </h3>
                  {user ? (
                    <div className="rounded-xl border border-teal-500/30 bg-teal-500/10 p-3 text-xs">
                      <div className="font-bold text-teal-700 dark:text-teal-300">Connecté en tant que :</div>
                      <div className="mt-1 font-semibold">{user.name}</div>
                      <div className="text-slate-500">{user.email} · {user.phone}</div>
                    </div>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          required
                          placeholder="Prénom *"
                          value={guestForm.first_name}
                          onChange={(e) => setGuestForm({ ...guestForm, first_name: e.target.value })}
                          className="cf-input text-xs"
                        />
                        <input
                          required
                          placeholder="Nom *"
                          value={guestForm.last_name}
                          onChange={(e) => setGuestForm({ ...guestForm, last_name: e.target.value })}
                          className="cf-input text-xs"
                        />
                      </div>
                      <input
                        required
                        placeholder="Téléphone (ex: 77 123 45 67) *"
                        value={guestForm.phone}
                        onChange={(e) => setGuestForm({ ...guestForm, phone: e.target.value })}
                        className="cf-input text-xs"
                      />
                      <input
                        type="email"
                        placeholder="Email (optionnel)"
                        value={guestForm.email}
                        onChange={(e) => setGuestForm({ ...guestForm, email: e.target.value })}
                        className="cf-input text-xs"
                      />
                    </>
                  )}
                  <textarea
                    rows={3}
                    placeholder="Motif de la consultation (optionnel)"
                    value={guestForm.reason}
                    onChange={(e) => setGuestForm({ ...guestForm, reason: e.target.value })}
                    className="cf-input text-xs"
                  />
                  <div className="rounded-xl border border-slate-200 dark:border-[#1F3560]/70 bg-slate-50 dark:bg-[#060D1E] p-3 text-[11px] text-slate-500 dark:text-slate-400 flex items-start gap-2">
                    <Lock className="h-4 w-4 text-teal-500 shrink-0 mt-0.5" />
                    <span>
                      La prise de rendez-vous sans compte ne donne jamais accès au dossier médical. Une authentification vérifiée est requise.
                    </span>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting || !selectedTime}
                    className="cf-btn-primary w-full !py-3"
                  >
                    {submitting ? 'Confirmation...' : 'Confirmer mon rendez-vous'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </form>
          )
        )}

        {/* MY APPOINTMENTS TAB */}
        {tab === 'my-rdv' && (
          user ? (
            <div className="cf-card p-6">
              <h2 className="font-display text-lg font-bold mb-4">Mes rendez-vous</h2>
              {myAppointments.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">Aucun rendez-vous trouvé.</p>
              ) : (
                <div className="space-y-3">
                  {myAppointments.map((a) => (
                    <div
                      key={a.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-[#1F3560]/70 p-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-teal-600 dark:text-teal-300">
                            {a.booking_code}
                          </span>
                          <StatusBadge status={a.status} />
                        </div>
                        <div className="mt-1 text-sm font-bold">{a.doctor_name} · {a.service_name}</div>
                        <div className="text-xs text-slate-500">
                          {formatDate(a.scheduled_date)} à {a.scheduled_time} · {a.clinic_name}
                        </div>
                      </div>
                      {['pending', 'confirmed'].includes(a.status) && (
                        <button onClick={() => handleCancelMyRdv(a.id)} className="cf-btn-danger !py-1.5 !px-3 text-xs">
                          <XCircle className="h-3.5 w-3.5" /> Annuler
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="cf-card p-8 text-center">
              <Lock className="h-8 w-8 text-teal-400 mx-auto" />
              <h3 className="mt-3 font-display text-lg font-bold">Connectez-vous pour suivre vos rendez-vous</h3>
              <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
                Retrouvez l’historique de vos réservations, annulez ou reportez un rendez-vous et recevez vos rappels.
              </p>
              <div className="mt-5 flex justify-center gap-3">
                <Link to="/login" className="cf-btn-primary text-xs">Se connecter</Link>
                <button onClick={() => setTab('account')} className="cf-btn-secondary text-xs">Créer un compte</button>
              </div>
            </div>
          )
        )}

        {/* CREATE PATIENT ACCOUNT TAB */}
        {tab === 'account' && !user && (
          <form onSubmit={handleRegisterPatient} className="cf-card p-6 max-w-lg mx-auto space-y-4">
            <h2 className="font-display text-xl font-bold">Créer mon compte patient</h2>
            <p className="text-xs text-slate-500">Facultatif : vous permet de retrouver facilement vos rendez-vous.</p>
            <div className="grid grid-cols-2 gap-3">
              <input required placeholder="Prénom *" value={regForm.first_name} onChange={(e) => setRegForm({ ...regForm, first_name: e.target.value })} className="cf-input text-xs" />
              <input required placeholder="Nom *" value={regForm.last_name} onChange={(e) => setRegForm({ ...regForm, last_name: e.target.value })} className="cf-input text-xs" />
            </div>
            <input required placeholder="Téléphone *" value={regForm.phone} onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })} className="cf-input text-xs" />
            <input required type="email" placeholder="Email *" value={regForm.email} onChange={(e) => setRegForm({ ...regForm, email: e.target.value })} className="cf-input text-xs" />
            <input required type="date" value={regForm.birth_date} onChange={(e) => setRegForm({ ...regForm, birth_date: e.target.value })} className="cf-input text-xs" />
            <input required type="password" minLength={8} placeholder="Mot de passe (min 8) *" value={regForm.password} onChange={(e) => setRegForm({ ...regForm, password: e.target.value })} className="cf-input text-xs" />
            <button type="submit" disabled={submitting} className="cf-btn-primary w-full">
              Créer mon compte patient
            </button>
          </form>
        )}
      </main>

      <ProfilePhotoModal open={profileOpen} onClose={() => setProfileOpen(false)} />
    </div>
  );
};
