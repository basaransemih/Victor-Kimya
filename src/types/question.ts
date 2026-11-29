import { Timestamp } from 'firebase/firestore';
import { UserRole } from './user';

export type ChemistryTopic =
  | 'TYT Kimya'
  | 'AYT Kimya'
  | 'Organik Kimya'
  | 'Anorganik Kimya'
  | 'Fizikokimya'
  | 'Analitik Kimya'
  | 'Biyokimya'
  | 'Genel Kimya';

export type QuestionStatus = 'bekliyor' | 'cozuluyor' | 'cozuldu';

export interface Question {
  id: string;
  studentId: string;
  studentName: string;
  topic: ChemistryTopic;
  gradeLevel: string;
  title: string;
  description: string;
  imageUrl: string;
  imagePath: string;
  status: QuestionStatus;
  lockedBy: string | null;
  lockedByName: string | null;
  lockedAt: Timestamp | null;
  lockExpiresAt: Timestamp | null;
  solutionImageUrl: string | null;
  solutionImagePath: string | null;
  solutionNote: string | null;
  solvedBy: string | null;
  solvedByName: string | null;
  solvedAt: Timestamp | null;
  studentRating: number | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface CommunitySolution {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  imageUrl: string;
  imagePath: string;
  note: string;
  isTeacherApproved: boolean;
  approvedBy: string | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}
