import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, CheckCircle2, FileText, Moon, PenTool, ShieldCheck, Sun } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { BrandLogo } from '@/components/common/BrandLogo';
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
    <div className="min-h-screen lab-grid-bg flex items-center justify-center p-4 sm:p-6 relative">
      <button
        type="button"
        onClick={toggleTheme}
        className="absolute top-4 right-4 p-2.5 rounded-xl bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 shadow-sm hover:opacity-90 transition"
        title={theme === 'dark' ? 'Aydınlık Mod' : 'Karanlık Mod'}
      >
        {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
      </button>

      <div className="max-w-4xl w-full bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl shadow-slate-200/70 dark:shadow-black/40 overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Sol: Akademik Kimya Kimliği */}
        <div className="md:col-span-7 bg-[#0F2942] text-white p-8 sm:p-10 flex flex-col justify-between space-y-8">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-semibold tracking-wide text-teal-200">
              TYT • AYT • ORGANİK • FİZİKOKİMYA
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Kimya sorularını kalemle, adım adım çöz.
            </h1>

            <p className="text-sm text-slate-300 leading-relaxed">
              Victor Kimya; öğrencilerin takıldığı kimya sorularını öğretmenlere ve arkadaşlarına
              ulaştırdığı, kalemle açıklamalı çözümler ve ders notlarıyla sınava hazırlandığı
              özel çalışma platformudur.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-white/15 text-xs">
            <div className="flex items-start gap-2.5">
              <PenTool className="h-4 w-4 text-teal-300 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-white">Kalemle Çözüm Tahtası</p>
                <p className="text-slate-300 text-[11px]">Soru görseli üzerine doğrudan çizim</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <FileText className="h-4 w-4 text-teal-300 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-white">Öğretmen Ders Notları</p>
                <p className="text-slate-300 text-[11px]">Konu özetleri ve formül kağıtları</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <BookOpen className="h-4 w-4 text-teal-300 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-white">Ortak Soru Havuzu</p>
                <p className="text-slate-300 text-[11px]">Öğretmen onaylı topluluk çözümleri</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-teal-300 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-white">Güvenli & Kimyaya Özel</p>
                <p className="text-slate-300 text-[11px]">Moderasyonlu kimya sohbet odaları</p>
              </div>
            </div>
          </div>
        </div>

        {/* Sağ: Google ile Giriş */}
        <div className="md:col-span-5 p-8 sm:p-10 flex flex-col justify-center space-y-6 bg-white dark:bg-[#111927]">
          <BrandLogo size="lg" subtitle="Kimya Öğrenme Laboratuvarı" />

          <div className="space-y-1.5">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Hesabına Giriş Yap</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Tek tıkla Google hesabınla bağlan. İlk girişinde hesabın otomatik olarak Öğrenci
              rolüyle açılır.
            </p>
          </div>

          {authError && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-300">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={submitting || loading}
            className="w-full flex items-center justify-center gap-3 rounded-xl bg-white dark:bg-slate-100 hover:bg-slate-50 active:scale-[0.99] disabled:opacity-60 text-slate-800 border border-slate-300 font-bold py-3.5 px-5 text-sm transition shadow-sm"
          >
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
            <span>
              {submitting ? 'Google ile Bağlanılıyor...' : 'Google ile Giriş Yap / Kayıt Ol'}
            </span>
          </button>

          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>Şifre hatırlama yok, doğrudan güvenli Google OAuth.</span>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>Web ve Android uygulaması tek hesapla senkronize.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
