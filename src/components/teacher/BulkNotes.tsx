import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { CHEMISTRY_TOPICS, GRADE_LEVELS } from '@/config/constants';
import { createLectureNote } from '@/services/noteService';
import type { ChemistryTopic } from '@/types/question';

type Item = { file: File; title: string; done?: boolean; error?: string };

export function BulkNotes() {
  const { appUser } = useAuth();
  const [rows, setRows] = useState<Item[]>([]);
  const [topic, setTopic] = useState<ChemistryTopic>('TYT Kimya');
  const [grade, setGrade] = useState<string>(GRADE_LEVELS[0]);
  const [source, setSource] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, notify] = useState('');
  const stop = useRef(false);
  useEffect(
    () => () => {
      stop.current = true;
    },
    [],
  );
  function add(files: FileList | null) {
    if (!files) return;
    const next = [...rows];
    let skipped = 0;
    for (const file of Array.from(files)) {
      if (
        next.length >= 50 ||
        !file.size ||
        file.size > 5242880 ||
        !/\.(pdf|jpe?g|png|webp)$/i.test(file.name) ||
        next.some(
          (r) =>
            r.file.name === file.name &&
            r.file.size === file.size &&
            r.file.lastModified === file.lastModified,
        )
      ) {
        skipped++;
        continue;
      }
      next.push({
        file,
        title: file.name
          .replace(/\.[^.]+$/, '')
          .replace(/[_-]+/g, ' ')
          .trim()
          .slice(0, 150),
      });
    }
    setRows(next);
    notify(skipped ? skipped + ' dosya boyut, biçim, tekrar veya sayı sınırı nedeniyle eklenmedi.' : '');
  }
  async function publish() {
    if (!appUser || busy) return;
    const pending = rows.filter((r) => !r.done);
    if (!pending.length || !confirm(pending.length + ' ders notu öğrencilere yayımlansın mı?')) return;
    setBusy(true);
    stop.current = false;
    let failed = 0,
      done = 0;
    try {
      for (const item of pending) {
        if (stop.current) break;
        notify('Gönderiliyor · ' + (done + failed + 1) + ' / ' + pending.length);
        let error = '';
        try {
          if (item.title.trim().length < 3) throw Error('Başlık en az üç karakter olmalı.');
          await createLectureNote({
            authorId: appUser.uid,
            authorName: appUser.displayName,
            topic,
            gradeLevel: grade,
            title: item.title,
            content: source.trim(),
            imageFile: item.file,
          });
          done++;
        } catch (e) {
          error = (e as Error).message || 'Gönderilemedi';
          failed++;
        }
        setRows((old) => old.map((r) => (r.file === item.file ? { ...r, done: !error, error } : r)));
      }
      notify(
        (stop.current ? 'Durduruldu. ' : '') + done + ' not yayımlandı, ' + failed + ' dosya başarısız.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="vk-card p-4 space-y-4">
      <h2 className="font-bold text-lg">Ders notlarını toplu paylaş</h2>
      <p className="vk-meta">
        Her dosya ayrı bir not olur. Çok sayfalı bir not için tek PDF seçin. Bir seferde en fazla 50
        dosya, dosya başına 5 MB.
      </p>
      <fieldset disabled={busy} className="min-w-0 grid gap-3">
        <div className="grid sm:grid-cols-2 gap-3">
          <label>
            Konu
            <select
              className="vk-field"
              value={topic}
              onChange={(e) => setTopic(e.target.value as ChemistryTopic)}
            >
              {CHEMISTRY_TOPICS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label>
            Sınıf
            <select className="vk-field" value={grade} onChange={(e) => setGrade(e.target.value)}>
              {GRADE_LEVELS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Ortak açıklama ve kaynak
          <input
            className="vk-field"
            value={source}
            maxLength={1000}
            placeholder="Örneğin @biktookimya · Mol kavramı"
            onChange={(e) => setSource(e.target.value)}
          />
        </label>
        <input
          type="file"
          multiple
          accept=".pdf,.png,.jpg,.jpeg,.webp"
          className="vk-field"
          aria-label="Not dosyaları"
          onChange={(e) => {
            add(e.target.files);
            e.target.value = '';
          }}
        />
        {rows.map((r, i) => (
          <div key={i} className="space-y-1">
            <p className="vk-meta">
              {r.file.name} · {Math.ceil(r.file.size / 1024)} KB {r.done ? ' · Yayımlandı' : ''}
            </p>
            <div className="flex gap-2">
              <input
                aria-label={'Not başlığı ' + (i + 1)}
                className="vk-field"
                maxLength={150}
                disabled={r.done}
                value={r.title}
                onChange={(e) =>
                  setRows(rows.map((row) => (row === r ? { ...r, title: e.target.value } : row)))
                }
              />
              {!r.done && (
                <button onClick={() => setRows(rows.filter((row) => row !== r))}>Çıkar</button>
              )}
            </div>
            {r.error && <p className="text-rose-600">{r.error}</p>}
          </div>
        ))}
      </fieldset>
      <p role="status">{status}</p>
      {busy ? (
        <button
          onClick={() => {
            stop.current = true;
            notify('Bu dosyadan sonra duracak.');
          }}
        >
          Yüklemeyi durdur
        </button>
      ) : (
        <div className="flex flex-wrap gap-3">
          {rows.some((r) => !r.done) && (
            <button className="vk-primary" onClick={publish}>
              Kalanları yayımla
            </button>
          )}
          {rows.length > 0 && (
            <button
              onClick={() => {
                setRows([]);
                notify('');
              }}
            >
              Listeyi temizle
            </button>
          )}
        </div>
      )}
    </section>
  );
}
