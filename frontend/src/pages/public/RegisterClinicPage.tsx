import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../../components/common/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/Toast';
import { getApiError } from '../../api/client';
import heroBg from '../../assets/hero-bg.jpg';

export const RegisterClinicPage: React.FC = () => {
  const { registerClinic } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    organization_name: '',
    clinic_name: '',
    city: 'Dakar',
    address: '',
    phone: '',
    admin_name: '',
    email: '',
    password: '',
    plan_slug: 'standard',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await registerClinic(form);
      notify('Votre espace ClinicFlow est prêt ! Essai gratuit de 14 jours activé.', 'success');
      navigate('/app');
    } catch (err) {
      notify(getApiError(err, 'Impossible de créer le compte.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F4F7FC] dark:bg-[#060D1E] text-slate-900 dark:text-slate-100">
      {/* Left branding panel with background image */}
      <div className="hidden lg:flex lg:w-5/12 xl:w-1/2 relative flex-col justify-between p-12 text-white overflow-hidden">
        <img
          src={heroBg}
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 h-full w-full object-cover object-[center_20%]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#060D1E]/92 via-[#0B152B]/80 to-[#0D2B3E]/72"
        />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-teal-500/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute top-20 -right-16 h-72 w-72 rounded-full bg-cyan-500/15 blur-3xl" />

        <div className="relative z-10">
          <Link to="/"><BrandLogo subtitle="Inscription établissement" /></Link>
        </div>

        <div className="relative z-10 max-w-md">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/15 backdrop-blur-sm px-3 py-1 text-xs text-teal-200 font-semibold mb-5">
            <ShieldCheck className="h-3.5 w-3.5" /> Essai gratuit 14 jours
          </div>
          <h2 className="font-display text-4xl font-extrabold leading-tight drop-shadow-sm">
            Modernisez l’accueil et le suivi patient dès aujourd’hui.
          </h2>
          <p className="mt-4 text-sm text-slate-200 leading-relaxed">
            Créez votre organisation en quelques minutes, ajoutez vos médecins, vos secrétaires et vos annexes multi-sites avec une isolation stricte des données.
          </p>
          <ul className="mt-6 space-y-2.5 text-xs text-slate-200">
            {[
              'Rendez-vous en ligne + tickets numériques sans RDV',
              'Dossiers patients sécurisés et journal d’audit',
              'Paiements Wave, Orange Money & carte bancaire',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-teal-300 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 text-xs text-slate-300">
          Simplifiez la gestion. Améliorez les soins.
        </div>
      </div>

      {/* Right registration form */}
      <div className="flex-1 flex items-center justify-center p-5 sm:p-8 lg:p-10 overflow-y-auto">
        <div className="w-full max-w-2xl">
          <div className="flex items-center justify-between mb-6">
            <div className="lg:hidden">
              <Link to="/"><BrandLogo subtitle="Inscription établissement" /></Link>
            </div>
            <Link to="/login" className="text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline ml-auto">
              Déjà inscrit ? Se connecter
            </Link>
          </div>

          <div className="cf-card p-6 sm:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-500/15 text-teal-500 border border-teal-500/30">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
                  Créer mon organisation médicale
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Démarrez avec 14 jours d’essai. Vous pourrez ajouter d’autres établissements (annexes) ensuite.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">Nom du groupe / organisation *</label>
                  <input
                    required
                    value={form.organization_name}
                    onChange={(e) => setForm({ ...form, organization_name: e.target.value })}
                    className="cf-input"
                    placeholder="Ex : Groupe Médical Teranga"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">Nom du 1er établissement *</label>
                  <input
                    required
                    value={form.clinic_name}
                    onChange={(e) => setForm({ ...form, clinic_name: e.target.value })}
                    className="cf-input"
                    placeholder="Ex : Clinique Plateau"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">Ville *</label>
                  <input
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="cf-input"
                    placeholder="Dakar, Thiès, Mbour..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">Téléphone *</label>
                  <input
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="cf-input"
                    placeholder="+221 77 000 00 00"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">Adresse</label>
                  <input
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="cf-input"
                    placeholder="Avenue Léopold Sédar Senghor, Dakar"
                  />
                </div>
              </div>

              <div className="border-t border-slate-200 dark:border-[#1F3560]/70 pt-5 grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">Nom complet de l’administrateur *</label>
                  <input
                    required
                    value={form.admin_name}
                    onChange={(e) => setForm({ ...form, admin_name: e.target.value })}
                    className="cf-input"
                    placeholder="Dr Fatou Sarr"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">E-mail professionnel *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="cf-input"
                    placeholder="direction@clinique.sn"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-300">Mot de passe (min. 8 caractères) *</label>
                  <input
                    type="password"
                    minLength={8}
                    required
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="cf-input"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <div className="border-t border-slate-200 dark:border-[#1F3560]/70 pt-5">
                <label className="block text-xs font-semibold mb-2.5 text-slate-600 dark:text-slate-300">Choisir une formule</label>
                <div className="grid sm:grid-cols-3 gap-3">
                  {[
                    { slug: 'starter', name: 'Starter', price: '15 000 FCFA' },
                    { slug: 'standard', name: 'Standard', price: '25 000 FCFA' },
                    { slug: 'premium', name: 'Premium', price: '40 000 FCFA' },
                  ].map((p) => (
                    <button
                      key={p.slug}
                      type="button"
                      onClick={() => setForm({ ...form, plan_slug: p.slug })}
                      className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                        form.plan_slug === p.slug
                          ? 'border-teal-500 bg-teal-500/10 ring-1 ring-teal-500/30'
                          : 'border-slate-200 dark:border-[#1F3560] hover:border-teal-500/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display font-bold text-sm">{p.name}</span>
                        {form.plan_slug === p.slug && <CheckCircle2 className="h-4 w-4 text-teal-400" />}
                      </div>
                      <div className="mt-1 text-xs font-semibold text-teal-600 dark:text-teal-400">{p.price} / mois</div>
                    </button>
                  ))}
                </div>
              </div>

              <button type="submit" disabled={submitting} className="cf-btn-primary w-full !py-3">
                {submitting ? 'Création de votre espace...' : 'Créer ma clinique & commencer l’essai'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
