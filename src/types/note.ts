import { Timestamp } from 'firebase/firestore';
import { ChemistryTopic } from './question';

export interface LectureNote {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  topic: ChemistryTopic;
  gradeLevel: string;
  content: string;
  pdf?: { name: string; size: number; count: number; pages: number };
  table?: string;
  imageUrl: string | null;
  imagePath: string | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}
