import { Timestamp } from 'firebase/firestore';

export type UserRole = 'student' | 'teacher' | 'admin';

export interface UserStats {
  askedCount: number;
  solvedCount: number;
  ratingAvg: number;
  ratingCount: number;
}

export interface AppUser {
  uid: string;
  displayName: string;
  photoSource?: 'google' | 'upload' | 'none';
  photoURL: string | null;
  role: UserRole;
  isBanned: boolean;
  banReason?: string | null;
  gradeLevel: string | null;
  specialties: string[];
  stats: UserStats;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface UserPrivateMeta {
  email: string;
  fcmTokens: string[];
}
