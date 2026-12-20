import { Avatar } from './Avatar';
import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Bell,
  LayoutDashboard,
  MessageCircleQuestion,
  NotebookTabs,
  Layers3,
  UserRound,
  GraduationCap,
  Check,
  LogOut,
  MessagesSquare,
  Moon,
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
    setNotifications([]);
    if (!appUser?.uid) return;
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', appUser.uid),
      orderBy('createdAt', 'desc'),
      limit(10),
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        setNotifications(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<NotificationItem, 'id'>),
          })),
        );
      },
      (err) => console.warn('[Notifications]', err),
    );

    return () => unsub();
  }, [appUser?.uid]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const markAsRead = async (id: string) => {
    await updateDoc(doc(db, 'notifications', id), { isRead: true });
  };

  const [profile, setProfile] = useState(false);
  const source = React.useRef<HTMLButtonElement | null>(null);
  const menu = React.useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (profile || openNotif)
      menu.current?.querySelector<HTMLElement>('a,button')?.focus({ preventScroll: true });
  }, [profile, openNotif]);
  const close = () => {
    setProfile(false);
    setOpenNotif(false);
  };
  useEffect(() => {
    close();
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && menu.current) {
        close();
        source.current?.focus();
      }
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [location.pathname]);
  const items = [
    role === 'teacher'
      ? { to: '/teacher', label: 'Panel', Icon: GraduationCap }
      : role === 'admin'
        ? { to: '/admin', label: 'Yönetim', Icon: LayoutDashboard }
        : { to: '/student', label: 'Sorularım', Icon: MessageCircleQuestion },
    { to: '/pool', label: 'Havuz', Icon: Layers3 },
    { to: '/notes', label: 'Notlar', Icon: NotebookTabs },
    { to: '/chat', label: 'Sohbet', Icon: MessagesSquare },
  ];
  const links = items.map(({ to, label, Icon }) => (
    <Link key={to} to={to} aria-current={location.pathname.startsWith(to) ? 'page' : undefined}>
      <Icon aria-hidden size={22} />
      {label}
    </Link>
  ));
  return (
    <>
      <header className="vk-nav sticky top-0 z-40 bg-white dark:bg-[#111927] border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl px-4 h-16 flex items-center justify-between mx-auto">
          <Link to="/pool">
            <BrandLogo size="sm" />
          </Link>
          <nav aria-label="Ana menü" className="hidden lg:flex gap-2">
            {links}
          </nav>
          <div className="flex">
            <button
              aria-label={unreadCount ? 'Bildirimler, ' + unreadCount + ' okunmamış' : 'Bildirimler'}
              className="relative"
              aria-expanded={openNotif}
              onClick={(e) => {
                source.current = e.currentTarget;
                setOpenNotif(!openNotif);
                setProfile(false);
              }}
            >
              <Bell size={21} />
              {!!unreadCount && (
                <span className="absolute top-1 right-1 bg-rose-700 text-white text-xs rounded-full w-4">
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              aria-label="Profil"
              aria-expanded={profile}
              onClick={(e) => {
                source.current = e.currentTarget;
                setProfile(!profile);
                setOpenNotif(false);
              }}
            >
              <Avatar name={appUser?.displayName || ''} src={appUser?.photoURL} />
            </button>
          </div>
        </div>
        {(profile || openNotif) && (
          <>
            <div
              className="fixed inset-x-0 bottom-0 top-[calc(4rem+env(safe-area-inset-top))]"
              onClick={close}
            />
            <div
              ref={menu}
              onKeyDown={(e) => {
                if (e.key !== 'Tab') return;
                const buttons = e.currentTarget.querySelectorAll<HTMLElement>('a,button');
                if (e.target === buttons[e.shiftKey ? 0 : buttons.length - 1]) {
                  close();
                  source.current?.focus();
                }
              }}
              className="vk-menu bg-white dark:bg-[#111927]"
            >
              {profile ? (
                <div className="grid">
                  <strong>{appUser?.displayName}</strong>
                  <span className="vk-meta">
                    {role === 'admin' ? 'Yönetici' : role === 'teacher' ? 'Öğretmen' : 'Öğrenci'}
                  </span>
                  <Link to="/profile">
                    <UserRound aria-hidden /> Profil ayarları
                  </Link>
                  {role !== 'student' && (
                    <Link to="/student">
                      <MessageCircleQuestion aria-hidden /> Sorularım
                    </Link>
                  )}
                  {(role === 'teacher' || role === 'admin') && (
                    <Link to="/teacher">
                      <GraduationCap aria-hidden /> Öğretmen paneli
                    </Link>
                  )}
                  {role === 'admin' && (
                    <Link to="/admin">
                      <LayoutDashboard aria-hidden /> Yönetim paneli
                    </Link>
                  )}
                  <button onClick={toggleTheme}>
                    {theme === 'dark' ? <Sun /> : <Moon />} Temayı değiştir
                  </button>
                  <button onClick={logout}>
                    <LogOut /> Çıkış yap
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <strong>Bildirimler</strong>
                    <button
                      onClick={() => {
                        close();
                        source.current?.focus();
                      }}
                    >
                      Kapat
                    </button>
                  </div>
                  {!notifications.length && <p>Henüz bildirim yok.</p>}
                  {notifications.map((n) => (
                    <div key={n.id} className="flex justify-between items-center border-t py-2">
                      <div>
                        <strong>{n.title}</strong>
                        <p>{n.body}</p>
                      </div>
                      {!n.isRead && (
                        <button
                          aria-label={n.title + ' bildirimini okundu işaretle'}
                          onClick={() => markAsRead(n.id)}
                        >
                          <Check />
                        </button>
                      )}
                    </div>
                  ))}
                </>
              )}
            </div>
          </>
        )}
      </header>
      <nav
        aria-label="Ana menü"
        className="vk-nav vk-bottom lg:hidden fixed inset-x-0 bottom-0 z-40 bg-white dark:bg-[#111927] border-t border-slate-200 dark:border-slate-800"
      >
        {links}
      </nav>
    </>
  );
};
