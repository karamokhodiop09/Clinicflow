import React from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Ticket,
  FolderLock,
  BellRing,
  Building2,
  ShieldCheck,
  ArrowRight,
  Sun,
  Moon,
  Check,
  Stethoscope,
  Clock,
  Activity,
  MessageSquare,
  Globe,
  Sparkles,
} from 'lucide-react';
import { BrandLogo } from '../../components/common/BrandLogo';
import { useTheme } from '../../context/ThemeContext';
import heroBg from '../../assets/hero-bg.jpg';

const FEATURES = [
  {
    icon: <CalendarCheck className="h-5 w-5" />,
    title: 'Rendez-vous en ligne 24/7',
    desc: 'Portail patient dédié par clinique, avec ou sans compte. Anti-double réservation garanti.',
  },
  {
    icon: <Ticket className="h-5 w-5" />,
    title: 'Tickets numériques & file intelligente',
    desc: 'Unifiez patients avec RDV et sans RDV dans le même flux avec priorité médicale distinguée.',
  },
  {
    icon: <FolderLock className="h-5 w-5" />,
    title: 'Dossiers patients centralisés',
    desc: 'Un dossier unique par organisation multi-sites, accès par rôle et journal d’audit complet.',
  },
  {
    icon: <Stethoscope className="h-5 w-5" />,
    title: 'Consultations structurées',
    desc: 'Motif, symptômes, constantes vitales, diagnostic, ordonnance, documents et compte rendu.',
  },
  {
    icon: <BellRing className="h-5 w-5" />,
    title: 'Rappels automatiques multicanaux',
    desc: 'Confirmation, rappel 24h/2h, alerte retard via SMS, WhatsApp, Email et In-App.',
  },
  {
    icon: <Building2 className="h-5 w-5" />,
    title: 'Architecture multi-établissements',
    desc: 'Gérez une clinique ou un groupe (Mbour, Thiès, Dakar) avec isolation stricte des données.',
  },
];

const PLANS = [
  {
    name: 'Starter',
    price: '15 000',
    desc: 'Idéal pour un cabinet médical ou dentaire indépendant.',
    features: [
      '1 établissement inclus',
      'Jusqu’à 3 médecins',
      'Rendez-vous & file d’attente',
      'Dossiers patients numériques',
      '100 SMS inclus / mois',
    ],
  },
  {
    name: 'Standard',
    price: '25 000',
    popular: true,
    desc: 'Pour les cliniques privées en croissance avec plusieurs spécialités.',
    features: [
      'Jusqu’à 3 établissements',
      'Jusqu’à 10 médecins',
      'Consultations structurées & docs',
      'Rappels SMS, WhatsApp & Email',
      '500 SMS inclus / mois',
      'Rapports multi-sites',
    ],
  },
  {
    name: 'Premium',
    price: '40 000',
    desc: 'Pour les groupes médicaux multi-sites exigeants.',
    features: [
      'Jusqu’à 10 établissements',
      'Médecins illimités',
      'Dossier centralisé inter-sites',
      'Priorité support & sauvegarde avancée',
      '1 500 SMS inclus / mois',
      'Audit & sécurité renforcés',
    ],
  },
];

