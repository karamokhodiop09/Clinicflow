import React, { useState } from 'react';
import { NavLink, useNavigate, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  ListOrdered,
  Stethoscope,
  FolderLock,
  UserCog,
  Bell,
  BarChart3,
  CreditCard,
  Settings,
  LogOut,
  Sun,
  Moon,
  Building2,
  Menu,
  X,
  ExternalLink,
  ShieldCheck,
  Receipt,
  Layers,
  Activity,
  ChevronDown,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { UserAvatar } from '../common/UserAvatar';
import { ProfilePhotoModal } from '../common/ProfilePhotoModal';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { ROLE_LABELS } from '../../utils/format';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  roles?: string[];
  end?: boolean;
}

const CLINIC_NAV: NavItem[] = [
  { to: '/app', label: "Vue d'ensemble", icon: <LayoutDashboard className="h-4 w-4" />, end: true },
  { to: '/app/appointments', label: 'Rendez-vous', icon: <CalendarDays className="h-4 w-4" /> },
  { to: '/app/patients', label: 'Patients', icon: <Users className="h-4 w-4" /> },
  { to: '/app/queue', label: "Files d'attente", icon: <ListOrdered className="h-4 w-4" /> },
  { to: '/app/consultations', label: 'Consultations', icon: <Stethoscope className="h-4 w-4" />, roles: ['org_admin', 'clinic_admin', 'doctor'] },
  { to: '/app/records', label: 'Dossiers médicaux', icon: <FolderLock className="h-4 w-4" /> },
  { to: '/app/staff', label: 'Médecins & personnel', icon: <UserCog className="h-4 w-4" />, roles: ['org_admin', 'clinic_admin', 'doctor', 'secretary'] },
  { to: '/app/notifications', label: 'Notifications', icon: <Bell className="h-4 w-4" /> },
  { to: '/app/reports', label: 'Rapports & stats', icon: <BarChart3 className="h-4 w-4" />, roles: ['org_admin', 'clinic_admin', 'doctor', 'secretary'] },
  { to: '/app/subscription', label: 'Abonnement & fact.', icon: <CreditCard className="h-4 w-4" />, roles: ['org_admin', 'clinic_admin'] },
  { to: '/app/settings', label: 'Paramètres', icon: <Settings className="h-4 w-4" />, roles: ['org_admin', 'clinic_admin'] },
];

