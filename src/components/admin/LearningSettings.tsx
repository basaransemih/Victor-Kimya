import { useEffect, useState } from 'react';
import { doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '@/config/firebase';
import { useAuth } from '@/contexts/AuthContext';

type Settings = { announcement: string; showSources: boolean; showAnnouncement: boolean };
const defaults: Settings = { announcement: '', showSources: true, showAnnouncement: false };

export function useLearningSettings() {
  const [data, setData] = useState(defaults);
  const [status, setStatus] = useState('loading');
  useEffect(
    () =>
      onSnapshot(
        doc(db, 'settings', 'learning'),
        (snap) => {
          setData({ ...defaults, ...snap.data() });
          setStatus('ready');
        },
        () => setStatus('error'),
      ),
    [],
  );
  return { data, status };
}

export function LearningSettings() {
  const { data, status } = useLearningSettings();
  const { appUser } = useAuth();
  const [draft, setDraft] = useState<Settings>();
  const [message, notify] = useState('');
  const [busy, setBusy] = useState(false);
  const current = draft || data;
  function change(patch: Partial<Settings>) {
    setDraft({ ...current, ...patch });
    notify('');
  }
  if (status !== 'ready')
    return <p>{status === 'loading' ? 'Ayarlar yükleniyor…' : 'Ayarlar okunamadı.'}</p>;
  return (
    <form
      className="vk-card p-4 space-y-4 max-w-2xl"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!appUser || busy) return;
        if (current.showAnnouncement && !current.announcement.trim()) {
          notify('Bir duyuru yazın veya gösterimi kapatın.');
          return;
        }
        setBusy(true);
        try {
          await setDoc(doc(db, 'settings', 'learning'), {
            announcement: current.announcement.trim(),
            showSources: current.showSources,
            showAnnouncement: current.showAnnouncement,
            updatedAt: serverTimestamp(),
            updatedBy: appUser.uid,
          });
          notify('Ayarlar kaydedildi.');
          setDraft(undefined);
        } catch {
          notify('Ayarlar kaydedilemedi.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2 className="font-bold text-lg">Ders notları ve duyurular</h2>
      <label className="block">
        Duyuru metni
        <textarea
          rows={4}
          className="vk-field mt-1"
          maxLength={500}
          placeholder="Örneğin yeni deneme notlarını duyurun"
          value={current.announcement}
          onChange={(e) => change({ announcement: e.target.value })}
        />
      </label>
      <label className="flex items-center gap-3 min-h-12">
        <input
          type="checkbox"
          checked={current.showAnnouncement}
          onChange={(e) => change({ showAnnouncement: e.target.checked })}
        />
        Duyuruyu ders notlarında göster
      </label>
      <label className="flex items-center gap-3 min-h-12">
        <input
          type="checkbox"
          checked={current.showSources}
          onChange={(e) => change({ showSources: e.target.checked })}
        />
        Biktookimya kaynak bağlantılarını göster
      </label>
      <p className="vk-meta">
        Bu ayarlar tüm hesaplarda geçerlidir. Duyuruyu kapatmak metni silmez. Buraya özel bilgi yazmayın.
      </p>
      {current.showAnnouncement && (
        <aside className="p-4 rounded-xl bg-teal-600/10 whitespace-pre-wrap">
          {current.announcement}
        </aside>
      )}
      <button disabled={busy} className="vk-primary">
        Ayarları kaydet
      </button>
      <p role="status">{message}</p>
    </form>
  );
}
