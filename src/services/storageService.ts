import { compressBlobToDataUrl } from '@/utils/imageCompression';

export interface UploadedImageResult {
  downloadUrl: string;
  storagePath: string;
}

/**
 * Ücretsiz Firebase Spark planıyla uyumlu görsel işleme katmanı:
 * Tüm görseller istemcide yüksek kalitede sıkıştırılıp doğrudan Firestore belgelerinde
 * Data URL (Base64 JPEG) olarak saklanır; harici ücretli Storage gerektirmez.
 */
export async function uploadQuestionImage(
  studentId: string,
  questionId: string,
  file: File
): Promise<UploadedImageResult> {
  const downloadUrl = await compressBlobToDataUrl(file, 1280);
  return {
    downloadUrl,
    storagePath: `firestore://questions/${studentId}/${questionId}`,
  };
}

export async function uploadSolutionImage(
  teacherId: string,
  questionId: string,
  blob: Blob
): Promise<UploadedImageResult> {
  const downloadUrl = await compressBlobToDataUrl(blob, 1280);
  return {
    downloadUrl,
    storagePath: `firestore://solutions/${teacherId}/${questionId}`,
  };
}

export async function uploadCommunitySolutionImage(
  userId: string,
  questionId: string,
  blob: Blob
): Promise<UploadedImageResult> {
  const downloadUrl = await compressBlobToDataUrl(blob, 1280);
  return {
    downloadUrl,
    storagePath: `firestore://community_solutions/${userId}/${questionId}`,
  };
}

export async function uploadLectureNoteImage(
  teacherId: string,
  noteId: string,
  file: File
): Promise<UploadedImageResult> {
  const downloadUrl = await compressBlobToDataUrl(file, 1280);
  return {
    downloadUrl,
    storagePath: `firestore://lecture_notes/${teacherId}/${noteId}`,
  };
}

export async function uploadChatImage(
  channelId: string,
  userId: string,
  file: File
): Promise<UploadedImageResult> {
  const downloadUrl = await compressBlobToDataUrl(file, 1024, 340_000);
  return {
    downloadUrl,
    storagePath: `firestore://chat_images/${channelId}/${userId}`,
  };
}
