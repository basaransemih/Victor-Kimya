import { SearchBox } from '@/components/common/SearchBox';
import { NoteSources } from '@/components/NoteSources';
import type { LectureNote } from '@/types/note';
import { TableEditor, checkTable } from '@/components/ChemistryTable';
import React, { useRef, useState } from 'react';
import {
  Files,
  Table2,
  Library,
  ChevronRight,
  FileText,
  ImagePlus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { CHEMISTRY_TOPICS, GRADE_LEVELS } from '@/config/constants';
import { useAuth } from '@/contexts/AuthContext';
import { createLectureNote, deleteLectureNote, editNote } from '@/services/noteService';
import { NoteReader } from '@/components/NoteReader';
import { useNotes } from '@/hooks/useNotes';
import { ChemistryTopic } from '@/types/question';

export function LectureNotesPage({ mode = 'all' }: { mode?: 'all' | 'tables' | 'notes' }) {
  const tables = mode === 'tables';
  const [table, setTable] = useState('');
  const [editing, edit] = useState<LectureNote | null>(null);
  const [filter, filterBy] = useState('all');

  const { appUser, role } = useAuth();
  const isTeacherOrAdmin = role === 'teacher' || role === 'admin';

  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState<ChemistryTopic>('TYT Kimya');
  const [gradeLevel, setGradeLevel] = useState<string>('12. Sınıf');
  const [content, setContent] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appUser || !isTeacherOrAdmin) return;
    setError(null);

    if (title.trim().length < 3) {
      setError('Lütfen en az 3 karakterlik bir ders notu başlığı yazın.');
      return;
    }
    if (
      !tables &&
      !editing?.table &&
      !editing?.pdf &&
      !editing?.imageUrl &&
      content.trim().length < 10 &&
      !imageFile
    ) {
      setError('Lütfen yazılı ders notu içeriği ekleyin veya görsel ya da PDF yükleyin.');
      return;
    }

    setSubmitting(true);
    try {
      if (tables || editing?.table) checkTable(table);
      if (editing) await editNote(editing, title, content, table);
      else
        await createLectureNote({
          table,
          authorId: appUser.uid,
          authorName: appUser.displayName,
          title,
          topic,
          gradeLevel,
          content,
          imageFile,
        });

      setTable('');
      edit(null);
      setTopicFilter(topic);
      filterBy('all');
      setTitle('');
      setContent('');
      setImageFile(null);
      if (fileRef.current) fileRef.current.value = '';
      setShowCreateForm(false);
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Ders notu paylaşılamadı.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (noteId: LectureNote) => {
    if (!window.confirm('Bu ders notunu silmek istediğinize emin misiniz?')) return;
    try {
      await deleteLectureNote(noteId);
    } catch {
      setError('Not silinemedi. Tekrar deneyin.');
    }
  };

  return (
    <>
      <section
        role={mode === 'all' ? 'main' : undefined}
        className="vk-notes max-w-7xl mx-auto px-4 py-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-extrabold tracking-tight">
            {tables ? 'Kimya tabloları' : 'Ders notları'}
          </h1>
          {isTeacherOrAdmin && (
            <button
              className="vk-primary"
              disabled={submitting}
              onClick={() => {
                setShowCreateForm(!showCreateForm);
                edit(null);
                setTable('');
                setTitle('');
                setContent('');
                setImageFile(null);
                setError(null);
              }}
            >
              <Plus size={18} />
              {showCreateForm ? 'Formu kapat' : tables ? 'Tablo ekle' : 'Not paylaş'}
            </button>
          )}
        </div>
        <div className="note-tools">
          <div className="flex gap-2 items-center">
            <select
              aria-label="Konu"
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              className="min-w-0 flex-1 sm:flex-none sm:w-72 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 font-semibold text-sm"
            >
              <option value="all">Tüm konular</option>
              {CHEMISTRY_TOPICS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            {topicFilter !== 'all' && (
              <button className="vk-accent" onClick={() => setTopicFilter('all')}>
                <X size={18} />
                Temizle
              </button>
            )}
          </div>
          {mode === 'all' && (
            <div className="note-kinds" role="group" aria-label="İçerik türü">
              {['all', 'pdf', 'table'].map((f) => (
                <button
                  key={f}
                  onClick={() => filterBy(f)}
                  aria-pressed={f === filter}
                  className={f === filter ? 'vk-primary' : 'px-3 vk-accent'}
                >
                  {f === 'all' ? (
                    <Library size={18} aria-hidden />
                  ) : f === 'pdf' ? (
                    <Files size={18} aria-hidden />
                  ) : (
                    <Table2 size={18} aria-hidden />
                  )}
                  {f === 'all' ? 'Tümü' : f === 'pdf' ? 'PDF' : 'Tablolar'}
                </button>
              ))}
            </div>
          )}
        </div>
        {error && !showCreateForm && <p role="alert">{error}</p>}
        {isTeacherOrAdmin && showCreateForm && (
          <form
            onSubmit={handleCreate}
            className="bg-white dark:bg-[#111927] border border-teal-200 dark:border-teal-800 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm"
          >
            <h2 className="text-sm font-bold text-[#0F2942] dark:text-white">
              {editing ? 'İçeriği düzenle' : tables ? 'Öğrencilerle tablo paylaş' : 'Yeni ders notu'}
            </h2>

            {error && (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}

            {!editing && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="note-1"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Kimya Alt Dalı
                  </label>
                  <select
                    id="note-1"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value as ChemistryTopic)}
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs text-slate-800 dark:text-slate-100"
                  >
                    {CHEMISTRY_TOPICS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="note-2"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Sınıf / Seviye
                  </label>
                  <select
                    id="note-2"
                    value={gradeLevel}
                    onChange={(e) => setGradeLevel(e.target.value)}
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs text-slate-800 dark:text-slate-100"
                  >
                    {GRADE_LEVELS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                {!tables && (
                  <div>
                    <label
                      htmlFor="note-3"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Görsel veya PDF (en fazla 5 MB)
                    </label>
                    <input
                      id="note-3"
                      ref={fileRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf,.pdf"
                      onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-[#0F2942] dark:hover:border-teal-500 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 truncate"
                    >
                      <ImagePlus className="h-4 w-4 text-teal-600 dark:text-teal-400 shrink-0" />
                      <span className="truncate">
                        {imageFile ? imageFile.name : 'Görsel veya PDF seç'}
                      </span>
                    </button>
                    {imageFile && (
                      <button
                        type="button"
                        onClick={() => {
                          setImageFile(null);
                          if (fileRef.current) fileRef.current.value = '';
                        }}
                      >
                        Dosyayı kaldır
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
            {(tables || editing?.table) && <TableEditor value={table} change={setTable} />}

            <div>
              <label
                htmlFor="note-4"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Başlık
              </label>
              <input
                id="note-4"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={150}
                placeholder="Örn: Kimyasal Denge ve Le Chatelier İlkesi Özeti"
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0F2942] dark:focus:border-teal-500"
              />
            </div>

            <div>
              <label
                htmlFor="note-5"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
              >
                Ders Notu İçeriği
              </label>
              <textarea
                id="note-5"
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                maxLength={8000}
                placeholder="Konu anlatımını, önemli formülleri ve dikkat edilmesi gereken kuralları yazın..."
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0F2942] dark:focus:border-teal-500"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-xs font-bold shadow-sm"
              >
                {submitting
                  ? 'Yayınlanıyor...'
                  : editing
                    ? 'Kaydet'
                    : tables
                      ? 'Tabloyu paylaş'
                      : 'Ders Notunu Öğrencilerle Paylaş'}
              </button>
            </div>
          </form>
        )}

        {mode === 'all' && !showCreateForm && <NoteSources />}
        <NoteList
          kind={tables ? 'table' : mode === 'notes' ? 'notes' : filter}
          onEdit={(n) => {
            edit(n);
            setTitle(n.title);
            setContent(n.content);
            setTable(n.table || '');
            setTopic(n.topic);
            setImageFile(null);
            setShowCreateForm(true);
            setError(null);
            window.scrollTo(0, 0);
          }}
          key={topicFilter}
          topic={topicFilter}
          onDelete={handleDelete}
        />
      </section>
    </>
  );
}

function NoteList({
  topic,
  onDelete,
  onEdit,
  kind,
}: {
  topic: string;
  kind: string;
  onEdit: (n: LectureNote) => void;
  onDelete: (n: LectureNote) => void;
}) {
  const { role, appUser } = useAuth();
  const [query, search] = useState('');
  const feed = useNotes(topic, kind, query);
  return (
    <>
      <SearchBox label="Yüklenen notlarda ara" value={query} onChange={search} />
      {query && (
        <p className="vk-meta" role="status">
          {feed.notes.length} sonuç
          {feed.more && ' · Daha fazla not yükleyerek aramayı genişletebilirsin.'}
        </p>
      )}
      {feed.offline && <p role="status">Çevrimdışı · Yalnızca cihazdaki notlar gösteriliyor.</p>}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {feed.notes.map((n) => (
          <article key={n.id} className="vk-card note-entry flex flex-col">
            <button className="vk-open flex-1" onClick={() => feed.open(n.id)}>
              {n.imageUrl ? (
                <img
                  loading="lazy"
                  decoding="async"
                  src={n.imageUrl}
                  alt=""
                  className="w-20 h-28 object-contain rounded-md bg-slate-100"
                />
              ) : (
                <span className="grid place-items-center rounded-md w-20 h-28 note-symbol">
                  {n.pdf ? (
                    <strong>
                      PDF
                      <br />
                      {n.pdf.pages} sf.
                    </strong>
                  ) : n.table ? (
                    <strong>Tablo</strong>
                  ) : (
                    <FileText size={30} />
                  )}
                </span>
              )}
              <span className="flex flex-col gap-1 flex-1 min-w-0">
                <span className="vk-accent text-[13px] font-bold">
                  {n.topic} · {n.gradeLevel}
                </span>
                <strong className="text-lg leading-snug line-clamp-2">{n.title}</strong>
                {!n.imageUrl && <span className="vk-meta line-clamp-2">{n.content}</span>}
                <span className="vk-meta pr-8 truncate">{n.authorName}</span>
              </span>
              <ChevronRight aria-hidden size={18} className="shrink-0 text-slate-500" />
            </button>
            {(role === 'admin' || (n.authorId === appUser?.uid && role === 'teacher')) && (
              <div className="flex justify-end gap-3 border-t border-slate-500/20">
                <button className="vk-accent" onClick={() => onEdit(n)}>
                  Düzenle
                </button>
                <button
                  className="text-rose-700 dark:text-rose-300"
                  aria-label={n.title + ' notunu sil'}
                  onClick={() => onDelete(n)}
                >
                  <Trash2 size={18} />
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
      {feed.error ? (
        <p role="alert">
          Notlar yüklenemedi.{' '}
          <button className="vk-accent" onClick={feed.retry}>
            Tekrar dene
          </button>
        </p>
      ) : feed.loading ? (
        <p role="status">Notlar yükleniyor…</p>
      ) : feed.more ? (
        <button className="vk-primary" onClick={feed.load}>
          Daha fazla göster
        </button>
      ) : !query && !feed.notes.length && !feed.offline ? (
        <p>Bu konuda henüz ders notu yok.</p>
      ) : null}
      {feed.active && <NoteReader feed={feed} />}
    </>
  );
}
