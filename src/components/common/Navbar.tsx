import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Check,
  FileText,
  LogOut,
  MessageSquare,
  Moon,
  PenTool,
  Shield,
  Sun,
} from 'lucide-react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { BrandLogo } from './BrandLogo';

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: Timestamp | null;
}

export const Navbar: React.FC = () => {
  const { appUser, role, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [openNotif, setOpenNotif] = useState(false);

  useEffect(() => {
    if (!appUser?.uid) return;
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', appUser.uid),
      orderBy('createdAt', 'desc'),
      limit(10)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        setNotifications(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<NotificationItem, 'id'>),
          }))
        );
      },
      (err) => console.warn('[Notifications]', err)
    );

    return () => unsub();
  }, [appUser?.uid]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markAsRead = async (id: string) => {
    await updateDoc(doc(db, 'notifications', id), { isRead: true });
  };

  const navItems = [
    { to: '/student', label: 'Sorularım', icon: BookOpen, show: true },
    { to: '/pool', label: 'Soru Havuzu', icon: PenTool, show: true },
    { to: '/notes', label: 'Ders Notları', icon: FileText, show: true },
    { to: '/chat', label: 'Sohbet', icon: MessageSquare, show: true },
    { to: '/admin', label: 'Admin', icon: Shield, show: role === 'admin' },
  ].filter((item) => item.show);

  const roleBadge =
    role === 'admin'
      ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/60'
      : role === 'teacher'
      ? 'bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800/60'
      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';

  const roleLabel = role === 'admin' ? 'Admin' : role === 'teacher' ? 'Öğretmen' : 'Öğrenci';

  return (
    <>
      <header className="sticky top-0 z-40 bg-white dark:bg-[#111927] border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-7">
            <Link to="/pool" className="shrink-0">
              <BrandLogo size="sm" />
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = location.pathname.startsWith(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold transition ${
                      active
                        ? 'bg-[#0F2942] dark:bg-teal-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-[#0F2942] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2 relative">
            <span
              className={`hidden sm:inline-flex px-2.5 py-1 rounded-md text-[11px] font-semibold border ${roleBadge}`}
            >
              {roleLabel}
            </span>

            {/* Karanlık / Aydınlık Mod Anahtarı */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition"
              title={theme === 'dark' ? 'Aydınlık Moda Geç' : 'Karanlık Moda Geç'}
              aria-label="Tema Değiştir"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Bildirim Zili */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenNotif((v) => !v)}
                className="relative p-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition"
                aria-label="Bildirimler"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-rose-600 text-[10px] font-bold text-white flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {openNotif && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-3 space-y-2 z-50">
                  <div className="flex items-center justify-between px-1 pb-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100">Bildirimler</span>
                    <button
                      type="button"
                      onClick={() => setOpenNotif(false)}
                      className="text-[11px] font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    >
                      Kapat
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-500 py-5 text-center">Henüz bildirim yok.</p>
                  ) : (
                    <div className="max-h-64 overflow-y-auto space-y-1.5">
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-2.5 rounded-xl border text-xs ${
                            n.isRead
                              ? 'bg-slate-50 dark:bg-slate-900 border-slate-100 dark:border-slate-800 text-slate-500'
                              : 'bg-teal-50/70 dark:bg-teal-950/40 border-teal-200 dark:border-teal-800 text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-semibold">{n.title}</p>
                            {!n.isRead && (
                              <button
                                type="button"
                                onClick={() => markAsRead(n.id)}
                                className="text-teal-700 dark:text-teal-400 shrink-0"
                                title="Okundu işaretle"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                          <p className="mt-1 text-[11px] opacity-85">{n.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Kullanıcı Profili & Çıkış */}
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800">
              {appUser?.photoURL ? (
                <img
                  src={appUser.photoURL}
                  alt={appUser.displayName}
                  className="h-8 w-8 rounded-full object-cover border border-slate-200 dark:border-slate-700"
                />
              ) : (
                <div className="h-8 w-8 rounded-full bg-[#0F2942] dark:bg-teal-600 flex items-center justify-center text-xs font-bold text-white">
                  {appUser?.displayName?.charAt(0).toUpperCase() || 'V'}
                </div>
              )}
              <span className="hidden lg:inline text-xs font-semibold text-slate-700 dark:text-slate-200 max-w-[130px] truncate">
                {appUser?.displayName}
              </span>
              <button
                type="button"
                onClick={() => logout()}
                className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                title="Çıkış Yap"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobil / Android Alt Sekme Çubuğu */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white dark:bg-[#111927] border-t border-slate-200 dark:border-slate-800 px-1 pt-1.5 pb-safe">
        <div className="flex items-center justify-around">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-semibold transition ${
                  active
                    ? 'text-[#0F2942] dark:text-teal-400'
                    : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <div
                  className={`p-1.5 rounded-lg ${
                    active ? 'bg-[#0F2942] dark:bg-teal-600 text-white' : ''
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
};
