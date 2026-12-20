import { onDocumentCreated, onDocumentUpdated } from 'firebase-functions/v2/firestore';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import * as admin from 'firebase-admin';
import { db } from '../utils/authHelpers';

/**
 * Yeni soru eklendiğinde öğrenci ve sistem istatistiklerini günceller.
 */
export const onQuestionCreated = onDocumentCreated(
  {
    document: 'questions/{questionId}',
    region: 'europe-west1',
  },
  async (event) => {
    const data = event.data?.data();
    if (!data) return;

    const batch = db.batch();

    if (data.studentId) {
      batch.set(
        db.collection('users').doc(data.studentId),
        {
          stats: {
            askedCount: admin.firestore.FieldValue.increment(1),
          },
        },
        { merge: true }
      );
    }

    batch.set(
      db.collection('systemStats').doc('global'),
      {
        totalQuestions: admin.firestore.FieldValue.increment(1),
        pendingQuestions: admin.firestore.FieldValue.increment(1),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    await batch.commit();
  }
);

/**
 * Soru durum geçişlerini ('bekliyor' <-> 'cozuluyor' -> 'cozuldu') ve
 * çözüm puanlamasını işleyerek bildirim ve öğretmen performansını günceller.
 */
export const onQuestionUpdated = onDocumentUpdated(
  {
    document: 'questions/{questionId}',
    region: 'europe-west1',
  },
  async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after) return;

    const questionId = event.params.questionId;
    const prevStatus = before.status as string;
    const nextStatus = after.status as string;

    const statUpdate: Record<string, unknown> = {
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    if (prevStatus !== nextStatus) {
      if (prevStatus === 'bekliyor') statUpdate.pendingQuestions = admin.firestore.FieldValue.increment(-1);
      if (prevStatus === 'cozuluyor') statUpdate.solvingQuestions = admin.firestore.FieldValue.increment(-1);
      if (prevStatus === 'cozuldu') statUpdate.solvedQuestions = admin.firestore.FieldValue.increment(-1);

      if (nextStatus === 'bekliyor') statUpdate.pendingQuestions = admin.firestore.FieldValue.increment(1);
      if (nextStatus === 'cozuluyor') statUpdate.solvingQuestions = admin.firestore.FieldValue.increment(1);
      if (nextStatus === 'cozuldu') statUpdate.solvedQuestions = admin.firestore.FieldValue.increment(1);

      await db.collection('systemStats').doc('global').set(statUpdate, { merge: true });
    }

    // Soru öğretmen tarafından kilitlendiğinde öğrenciye bilgi bildirimi gönder
    if (prevStatus === 'bekliyor' && nextStatus === 'cozuluyor' && after.studentId) {
      await db.collection('notifications').add({
        userId: after.studentId,
        title: 'Sorunuz İnceleniyor',
        body: `"${after.title}" başlıklı kimya sorunuz ${after.lockedByName || 'bir öğretmen'} tarafından çözülmek üzere alındı.`,
        type: 'question_locked',
        questionId,
        isRead: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }

    // Çözüm tamamlandığında öğretmen sayacını artır ve öğrenciye bildirim gönder
    if (prevStatus !== 'cozuldu' && nextStatus === 'cozuldu') {
      if (after.solvedBy) {
        await db
          .collection('users')
          .doc(after.solvedBy)
          .set(
            {
              stats: {
                solvedCount: admin.firestore.FieldValue.increment(1),
              },
            },
            { merge: true }
          );
      }

      if (after.studentId) {
        await db.collection('notifications').add({
          userId: after.studentId,
          title: 'Kimya Sorunuz Çözüldü!',
          body: `"${after.title}" başlıklı sorunuzun öğretmen çözümü hazır.`,
          type: 'question_solved',
          questionId,
          isRead: false,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }
    }

    // Öğrenci çözüm puanı verdiğinde öğretmenin ortalama puanını güncelle
    if (before.studentRating == null && typeof after.studentRating === 'number' && after.solvedBy) {
      const teacherRef = db.collection('users').doc(after.solvedBy);
      await db.runTransaction(async (tx) => {
        const teacherSnap = await tx.get(teacherRef);
        if (!teacherSnap.exists) return;
        const stats = teacherSnap.data()?.stats || {};
        const prevCount = Number(stats.ratingCount || 0);
        const prevAvg = Number(stats.ratingAvg || 0);
        const newCount = prevCount + 1;
        const newAvg = Number(((prevAvg * prevCount + after.studentRating) / newCount).toFixed(2));
        tx.set(
          teacherRef,
          {
            stats: {
              ratingCount: newCount,
              ratingAvg: newAvg,
            },
          },
          { merge: true }
        );
      });
    }
  }
);

/**
 * Zaman aşımına uğramış ('lockExpiresAt < now') soru kilitlerini otomatik olarak serbest bırakır.
 */
export const releaseExpiredLocks = onSchedule(
  {
    schedule: 'every 10 minutes',
    region: 'europe-west1',
  },
  async () => {
    const now = admin.firestore.Timestamp.now();
    const expiredSnap = await db
      .collection('questions')
      .where('status', '==', 'cozuluyor')
      .where('lockExpiresAt', '<', now)
      .limit(100)
      .get();

    if (expiredSnap.empty) return;

    const batch = db.batch();
    expiredSnap.docs.forEach((docSnap) => {
      batch.update(docSnap.ref, {
        status: 'bekliyor',
        lockedBy: null,
        lockedByName: null,
        lockedAt: null,
        lockExpiresAt: null,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      }, { lastUpdateTime: docSnap.updateTime });
    });

    await batch.commit();
  }
);
