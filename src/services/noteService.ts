import {
  collection,
  deleteDoc,
  doc,
  limit,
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

export function subscribeLectureNotes(
  topicFilter: string,
  callback: (notes: LectureNote[]) => void
) {
  const base = collection(db, 'lectureNotes');
  const q =
    topicFilter === 'all'
      ? query(base, orderBy('createdAt', 'desc'), limit(30))
      : query(base, where('topic', '==', topicFilter), orderBy('createdAt', 'desc'), limit(30));

  return onSnapshot(
    q,
    (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LectureNote, 'id'>) })));
    },
    (err) => console.error('[subscribeLectureNotes]', err)
  );
}
