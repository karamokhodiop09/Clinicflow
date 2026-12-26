import React, { useEffect, useState } from 'react';
import { Activity } from 'lucide-react';
import { api } from '../../api/client';
import { formatDateTime } from '../../utils/format';
import type { AuditLog } from '../../types';

export const SuperAuditPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);

  useEffect(() => {
    api.get('/super/audit-logs').then((res) => setLogs(res.data.logs || []));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
          <Activity className="h-6 w-6 text-teal-400" /> Journal d’audit de sécurité
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">Traçabilité des actions sensibles sur la plateforme multi-tenant</p>
      </div>

      <div className="cf-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-[#1F3560]/70 bg-slate-50 dark:bg-[#060D1E] text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Utilisateur</th>
                <th className="px-4 py-3">Rôle</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Organisation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-[#1F3560]/50">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-[#101E3A]/50">
                  <td className="px-4 py-3 font-mono text-[11px] whitespace-nowrap">{formatDateTime(log.created_at)}</td>
                  <td className="px-4 py-3 font-bold">{log.user_name}</td>
                  <td className="px-4 py-3 text-teal-600 dark:text-teal-400 font-medium">{log.user_role}</td>
                  <td className="px-4 py-3 font-mono text-[11px]">{log.action}</td>
                  <td className="px-4 py-3">{log.description}</td>
                  <td className="px-4 py-3 text-slate-500">{log.organization_name || 'Plateforme'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
