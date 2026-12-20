import { DEFAULT_CHEMISTRY_CHANNELS } from '@/config/constants';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limitToLast,
  setDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import { ChatChannel, ChatMessage } from '@/types/chat';
import { AppUser } from '@/types/user';
import { uploadChatImage } from '@/services/storageService';

export function subscribeChatChannels(
  callback: (channels: ChatChannel[]) => void,
  fail: (e: Error) => void,
) {
  const q = query(collection(db, 'chatChannels'), orderBy('name', 'asc'));
  return onSnapshot(
    q,
    (snap) => {
      const channels = new Map<string, ChatChannel>();
      for (const c of DEFAULT_CHEMISTRY_CHANNELS)
        channels.set(c.id, { ...c, createdAt: null, isLocked: false });
      snap.docs.forEach((d) => channels.set(d.id, { ...d.data(), id: d.id } as ChatChannel));
      callback(Array.from(channels.values()));
    },
    fail,
  );
}

export function subscribeChannelMessages(
  channelId: string,
  callback: (messages: ChatMessage[]) => void,
  fail: (e: Error) => void,
  count = 50,
) {
  const q = query(
    collection(db, 'chatChannels', channelId, 'messages'),
    orderBy('createdAt', 'asc'),
    limitToLast(count),
  );
  return onSnapshot(
    q,
    (snap) => {
      callback(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessage, 'id'>) })));
    },
    fail,
  );
}

export async function sendChannelMessage(
  channelId: string,
  user: AppUser,
  text: string,
  imageFile?: File | null,
  replyTo?: string,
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
    ...(replyTo ? { replyTo } : {}),
    senderId: user.uid,
    senderName: user.displayName,
    senderRole: user.role,
    text: trimmed || '[Görsel]',
    imageUrl,
    isDeleted: false,
    createdAt: serverTimestamp(),
  });
}

export async function deleteOwnChannelMessage(channelId: string, messageId: string): Promise<void> {
  await deleteDoc(doc(db, 'chatChannels', channelId, 'messages', messageId));
}

export async function reportContent(
  reporterId: string,
  targetType: 'question' | 'message',
  targetId: string,
  reason: string,
  channelId?: string,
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

export async function saveChannel(channel: ChatChannel) {
  const { id, name, description, topic, isLocked, archived, createdAt } = channel;
  await setDoc(
    doc(db, 'chatChannels', id),
    {
      name: name.trim(),
      description: description.trim(),
      slug: id,
      topic,
      isLocked: !!archived || isLocked,
      archived: !!archived,
      createdAt: createdAt || serverTimestamp(),
    },
    { merge: true },
  );
}
