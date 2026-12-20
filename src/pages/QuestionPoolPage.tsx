import { ZoomImage } from '@/components/common/ImageViewer'
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Clock, Eye, Lock, PenTool } from 'lucide-react';
import { SolutionViewer } from '@/components/student/SolutionViewer';
import { CHEMISTRY_TOPICS } from '@/config/constants';
import { useAuth } from '@/contexts/AuthContext';
import { lockQuestionForSolving, subscribeQuestionPool } from '@/services/questionService';
import { Question } from '@/types/question';

export const QuestionPoolPage: React.FC = () => {
  const { appUser, role } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'bekliyor' | 'cozuluyor' | 'cozuldu'>('bekliyor');
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [takingId, setTakingId] = useState<string | null>(null);
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isTeacherOrAdmin = role === 'teacher' || role === 'admin';

  useEffect(() => {
    const unsub = subscribeQuestionPool(tab, setQuestions);
    return () => unsub();
  }, [tab]);

  const filtered =
    topicFilter === 'all' ? questions : questions.filter((q) => q.topic === topicFilter);

  const handleTeacherOfficialSolve = async (q: Question) => {
    if (!appUser) return;
    setError(null);
    setTakingId(q.id);
    try {
      await lockQuestionForSolving(q.id, appUser.uid, appUser.displayName);
      navigate(`/pool/solve/${q.id}`);
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Soru kilitlenemedi.');
    } finally {
      setTakingId(null);
    }
  };

  return (
    <>
      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-extrabold text-[#0F2942] dark:text-white">
              Kimya Soru Havuzu
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isTeacherOrAdmin
                ? 'Soruları kilitleyerek resmi öğretmen çözümü hazırlayabilir veya topluluk çözümlerini onaylayabilirsiniz.'
                : 'Öğretmenlerin ve arkadaşlarının sorularını incele; istediğin soruyu kalemle çözüp topluluk çözümü paylaş.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              className="rounded-xl bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm focus:outline-none focus:border-[#0F2942] dark:focus:border-teal-500"
            >
              <option value="all">Tüm Kimya Konuları</option>
              {CHEMISTRY_TOPICS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 p-1 rounded-xl shadow-sm">
              {(
                [
                  { id: 'bekliyor', label: 'Bekleyenler' },
                  { id: 'cozuluyor', label: 'Çözülüyor' },
                  { id: 'cozuldu', label: 'Çözülenler' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                    tab === item.id
                      ? 'bg-[#0F2942] dark:bg-teal-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center text-sm text-slate-500 shadow-sm">
            Bu filtrede kimya sorusu bulunmuyor.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((q) => {
              const isLockedByMe = q.status === 'cozuluyor' && q.lockedBy === appUser?.uid;
              const isLockedByOther = q.status === 'cozuluyor' && q.lockedBy !== appUser?.uid;
              const isExpired =
                isLockedByOther &&
                q.lockExpiresAt != null &&
                q.lockExpiresAt.toMillis() < Date.now();

              return (
                <div
                  key={q.id}
                  className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col shadow-sm hover:shadow-md transition"
                >
                  <div className="h-44 bg-slate-100 dark:bg-slate-900 relative border-b border-slate-100 dark:border-slate-800">
                    <ZoomImage
                      src={q.imageUrl}
                      alt={q.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/95 dark:bg-slate-900/90 text-[#0F2942] dark:text-teal-300 border border-slate-200 dark:border-slate-700 shadow-sm">
                      {q.topic}
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                        <span className="font-medium">{q.studentName}</span>
                        <span>{q.gradeLevel}</span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                        {q.title}
                      </h3>
                      {q.description && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                          {q.description}
                        </p>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
                      {isTeacherOrAdmin && q.status !== 'cozuldu' && (
                        <>
                          {isLockedByOther && !isExpired ? (
                            <div className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-300 font-semibold bg-amber-50 dark:bg-amber-950/50 px-3 py-1.5 rounded-lg border border-amber-200 dark:border-amber-800">
                              <Lock className="h-3.5 w-3.5" />
                              {q.lockedByName || 'Başka öğretmen'} çözüyor
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={takingId === q.id}
                              onClick={() => handleTeacherOfficialSolve(q)}
                              className={`w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition ${
                                isLockedByMe
                                  ? 'bg-[#0F2942] dark:bg-sky-600 text-white'
                                  : 'bg-teal-600 hover:bg-teal-700 text-white'
                              }`}
                            >
                              {isLockedByMe ? (
                                <>
                                  <PenTool className="h-3.5 w-3.5" />
                                  Resmi Çözüme Devam Et
                                </>
                              ) : (
                                <>
                                  <Clock className="h-3.5 w-3.5" />
                                  {takingId === q.id
                                    ? 'Kilitleniyor...'
                                    : 'Resmi Çözüm İçin Al'}
                                </>
                              )}
                            </button>
                          )}
                        </>
                      )}

                      {q.status === 'cozuldu' && (
                        <div className="flex items-center gap-1.5 text-[11px] text-teal-700 dark:text-teal-400 font-semibold">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {q.solvedByName} çözdü
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedQuestion(q)}
                          className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold transition"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          İncele
                        </button>

                        <button
                          type="button"
                          onClick={() => navigate(`/pool/solve/${q.id}?mode=community`)}
                          className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300 text-xs font-bold transition"
                        >
                          <PenTool className="h-3.5 w-3.5" />
                          Kalemle Çöz
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {selectedQuestion && (
        <SolutionViewer
          question={selectedQuestion}
          onClose={() => setSelectedQuestion(null)}
        />
      )}
    </>
  );
};
