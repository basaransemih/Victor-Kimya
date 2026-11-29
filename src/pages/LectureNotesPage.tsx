import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, FileText, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { CHEMISTRY_TOPICS, GRADE_LEVELS } from '@/config/constants';
import { useAuth } from '@/contexts/AuthContext';
import {
  createLectureNote,
  deleteLectureNote,
  subscribeLectureNotes,
} from '@/services/noteService';
import { LectureNote } from '@/types/note';
import { ChemistryTopic } from '@/types/question';

export const LectureNotesPage: React.FC = () => {
  const { appUser, role } = useAuth();
  const isTeacherOrAdmin = role === 'teacher' || role === 'admin';

  const [notes, setNotes] = useState<LectureNote[]>([]);
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [selectedNote, setSelectedNote] = useState<LectureNote | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState<ChemistryTopic>('TYT Kimya');
  const [gradeLevel, setGradeLevel] = useState<string>('12. Sınıf');
  const [content, setContent] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const unsub = subscribeLectureNotes(topicFilter, setNotes);
    return () => unsub();
  }, [topicFilter]);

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
    await deleteLectureNote(noteId);
    if (selectedNote?.id === noteId) setSelectedNote(null);
  };

  return (
    <>
      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-extrabold text-[#0F2942] dark:text-white flex items-center gap-2">
              <FileText className="h-5 w-5 text-teal-600 dark:text-teal-400" />
              Kimya Ders Notları
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Öğretmenler tarafından paylaşılan özetler, tepkime şemaları ve formül kağıtları.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              className="rounded-xl bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm"
            >
              <option value="all">Tüm Kimya Konuları</option>
              {CHEMISTRY_TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            {isTeacherOrAdmin && (
              <button
                type="button"
                onClick={() => setShowCreateForm((v) => !v)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2942] dark:bg-teal-600 hover:bg-[#173a5e] dark:hover:bg-teal-500 text-white text-xs font-bold transition shadow-sm"
              >
                <Plus className="h-4 w-4" />
                {showCreateForm ? 'Formu Kapat' : 'Ders Notu Paylaş'}
              </button>
            )}
          </div>
        </div>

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

        {notes.length === 0 ? (
          <div className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center text-sm text-slate-500 shadow-sm">
            Bu kategoride henüz paylaşılmış ders notu bulunmuyor.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {notes.map((n) => {
              const canDelete = role === 'admin' || n.authorId === appUser?.uid;
              return (
                <article
                  key={n.id}
                  className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col shadow-sm hover:shadow-md transition"
                >
                  {n.imageUrl && (
                    <div className="h-40 bg-slate-100 dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800">
                      <img
                        src={n.imageUrl}
                        alt={n.title}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="text-teal-700 dark:text-teal-400 font-bold">{n.topic}</span>
                        <span className="text-slate-500 dark:text-slate-400">{n.gradeLevel}</span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-2">
                        {n.title}
                      </h3>
                      {n.content && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 line-clamp-3 whitespace-pre-line">
                          {n.content}
                        </p>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {n.authorName}
                      </span>

                      <div className="flex items-center gap-2">
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDelete(n.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            title="Notu Sil"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedNote(n)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0F2942] dark:bg-teal-600 hover:bg-[#173a5e] dark:hover:bg-teal-500 text-white text-xs font-semibold"
                        >
                          <BookOpen className="h-3.5 w-3.5" />
                          Oku
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {selectedNote && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <span className="text-xs font-bold text-teal-700 dark:text-teal-400">
                  {selectedNote.topic} • {selectedNote.gradeLevel}
                </span>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                  {selectedNote.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Öğretmen: {selectedNote.authorName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNote(null)}
                className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {selectedNote.imageUrl && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-2">
                <img
                  src={selectedNote.imageUrl}
                  alt={selectedNote.title}
                  className="w-full max-h-[60vh] object-contain rounded-xl"
                />
              </div>
            )}

            {selectedNote.content && (
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                {selectedNote.content}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
