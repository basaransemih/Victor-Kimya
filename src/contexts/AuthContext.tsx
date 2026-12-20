import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '@/config/firebase';
import { AppUser, UserRole } from '@/types/user';
import {
  ensureUserDocument,
  getUserClaimsRole,
  handleRedirectSignInResult,
  refreshAuthToken,
  signInWithGoogle,
  signOutUser,
} from '@/services/authService';

interface AuthContextValue {
  firebaseUser: User | null;
  appUser: AppUser | null;
  role: UserRole;
  isBanned: boolean;
  loading: boolean;
  authError: string | null;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshClaims: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [claimRole, setClaimRole] = useState<UserRole | null>(null);
  const [claimBanned, setClaimBanned] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    handleRedirectSignInResult().catch((err) => {
      console.error('[Auth] Redirect sonuç hatası:', err);
    });

    let unsubscribeUserDoc: (() => void) | null = null;

    let version = 0;
    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      const current = ++version;
      const stale = () => version !== current || auth.currentUser !== user;
      if (unsubscribeUserDoc) {
        unsubscribeUserDoc();
        unsubscribeUserDoc = null;
      }

      setFirebaseUser(user);
      if (user) {
        setAppUser(null);
        setClaimRole(null);
        setLoading(true);
      }

      if (!user) {
        setAppUser(null);
        setClaimRole('student');
        setClaimBanned(false);
        setLoading(false);
        return;
      }

      try {
        // Profil dinleyicisini hemen başlat (yerel önbellekten anında açılır)
        let refreshedOnce = false;
        const claims = await getUserClaimsRole(user);
        if (stale()) return;
        setClaimRole(claims.role);
        setClaimBanned(claims.banned);

        ensureUserDocument(user).catch((err) => {
          console.warn('[Auth] Profil senkronizasyon uyarısı:', err);
        });

        const userDocRef = doc(db, 'users', user.uid);
        unsubscribeUserDoc = onSnapshot(
          userDocRef,
          async (snap) => {
            if (stale()) return;
            if (snap.exists()) {
              const data = snap.data() as AppUser;
              setAppUser(data);

              if (
                !refreshedOnce &&
                ((claims.role !== null && data.role !== claims.role) || data.isBanned !== claims.banned)
              ) {
                refreshedOnce = true;
                try {
                  await user.getIdToken(true);
                  const updatedClaims = await getUserClaimsRole(user);
                  if (stale()) return;
                  setClaimRole(updatedClaims.role);
                  setClaimBanned(updatedClaims.banned);
                } catch {
                  // Çevrimdışıysa mevcut oturumu koru
                }
              }
            } else setAppUser(null);
            if (!stale()) setLoading(false);
          },
          (err) => {
            if (stale()) return;
            setAppUser(null);
            console.error('[Auth] Profil dinleme hatası:', err);
            setLoading(false);
          },
        );
      } catch (err) {
        if (stale()) return;
        console.error('[Auth] Başlatma hatası:', err);
        setAuthError('Kullanıcı oturumu doğrulanırken bir hata oluştu.');
        setLoading(false);
      }
    });

    return () => {
      version++;
      unsubscribeAuth();
      if (unsubscribeUserDoc) unsubscribeUserDoc();
    };
  }, []);

  const loginWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const message = (err as Error)?.message;
      if (message === 'REDIRECT_STARTED') return;
      console.error('[Auth] Google giriş hatası:', err);
      setAuthError('Google ile giriş yapılamadı. Lütfen tekrar deneyin.');
      throw err;
    }
  }, []);

  const logout = useCallback(async () => {
    await signOutUser();
  }, []);

  const refreshClaims = useCallback(async () => {
    await refreshAuthToken();
    const user = auth.currentUser;
    if (user) {
      const updated = await getUserClaimsRole(user);
      if (auth.currentUser !== user) return;
      setClaimRole(updated.role);
      setClaimBanned(updated.banned);
    }
  }, []);

  // Güvenlik: Her iki kaynakta da en kısıtlı rol/ban durumu esas alınır
  const effectiveRole: UserRole =
    appUser && (claimRole === null || claimRole === appUser.role) ? appUser.role : 'student';
  const effectiveBanned = Boolean(claimBanned || appUser?.isBanned);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        appUser,
        role: effectiveRole,
        isBanned: effectiveBanned,
        loading,
        authError,
        loginWithGoogle,
        logout,
        refreshClaims,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth yalnızca AuthProvider içinde kullanılabilir.');
  }
  return ctx;
}
