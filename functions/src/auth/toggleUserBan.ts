import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import { assertAdmin, authAdmin, db, ENFORCE_APP_CHECK, UserRole } from '../utils/authHelpers';

interface ToggleBanPayload {
  targetUid: string;
  isBanned: boolean;
  banReason?: string;
}

export const toggleUserBan = onCall<ToggleBanPayload>(
  {
    region: 'europe-west1',
    enforceAppCheck: ENFORCE_APP_CHECK,
  },
  async (request) => {
    const adminUid = await assertAdmin(request);
    const { targetUid, isBanned, banReason } = request.data || {};

    if (!targetUid || typeof targetUid !== 'string' || typeof isBanned !== 'boolean') {
      throw new HttpsError('invalid-argument', 'Geçersiz parametreler.');
    }
    if (targetUid === adminUid) {
      throw new HttpsError('failed-precondition', 'Kendi hesabınızı banlayamazsınız.');
    }

    const userRef = db.collection('users').doc(targetUid);
    const userSnap = await userRef.get();
    if (!userSnap.exists) {
      throw new HttpsError('not-found', 'Kullanıcı bulunamadı.');
    }

    const currentRole = (userSnap.data()?.role as UserRole) || 'student';

    await authAdmin.setCustomUserClaims(targetUid, {
      role: currentRole,
      banned: isBanned,
    });

    // Banlanan kullanıcının mevcut oturum tokenlarını anında geçersiz kıl
    if (isBanned) {
      await authAdmin.revokeRefreshTokens(targetUid);
    }

    await userRef.update({
      isBanned,
      banReason: isBanned ? (banReason?.trim().slice(0, 300) || 'Topluluk kuralları ihlali') : null,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { success: true, targetUid, isBanned };
  }
);
