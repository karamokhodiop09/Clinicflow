import React, { useEffect, useState } from 'react';
import { BarChart3, Building2, Users, Activity, CheckCircle2 } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { api } from '../../api/client';
import { StatCard } from '../../components/common/StatCard';

interface ReportsData {
  kpis: {
    total_appointments: number;
    total_consultations: number;
    total_patients: number;
    completion_rate: number;
  };
  by_clinic: Array<{ name: string; city: string; appointments: number; consultations: number }>;
  by_source: Array<{ name: string; value: number }>;
  by_channel: Array<{ name: string; count: number }>;
}

const PIE_COLORS = ['#14B8A6', '#06B6D4', '#6366F1', '#F59E0B'];

export const ReportsPage: React.FC = () => {
  const [data, setData] = useState<ReportsData | null>(null);

  useEffect(() => {
    api.get('/reports/overview').then((res) => setData(res.data));
  }, []);

  if (!data) {
    return <div className="cf-card p-10 text-center text-sm text-slate-500">Chargement des statistiques...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
          <BarChart3 className="h-6 w-6 text-teal-400" /> Rapports & statistiques multi-sites
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Comparez les performances de vos établissements (Dakar, Thiès, Mbour) en temps réel
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Rendez-vous" value={data.kpis.total_appointments} icon={<Activity className="h-5 w-5" />} accent="teal" />
        <StatCard title="Consultations" value={data.kpis.total_consultations} icon={<CheckCircle2 className="h-5 w-5" />} accent="emerald" />
        <StatCard title="Patients uniques" value={data.kpis.total_patients} icon={<Users className="h-5 w-5" />} accent="cyan" />
        <StatCard title="Taux de réalisation" value={`${data.kpis.completion_rate}%`} icon={<Building2 className="h-5 w-5" />} accent="indigo" />
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="cf-card p-5 lg:col-span-7">
          <h2 className="font-display text-base font-bold mb-4">Comparaison par établissement</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.by_clinic}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F3560" opacity={0.25} />
                <XAxis dataKey="city" stroke="#64748B" fontSize={12} />
                <YAxis stroke="#64748B" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#0B152B', borderColor: '#1F3560', borderRadius: 12, color: '#fff', fontSize: 12 }} />
                <Legend />
                <Bar dataKey="appointments" name="Rendez-vous" fill="#14B8A6" radius={[6, 6, 0, 0]} />
                <Bar dataKey="consultations" name="Consultations" fill="#06B6D4" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cf-card p-5 lg:col-span-5">
          <h2 className="font-display text-base font-bold mb-4">Origine des rendez-vous</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.by_source} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={4}>
                  {data.by_source.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#0B152B', borderColor: '#1F3560', borderRadius: 12, color: '#fff', fontSize: 12 }} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="cf-card p-5">
        <h2 className="font-display text-base font-bold mb-4">Volume de notifications par canal</h2>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.by_channel}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F3560" opacity={0.25} />
              <XAxis dataKey="name" stroke="#64748B" fontSize={12} />
              <YAxis stroke="#64748B" fontSize={12} />
              <Tooltip contentStyle={{ backgroundColor: '#0B152B', borderColor: '#1F3560', borderRadius: 12, color: '#fff', fontSize: 12 }} />
              <Bar dataKey="count" name="Messages" fill="#6366F1" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
