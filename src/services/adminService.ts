import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from '@/config/firebase';
import { DEFAULT_CHEMISTRY_CHANNELS } from '@/config/constants';
import { AppUser, UserRole } from '@/types/user';

export interface ContentReport {
  id: string;
  reporterId: string;
  targetType: 'question' | 'message';
  targetId: string;
  channelId: string | null;
  reason: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: Timestamp | null;
}

export interface GlobalSystemStats {
  totalUsers?: number;
  totalStudents?: number;
  totalTeachers?: number;
  totalQuestions?: number;
  pendingQuestions?: number;
  solvingQuestions?: number;
  solvedQuestions?: number;
  updatedAt?: Timestamp | null;
}

export function subscribeAllUsers(callback: (users: AppUser[]) => void) {
  const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => d.data() as AppUser));
  });
}

export function subscribeSystemStats(callback: (stats: GlobalSystemStats | null) => void) {
  return onSnapshot(doc(db, 'systemStats', 'global'), (snap) => {
    callback(snap.exists() ? (snap.data() as GlobalSystemStats) : null);
  });
}

export function subscribeOpenReports(callback: (reports: ContentReport[]) => void) {
  const q = query(
    collection(db, 'reports'),
    where('status', '==', 'open')
  );
  return onSnapshot(q, (snap) => {
    callback(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContentReport, 'id'>) })).sort((a,b)=>(b.createdAt?.toMillis()||0)-(a.createdAt?.toMillis()||0))
    );
  });
}

export async function assignUserRole(
  targetUid: string,
  newRole: UserRole,
  specialties?: string[]
): Promise<void> {
  // Emulator veya Blaze planda Cloud Function ile Custom Claims + Firestore senkronu dener;
  // Ücretsiz Spark planda doğrudan Admin yetkili Firestore güncellemesine düşer.
  if (import.meta.env.VITE_USE_EMULATORS === 'true') {
    const fn = httpsCallable<
      { targetUid: string; newRole: UserRole; specialties?: string[] },
      { success: boolean }
    >(functions, 'assignUserRole');
    await fn({ targetUid, newRole, specialties });
    return;
  }

  const updatePayload: Record<string, unknown> = {
    role: newRole,
    updatedAt: serverTimestamp(),
  };
  if (Array.isArray(specialties)) {
    updatePayload.specialties = specialties.slice(0, 10);
  }
  await updateDoc(doc(db, 'users', targetUid), updatePayload);
}

export async function toggleUserBan(
  targetUid: string,
  isBanned: boolean,
  banReason?: string
): Promise<void> {
  if (import.meta.env.VITE_USE_EMULATORS === 'true') {
    const fn = httpsCallable<
      { targetUid: string; isBanned: boolean; banReason?: string },
      { success: boolean }
    >(functions, 'toggleUserBan');
    await fn({ targetUid, isBanned, banReason });
    return;
  }

  await updateDoc(doc(db, 'users', targetUid), {
    isBanned,
    banReason: isBanned ? banReason?.trim().slice(0, 300) || 'Topluluk kuralları ihlali' : null,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteReportedContent(payload: {
  targetType: 'question' | 'message';
  targetId: string;
  channelId?: string;
  reportId?: string;
}): Promise<void> {
  if (import.meta.env.VITE_USE_EMULATORS === 'true') {
    const fn = httpsCallable<typeof payload, { success: boolean }>(
      functions,
      'deleteInappropriateContent'
    );
    await fn(payload);
    return;
  }

  if (payload.targetType === 'question') {
    await deleteDoc(doc(db, 'questions', payload.targetId));
  } else if (payload.targetType === 'message' && payload.channelId) {
    await updateDoc(
      doc(db, 'chatChannels', payload.channelId, 'messages', payload.targetId),
      {
        isDeleted: true,
        text: '[Bu mesaj yönetici tarafından topluluk kuralları gereği kaldırıldı.]',
        imageUrl: null,
      }
    );
  }

  if (payload.reportId) {
    await updateDoc(doc(db, 'reports', payload.reportId), {
      status: 'resolved',
    });
  }
}

export async function dismissReport(reportId: string): Promise<void> {
  await updateDoc(doc(db, 'reports', reportId), {
    status: 'dismissed',
  });
}

export async function seedDefaultChannels(): Promise<void> {
  for (const ch of DEFAULT_CHEMISTRY_CHANNELS) {
    await setDoc(
      doc(db, 'chatChannels', ch.id),
      {
        name: ch.name,
        slug: ch.slug,
        description: ch.description,
        topic: ch.topic,
        isLocked: false,
        createdAt: serverTimestamp(),
      },
      { merge: true }
    );
  }
}