export const LandingPage: React.FC = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-[#F4F7FC] dark:bg-[#060D1E] text-slate-900 dark:text-slate-100 overflow-x-hidden">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-[#1F3560]/60 bg-white/80 dark:bg-[#060D1E]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <BrandLogo />
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-teal-500 transition-colors">Fonctionnalités</a>
            <a href="#hybrid" className="hover:text-teal-500 transition-colors">Flux intelligent</a>
            <a href="#pricing" className="hover:text-teal-500 transition-colors">Tarifs FCFA</a>
            <Link to="/portal/clinique-dakar" className="hover:text-teal-500 transition-colors">
              Portail Patient (Démo)
            </Link>
          </nav>
          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-[#1F3560] bg-white dark:bg-[#101E3A] text-slate-600 dark:text-teal-300 cursor-pointer"
              title="Changer de thème"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link to="/login" className="cf-btn-secondary !py-2 !px-3.5 text-xs sm:text-sm">
              Connexion
            </Link>
            <Link to="/register" className="cf-btn-primary !py-2 !px-3.5 text-xs sm:text-sm hidden sm:inline-flex">
              Créer ma clinique
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28 px-4 sm:px-6">
        {/* Background Image */}
        <img
          src={heroBg}
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 h-full w-full object-cover object-[center_22%] scale-[1.01] transition-opacity duration-500"
        />
        {/* Comfort & Contrast Overlays (Dark + Light mode aware) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#F4F7FC]/95 via-[#F4F7FC]/82 to-[#F4F7FC]/42 dark:from-[#060D1E]/94 dark:via-[#060D1E]/80 dark:to-[#060D1E]/48"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#F4F7FC] dark:to-[#060D1E]"
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-32 left-1/3 -translate-x-1/2 h-[420px] w-[760px] rounded-full bg-teal-500/12 dark:bg-teal-500/10 blur-3xl" />
          <div className="absolute bottom-0 right-0 h-72 w-72 rounded-full bg-cyan-500/10 blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-500/30 bg-teal-500/10 px-3.5 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300 mb-6">
              <Sparkles className="h-3.5 w-3.5" />
              SaaS multi-cliniques conçu pour le Sénégal & l’Afrique
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] text-slate-900 dark:text-white">
              Moins d’attente,{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-cyan-400">
                moins de paperasse
              </span>
              , des soins mieux organisés.
            </h1>
            <p className="mt-6 text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              ClinicFlow unifie vos rendez-vous en ligne, vos tickets numériques sans rendez-vous,
              vos dossiers patients sécurisés et vos rappels WhatsApp & SMS dans une plateforme
              élégante, rapide et multi-établissements.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register" className="cf-btn-primary !px-6 !py-3 text-sm">
                Démarrer gratuitement
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/portal/clinique-dakar" className="cf-btn-secondary !px-6 !py-3 text-sm">
                Tester la prise de RDV
              </Link>
              <Link to="/login" className="cf-btn-secondary !px-6 !py-3 text-sm">
                Accéder à la démo
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-6 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-teal-400" /> Données de santé protégées</span>
              <span className="flex items-center gap-1.5"><MessageSquare className="h-4 w-4 text-teal-400" /> Wave & Orange Money</span>
              <span className="flex items-center gap-1.5"><Globe className="h-4 w-4 text-teal-400" /> Multi-sites (Dakar, Thiès, Mbour)</span>
            </div>
          </div>

          {/* Preview mock card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/70 dark:border-[#1F3560]/80 bg-white/85 dark:bg-[#0B152B]/78 backdrop-blur-xl shadow-2xl shadow-slate-900/10 dark:shadow-black/40 p-5 sm:p-6 relative overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#1F3560]/70 pb-4 mb-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-teal-500">File intelligente en direct</div>
                  <div className="font-display font-bold text-slate-900 dark:text-white mt-0.5">Dr Diop · Médecine générale</div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1 text-[11px] font-semibold text-emerald-500">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" /> Actif
                </span>
              </div>
              <div className="space-y-2.5">
                {[
                  { code: 'RDV-0025', name: 'Mamadou Ndiaye', type: 'Rendez-vous', time: '09:00', status: 'En consultation', color: 'sky' },
                  { code: 'A-014', name: 'Aïssatou Sow', type: 'Sans RDV', time: '~09:15', status: 'Appelé', color: 'violet' },
                  { code: 'RDV-0026', name: 'Ibrahima Fall', type: 'Rendez-vous', time: '09:30', status: 'Présent', color: 'teal' },
                  { code: 'A-015', name: 'Fatou Diallo', type: 'Sans RDV', time: '~09:45', status: 'En attente', color: 'amber' },
                ].map((row) => (
                  <div
                    key={row.code}
                    className="flex items-center justify-between rounded-xl border border-slate-200/80 dark:border-[#1F3560]/70 bg-slate-50/80 dark:bg-[#060D1E]/70 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs font-bold text-teal-600 dark:text-teal-300 bg-teal-500/10 px-2 py-1 rounded-lg">
                        {row.code}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{row.name}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">{row.type} · {row.time}</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-600 dark:text-teal-300 border border-teal-500/20">
                      {row.status}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-4 border-t border-slate-200 dark:border-[#1F3560]/70 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-teal-400" /> Estimation dynamique recalculée</span>
                <span className="font-mono text-teal-500 font-semibold">PAT-000125</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 px-4 sm:px-6 border-t border-slate-200/60 dark:border-[#1F3560]/40">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <div className="text-xs font-bold uppercase tracking-widest text-teal-500">6 modules intégrés</div>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              Tout ce dont votre clinique a besoin
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400">
              Conçu pour les cabinets indépendants, cliniques privées, dentaires et spécialisés — simple à prendre en main, prêt à évoluer.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f) => (
              <div key={f.title} className="cf-card p-6 hover:border-teal-500/40 group">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-300 border border-teal-500/25 group-hover:scale-105 transition-transform">
                  {f.icon}
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-slate-900 dark:text-white">{f.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Hybrid flow highlight */}
      <section id="hybrid" className="py-20 px-4 sm:px-6 bg-white/60 dark:bg-[#0B152B]/60 border-y border-slate-200/60 dark:border-[#1F3560]/40">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-teal-500">Système hybride intelligent</div>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
              Rendez-vous confirmés + sans rendez-vous dans un seul flux
            </h2>
            <p className="mt-4 text-slate-600 dark:text-slate-400 leading-relaxed">
              ClinicFlow réserve les créneaux aux rendez-vous confirmés et insère intelligemment les tickets numériques sans rendez-vous dans les disponibilités restantes — sans jamais promettre d’heure exacte pour un walk-in.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-slate-700 dark:text-slate-300">
              {[
                'Distinction stricte entre priorité médicale et priorité administrative',
                'Recalcul automatique des temps d’attente en cas de retard',
                'Notifications automatiques SMS / WhatsApp en cas de décalage',
                'Dossier patient unique au niveau de l’organisation multi-sites',
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-500/20 text-teal-500">
                    <Check className="h-3 w-3" />
                  </span>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: <Activity className="h-5 w-5 text-teal-400" />, label: 'Multi-tenant strict', val: '100% isolé' },
              { icon: <ShieldCheck className="h-5 w-5 text-cyan-400" />, label: 'Journal d’audit', val: 'Traçable' },
              { icon: <BellRing className="h-5 w-5 text-emerald-400" />, label: 'Canaux intégrés', val: 'SMS · WA · Mail' },
              { icon: <Clock className="h-5 w-5 text-amber-400" />, label: 'Temps d’attente', val: 'Temps réel' },
            ].map((item) => (
              <div key={item.label} className="cf-card p-5">
                <div className="mb-3">{item.icon}</div>
                <div className="font-display text-xl font-extrabold text-slate-900 dark:text-white">{item.val}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <div className="text-xs font-bold uppercase tracking-widest text-teal-500">Modèle hybride transparent</div>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
              Abonnement mensuel + options à la carte
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400">
              Paiements par Wave, Orange Money, Visa/Mastercard, virement ou validation manuelle sécurisée.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`cf-card p-7 flex flex-col relative ${
                  plan.popular ? 'border-teal-500 dark:border-teal-400 ring-1 ring-teal-500/30 shadow-xl shadow-teal-500/10' : ''
                }`}
              >
                {plan.popular && (
                  <span className="absolute -top-3 left-6 rounded-full bg-gradient-to-r from-teal-500 to-cyan-500 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#04121F]">
                    Recommandé
                  </span>
                )}
                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">{plan.name}</h3>
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 min-h-[32px]">{plan.desc}</p>
                <div className="mt-5 flex items-baseline gap-1.5">
                  <span className="font-display text-4xl font-extrabold text-slate-900 dark:text-white">{plan.price}</span>
                  <span className="text-xs font-semibold text-teal-500">FCFA / mois</span>
                </div>
                <ul className="mt-6 space-y-2.5 flex-1 text-sm text-slate-600 dark:text-slate-300">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-teal-500 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to="/register"
                  className={`mt-7 w-full ${plan.popular ? 'cf-btn-primary' : 'cf-btn-secondary'}`}
                >
                  Choisir {plan.name}
                </Link>
              </div>
            ))}
          </div>
          <p className="text-center mt-6 text-xs text-slate-500 dark:text-slate-400">
            Options complémentaires disponibles : packs SMS, WhatsApp Business, stockage additionnel, rapports statistiques avancés.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-[#1F3560]/50 py-10 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandLogo subtitle="Simplifiez la gestion. Améliorez les soins." />
          <div className="flex items-center gap-6 text-xs text-slate-500 dark:text-slate-400">
            <Link to="/portal/clinique-dakar" className="hover:text-teal-500">Portail Patient</Link>
            <Link to="/login" className="hover:text-teal-500">Connexion</Link>
            <Link to="/register" className="hover:text-teal-500">Inscription Clinique</Link>
            <span>© 2026 ClinicFlow</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
