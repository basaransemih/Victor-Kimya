import * as functionsV1 from 'firebase-functions/v1';
import * as admin from 'firebase-admin';
import { authAdmin, db } from '../utils/authHelpers';

/**
 * Yeni Google hesabı ilk kez Auth'a kaydolduğunda varsayılan 'student' Custom Claim atar
 * ve sistem kullanıcı istatistiklerini günceller.
 */
export const onUserCreate = functionsV1
  .region('europe-west1')
  .auth.user()
  .onCreate(async (user) => {
    await authAdmin.setCustomUserClaims(user.uid, {
      role: 'student',
      banned: false,
    });

    const userRef = db.collection('users').doc(user.uid);
    const snap = await userRef.get();

    if (!snap.exists) {
      const safeName = (user.displayName?.trim() || user.email?.split('@')[0] || 'Kimya Öğrencisi').slice(0, 60);
      await userRef.set({
        uid: user.uid,
        displayName: safeName.length >= 2 ? safeName : 'Kimya Öğrencisi',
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
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }

    await db
      .collection('systemStats')
      .doc('global')
      .set(
        {
          totalUsers: admin.firestore.FieldValue.increment(1),
          totalStudents: admin.firestore.FieldValue.increment(1),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
  });
