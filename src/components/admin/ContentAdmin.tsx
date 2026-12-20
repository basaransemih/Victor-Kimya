import { useStatusEditor, StatusBadge } from '@/components/common/QuestionStatus';
import { QuestionUploadForm } from '@/components/student/QuestionUploadForm';
import { useEffect, useState } from 'react';
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  doc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '@/config/firebase';
import { CHEMISTRY_TOPICS } from '@/config/constants';
import { useChannels } from '@/hooks/useChannels';
import { saveChannel, subscribeChannelMessages, deleteOwnChannelMessage } from '@/services/chatService';
import { ZoomImage } from '@/components/common/ImageViewer';
import type { ChatChannel, ChatMessage } from '@/types/chat';
import type { Question } from '@/types/question';

const blank: ChatChannel = {
  id: '',
  name: '',
  slug: '',
  description: '',
  topic: 'Genel Kimya',
  createdAt: null,
  isLocked: false,
};
export function ChannelAdmin({ messages }: { messages: boolean }) {
  const { channels, failed, retry } = useChannels();
  const [edit, change] = useState<ChatChannel | null>(null);
  const [selected, select] = useState('tyt-kimya');
  const [error, fail] = useState('');
  const [busy, setBusy] = useState(false);
  async function save(c: ChatChannel) {
    if (busy) return;
    setBusy(true);
    fail('');
    try {
      const id =
        c.id ||
        c.name
          .replace(/^#/, '')
          .toLocaleLowerCase('tr')
          .replace(/ı/g, 'i')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
      if (!id || c.name.trim().length < 2)
        throw Error('Kanal adında en az iki karakter ve bir harf veya sayı kullanın.');
      if (!c.id && channels.some((other) => other.id === id)) throw Error('Bu kanal zaten var.');
      await saveChannel({ ...c, id });
      change(null);
    } catch (e) {
      fail((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (failed) return <button onClick={retry}>Kanalları tekrar yükle</button>;
  if (messages)
    return (
      <div className="space-y-3">
        <select
          className="vk-field"
          aria-label="Kanal"
          value={selected}
          onChange={(e) => select(e.target.value)}
        >
          {channels.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.archived ? ' (Arşiv)' : ''}
            </option>
          ))}
        </select>
        <Records key={selected} channel={selected} />
      </div>
    );
  return (
    <section className="space-y-3">
      <button className="vk-primary" onClick={() => change(blank)}>
        + Kanal ekle
      </button>
      {error && <p role="alert">{error}</p>}
      {edit && (
        <form
          className="vk-card p-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void save(edit);
          }}
        >
          <label>
            Kanal adı
            <input
              className="vk-field"
              required
              maxLength={48}
              value={edit.name}
              onChange={(e) => change({ ...edit, name: e.target.value })}
            />
          </label>
          <label>
            Açıklama
            <input
              className="vk-field"
              maxLength={200}
              value={edit.description}
              onChange={(e) => change({ ...edit, description: e.target.value })}
            />
          </label>
          <label>
            Konu
            <select
              className="vk-field"
              value={edit.topic}
              onChange={(e) => change({ ...edit, topic: e.target.value })}
            >
              {CHEMISTRY_TOPICS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <button className="vk-primary" disabled={busy}>
            Kaydet
          </button>
          <button className="px-3" type="button" onClick={() => change(null)}>
            Vazgeç
          </button>
        </form>
      )}
      {channels.map((c) => (
        <div key={c.id} className="vk-card p-3 flex gap-2 flex-wrap justify-between items-center">
          <div>
            <strong>{c.name}</strong>
            <p className="vk-meta">
              {c.topic} · {c.archived ? 'Arşiv' : c.isLocked ? 'Kilitli' : 'Açık'}
            </p>
          </div>
          <div className="flex flex-wrap gap-4 vk-accent">
            <button onClick={() => change(c)}>Düzenle</button>
            {!c.archived && (
              <button disabled={busy} onClick={() => save({ ...c, isLocked: !c.isLocked })}>
                {c.isLocked ? 'Kilidi aç' : 'Kilitle'}
              </button>
            )}
            <button
              disabled={busy}
              onClick={() => {
                if (
                  c.archived ||
                  confirm('Kanal gizlenecek ve yazmaya kapatılacak. Mesajlar korunacak.')
                )
                  void save({ ...c, archived: !c.archived, isLocked: !c.archived });
              }}
            >
              {c.archived ? 'Geri aç' : 'Arşivle'}
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}
export function QuestionAdmin() {
  return (
    <>
      <details className="vk-card p-4">
        <summary className="font-bold cursor-pointer">Soru ekle</summary>
        <QuestionUploadForm />
      </details>
      <Records />
    </>
  );
}
function Records({ channel }: { channel?: string }) {
  const editor = useStatusEditor();
  const [rows, setRows] = useState<(Question | ChatMessage)[]>([]);
  const [term, search] = useState('');
  const [count, more] = useState(30);
  const [error, fail] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    const failed = () => {
      setLoading(false);
      fail('Liste yüklenemedi.');
    };
    if (channel)
      return subscribeChannelMessages(
        channel,
        (items) => {
          setRows([...items].reverse());
          setLoading(false);
        },
        failed,
        count + 1,
      );
    return onSnapshot(
      query(collection(db, 'questions'), orderBy('createdAt', 'desc'), limit(count + 1)),
      (snap) => {
        setRows(snap.docs.map((d) => ({ ...d.data(), id: d.id }) as Question));
        setLoading(false);
      },
      failed,
    );
  }, [channel, count]);
  const visible = rows
    .slice(0, count)
    .filter((r) =>
      ('title' in r ? [r.title, r.studentName, r.status, r.topic] : [r.text, r.senderName])
        .join(' ')
        .toLocaleLowerCase('tr')
        .includes(term.toLocaleLowerCase('tr')),
    );
  async function action(r: Question | ChatMessage) {
    fail('');
    try {
      if ('title' in r) {
        const title = prompt('Soru başlığı', r.title)?.trim();
        if (!title) return;
        if (title.length < 3 || title.length > 150) {
          fail('Başlık 3–150 karakter olmalı.');
          return;
        }
        await updateDoc(doc(db, 'questions', r.id), { title, updatedAt: serverTimestamp() });
      } else if (channel && confirm('Mesaj kalıcı olarak silinsin mi?'))
        await deleteOwnChannelMessage(channel, r.id);
    } catch {
      fail('İşlem tamamlanamadı.');
    }
  }
  return (
    <div className="space-y-3">
      <input
        className="vk-field"
        placeholder="Yüklenen kayıtlarda ara…"
        aria-label="Kayıtlarda ara"
        value={term}
        onChange={(e) => search(e.target.value)}
      />
      {error && <p role="alert">{error}</p>}
      {editor.panel}
      <div className="overflow-auto">
        <table className="vk-grid">
          <thead>
            <tr>
              <th>Gönderen</th>
              <th>{channel ? 'Mesaj' : 'Soru'}</th>
              <th>İşlem</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.id}>
                <td>
                  {'title' in r ? r.studentName : r.senderName}
                  <p className="vk-meta">{r.createdAt?.toDate().toLocaleDateString('tr-TR')}</p>
                </td>
                <td>
                  {'title' in r ? (
                    <>
                      <strong>{r.title}</strong>
                      <p>
                        {r.topic} <StatusBadge status={r.status} />
                      </p>
                    </>
                  ) : (
                    r.text
                  )}
                  {r.imageUrl && (
                    <ZoomImage
                      src={r.imageUrl}
                      alt="Ek"
                      loading="lazy"
                      className="h-16 w-20 object-contain"
                    />
                  )}
                </td>
                <td>
                  {'title' in r && editor.button(r)}
                  <button className="vk-accent" onClick={() => action(r)}>
                    {channel ? 'Sil' : 'Düzenle'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {loading ? <p>Yükleniyor…</p> : !visible.length && <p>Kayıt bulunamadı.</p>}
      {rows.length > count && (
        <button className="vk-primary" onClick={() => more((n) => n + 30)}>
          Daha fazla göster
        </button>
      )}
    </div>
  );
}
