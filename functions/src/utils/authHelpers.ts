import * as admin from 'firebase-admin';
import { CallableRequest, HttpsError } from 'firebase-functions/v2/https';

if (!admin.apps.length) {
  admin.initializeApp();
}

export const db = admin.firestore();
export const authAdmin = admin.auth();
export const storageAdmin = admin.storage();

export type UserRole = 'student' | 'teacher' | 'admin';

export const ENFORCE_APP_CHECK = process.env.FUNCTIONS_EMULATOR !== 'true';

export async function assertActiveUser(request: CallableRequest): Promise<string> {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Bu işlem için giriş yapmanız gerekmektedir.');
  }

  const uid = request.auth.uid;
  if (request.auth.token.banned === true) {
    throw new HttpsError('permission-denied', 'Hesabınız askıya alınmıştır.');
  }

  const userSnap = await db.collection('users').doc(uid).get();
  if (userSnap.exists && userSnap.data()?.isBanned === true) {
    throw new HttpsError('permission-denied', 'Hesabınız askıya alınmıştır.');
  }

  return uid;
}

export async function assertAdmin(request: CallableRequest): Promise<string> {
  const uid = await assertActiveUser(request);

  if (request.auth?.token.role !== 'admin') {
    throw new HttpsError('permission-denied', 'Bu işlem yalnızca Admin yetkisine sahip kullanıcılar içindir.');
  }

  const userSnap = await db.collection('users').doc(uid).get();
  if (!userSnap.exists || userSnap.data()?.role !== 'admin') {
    throw new HttpsError('permission-denied', 'Admin yetkiniz doğrulanamadı.');
  }

  return uid;
}
