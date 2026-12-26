import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../api/client';
import type { User, Clinic } from '../types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  activeClinic: Clinic | null;
  clinics: Clinic[];
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  registerClinic: (payload: Record<string, unknown>) => Promise<User>;
  registerPatient: (payload: Record<string, unknown>) => Promise<User>;
  logout: () => Promise<void>;
  switchClinic: (clinic: Clinic) => void;
  refreshUser: () => Promise<void>;
  hasRole: (...roles: string[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('clinicflow_token'));
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem('clinicflow_user');
    try {
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  });
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [activeClinic, setActiveClinic] = useState<Clinic | null>(null);
  const [loading, setLoading] = useState<boolean>(!!token);

  const applyUserSession = useCallback((u: User, t?: string) => {
    setUser(u);
    localStorage.setItem('clinicflow_user', JSON.stringify(u));
    if (t) {
      setToken(t);
      localStorage.setItem('clinicflow_token', t);
    }
    const availableClinics = u.clinics || (u.clinic ? [u.clinic] : []);
    setClinics(availableClinics);
    const savedClinicId = Number(localStorage.getItem('clinicflow_active_clinic_id'));
    const found =
      availableClinics.find((c) => c.id === savedClinicId) ||
      availableClinics.find((c) => c.id === u.clinic_id) ||
      availableClinics[0] ||
      null;
    setActiveClinic(found);
    if (found) {
      localStorage.setItem('clinicflow_active_clinic_id', String(found.id));
    }
  }, []);

  const refreshUser = useCallback(async () => {
    if (!localStorage.getItem('clinicflow_token')) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      applyUserSession(data.user);
    } catch {
      localStorage.removeItem('clinicflow_token');
      localStorage.removeItem('clinicflow_user');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [applyUserSession]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string): Promise<User> => {
    const { data } = await api.post('/auth/login', { email, password });
    applyUserSession(data.user, data.token);
    return data.user;
  };

  const registerClinic = async (payload: Record<string, unknown>): Promise<User> => {
    const { data } = await api.post('/auth/register-clinic', payload);
    applyUserSession(data.user, data.token);
    return data.user;
  };

  const registerPatient = async (payload: Record<string, unknown>): Promise<User> => {
    const { data } = await api.post('/auth/register-patient', payload);
    applyUserSession(data.user, data.token);
    return data.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore network errors on logout
    }
    localStorage.removeItem('clinicflow_token');
    localStorage.removeItem('clinicflow_user');
    localStorage.removeItem('clinicflow_active_clinic_id');
    setToken(null);
    setUser(null);
    setClinics([]);
    setActiveClinic(null);
  };

  const switchClinic = (clinic: Clinic) => {
    setActiveClinic(clinic);
    localStorage.setItem('clinicflow_active_clinic_id', String(clinic.id));
  };

  const hasRole = (...roles: string[]) => {
    if (!user) return false;
    return roles.includes(user.role) || user.roles?.some((r) => roles.includes(r));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        activeClinic,
        clinics,
        loading,
        login,
        registerClinic,
        registerPatient,
        logout,
        switchClinic,
        refreshUser,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
