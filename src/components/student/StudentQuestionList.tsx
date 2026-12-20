import { SearchBox, matchesSearch } from '@/components/common/SearchBox';
import { ZoomImage } from '@/components/common/ImageViewer';
import React, { useState } from 'react';
import { Clock, CheckCircle2, PenTool, Trash2, Eye } from 'lucide-react';
import { Question, QuestionStatus } from '@/types/question';
import { deletePendingQuestion } from '@/services/questionService';

interface StudentQuestionListProps {
  questions: Question[];
  onSelectQuestion: (q: Question) => void;
}

const STATUS_META: Record<
  QuestionStatus,
  { label: string; badgeClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  bekliyor: {
    label: 'Bekliyor',
    badgeClass:
      'bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    icon: Clock,
  },
  cozuluyor: {
    label: 'Çözülüyor',
    badgeClass:
      'bg-sky-50 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    icon: PenTool,
  },
  cozuldu: {
    label: 'Çözüldü',
    badgeClass:
      'bg-teal-50 dark:bg-teal-950/70 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800',
    icon: CheckCircle2,
  },
};

export const StudentQuestionList: React.FC<StudentQuestionListProps> = ({
  questions,
  onSelectQuestion,
}) => {
  const [filter, setFilter] = useState<'all' | QuestionStatus>('all');

  const [query, search] = useState('');
  const filtered = questions.filter(
    (q) =>
      (filter === 'all' || q.status === filter) && matchesSearch(query, q.title, q.topic, q.description),
  );

  const handleDelete = async (id: string) => {
    if (!window.confirm('Henüz alınmamış bu soruyu silmek istediğinize emin misiniz?')) return;
    await deletePendingQuestion(id);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SearchBox label="Son 30 sorumda ara" value={query} onChange={search} />
        <div className="question-tabs" role="group" aria-label="Soru durumu">
          {(['all', 'bekliyor', 'cozuluyor', 'cozuldu'] as const).map((st) => (
            <button
              key={st}
              aria-pressed={filter === st}
              type="button"
              onClick={() => setFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                filter === st
                  ? 'bg-[#0F2942] dark:bg-teal-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {st === 'all' ? 'Tümü' : STATUS_META[st].label}
              <span className="tab-count">
                {st === 'all' ? questions.length : questions.filter((q) => q.status === st).length}
              </span>
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center text-sm text-slate-500 shadow-sm">
          {questions.length
            ? 'Bu aramada soru bulunamadı.'
            : 'İlk sorunu gönderdiğinde çözümünü burada takip edebilirsin.'}
        </div>
      ) : (
        <div className="student-results grid gap-3">
          {filtered.map((q) => {
            const meta = STATUS_META[q.status];
            const Icon = meta.icon;
            return (
              <div
                key={q.id}
                className="question-card min-w-0 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col shadow-sm hover:shadow-md transition"
              >
                <div className="h-44 bg-slate-100 dark:bg-slate-900 relative overflow-hidden border-b border-slate-100 dark:border-slate-800">
                  <ZoomImage
                    src={q.imageUrl}
                    alt={q.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                  <span
                    className={`absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border shadow-sm ${meta.badgeClass}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {meta.label}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                      <span className="text-teal-700 dark:text-teal-400 font-bold">{q.topic}</span>
                      <span>{q.gradeLevel}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-2">
                      {q.title}
                    </h3>
                    {q.status === 'cozuluyor' && <p className="vk-meta">{q.lockedByName} çözüyor</p>}
                    {q.status === 'cozuldu' && <p className="vk-meta">{q.solvedByName} çözdü</p>}
                    {q.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                        {q.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => onSelectQuestion(q)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                        q.status === 'cozuldu'
                          ? 'bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800'
                          : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {q.status === 'cozuldu' ? 'Çözümü İncele' : 'Soruyu aç'}
                    </button>

                    {q.status === 'bekliyor' && (
                      <button
                        type="button"
                        onClick={() => handleDelete(q.id)}
                        className="p-1.5 rounded-lg text-rose-700 dark:text-rose-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                        aria-label={q.title + ' sorusunu sil'}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
