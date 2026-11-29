import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as admin from 'firebase-admin';
import { assertAdmin, db, storageAdmin, ENFORCE_APP_CHECK } from '../utils/authHelpers';

interface DeleteContentPayload {
  targetType: 'question' | 'message';
  targetId: string;
  channelId?: string;
  reportId?: string;
}

/**
 * Admin tarafından uygunsuz soru veya sohbet mesajını (Storage görselleri dahil) siler.
 */
export const deleteInappropriateContent = onCall<DeleteContentPayload>(
  {
    region: 'europe-west1',
    enforceAppCheck: ENFORCE_APP_CHECK,
  },
  async (request) => {
    await assertAdmin(request);
    const { targetType, targetId, channelId, reportId } = request.data || {};

    if (!targetId || (targetType !== 'question' && targetType !== 'message')) {
      throw new HttpsError('invalid-argument', 'Geçersiz moderasyon hedefi.');
    }

    if (targetType === 'question') {
      const qRef = db.collection('questions').doc(targetId);
      const qSnap = await qRef.get();
      if (qSnap.exists) {
        const data = qSnap.data();
        const bucket = storageAdmin.bucket();
        if (data?.imagePath) {
          await bucket.file(data.imagePath).delete({ ignoreNotFound: true });
        }
        if (data?.solutionImagePath) {
          await bucket.file(data.solutionImagePath).delete({ ignoreNotFound: true });
        }
        await qRef.delete();
      }
    } else if (targetType === 'message') {
      if (!channelId) {
        throw new HttpsError('invalid-argument', 'Mesaj silmek için channelId gereklidir.');
      }
      const msgRef = db
        .collection('chatChannels')
        .doc(channelId)
        .collection('messages')
        .doc(targetId);
      await msgRef.update({
        isDeleted: true,
        text: '[Bu mesaj yönetici tarafından topluluk kuralları gereği kaldırıldı.]',
        imageUrl: null,
      });
    }

    if (reportId) {
      await db.collection('reports').doc(reportId).update({
        status: 'resolved',
        resolvedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }

    return { success: true };
  }
);
