import { useEffect, useState } from 'react';
import { subscribeChatChannels } from '@/services/chatService';
import type { ChatChannel } from '@/types/chat';

export function useChannels() {
  const [channels, setChannels] = useState<ChatChannel[]>([]);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    setFailed(false);
    return subscribeChatChannels(setChannels, () => setFailed(true));
  }, [attempt]);
  return { channels, failed, retry: () => retry((n) => n + 1) };
}
