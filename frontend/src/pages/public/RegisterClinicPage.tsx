import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, ArrowRight, CheckCircle2 } from 'lucide-react';
import { BrandLogo } from '../../components/common/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/Toast';
import { getApiError } from '../../api/client';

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
    <div className="min-h-screen bg-[#F4F7FC] dark:bg-[#060D1E] text-slate-900 dark:text-slate-100 py-10 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <Link to="/"><BrandLogo subtitle="Inscription établissement" /></Link>
          <Link to="/login" className="text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline">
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
  );
};
