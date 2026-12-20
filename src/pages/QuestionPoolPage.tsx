import { useStatusEditor, StatusBadge, states } from '@/components/common/QuestionStatus';
import { SearchBox, matchesSearch } from '@/components/common/SearchBox';
import { ZoomImage } from '@/components/common/ImageViewer';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDownWideNarrow, Eye, Lock, PenTool, Rows3, LayoutGrid, RotateCcw } from 'lucide-react';
import { SolutionViewer } from '@/components/student/SolutionViewer';
import { CHEMISTRY_TOPICS } from '@/config/constants';
import { useAuth } from '@/contexts/AuthContext';
import { lockQuestionForSolving, subscribeQuestionPool } from '@/services/questionService';
import { Question } from '@/types/question';

export const QuestionPoolPage: React.FC = () => {
  const { appUser, role } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'bekliyor' | 'cozuluyor' | 'cozuldu'>('bekliyor');
  const [oldest, sort] = useState(false);
  const [count, more] = useState(30);
  const [compact, toggle] = useState(() => localStorage.getItem('vk-pool-layout') === 'compact');
  const editor = useStatusEditor((next) => {
    setTab(next);
    more(30);
  });
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [takingId, setTakingId] = useState<string | null>(null);
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isTeacherOrAdmin = role === 'teacher' || role === 'admin';

  const [loading, setLoading] = useState(true);
  const [query, search] = useState('');
  const [attempt, retry] = useState(0);
  const [failed, fail] = useState(false);
  useEffect(() => {
    setLoading(true);
    fail(false);
    const unsub = subscribeQuestionPool(
      tab,
      (items) => {
        setQuestions(items);
        setLoading(false);
      },
      () => fail(true),
      count + 1,
      oldest,
    );
    return () => unsub();
  }, [tab, attempt, count, oldest]);

  const filtered = questions
    .slice(0, count)
    .filter(
      (q) =>
        (topicFilter === 'all' || q.topic === topicFilter) &&
        matchesSearch(
          query,
          q.title,
          q.topic,
          q.description,
          q.studentName,
          q.lockedByName ?? undefined,
        ),
    );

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
      <main className="vk-questions question-pool max-w-7xl mx-auto px-4 py-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <header className="study-header w-full">
            <h1>Soru havuzu</h1>
            {!loading && !failed && (
              <span className="vk-meta" role="status">
                {filtered.length} soru
              </span>
            )}
          </header>
          <div className="pool-controls grid w-full sm:grid-cols-2 gap-3">
            <SearchBox label="Soru, öğrenci veya konu ara" value={query} onChange={search} />
            <select
              aria-label="Konu"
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

            <div role="group" aria-label="Soru durumu" className="question-tabs pool-tabs sm:col-span-2">
              {(
                [
                  { id: 'bekliyor', label: 'Bekliyor' },
                  { id: 'cozuluyor', label: 'Çözülüyor' },
                  { id: 'cozuldu', label: 'Çözüldü' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  aria-pressed={tab === item.id}
                  type="button"
                  onClick={() => {
                    setTab(item.id);
                    more(30);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                    tab === item.id
                      ? 'bg-[#0F2942] dark:bg-teal-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {React.createElement(states[item.id].icon, { size: 17, 'aria-hidden': true })}
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div className="pool-tools">
            <button
              title="Sıralamayı değiştir"
              onClick={() => {
                sort(!oldest);
                more(30);
              }}
            >
              <ArrowDownWideNarrow size={18} />
              {oldest ? 'Önce en eski' : 'Önce en yeni'}
            </button>
            <button
              title="Görünümü değiştir"
              onClick={() => {
                toggle(!compact);
                localStorage.setItem('vk-pool-layout', compact ? 'grid' : 'compact');
              }}
            >
              {compact ? <LayoutGrid size={18} /> : <Rows3 size={18} />}
              {compact ? 'Kartlar' : 'Liste'}
            </button>
          </div>
        </div>
        {editor.panel}
        {error && (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        {failed ? (
          <div role="alert">
            Havuz yüklenemedi.{' '}
            <button className="vk-primary" onClick={() => retry(attempt + 1)}>
              Tekrar dene
            </button>
          </div>
        ) : loading ? (
          <p role="status">Sorular yükleniyor…</p>
        ) : filtered.length === 0 ? (
          <div className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center text-sm text-slate-500 shadow-sm">
            {query || topicFilter !== 'all' ? (
              <>
                <p>Yüklü sorularda eşleşme bulunamadı.</p>
                <button
                  className="q-action mx-auto mt-2"
                  onClick={() => {
                    search('');
                    setTopicFilter('all');
                  }}
                >
                  <RotateCcw size={16} />
                  Filtreleri temizle
                </button>
              </>
            ) : (
              'Bu durumda henüz soru yok.'
            )}
          </div>
        ) : (
          <div
            className={
              compact
                ? 'pool-list grid gap-3'
                : 'pool-cards grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
            }
          >
            {filtered.map((q) => {
              const isLockedByMe = q.status === 'cozuluyor' && q.lockedBy === appUser?.uid;
              const isLockedByOther = q.status === 'cozuluyor' && q.lockedBy !== appUser?.uid;
              const isExpired =
                q.status === 'cozuluyor' &&
                q.lockExpiresAt != null &&
                q.lockExpiresAt.toMillis() < Date.now();

              return (
                <div
                  key={q.id}
                  className="question-card min-w-0 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col shadow-sm hover:shadow-md transition"
                >
                  <header className="pool-meta">
                    <StatusBadge status={q.status} />
                    <span>
                      {q.topic} · {q.gradeLevel}
                    </span>
                  </header>
                  <div className="pool-image">
                    <ZoomImage
                      src={q.imageUrl}
                      alt={q.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="pool-info">
                    <h3 className="font-bold">{q.title}</h3>
                    <p className="vk-meta">
                      {q.studentName} ·{' '}
                      {q.createdAt
                        ?.toDate()
                        .toLocaleDateString('tr-TR', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                    </p>
                    {q.description && <p className="line-clamp-2">{q.description}</p>}
                    {q.status === 'cozuldu' && (
                      <p className="vk-accent text-sm">{q.solvedByName} çözdü</p>
                    )}
                    {q.status === 'cozuluyor' && (
                      <p className="flex items-center gap-1 text-sm font-semibold">
                        <Lock size={15} />
                        {isExpired ? 'Süre doldu' : (q.lockedByName || 'Öğretmen') + ' çözüyor'}
                      </p>
                    )}
                  </div>
                  <footer className="pool-actions">
                    <button className="q-action" onClick={() => setSelectedQuestion(q)}>
                      <Eye size={18} />
                      İncele
                    </button>
                    {editor.button(q)}
                    {isTeacherOrAdmin && q.status !== 'cozuldu' && (!isLockedByOther || isExpired) ? (
                      <button
                        className="vk-primary"
                        disabled={takingId === q.id}
                        onClick={() => handleTeacherOfficialSolve(q)}
                      >
                        <PenTool size={17} />
                        {takingId === q.id ? 'Açılıyor…' : isLockedByMe ? 'Devam et' : 'Üstlen ve çöz'}
                      </button>
                    ) : (
                      <button
                        className="vk-primary"
                        onClick={() => navigate('/pool/solve/' + q.id + '?mode=community')}
                      >
                        <PenTool size={17} />
                        Kalemle çöz
                      </button>
                    )}
                  </footer>
                </div>
              );
            })}
          </div>
        )}
        {questions.length > count && !loading && !failed && (
          <button className="q-action mx-auto" onClick={() => more(count + 30)}>
            Daha fazla soru yükle
          </button>
        )}
      </main>

      {selectedQuestion && (
        <SolutionViewer question={selectedQuestion} onClose={() => setSelectedQuestion(null)} />
      )}
    </>
  );
};
