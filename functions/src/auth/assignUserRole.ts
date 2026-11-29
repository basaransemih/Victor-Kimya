import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import { assertAdmin, authAdmin, db, ENFORCE_APP_CHECK, UserRole } from '../utils/authHelpers';

interface AssignRolePayload {
  targetUid: string;
  newRole: UserRole;
  specialties?: string[];
}

const VALID_ROLES: UserRole[] = ['student', 'teacher', 'admin'];

export const assignUserRole = onCall<AssignRolePayload>(
  {
    region: 'europe-west1',
    enforceAppCheck: ENFORCE_APP_CHECK,
  },
  async (request) => {
    const adminUid = await assertAdmin(request);
    const { targetUid, newRole, specialties } = request.data || {};

    if (!targetUid || typeof targetUid !== 'string') {
      throw new HttpsError('invalid-argument', 'Geçerli bir kullanıcı kimliği (targetUid) gereklidir.');
    }
    if (!VALID_ROLES.includes(newRole)) {
      throw new HttpsError('invalid-argument', 'Geçersiz rol seçimi.');
    }
    if (targetUid === adminUid && newRole !== 'admin') {
      throw new HttpsError('failed-precondition', 'Kendi Admin yetkinizi kaldıramazsınız.');
    }

    const userRef = db.collection('users').doc(targetUid);
    const userSnap = await userRef.get();
    if (!userSnap.exists) {
      throw new HttpsError('not-found', 'Hedef kullanıcı Firestore üzerinde bulunamadı.');
    }

    const prevRole = (userSnap.data()?.role as UserRole) || 'student';
    const isBanned = Boolean(userSnap.data()?.isBanned);

    // 1. Firebase Auth Custom Claims güncelle
    await authAdmin.setCustomUserClaims(targetUid, {
      role: newRole,
      banned: isBanned,
    });

    // 2. Firestore kullanıcı belgesini güncelle
    const updateData: Record<string, unknown> = {
      role: newRole,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    if (Array.isArray(specialties)) {
      updateData.specialties = specialties.slice(0, 10);
    }
    await userRef.update(updateData);

    // 3. Sistem istatistiklerini rol değişimine göre güncelle
    const statDiff: Record<string, unknown> = {
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    if (prevRole !== newRole) {
      if (prevRole === 'student') statDiff.totalStudents = admin.firestore.FieldValue.increment(-1);
      if (prevRole === 'teacher') statDiff.totalTeachers = admin.firestore.FieldValue.increment(-1);
      if (newRole === 'student') statDiff.totalStudents = admin.firestore.FieldValue.increment(1);
      if (newRole === 'teacher') statDiff.totalTeachers = admin.firestore.FieldValue.increment(1);
      await db.collection('systemStats').doc('global').set(statDiff, { merge: true });
    }

    // 4. Kullanıcıya bildirim oluştur
    const roleLabel =
      newRole === 'admin' ? 'Yönetici (Admin)' : newRole === 'teacher' ? 'Öğretmen' : 'Öğrenci';
    await db.collection('notifications').add({
      userId: targetUid,
      title: 'Hesap Rolünüz Güncellendi',
      body: `Victor Kimya hesabınızın rolü yönetici tarafından "${roleLabel}" olarak ayarlandı.`,
      type: 'role_changed',
      questionId: null,
      isRead: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { success: true, targetUid, newRole };
  }
);
