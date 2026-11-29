import React, { useEffect, useState } from 'react';
import { AnalyticsPanel } from '@/components/admin/AnalyticsPanel';
import { UserManagement } from '@/components/admin/UserManagement';
import { ModerationPanel } from '@/components/admin/ModerationPanel';
import {
  ContentReport,
  GlobalSystemStats,
  subscribeAllUsers,
  subscribeOpenReports,
  subscribeSystemStats,
} from '@/services/adminService';
import { AppUser } from '@/types/user';

export const AdminDashboard: React.FC = () => {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [stats, setStats] = useState<GlobalSystemStats | null>(null);
  const [reports, setReports] = useState<ContentReport[]>([]);

  useEffect(() => {
    const u1 = subscribeAllUsers(setUsers);
    const u2 = subscribeSystemStats(setStats);
    const u3 = subscribeOpenReports(setReports);
    return () => {
      u1();
      u2();
      u3();
    };
  }, []);

  return (
    <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-[#0F2942] dark:text-white">
          Victor Kimya — Admin Yönetim Merkezi
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          RBAC rol yetkilendirme, ban yönetimi, içerik moderasyonu ve öğretmen istatistikleri.
        </p>
      </div>

      <AnalyticsPanel stats={stats} users={users} />
      <UserManagement users={users} />
      <ModerationPanel reports={reports} />
    </main>
  );
};
