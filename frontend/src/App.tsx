import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './components/common/Toast';
import { AppShell } from './components/layout/AppShell';

import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterClinicPage } from './pages/public/RegisterClinicPage';
import { PatientPortalPage } from './pages/public/PatientPortalPage';

import { OverviewPage } from './pages/clinic/OverviewPage';
import { AppointmentsPage } from './pages/clinic/AppointmentsPage';
import { PatientsPage } from './pages/clinic/PatientsPage';
import { QueuePage } from './pages/clinic/QueuePage';
import { ConsultationsPage } from './pages/clinic/ConsultationsPage';
import { MedicalRecordsPage } from './pages/clinic/MedicalRecordsPage';
import { StaffPage } from './pages/clinic/StaffPage';
import { NotificationsPage } from './pages/clinic/NotificationsPage';
import { ReportsPage } from './pages/clinic/ReportsPage';
import { SubscriptionPage } from './pages/clinic/SubscriptionPage';
import { SettingsPage } from './pages/clinic/SettingsPage';

import { SuperOverviewPage } from './pages/superadmin/SuperOverviewPage';
import { SuperOrganizationsPage } from './pages/superadmin/SuperOrganizationsPage';
import { SuperSubscriptionsPage } from './pages/superadmin/SuperSubscriptionsPage';
import { SuperPaymentsPage } from './pages/superadmin/SuperPaymentsPage';
import { SuperPlansPage } from './pages/superadmin/SuperPlansPage';
import { SuperAuditPage } from './pages/superadmin/SuperAuditPage';

const RequireAuth: React.FC<{ children: React.ReactNode; superOnly?: boolean }> = ({ children, superOnly }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#060D1E]">
        <div className="h-10 w-10 rounded-full border-2 border-teal-500 border-t-transparent animate-spin" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (superOnly && user.role !== 'super_admin') return <Navigate to="/app" replace />;
  if (!superOnly && user.role === 'super_admin') return <Navigate to="/super" replace />;
  if (!superOnly && user.role === 'patient') return <Navigate to="/portal/clinique-dakar" replace />;
  return <>{children}</>;
};

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public site & Patient Portal */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterClinicPage />} />
              <Route path="/portal/:clinicSlug" element={<PatientPortalPage />} />

              {/* Clinic Workspace (11 sections) */}
              <Route
                path="/app"
                element={
                  <RequireAuth>
                    <AppShell variant="clinic" />
                  </RequireAuth>
                }
              >
                <Route index element={<OverviewPage />} />
                <Route path="appointments" element={<AppointmentsPage />} />
                <Route path="patients" element={<PatientsPage />} />
                <Route path="queue" element={<QueuePage />} />
                <Route path="consultations" element={<ConsultationsPage />} />
                <Route path="records" element={<MedicalRecordsPage />} />
                <Route path="staff" element={<StaffPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="subscription" element={<SubscriptionPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>

              {/* Super Admin Console */}
              <Route
                path="/super"
                element={
                  <RequireAuth superOnly>
                    <AppShell variant="super" />
                  </RequireAuth>
                }
              >
                <Route index element={<SuperOverviewPage />} />
                <Route path="organizations" element={<SuperOrganizationsPage />} />
                <Route path="subscriptions" element={<SuperSubscriptionsPage />} />
                <Route path="payments" element={<SuperPaymentsPage />} />
                <Route path="plans" element={<SuperPlansPage />} />
                <Route path="audit" element={<SuperAuditPage />} />
              </Route>

              {/* Catch all */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
