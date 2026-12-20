import {
  User,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signInWithCredential,
  getRedirectResult,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Capacitor } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { auth, db, googleProvider } from '@/config/firebase';
import { UserRole } from '@/types/user';

function sanitizeDisplayName(user: User): string {
  const raw = user.displayName?.trim() || user.email?.split('@')[0] || 'Kimya Öğrencisi';
  const sliced = raw.slice(0, 60);
  return sliced.length >= 2 ? sliced : 'Kimya Öğrencisi';
}

/**
 * İlk kez Google ile giriş yapan kullanıcı için Firestore'da güvenli profil belgesi oluşturur.
 * firestore.rules gereği istemci yalnızca role='student' ve isBanned=false yazabilir.
 */
export async function ensureUserDocument(user: User): Promise<void> {
  const userRef = doc(db, 'users', user.uid);
  const snapshot = await getDoc(userRef);

  if (!snapshot.exists()) {
    await setDoc(userRef, {
      uid: user.uid,
      displayName: sanitizeDisplayName(user),
      photoURL: user.photoURL || null,
      role: 'student',
      isBanned: false,
      gradeLevel: null,
      specialties: [],
      stats: {
        askedCount: 0,
        solvedCount: 0,
        ratingAvg: 0,
        ratingCount: 0,
      },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  if (snapshot.exists()) {
    const profile = snapshot.data();
    const google =
      user.providerData.find((p) => p.providerId === 'google.com')?.photoURL || user.photoURL;
    const followsGoogle =
      profile.photoSource === 'google' ||
      (!profile.photoSource &&
        (!profile.photoURL || /^https:\/\/[^/]*\.googleusercontent\.com\//i.test(profile.photoURL)));
    if (followsGoogle && google && profile.photoURL !== google) {
      await setDoc(userRef, { photoURL: google, updatedAt: serverTimestamp() }, { merge: true });
    }
  }

  // E-posta gibi hassas verileri ayrı alt koleksiyona yazar (yalnızca sahip + admin okuyabilir)
  const privateMetaRef = doc(db, 'users', user.uid, 'private', 'meta');
  await setDoc(
    privateMetaRef,
    {
      email: user.email || '',
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

/**
 * Doğrudan Google ile Giriş / Kayıt (Web ve Capacitor Android uyumlu)
 */
export async function signInWithGoogle(): Promise<User> {
  if (Capacitor.isNativePlatform()) {
    const result = await FirebaseAuthentication.signInWithGoogle();
    const idToken = result.credential?.idToken;
    if (!idToken) {
      throw new Error('Google kimlik doğrulama jetonu (ID Token) alınamadı.');
    }
    const credential = GoogleAuthProvider.credential(idToken);
    const userCred = await signInWithCredential(auth, credential);
    return userCred.user;
  }

  try {
    const userCred = await signInWithPopup(auth, googleProvider);
    return userCred.user;
  } catch (error: unknown) {
    const code = (error as { code?: string })?.code;
    if (code === 'auth/popup-blocked') {
      await signInWithRedirect(auth, googleProvider);
      throw new Error('REDIRECT_STARTED');
    }
    throw error;
  }
}

export async function handleRedirectSignInResult(): Promise<User | null> {
  if (Capacitor.isNativePlatform()) return null;
  const result = await getRedirectResult(auth);
  if (result?.user) {
    return result.user;
  }
  return null;
}

export async function getUserClaimsRole(user: User): Promise<{ role: UserRole | null; banned: boolean }> {
  const tokenResult = await user.getIdTokenResult();
  const raw = tokenResult.claims.role;
  const role = raw === undefined ? null : raw === 'admin' || raw === 'teacher' ? raw : 'student';
  const banned = Boolean(tokenResult.claims.banned);
  return { role, banned };
}

export async function refreshAuthToken(): Promise<void> {
  if (auth.currentUser) {
    await auth.currentUser.getIdToken(true);
  }
}

export async function signOutUser(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    await FirebaseAuthentication.signOut();
  }
  await signOut(auth);
}
