import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Moon, Sun, ArrowRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { BrandLogo } from '@/components/common/BrandLogo';
import { Molecule } from '@/components/Molecule';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

export const LoginPage: React.FC = () => {
  const { firebaseUser, role, loading, authError, loginWithGoogle } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && firebaseUser) {
      const target = role === 'teacher' || role === 'admin' ? '/pool' : '/student';
      navigate(target, { replace: true });
    }
  }, [firebaseUser, role, loading, navigate]);

  if (loading) {
    return <LoadingSpinner label="Oturum doğrulanıyor..." />;
  }

  const handleGoogleSignIn = async () => {
    setSubmitting(true);
    try {
      await loginWithGoogle();
    } catch {
      // Hata AuthContext içinde gösterilir
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="welcome">
      <header className="flex items-center justify-between">
        <BrandLogo />
        <button
          type="button"
          className="grid place-items-center rounded-full border border-slate-500/30"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç'}
        >
          {theme === 'dark' ? <Sun size={21} /> : <Moon size={21} />}
        </button>
      </header>
      <main>
        <section>
          <h1>Çalışma alanına gir</h1>
          <p className="welcome-copy">Sorularını paylaş, öğretmen çözümlerine ve ders notlarına ulaş.</p>
          <button className="google" onClick={handleGoogleSignIn} disabled={submitting}>
            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            {submitting ? 'Bağlanılıyor…' : 'Google ile devam et'}
            <ArrowRight size={18} className="ml-auto" />
          </button>
          {authError && (
            <p role="alert" className="text-rose-700 dark:text-rose-300 mt-3">
              {authError}
            </p>
          )}
          <p className="vk-meta mt-4">İlk girişinde öğrenci hesabın otomatik açılır.</p>
        </section>
        <Molecule />
      </main>
    </div>
  );
};
