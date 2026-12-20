import { Timestamp } from 'firebase/firestore';
import { UserRole } from './user';

export interface ChatChannel {
  id: string;
  name: string;
  slug: string;
  description: string;
  topic: string;
  archived?: boolean;
  isLocked: boolean;
  createdAt: Timestamp | null;
}

export interface ChatMessage {
  id: string;
  replyTo?: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  imageUrl: string | null;
  isDeleted: boolean;
  createdAt: Timestamp | null;
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: Timestamp | null;
}
