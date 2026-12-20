import {
  collection,
  Bytes,
  writeBatch,
  getDoc,
  updateDoc,
  doc,
  limit,
  startAfter,
  type QueryDocumentSnapshot,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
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
  table?: string;
  imageFile?: File | null;
}

export async function createLectureNote(input: CreateLectureNoteInput): Promise<string> {
  const noteRef = doc(collection(db, 'lectureNotes'));
  const noteId = noteRef.id;

  let imageUrl: string | null = null;
  let imagePath: string | null = null;

  const batch = writeBatch(db);
  let pdf: LectureNote['pdf'];
  const file = input.imageFile;
  if (file && (file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) {
    if (!file.size || file.size > 5 * 1024 * 1024) throw Error('PDF en fazla 5 MB olabilir.');
    const bytes = new Uint8Array(await file.arrayBuffer());
    const { inspectPdf } = await import('./pdf');
    const pages = await inspectPdf(bytes);
    pdf = {
      name: file.name.slice(0, 180),
      size: file.size,
      count: Math.ceil(file.size / partSize),
      pages,
    };
    for (let i = 0; i < pdf.count; i++) {
      batch.set(doc(noteRef, 'pdfParts', String(i)), {
        data: Bytes.fromUint8Array(bytes.subarray(i * partSize, (i + 1) * partSize)),
      });
    }
  } else if (input.imageFile) {
    const uploaded = await uploadLectureNoteImage(input.authorId, noteId, input.imageFile);
    imageUrl = uploaded.downloadUrl;
    imagePath = uploaded.storagePath;
  }

  batch.set(noteRef, {
    ...(pdf ? { pdf } : {}),
    ...(input.table ? { table: input.table } : {}),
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

  await batch.commit();
  return noteId;
}

const partSize = 768 * 1024;
export async function readPdf(note: LectureNote) {
  const pdf = note.pdf;
  if (!pdf || !Number.isInteger(pdf.count) || pdf.count < 1 || pdf.count > 7 || pdf.size > 5242880)
    throw Error('PDF bilgisi geçersiz.');
  const parts = await Promise.all(
    Array.from({ length: pdf.count }, (_, i) =>
      getDoc(doc(db, 'lectureNotes', note.id, 'pdfParts', String(i))),
    ),
  );
  const output = new Uint8Array(pdf.size);
  let pos = 0;
  for (const part of parts) {
    const bytes = part.data()?.data?.toUint8Array();
    if (!bytes) throw Error('PDF eksik.');
    output.set(bytes, pos);
    pos += bytes.length;
  }
  if (pos !== pdf.size) throw Error('PDF eksik.');
  return output;
}

export async function deleteLectureNote(note: LectureNote) {
  const ref = doc(db, 'lectureNotes', note.id);
  const batch = writeBatch(db);
  for (let i = 0; i < Math.min(7, note.pdf?.count || 0); i++)
    batch.delete(doc(ref, 'pdfParts', String(i)));
  batch.delete(ref);
  await batch.commit();
}

export function editNote(note: LectureNote, title: string, content: string, table?: string) {
  return updateDoc(doc(db, 'lectureNotes', note.id), {
    title: title.trim(),
    content: content.trim(),
    ...(table ? { table } : {}),
    updatedAt: serverTimestamp(),
  });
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
