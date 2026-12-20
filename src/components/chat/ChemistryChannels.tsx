import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown, Flag, Hash, ImagePlus, Lock, Reply, Search, Send, Trash2, X } from 'lucide-react';
import { ZoomImage } from '@/components/common/ImageViewer';
import { useChannels } from '@/hooks/useChannels';
import { useAuth } from '@/contexts/AuthContext';
import type { ChatChannel, ChatMessage } from '@/types/chat';
import {
  deleteOwnChannelMessage,
  reportContent,
  sendChannelMessage,
  subscribeChannelMessages,
} from '@/services/chatService';

export function ChemistryChannels() {
  const { channels, failed, retry } = useChannels();
  const [selected, select] = useState('tyt-kimya');
  const visible = channels.filter((c) => !c.archived);
  const active = visible.find((c) => c.id === selected) || visible[0];
  if (failed) return <button onClick={retry}>Kanallar yüklenemedi. Tekrar dene</button>;
  if (!active)
    return <p className="p-4">{channels.length ? 'Açık kanal yok.' : 'Kanallar yükleniyor…'}</p>;
  return (
    <>
      <aside className="vk-channels">
        <h1 className="hidden md:block text-xl font-bold p-3">Kimya sohbeti</h1>
        {visible.map((c) => (
          <button key={c.id} aria-pressed={active.id === c.id} onClick={() => select(c.id)}>
            {c.isLocked ? <Lock size={17} /> : <Hash size={17} />}
            <span className="min-w-0">
              <strong className="block truncate">{c.name.replace(/^#/, '')}</strong>
              <span className="hidden md:line-clamp-2 text-sm font-normal mt-1">{c.description}</span>
            </span>
          </button>
        ))}
      </aside>
      <Conversation key={active.id} channel={active} />
    </>
  );
}

function Conversation({ channel }: { channel: ChatChannel }) {
  const { appUser, role } = useAuth();
  const draft = 'vk-chat-' + appUser?.uid + '-' + channel.id;
  const [text, setText] = useState(() => sessionStorage.getItem(draft) || '');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [reply, setReply] = useState<ChatMessage | null>(null);
  const [busy, setBusy] = useState(false);
  const [search, searchFor] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [load, setLoad] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, retry] = useState(0);
  const [count, setCount] = useState(50);
  const [unread, setUnread] = useState(false);
  const [hasMore, setMore] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const following = useRef(true);
  const latest = useRef('');
  const anchor = useRef<{ id: string; top: number } | null>(null);
  const showLast = () => {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
    following.current = true;
    setUnread(false);
  };
  useEffect(() => {
    setLoad('loading');
    return subscribeChannelMessages(
      channel.id,
      (rows) => {
        if (!following.current && !anchor.current && log.current) {
          const top = log.current.getBoundingClientRect().top;
          const visible = Array.from(log.current.querySelectorAll('article')).find(
            (n) => n.getBoundingClientRect().top >= top,
          );
          if (visible)
            anchor.current = { id: visible.dataset.id!, top: visible.getBoundingClientRect().top };
        }
        setMore(rows.length > count);
        const tail = rows[rows.length - 1]?.id;
        if (
          tail &&
          latest.current &&
          tail !== latest.current &&
          !following.current &&
          rows.some((m) => m.id === latest.current)
        )
          setUnread(true);
        latest.current = tail || '';
        setMessages(rows.slice(-count));
        setLoad('ready');
      },
      () => setLoad('error'),
      count + 1,
    );
  }, [channel.id, count, attempt]);
  useLayoutEffect(() => {
    const el = log.current!;
    if (anchor.current) {
      const a = anchor.current;
      const node = Array.from(el.querySelectorAll<HTMLElement>('article')).find(
        (n) => n.dataset.id === a.id,
      );
      if (node) el.scrollTop += node.getBoundingClientRect().top - a.top;
      anchor.current = null;
    } else if (following.current && !search) showLast();
  }, [messages, search]);
  useEffect(() => {
    const vv = window.visualViewport;
    const resize = () => {
      if (vv?.scale === 1) {
        document.documentElement.style.setProperty('--chat-height', vv.height + 'px');
        document.documentElement.classList.toggle('vk-keyboard', window.innerHeight - vv.height > 120);
      }
      if (following.current) showLast();
    };
    resize();
    vv?.addEventListener('resize', resize);
    return () => {
      vv?.removeEventListener('resize', resize);
      document.documentElement.style.removeProperty('--chat-height');
      document.documentElement.classList.remove('vk-keyboard');
    };
  }, []);
  const filtered = messages.filter(
    (m) =>
      !m.isDeleted &&
      (!search ||
        (m.senderName + ' ' + m.text).toLocaleLowerCase('tr').includes(search.toLocaleLowerCase('tr'))),
  );
  async function send() {
    if (!appUser || busy || channel.isLocked || (!text.trim() && !file)) return;
    setBusy(true);
    setError('');
    try {
      following.current = true;
      await sendChannelMessage(channel.id, appUser, text, file, reply?.id);
      setText('');
      setFile(null);
      setReply(null);
      searchFor(null);
      sessionStorage.removeItem(draft);
    } catch {
      setError('Gönderilemedi. Taslağını koruduk.');
    } finally {
      setBusy(false);
    }
  }
  async function moderate(m: ChatMessage, remove: boolean) {
    if (!appUser) return;
    try {
      if (remove) {
        if (confirm('Bu mesaj silinsin mi?')) await deleteOwnChannelMessage(channel.id, m.id);
      } else {
        const reason = prompt('Şikâyet gerekçesi (en az 5 karakter)')?.trim();
        if (!reason) return;
        if (reason.length < 5) {
          setError('Gerekçe en az 5 karakter olmalı.');
          return;
        }
        await reportContent(appUser.uid, 'message', m.id, reason, channel.id);
        setError('Şikâyet iletildi.');
      }
    } catch {
      setError('İşlem tamamlanamadı.');
    }
  }
  return (
    <section className="vk-conversation">
      <header className="flex items-center gap-2 px-3 py-1">
        {search === null ? (
          <div className="min-w-0 flex-1">
            <h2 className="font-bold truncate">{channel.name}</h2>
            <p className="vk-meta truncate">{channel.description}</p>
          </div>
        ) : (
          <input
            className="vk-field"
            autoFocus
            placeholder="Yüklü mesajlarda ara"
            aria-label="Mesaj ara"
            value={search}
            onChange={(e) => searchFor(e.target.value)}
          />
        )}
        <button
          aria-label={search === null ? 'Mesaj ara' : 'Aramayı kapat'}
          onClick={() => searchFor(search === null ? '' : null)}
        >
          {search === null ? <Search size={20} /> : <X />}
        </button>
      </header>
      <div className="flex-1 min-h-0 relative">
        <div
          ref={log}
          role="log"
          aria-label="Kanal mesajları"
          className="vk-log"
          onLoadCapture={() => {
            if (following.current && !search) showLast();
          }}
          onScroll={(e) => {
            const el = e.currentTarget;
            following.current = el.scrollHeight - el.scrollTop - el.clientHeight < 55;
            if (following.current) setUnread(false);
          }}
        >
          {load === 'error' ? (
            <button onClick={() => retry((n) => n + 1)}>Mesajlar alınamadı. Tekrar dene</button>
          ) : load === 'loading' ? (
            <p role="status">Yükleniyor…</p>
          ) : (
            hasMore && (
              <button
                className="vk-accent mx-auto"
                onClick={() => {
                  const node = log.current?.querySelector('article');
                  if (node)
                    anchor.current = { id: node.dataset.id!, top: node.getBoundingClientRect().top };
                  following.current = false;
                  setCount((n) => n + 50);
                }}
              >
                Önceki mesajlar
              </button>
            )
          )}
          {load === 'ready' && !filtered.length && (
            <p className="vk-meta text-center py-6">
              {search ? 'Eşleşen mesaj yok.' : 'İlk soruyu sen paylaş.'}
            </p>
          )}
          {filtered.map((m) => {
            const mine = m.senderId === appUser?.uid;
            const original = m.replyTo && messages.find((row) => row.id === m.replyTo && !row.isDeleted);
            return (
              <article key={m.id} data-id={m.id} className={'vk-bubble ' + (mine ? 'vk-mine' : '')}>
                <div className="flex items-baseline flex-wrap gap-2 text-xs mb-1">
                  <strong>{mine ? 'Sen' : m.senderName}</strong>
                  {m.senderRole !== 'student' && (
                    <span>{m.senderRole === 'admin' ? 'Yönetici' : 'Öğretmen'}</span>
                  )}
                  <time className="ml-auto">
                    {m.createdAt
                      ?.toDate()
                      .toLocaleString('tr-TR', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      }) || 'Gönderiliyor…'}
                  </time>
                </div>
                {m.replyTo && (
                  <blockquote className="border-l-2 pl-2 text-sm line-clamp-2 mb-2">
                    {original ? original.senderName + ' · ' + original.text : 'Önceki mesaj'}
                  </blockquote>
                )}
                {m.imageUrl && (
                  <ZoomImage
                    src={m.imageUrl}
                    alt="Sohbet görseli"
                    loading="lazy"
                    className="max-h-56 rounded-lg object-contain bg-white"
                  />
                )}
                {(!m.imageUrl || m.text !== '[Görsel]') && (
                  <p className="whitespace-pre-wrap">{m.text}</p>
                )}
                <div className="flex justify-end -mb-2">
                  {!channel.isLocked && (
                    <button
                      aria-label="Yanıtla" disabled={busy}
                      onClick={() => {
                        setReply(m);
                        input.current?.focus();
                      }}
                    >
                      <Reply size={17} />
                    </button>
                  )}
                  {(mine || role === 'admin') && (
                    <button aria-label="Mesajı sil" onClick={() => moderate(m, true)}>
                      <Trash2 size={16} />
                    </button>
                  )}
                  {!mine && (
                    <button aria-label="Şikâyet et" onClick={() => moderate(m, false)}>
                      <Flag size={16} />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
        {unread && (
          <button
            className="absolute bottom-2 left-1/2 -translate-x-1/2 vk-primary"
            onClick={() => {
              searchFor(null);
              showLast();
            }}
          >
            <ArrowDown size={16} />
            Yeni mesaj
          </button>
        )}
      </div>
      {error && (
        <div role="status" className="vk-strip">
          {error}
          <button onClick={() => setError('')} aria-label="Bildirimi kapat">
            <X />
          </button>
        </div>
      )}
      {reply && (
        <div className="vk-strip">
          <span className="truncate">
            {reply.senderName} · {reply.text}
          </span>
          <button aria-label="Yanıtı kaldır" onClick={() => setReply(null)}>
            <X />
          </button>
        </div>
      )}
      {file && (
        <div className="vk-strip">
          <span className="truncate">{file.name}</span>
          <button aria-label="Görseli kaldır" onClick={() => setFile(null)}>
            <X />
          </button>
        </div>
      )}
      {channel.isLocked ? (
        <p className="p-4 text-center">Bu kanal yalnızca okunabilir.</p>
      ) : (
        <form
          onPointerDown={(e) => {
            if ((e.target as Element).closest('button')) e.preventDefault();
          }}
          className="flex gap-1.5 items-center p-2"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <input
            ref={picker}
            type="file"
            hidden
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              setFile(e.target.files?.[0] || null);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            aria-label="Görsel ekle"
            disabled={busy}
            onClick={() => picker.current?.click()}
          >
            <ImagePlus />
          </button>
          <textarea
            ref={input}
            rows={1}
            maxLength={1500}
            className="vk-field resize-none"
            placeholder="Mesaj yaz…"
            aria-label="Mesaj yaz"
            disabled={busy}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              sessionStorage.setItem(draft, e.target.value);
            }}
            onKeyDown={(e) => {
              if (
                e.key === 'Enter' &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing &&
                matchMedia('(pointer:fine)').matches
              ) {
                e.preventDefault();
                void send();
              }
            }}
          />
          <button aria-label="Gönder" className="vk-primary" disabled={busy || (!text.trim() && !file)}>
            <Send size={20} />
          </button>
        </form>
      )}
    </section>
  );
}
