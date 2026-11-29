import React from 'react';
import { Award, CheckCircle2, Clock, Users } from 'lucide-react';
import { AppUser } from '@/types/user';
import { GlobalSystemStats } from '@/services/adminService';

interface AnalyticsPanelProps {
  stats: GlobalSystemStats | null;
  users: AppUser[];
}

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({ stats, users }) => {
  const teachers = users
    .filter((u) => u.role === 'teacher' || u.role === 'admin')
    .sort((a, b) => (b.stats?.solvedCount || 0) - (a.stats?.solvedCount || 0));

  const cards = [
    {
      label: 'Toplam Kullanıcı',
      value: stats?.totalUsers ?? users.length,
      icon: Users,
      accent: 'text-[#0F2942] dark:text-sky-300 bg-slate-100 dark:bg-slate-800',
    },
    {
      label: 'Bekleyen Sorular',
      value: stats?.pendingQuestions ?? 0,
      icon: Clock,
      accent: 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60',
    },
    {
      label: 'Çözülen Sorular',
      value: stats?.solvedQuestions ?? 0,
      icon: CheckCircle2,
      accent: 'text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60',
    },
    {
      label: 'Aktif Öğretmenler',
      value: teachers.length,
      icon: Award,
      accent: 'text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex items-center justify-between shadow-sm"
            >
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{c.label}</p>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1">
                  {c.value}
                </p>
              </div>
              <div className={`p-2.5 rounded-xl ${c.accent}`}>
                <Icon className="h-6 w-6" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3 shadow-sm">
        <h2 className="text-base font-bold text-[#0F2942] dark:text-white flex items-center gap-2">
          <Award className="h-4 w-4 text-teal-600 dark:text-teal-400" />
          Öğretmen Performans Sıralaması
        </h2>

        {teachers.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">Henüz öğretmen rolü atanmış kullanıcı yok.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {teachers.map((t) => (
              <div
                key={t.uid}
                className="rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 flex items-center justify-between"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{t.displayName}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Puan: {t.stats?.ratingAvg || 0} / 5 ({t.stats?.ratingCount || 0} oy)
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300 text-xs font-bold">
                  {t.stats?.solvedCount || 0} çözüm
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
