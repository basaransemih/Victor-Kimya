import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import { ChatChannel, ChatMessage } from '@/types/chat';
import { AppUser } from '@/types/user';
import { uploadChatImage } from '@/services/storageService';

export function subscribeChatChannels(callback: (channels: ChatChannel[]) => void) {
  const q = query(collection(db, 'chatChannels'), orderBy('name', 'asc'));
  return onSnapshot(
    q,
    (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatChannel, 'id'>) })));
    },
    (err) => console.warn('[subscribeChatChannels]', err)
  );
}

export function subscribeChannelMessages(
  channelId: string,
  callback: (messages: ChatMessage[]) => void
) {
  const q = query(
    collection(db, 'chatChannels', channelId, 'messages'),
    orderBy('createdAt', 'asc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'>) })));
    },
    (err) => console.warn('[subscribeChannelMessages]', err)
  );
}

export async function sendChannelMessage(
  channelId: string,
  user: AppUser,
  text: string,
  imageFile?: File | null
): Promise<void> {
  const trimmed = text.trim();
  if (!trimmed && !imageFile) {
    throw new Error('Mesaj boş olamaz.');
  }

  let imageUrl: string | null = null;
  if (imageFile) {
    const uploaded = await uploadChatImage(channelId, user.uid, imageFile);
    imageUrl = uploaded.downloadUrl;
  }

  await addDoc(collection(db, 'chatChannels', channelId, 'messages'), {
    senderId: user.uid,
    senderName: user.displayName,
    senderRole: user.role,
    text: trimmed || '[Görsel]',
    imageUrl,
    isDeleted: false,
    createdAt: serverTimestamp(),
  });
}

export async function deleteOwnChannelMessage(
  channelId: string,
  messageId: string
): Promise<void> {
  await deleteDoc(doc(db, 'chatChannels', channelId, 'messages', messageId));
}

export async function reportContent(
  reporterId: string,
  targetType: 'question' | 'message',
  targetId: string,
  reason: string,
  channelId?: string
): Promise<void> {
  await addDoc(collection(db, 'reports'), {
    reporterId,
    targetType,
    targetId,
    channelId: channelId || null,
    reason: reason.trim().slice(0, 500),
    status: 'open',
    createdAt: serverTimestamp(),
  });
}
