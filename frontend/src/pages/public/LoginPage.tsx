import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Lock, Mail, Sparkles } from 'lucide-react';
import { BrandLogo } from '../../components/common/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/common/Toast';
import { getApiError } from '../../api/client';
import heroBg from '../../assets/hero-bg.jpg';

const DEMO_ACCOUNTS = [
  { label: 'Super Admin SaaS', email: 'superadmin@clinicflow.sn', role: 'Plateforme globale' },
  { label: 'Admin Organisation', email: 'admin@excellence.sn', role: 'Groupe Médical Excellence' },
  { label: 'Médecin (Dr Diop)', email: 'diop@excellence.sn', role: 'Médecine générale · Dakar' },
  { label: 'Secrétaire', email: 'secretaire@excellence.sn', role: 'Accueil & Files · Dakar' },
  { label: 'Patient (Mamadou)', email: 'mamadou.ndiaye@patient.sn', role: 'Portail personnel' },
];

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('admin@excellence.sn');
  const [password, setPassword] = useState('password');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await login(email, password);
      notify(`Bienvenue, ${user.name} !`, 'success');
      if (user.role === 'super_admin') navigate('/super');
      else if (user.role === 'patient') navigate('/portal/clinique-dakar');
      else navigate('/app');
    } catch (err) {
      notify(getApiError(err, 'Identifiants invalides.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F4F7FC] dark:bg-[#060D1E] text-slate-900 dark:text-slate-100">
      {/* Left branding panel with background image */}
      <div className="hidden lg:flex lg:w-1/2 relative flex-col justify-between p-12 text-white overflow-hidden">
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
        <div aria-hidden="true" className="pointer-events-none absolute top-16 -right-16 h-72 w-72 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="relative z-10">
          <Link to="/"><BrandLogo subtitle="Plateforme SaaS Médicale" /></Link>
        </div>
        <div className="relative z-10 max-w-md">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/15 backdrop-blur-sm px-3 py-1 text-xs text-teal-200 font-semibold mb-5">
            <ShieldCheck className="h-3.5 w-3.5" /> Architecture multi-tenant sécurisée
          </div>
          <h2 className="font-display text-4xl font-extrabold leading-tight drop-shadow-sm">
            Pilotez vos consultations et dossiers patients en toute sérénité.
          </h2>
          <p className="mt-4 text-sm text-slate-200 leading-relaxed">
            Isolation stricte des cliniques, journalisation complète des accès médicaux, gestion hybride des rendez-vous et tickets numériques en temps réel.
          </p>
        </div>
        <div className="relative z-10 text-xs text-slate-300">
          Conforme aux bonnes pratiques de protection des données de santé au Sénégal.
        </div>
      </div>

      {/* Right form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8">
            <Link to="/"><BrandLogo /></Link>
          </div>
          <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">Connexion</h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Accédez à votre espace ClinicFlow ou choisissez un compte de démonstration.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Adresse e-mail
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="cf-input !pl-10"
                  placeholder="vous@clinique.sn"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Mot de passe
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="cf-input !pl-10"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="cf-btn-primary w-full !py-3 mt-2">
              {submitting ? 'Connexion en cours...' : 'Se connecter'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Demo account quick fill */}
          <div className="mt-7 rounded-2xl border border-slate-200 dark:border-[#1F3560]/70 bg-white dark:bg-[#0B152B] p-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-teal-600 dark:text-teal-400 mb-3">
              <Sparkles className="h-3.5 w-3.5" />
              Comptes de démonstration (mot de passe : <code className="font-mono">password</code>)
            </div>
            <div className="space-y-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword('password');
                  }}
                  className={`w-full flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-all cursor-pointer ${
                    email === acc.email
                      ? 'border-teal-500/50 bg-teal-500/10 text-teal-700 dark:text-teal-300'
                      : 'border-slate-200/80 dark:border-[#1F3560]/60 hover:border-teal-500/30 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span className="font-semibold">{acc.label}</span>
                  <span className="text-[10px] text-slate-400">{acc.role}</span>
                </button>
              ))}
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
            Nouvelle clinique ?{' '}
            <Link to="/register" className="font-semibold text-teal-600 dark:text-teal-400 hover:underline">
              Créer mon espace ClinicFlow
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
