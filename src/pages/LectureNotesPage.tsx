import React, { useRef, useState } from 'react';
import { ChevronRight, FileText, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { CHEMISTRY_TOPICS, GRADE_LEVELS } from '@/config/constants';
import { useAuth } from '@/contexts/AuthContext';
import { createLectureNote, deleteLectureNote } from '@/services/noteService';
import { NoteReader } from '@/components/NoteReader';
import { useNotes } from '@/hooks/useNotes';
import { ChemistryTopic } from '@/types/question';

export const LectureNotesPage: React.FC = () => {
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
    if (content.trim().length < 10 && !imageFile) {
      setError('Lütfen yazılı ders notu içeriği ekleyin veya not görseli yükleyin.');
      return;
    }

    setSubmitting(true);
    try {
      await createLectureNote({
        authorId: appUser.uid,
        authorName: appUser.displayName,
        title,
        topic,
        gradeLevel,
        content,
        imageFile,
      });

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

  const handleDelete = async (noteId: string) => {
    if (!window.confirm('Bu ders notunu silmek istediğinize emin misiniz?')) return;
    try {
      await deleteLectureNote(noteId);
    } catch {
      setError('Not silinemedi. Tekrar deneyin.');
    }
  };

  return (
    <>
      <main className="vk-notes max-w-7xl mx-auto px-4 py-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-extrabold tracking-tight">Ders Notları</h1>
          {isTeacherOrAdmin && (
            <button className="vk-primary" onClick={() => setShowCreateForm(!showCreateForm)}>
              <Plus size={18} />
              {showCreateForm ? 'Formu kapat' : 'Not paylaş'}
            </button>
          )}
        </div>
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
        {error && !showCreateForm && <p role="alert">{error}</p>}
        {isTeacherOrAdmin && showCreateForm && (
          <form
            onSubmit={handleCreate}
            className="bg-white dark:bg-[#111927] border border-teal-200 dark:border-teal-800 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm"
          >
            <h2 className="text-sm font-bold text-[#0F2942] dark:text-white">
              Yeni Kimya Ders Notu Ekle
            </h2>

            {error && (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Kimya Alt Dalı
                </label>
                <select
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
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Sınıf / Seviye
                </label>
                <select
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
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Not Görseli (Opsiyonel)
                </label>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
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
                    {imageFile ? imageFile.name : 'JPEG / PNG / WEBP Seç'}
                  </span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Başlık
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={150}
                placeholder="Örn: Kimyasal Denge ve Le Chatelier İlkesi Özeti"
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0F2942] dark:focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Ders Notu İçeriği
              </label>
              <textarea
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
                {submitting ? 'Yayınlanıyor...' : 'Ders Notunu Öğrencilerle Paylaş'}
              </button>
            </div>
          </form>
        )}

        <NoteList key={topicFilter} topic={topicFilter} onDelete={handleDelete} />
      </main>
    </>
  );
};

function NoteList({ topic, onDelete }: { topic: string; onDelete: (id: string) => void }) {
  const { role, appUser } = useAuth();
  const feed = useNotes(topic);
  return (
    <>
      {feed.offline && <p role="status">Çevrimdışı · Yalnızca cihazdaki notlar gösteriliyor.</p>}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {feed.notes.map((n) => (
          <article key={n.id} className="vk-card">
            <button className="vk-open" onClick={() => feed.open(n.id)}>
              {n.imageUrl ? (
                <img
                  loading="lazy"
                  decoding="async"
                  src={n.imageUrl}
                  alt=""
                  className="w-20 h-28 object-contain rounded-md bg-slate-100"
                />
              ) : (
                <span className="grid place-items-center rounded-md w-20 h-28 bg-teal-50 text-teal-800">
                  <FileText size={30} />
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
              <button
                className="absolute bottom-0 right-0 text-rose-700 dark:text-rose-300 bg-white dark:bg-[#111927] rounded-xl"
                aria-label={n.title + ' notunu sil'}
                onClick={() => onDelete(n.id)}
              >
                <Trash2 size={18} />
              </button>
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
      ) : !feed.notes.length && !feed.offline ? (
        <p>Bu konuda henüz ders notu yok.</p>
      ) : null}
      {feed.active && <NoteReader feed={feed} />}
    </>
  );
}
