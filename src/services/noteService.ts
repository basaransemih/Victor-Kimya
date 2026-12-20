import {
  collection,
  deleteDoc,
  doc,
  limit,
  startAfter,
  type QueryDocumentSnapshot,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import { ChemistryTopic } from '@/types/question';
import { LectureNote } from '@/types/note';
import { uploadLectureNoteImage } from '@/services/storageService';

export interface CreateLectureNoteInput {
  authorId: string;
  authorName: string;
  title: string;
  topic: ChemistryTopic;
  gradeLevel: string;
  content: string;
  imageFile?: File | null;
}

export async function createLectureNote(input: CreateLectureNoteInput): Promise<string> {
  const noteRef = doc(collection(db, 'lectureNotes'));
  const noteId = noteRef.id;

  let imageUrl: string | null = null;
  let imagePath: string | null = null;

  if (input.imageFile) {
    const uploaded = await uploadLectureNoteImage(input.authorId, noteId, input.imageFile);
    imageUrl = uploaded.downloadUrl;
    imagePath = uploaded.storagePath;
  }

  await setDoc(noteRef, {
    authorId: input.authorId,
    authorName: input.authorName,
    title: input.title.trim(),
    topic: input.topic,
    gradeLevel: input.gradeLevel,
    content: input.content.trim(),
    imageUrl,
    imagePath,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return noteId;
}

export async function deleteLectureNote(noteId: string): Promise<void> {
  await deleteDoc(doc(db, 'lectureNotes', noteId));
}

export type NotePage = {
  notes: LectureNote[];
  cursor?: QueryDocumentSnapshot;
  cached: boolean;
};
export function subscribeLectureNotes(
  topic: string,
  cursor: QueryDocumentSnapshot | undefined,
  receive: (page: NotePage) => void,
  fail: (error: Error) => void,
) {
  const q = query(
    collection(db, 'lectureNotes'),
    ...(topic === 'all' ? [] : [where('topic', '==', topic)]),
    orderBy('createdAt', 'desc'),
    ...(cursor ? [startAfter(cursor)] : []),
    limit(31),
  );
  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snap) => {
      receive({
        notes: snap.docs.slice(0, 30).map((d) => ({ ...d.data(), id: d.id }) as LectureNote),
        cursor: snap.size > 30 ? snap.docs[29] : undefined,
        cached: snap.metadata.fromCache,
      });
    },
    fail,
  );
}