const SUPER_NAV: NavItem[] = [
  { to: '/super', label: 'Vue générale', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
  { to: '/super/organizations', label: 'Organisations & sites', icon: <Building2 className="h-4 w-4" /> },
  { to: '/super/subscriptions', label: 'Abonnements', icon: <CreditCard className="h-4 w-4" /> },
  { to: '/super/payments', label: 'Paiements & factures', icon: <Receipt className="h-4 w-4" /> },
  { to: '/super/plans', label: 'Plans tarifaires', icon: <Layers className="h-4 w-4" /> },
  { to: '/super/audit', label: "Journal d'audit", icon: <Activity className="h-4 w-4" /> },
];

export const AppShell: React.FC<{ variant: 'clinic' | 'super' }> = ({ variant }) => {
  const { user, activeClinic, clinics, switchClinic, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [siteMenuOpen, setSiteMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const items = variant === 'super'
    ? SUPER_NAV
    : CLINIC_NAV.filter((item) => !item.roles || (user && item.roles.includes(user.role)));

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-[#F4F7FC] dark:bg-[#060D1E] text-slate-900 dark:text-slate-100">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 flex flex-col border-r border-slate-200 dark:border-[#1F3560]/60 bg-white dark:bg-[#0B152B] transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex items-center justify-between px-5 h-16 border-b border-slate-200 dark:border-[#1F3560]/60">
          <BrandLogo subtitle={variant === 'super' ? 'Super Admin SaaS' : user?.organization?.name || 'Espace Clinique'} />
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-[#162647]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Security Notice for Super Admin */}
        {variant === 'super' && (
          <div className="mx-3 mt-3 rounded-xl border border-teal-500/30 bg-teal-500/10 p-2.5 text-[11px] text-teal-700 dark:text-teal-300 flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
            <span>Isolation active : aucun accès libre aux dossiers médicaux.</span>
          </div>
        )}

        {/* Active clinic switcher */}
        {variant === 'clinic' && clinics.length > 0 && (
          <div className="px-3 pt-3 relative">
            <button
              onClick={() => setSiteMenuOpen((o) => !o)}
              className="w-full flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-[#1F3560] bg-slate-50 dark:bg-[#101E3A] px-3 py-2 text-left hover:border-teal-500/50 transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                  Établissement actif
                </div>
                <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                  {activeClinic?.name || 'Sélectionner'}
                </div>
              </div>
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
            {siteMenuOpen && clinics.length > 1 && (
              <div className="absolute left-3 right-3 mt-1.5 z-30 rounded-xl border border-slate-200 dark:border-[#1F3560] bg-white dark:bg-[#0B152B] shadow-xl py-1">
                {clinics.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => {
                      switchClinic(c);
                      setSiteMenuOpen(false);
                      window.dispatchEvent(new CustomEvent('clinicflow:clinic-changed', { detail: c.id }));
                    }}
                    className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between hover:bg-slate-50 dark:hover:bg-[#162647] cursor-pointer ${
                      activeClinic?.id === c.id ? 'text-teal-600 dark:text-teal-400 font-bold' : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="truncate">{c.name}</span>
                    <span className="text-[10px] text-slate-400">{c.city}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-teal-500/20 to-cyan-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/30 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#101E3A] hover:text-slate-900 dark:hover:text-white border border-transparent'
                }`
              }
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Public portal shortcut */}
        {variant === 'clinic' && activeClinic && (
          <div className="px-3 pb-2">
            <a
              href={`/portal/${activeClinic.slug}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-[#1F3560]/80 bg-slate-50 dark:bg-[#060D1E] px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-teal-500/40 hover:text-teal-600 dark:hover:text-teal-300 transition-colors"
            >
              <span className="truncate">Portail patient public</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </a>
          </div>
        )}

        {/* User footer */}
        <div className="border-t border-slate-200 dark:border-[#1F3560]/60 p-3">
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="group flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer rounded-xl hover:bg-slate-50 dark:hover:bg-[#101E3A]/60 p-1 -m-1 transition-colors"
              title="Modifier mon profil et ma photo"
            >
              <UserAvatar name={user?.name || 'CF'} src={user?.avatar_url} size="md" editable />
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-bold text-slate-900 dark:text-white">{user?.name}</div>
                <div className="truncate text-[10px] text-teal-600 dark:text-teal-400 font-medium">
                  {ROLE_LABELS[user?.role || ''] || user?.role}
                </div>
              </div>
            </button>
            <button
              onClick={handleLogout}
              title="Se déconnecter"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-500 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-16 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-[#1F3560]/60 bg-white/85 dark:bg-[#060D1E]/85 backdrop-blur-xl px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-[#101E3A] cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-medium">
                {variant === 'super'
                  ? 'Console Plateforme ClinicFlow · Multi-tenant'
                  : `${user?.organization?.name || 'Organisation'} · ${activeClinic?.city || ''}`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {variant === 'clinic' && user?.organization?.active_subscription && (
              <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-teal-500/30 bg-teal-500/10 px-3 py-1 text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                Plan {user.organization.active_subscription.plan_name}
              </span>
            )}
            <button
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-[#1F3560] bg-slate-50 dark:bg-[#101E3A] text-slate-600 dark:text-teal-300 hover:border-teal-500/40 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              title="Mon profil & photo"
              className="group rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/40 cursor-pointer"
            >
              <UserAvatar name={user?.name || 'CF'} src={user?.avatar_url} size="md" editable />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <ProfilePhotoModal open={profileOpen} onClose={() => setProfileOpen(false)} />
    </div>
  );
};
