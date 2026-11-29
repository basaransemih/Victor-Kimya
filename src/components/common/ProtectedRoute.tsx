import React from 'react';
import { Navigate } from 'react-router-dom';
import { ShieldAlert, LogOut } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/types/user';
import { LoadingSpinner } from './LoadingSpinner';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
}) => {
  const { firebaseUser, appUser, role, isBanned, loading, logout } = useAuth();

  if (loading) {
    return <LoadingSpinner label="Oturum ve yetkiler doğrulanıyor..." />;
  }

  if (!firebaseUser) {
    return <Navigate to="/login" replace />;
  }

  if (isBanned) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] dark:bg-[#0B1120] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-[#111927] border border-rose-200 dark:border-rose-900/50 rounded-2xl p-7 text-center space-y-4 shadow-sm">
          <div className="mx-auto h-12 w-12 rounded-full bg-rose-50 dark:bg-rose-950/50 flex items-center justify-center">
            <ShieldAlert className="h-6 w-6 text-rose-600 dark:text-rose-400" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Hesabınız Askıya Alındı</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {appUser?.banReason ||
              'Topluluk kuralları ihlali nedeniyle hesabınıza erişim kısıtlanmıştır.'}
          </p>
          <button
            onClick={() => logout()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-sm font-semibold transition"
          >
            <LogOut className="h-4 w-4" />
            Çıkış Yap
          </button>
        </div>
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    const fallbackPath =
      role === 'admin' ? '/admin' : role === 'teacher' ? '/pool' : '/student';
    return <Navigate to={fallbackPath} replace />;
  }

  return <>{children}</>;
};
