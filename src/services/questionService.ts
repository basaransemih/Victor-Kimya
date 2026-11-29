import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import { QUESTION_LOCK_MINUTES } from '@/config/constants';
import { ChemistryTopic, CommunitySolution, Question } from '@/types/question';
import { UserRole } from '@/types/user';
import {
  uploadCommunitySolutionImage,
  uploadQuestionImage,
  uploadSolutionImage,
} from '@/services/storageService';

export interface CreateQuestionInput {
  studentId: string;
  studentName: string;
  topic: ChemistryTopic;
  gradeLevel: string;
  title: string;
  description: string;
  imageFile: File;
}

export async function createQuestion(input: CreateQuestionInput): Promise<string> {
  const questionRef = doc(collection(db, 'questions'));
  const questionId = questionRef.id;

  const { downloadUrl, storagePath } = await uploadQuestionImage(
    input.studentId,
    questionId,
    input.imageFile
  );

  await setDoc(questionRef, {
    studentId: input.studentId,
    studentName: input.studentName,
    topic: input.topic,
    gradeLevel: input.gradeLevel,
    title: input.title.trim(),
    description: input.description.trim(),
    imageUrl: downloadUrl,
    imagePath: storagePath,
    status: 'bekliyor',
    lockedBy: null,
    lockedByName: null,
    lockedAt: null,
    lockExpiresAt: null,
    solutionImageUrl: null,
    solutionImagePath: null,
    solutionNote: null,
    solvedBy: null,
    solvedByName: null,
    solvedAt: null,
    studentRating: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return questionId;
}

export async function deletePendingQuestion(questionId: string): Promise<void> {
  await deleteDoc(doc(db, 'questions', questionId));
}

export async function lockQuestionForSolving(
  questionId: string,
  teacherId: string,
  teacherName: string
): Promise<void> {
  const qRef = doc(db, 'questions', questionId);
  const expiresAt = Timestamp.fromMillis(Date.now() + QUESTION_LOCK_MINUTES * 60 * 1000);

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(qRef);
    if (!snap.exists()) {
      throw new Error('Soru bulunamadı.');
    }

    const data = snap.data() as Omit<Question, 'id'>;
    const isExpired =
      data.status === 'cozuluyor' &&
      data.lockExpiresAt != null &&
      data.lockExpiresAt.toMillis() < Date.now();

    if (data.status === 'cozuldu') {
      throw new Error('Bu soru zaten öğretmen tarafından resmi olarak çözülmüş.');
    }

    if (data.status === 'cozuluyor' && data.lockedBy !== teacherId && !isExpired) {
      throw new Error(
        `Bu soru şu anda ${data.lockedByName || 'başka bir öğretmen'} tarafından çözülüyor.`
      );
    }

    tx.update(qRef, {
      status: 'cozuluyor',
      lockedBy: teacherId,
      lockedByName: teacherName,
      lockedAt: serverTimestamp(),
      lockExpiresAt: expiresAt,
      updatedAt: serverTimestamp(),
    });
  });
}

export async function unlockQuestion(questionId: string): Promise<void> {
  await updateDoc(doc(db, 'questions', questionId), {
    status: 'bekliyor',
    lockedBy: null,
    lockedByName: null,
    lockedAt: null,
    lockExpiresAt: null,
    updatedAt: serverTimestamp(),
  });
}

export async function submitSolution(
  questionId: string,
  teacherId: string,
  teacherName: string,
  solutionBlob: Blob,
  solutionNote: string
): Promise<void> {
  const { downloadUrl, storagePath } = await uploadSolutionImage(
    teacherId,
    questionId,
    solutionBlob
  );

  await updateDoc(doc(db, 'questions', questionId), {
    status: 'cozuldu',
    solutionImageUrl: downloadUrl,
    solutionImagePath: storagePath,
    solutionNote: solutionNote.trim() || null,
    solvedBy: teacherId,
    solvedByName: teacherName,
    solvedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

/**
 * İsteyen öğrenci veya öğretmen tarafından kalemle önerilen topluluk çözümü
 */
export async function submitCommunitySolution(
  questionId: string,
  authorId: string,
  authorName: string,
  authorRole: UserRole,
  solutionBlob: Blob,
  note: string
): Promise<void> {
  const { downloadUrl, storagePath } = await uploadCommunitySolutionImage(
    authorId,
    questionId,
    solutionBlob
  );

  await addDoc(collection(db, 'questions', questionId, 'solutions'), {
    authorId,
    authorName,
    authorRole,
    imageUrl: downloadUrl,
    imagePath: storagePath,
    note: note.trim().slice(0, 2000),
    isTeacherApproved: false,
    approvedBy: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function approveCommunitySolution(
  questionId: string,
  solutionId: string,
  teacherId: string,
  approved: boolean
): Promise<void> {
  await updateDoc(doc(db, 'questions', questionId, 'solutions', solutionId), {
    isTeacherApproved: approved,
    approvedBy: approved ? teacherId : null,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteCommunitySolution(
  questionId: string,
  solutionId: string
): Promise<void> {
  await deleteDoc(doc(db, 'questions', questionId, 'solutions', solutionId));
}

export async function rateSolvedQuestion(questionId: string, rating: number): Promise<void> {
  await updateDoc(doc(db, 'questions', questionId), {
    studentRating: rating,
    updatedAt: serverTimestamp(),
  });
}

export function subscribeStudentQuestions(
  studentId: string,
  callback: (questions: Question[]) => void
) {
  const q = query(
    collection(db, 'questions'),
    where('studentId', '==', studentId),
    orderBy('createdAt', 'desc'),
    limit(30)
  );

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Question, 'id'>) }));
      callback(items);
    },
    (err) => console.error('[subscribeStudentQuestions]', err)
  );
}

export function subscribeQuestionPool(
  statusFilter: 'bekliyor' | 'cozuluyor' | 'cozuldu' | 'all',
  callback: (questions: Question[]) => void
) {
  const base = collection(db, 'questions');
  const q =
    statusFilter === 'all'
      ? query(base, orderBy('createdAt', 'desc'), limit(30))
      : query(base, where('status', '==', statusFilter), orderBy('createdAt', 'desc'), limit(30));

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Question, 'id'>) }));
      callback(items);
    },
    (err) => console.error('[subscribeQuestionPool]', err)
  );
}

export function subscribeQuestionById(
  questionId: string,
  callback: (question: Question | null) => void
) {
  return onSnapshot(doc(db, 'questions', questionId), (snap) => {
    if (!snap.exists()) {
      callback(null);
      return;
    }
    callback({ id: snap.id, ...(snap.data() as Omit<Question, 'id'>) });
  });
}

export function subscribeCommunitySolutions(
  questionId: string,
  callback: (solutions: CommunitySolution[]) => void
) {
  const q = query(
    collection(db, 'questions', questionId, 'solutions'),
    orderBy('createdAt', 'desc')
  );
  return onSnapshot(q, (snap) => {
    callback(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CommunitySolution, 'id'>) }))
    );
  });
}
