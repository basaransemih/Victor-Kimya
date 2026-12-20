import { LearningSettings } from '@/components/admin/LearningSettings';
import { BulkNotes } from '@/components/teacher/BulkNotes';
import { Link } from 'react-router-dom';
import { ChannelAdmin, QuestionAdmin } from '@/components/admin/ContentAdmin';
import { LectureNotesPage } from './LectureNotesPage';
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
  const [tab, select] = useState('Özet');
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
    <main className="vk-admin max-w-7xl mx-auto px-4 py-5 space-y-4">
      <div className="flex flex-wrap gap-2 justify-between items-center">
        <h1 className="text-2xl font-extrabold">Yönetim merkezi</h1>
        <Link className="vk-accent font-bold py-3" to="/teacher">
          Öğretmen panelini aç
        </Link>
      </div>
      <nav className="flex flex-wrap gap-1" aria-label="Yönetim bölümleri">
        {[
          'Özet',
          'Kullanıcılar',
          'Sorular',
          'Ders notları',
          'Kimya tabloları',
          'Kanallar',
          'Mesajlar',
          'Şikâyetler',
          'Toplu yükle',
          'Ayarlar',
        ].map((t) => (
          <button
            key={t}
            onClick={() => select(t)}
            aria-pressed={t === tab}
            className={t === tab ? 'vk-primary' : 'vk-accent px-3'}
          >
            {t}
            {t === 'Şikâyetler' && reports.length ? ' (' + reports.length + ')' : ''}
          </button>
        ))}
      </nav>
      {tab === 'Ayarlar' && <LearningSettings />}
      {tab === 'Toplu yükle' && <BulkNotes />}
      {tab === 'Özet' && <AnalyticsPanel stats={stats} users={users} />}
      {tab === 'Kullanıcılar' && <UserManagement users={users} />}
      {tab === 'Şikâyetler' && <ModerationPanel reports={reports} />}
      {tab === 'Sorular' && <QuestionAdmin />}
      {(tab === 'Kanallar' || tab === 'Mesajlar') && (
        <ChannelAdmin key={tab} messages={tab === 'Mesajlar'} />
      )}
      {(tab === 'Kimya tabloları' || tab === 'Ders notları') && (
        <LectureNotesPage key={tab} mode={tab === 'Ders notları' ? 'notes' : 'tables'} />
      )}
    </main>
  );
};
