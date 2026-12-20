import { Avatar } from '@/components/common/Avatar';
import React, { useState } from 'react';
import { Ban, CheckCircle2, Search, Shield, UserCheck } from 'lucide-react';
import { AppUser, UserRole } from '@/types/user';
import { assignUserRole, toggleUserBan } from '@/services/adminService';
import { useAuth } from '@/contexts/AuthContext';

interface UserManagementProps {
  users: AppUser[];
}

export const UserManagement: React.FC<UserManagementProps> = ({ users }) => {
  const { appUser: currentAdmin } = useAuth();
  const [search, setSearch] = useState('');
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [roleFilter, filterRole] = useState('all');
  const [status, filterStatus] = useState('all');
  const filtered = users.filter((u) => {
    if (roleFilter !== 'all' && roleFilter !== u.role) return false;
    if (status !== 'all' && u.isBanned !== (status === 'banned')) return false;
    return [u.displayName, u.uid]
      .join(' ')
      .toLocaleLowerCase('tr')
      .includes(search.trim().toLocaleLowerCase('tr'));
  });

  const handleRoleChange = async (targetUid: string, newRole: UserRole) => {
    setError(null);
    setBusyUid(targetUid);
    try {
      await assignUserRole(targetUid, newRole);
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Rol güncellenemedi.');
    } finally {
      setBusyUid(null);
    }
  };

  const handleToggleBan = async (user: AppUser) => {
    setError(null);
    let reason: string | undefined;
    if (!user.isBanned) {
      const input = window.prompt(`${user.displayName} için ban gerekçesi yazın:`);
      if (input === null) return;
      reason = input;
    }

    setBusyUid(user.uid);
    try {
      await toggleUserBan(user.uid, !user.isBanned, reason);
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Ban durumu güncellenemedi.');
    } finally {
      setBusyUid(null);
    }
  };

  return (
    <div className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-bold text-[#0F2942] dark:text-white flex items-center gap-2">
          <Shield className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          Kullanıcılar & Rol Yönetimi ({users.length})
        </h2>

        <div className="relative w-full sm:w-64">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="İsim veya UID ara..."
            className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 pl-9 pr-3 py-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0F2942] dark:focus:border-teal-500"
          />
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-3 items-center">
        <select
          className="vk-field"
          value={roleFilter}
          aria-label="Rol filtresi"
          onChange={(e) => filterRole(e.target.value)}
        >
          <option value="all">Tüm roller</option>
          <option value="student">Öğrenci</option>
          <option value="teacher">Öğretmen</option>
          <option value="admin">Yönetici</option>
        </select>
        <select
          className="vk-field"
          value={status}
          aria-label="Hesap durumu"
          onChange={(e) => filterStatus(e.target.value)}
        >
          <option value="all">Tüm hesaplar</option>
          <option value="active">Aktif</option>
          <option value="banned">Askıya alınmış</option>
        </select>
        <p className="vk-meta" role="status">
          {filtered.length} kullanıcı gösteriliyor
        </p>
      </div>
      {error && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
              <th className="py-2.5 pr-3">Kullanıcı</th>
              <th className="py-2.5 px-3">Rol</th>
              <th className="py-2.5 px-3">Soru / Çözüm</th>
              <th className="py-2.5 px-3">Durum</th>
              <th className="py-2.5 pl-3 text-right">İşlem</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filtered.map((u) => {
              const isSelf = u.uid === currentAdmin?.uid;
              return (
                <tr key={u.uid} className="hover:bg-slate-50 dark:hover:bg-slate-900/50">
                  <td className="py-3 pr-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={u.displayName} src={u.photoURL} size={34} />
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">{u.displayName}</p>
                        <p className="text-[10px] text-slate-400 font-mono-code">{u.uid}</p>
                      </div>
                    </div>
                  </td>

                  <td className="py-3 px-3">
                    <select
                      value={u.role}
                      disabled={isSelf || busyUid === u.uid}
                      onChange={(e) => handleRoleChange(u.uid, e.target.value as UserRole)}
                      className="rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 disabled:opacity-50"
                    >
                      <option value="student">Öğrenci</option>
                      <option value="teacher">Öğretmen</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>

                  <td className="py-3 px-3 text-slate-600 dark:text-slate-300 font-medium">
                    {u.stats?.askedCount || 0} soru / {u.stats?.solvedCount || 0} çözüm
                  </td>

                  <td className="py-3 px-3">
                    {u.isBanned ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 text-[11px] font-semibold">
                        <Ban className="h-3 w-3" />
                        Banlı
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-[11px] font-semibold">
                        <CheckCircle2 className="h-3 w-3" />
                        Aktif
                      </span>
                    )}
                  </td>

                  <td className="py-3 pl-3 text-right">
                    <button
                      type="button"
                      disabled={isSelf || busyUid === u.uid}
                      onClick={() => handleToggleBan(u)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition disabled:opacity-40 ${
                        u.isBanned
                          ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 hover:bg-teal-100 border border-teal-200 dark:border-teal-800'
                          : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100 border border-rose-200 dark:border-rose-800'
                      }`}
                    >
                      {u.isBanned ? (
                        <>
                          <UserCheck className="h-3.5 w-3.5" />
                          Banı Kaldır
                        </>
                      ) : (
                        <>
                          <Ban className="h-3.5 w-3.5" />
                          Banla
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
