import { ZoomImage } from '@/components/common/ImageViewer'
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flag, Hash, ImagePlus, Send, Trash2, X } from 'lucide-react';
import { ChatChannel, ChatMessage } from '@/types/chat';
import { DEFAULT_CHEMISTRY_CHANNELS } from '@/config/constants';
import { useAuth } from '@/contexts/AuthContext';
import {
  deleteOwnChannelMessage,
  reportContent,
  sendChannelMessage,
  subscribeChannelMessages,
  subscribeChatChannels,
} from '@/services/chatService';

export const ChemistryChannels: React.FC = () => {
  const { appUser, role } = useAuth();
  const [remoteChannels, setRemoteChannels] = useState<ChatChannel[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string>('tyt-kimya');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsub = subscribeChatChannels(setRemoteChannels);
    return () => unsub();
  }, []);

  // Varsayılan kanallar her zaman hazır; Firestore'da özelleştirilmiş olanlar varsa birleştirilir
  const channels: ChatChannel[] = useMemo(() => {
    const map = new Map<string, ChatChannel>();
    for (const def of DEFAULT_CHEMISTRY_CHANNELS) {
      map.set(def.id, {
        id: def.id,
        name: def.name,
        slug: def.slug,
        description: def.description,
        topic: def.topic,
        isLocked: false,
        createdAt: null,
      });
    }
    for (const ch of remoteChannels) {
      map.set(ch.id, ch);
    }
    return Array.from(map.values());
  }, [remoteChannels]);

  useEffect(() => {
    if (!activeChannelId) return;
    const unsub = subscribeChannelMessages(activeChannelId, (msgs) => {
      setMessages(msgs);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    });
    return () => unsub();
  }, [activeChannelId]);

  const activeChannel = channels.find((c) => c.id === activeChannelId) || channels[0];

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appUser || !activeChannel) return;
    setError(null);
    setSending(true);
    try {
      await sendChannelMessage(activeChannel.id, appUser, text, imageFile);
      setText('');
      setImageFile(null);
      if (fileRef.current) fileRef.current.value = '';
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Mesaj gönderilemedi.');
    } finally {
      setSending(false);
    }
  };

  const handleReport = async (msg: ChatMessage) => {
    if (!appUser) return;
    const reason = window.prompt('Şikayet gerekçesini kısaca yazın (en az 5 karakter):');
    if (!reason || reason.trim().length < 5) return;
    await reportContent(appUser.uid, 'message', msg.id, reason, activeChannelId);
    alert('Şikayetiniz moderatörlere iletildi.');
  };

  return (
    <div className="flex flex-col md:grid md:grid-cols-12 gap-3 md:gap-4 h-[calc(100dvh-11.5rem)] md:h-[72vh] min-h-[420px]">
      {/* Mobil: Yatay Kaydırılabilir Kompakt Kanal Seçici */}
      <div className="md:hidden flex items-center gap-2 overflow-x-auto pb-1 shrink-0">
        {channels.map((ch) => {
          const active = ch.id === activeChannel?.id;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => setActiveChannelId(ch.id)}
              className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap transition shrink-0 ${
                active
                  ? 'bg-[#0F2942] dark:bg-teal-600 text-white shadow-sm'
                  : 'bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Hash className="h-3.5 w-3.5 opacity-80" />
              {ch.name.replace(/^#/, '')}
            </button>
          );
        })}
      </div>

      {/* Masaüstü / Tablet: Sol Kanal Listesi */}
      <aside className="hidden md:block md:col-span-4 lg:col-span-3 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl p-3 space-y-1.5 overflow-y-auto shadow-sm">
        <p className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Kimya Kanalları
        </p>
        {channels.map((ch) => (
          <button
            key={ch.id}
            type="button"
            onClick={() => setActiveChannelId(ch.id)}
            className={`w-full text-left px-3 py-2.5 rounded-xl transition flex items-start gap-2 ${
              ch.id === activeChannel?.id
                ? 'bg-[#0F2942] dark:bg-teal-600 text-white shadow-sm'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Hash className="h-4 w-4 mt-0.5 shrink-0 opacity-80" />
            <div>
              <p className="text-xs font-bold">{ch.name.replace(/^#/, '')}</p>
              <p
                className={`text-[11px] line-clamp-1 ${
                  ch.id === activeChannel?.id
                    ? 'text-slate-200'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {ch.description}
              </p>
            </div>
          </button>
        ))}
      </aside>

      {/* Mesaj Akışı */}
      <section className="flex-1 min-h-0 md:col-span-8 lg:col-span-9 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col overflow-hidden shadow-sm">
        <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-900/60 shrink-0">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-[#0F2942] dark:text-white truncate">
              {activeChannel?.name || '#tyt-kimya'}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {activeChannel?.description}
            </p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3 bg-[#FAFBFD] dark:bg-[#0D1524]">
          {messages.length === 0 ? (
            <div className="h-full flex items-center justify-center text-center p-6">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bu kanalda henüz mesaj yok. İlk kimya sorusunu veya ipucunu sen paylaş!
              </p>
            </div>
          ) : (
            messages.map((m) => {
              const isMine = m.senderId === appUser?.uid;
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs space-y-1.5 shadow-sm ${
                      m.isDeleted
                        ? 'bg-slate-100 dark:bg-slate-900 text-slate-500 italic'
                        : isMine
                        ? 'bg-[#0F2942] dark:bg-teal-700 text-white'
                        : 'bg-white dark:bg-[#162032] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-[10px]">
                      <span
                        className={`font-bold ${
                          isMine ? 'text-teal-200' : 'text-[#0F2942] dark:text-teal-400'
                        }`}
                      >
                        {m.senderName}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded uppercase font-semibold ${
                          isMine
                            ? 'bg-white/15 text-slate-100'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {m.senderRole === 'teacher'
                          ? 'Öğretmen'
                          : m.senderRole === 'admin'
                          ? 'Admin'
                          : 'Öğrenci'}
                      </span>
                    </div>

                    {m.imageUrl && !m.isDeleted && (
                      <ZoomImage
                        src={m.imageUrl}
                        alt="Sohbet görseli"
                        loading="lazy"
                        decoding="async"
                        className="max-h-56 rounded-xl object-contain bg-white"
                      />
                    )}

                    <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>

                    {!m.isDeleted && (
                      <div className="flex items-center justify-end gap-2 pt-1 opacity-75">
                        {(isMine || role === 'admin') && (
                          <button
                            type="button"
                            onClick={() => deleteOwnChannelMessage(activeChannel.id, m.id)}
                            className="hover:text-rose-400"
                            title="Mesajı sil"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                        {!isMine && (
                          <button
                            type="button"
                            onClick={() => handleReport(m)}
                            className="hover:text-amber-500"
                            title="Şikayet Et"
                          >
                            <Flag className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {error && (
          <div className="mx-3 mb-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {imageFile && (
          <div className="mx-3 mb-2 flex items-center justify-between bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200">
            <span className="truncate">{imageFile.name}</span>
            <button type="button" onClick={() => setImageFile(null)}>
              <X className="h-4 w-4 text-slate-500 hover:text-rose-600" />
            </button>
          </div>
        )}

        <form
          onSubmit={handleSend}
          className="p-2.5 sm:p-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 bg-white dark:bg-[#111927] shrink-0"
        >
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => setImageFile(e.target.files?.[0] || null)}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={!activeChannel || activeChannel.isLocked}
            className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200"
            title="Görsel ekle"
          >
            <ImagePlus className="h-4 w-4" />
          </button>

          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={1500}
            disabled={!activeChannel || activeChannel.isLocked || sending}
            placeholder={
              activeChannel?.isLocked
                ? 'Bu kanal yönetici tarafından kilitlenmiştir.'
                : 'Kimya ile ilgili mesajını yaz...'
            }
            className="flex-1 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0F2942] dark:focus:border-teal-500"
          />

          <button
            type="submit"
            disabled={sending || !activeChannel || activeChannel.isLocked}
            className="px-3.5 sm:px-4 py-2.5 rounded-xl bg-[#0F2942] dark:bg-teal-600 hover:bg-[#173a5e] dark:hover:bg-teal-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Gönder</span>
          </button>
        </form>
      </section>
    </div>
  );
};
