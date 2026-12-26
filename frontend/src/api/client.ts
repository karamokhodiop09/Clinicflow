import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('clinicflow_token');
  const activeClinicId = localStorage.getItem('clinicflow_active_clinic_id');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (activeClinicId) {
    config.headers['X-Clinic-Id'] = activeClinicId;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem('clinicflow_token')) {
      localStorage.removeItem('clinicflow_token');
      localStorage.removeItem('clinicflow_user');
      if (!window.location.pathname.startsWith('/login') && window.location.pathname !== '/') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export function getApiError(err: unknown, fallback = 'Une erreur est survenue.'): string {
  if (axios.isAxiosError(err)) {
    if (!err.response) {
      return "Impossible de joindre l'API Laravel (http://127.0.0.1:8000). Vérifiez que `php artisan serve --port=8000` est bien lancé.";
    }
    const status = err.response.status;
    const data = err.response?.data as { message?: string; errors?: Record<string, string[]> } | undefined;
    if (typeof data === 'object' && data !== null) {
      if (data.errors) {
        const firstKey = Object.keys(data.errors)[0];
        if (firstKey && data.errors[firstKey]?.[0]) return data.errors[firstKey][0];
      }
      if (data.message) return data.message;
    }
    if (status === 404 || status === 502 || status === 504) {
      return "L'API backend est introuvable ou arrêtée (erreur HTTP " + status + "). Vérifiez le proxy Vite et `php artisan serve --port=8000`.";
    }
    if (status === 500) {
      return 'Erreur interne du serveur Laravel (HTTP 500). Consultez backend/storage/logs/laravel.log.';
    }
  }
  return fallback;
}
