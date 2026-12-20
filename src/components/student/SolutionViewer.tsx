import { Overlay } from '@/components/common/Overlay';
import { ZoomImage } from '@/components/common/ImageViewer';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, CheckCircle2, PenTool, Star, Trash2, Users, X } from 'lucide-react';
import { CommunitySolution, Question } from '@/types/question';
import { useAuth } from '@/contexts/AuthContext';
import {
  approveCommunitySolution,
  deleteCommunitySolution,
  rateSolvedQuestion,
  subscribeCommunitySolutions,
} from '@/services/questionService';

interface SolutionViewerProps {
  question: Question;
  onClose: () => void;
}

export const SolutionViewer: React.FC<SolutionViewerProps> = ({ question, onClose }) => {
  const { appUser, role } = useAuth();
  const navigate = useNavigate();
  const solving = React.useRef(false);
  const solve = () => {
    solving.current = true;
    history.back();
  };
  const dismiss = () => {
    onClose();
    if (solving.current) navigate('/pool/solve/' + encodeURIComponent(question.id) + '?mode=community');
  };

  const [ratingLoading, setRatingLoading] = useState(false);
  const [communitySolutions, setCommunitySolutions] = useState<CommunitySolution[]>([]);

  useEffect(() => {
    const unsub = subscribeCommunitySolutions(question.id, setCommunitySolutions);
    return () => unsub();
  }, [question.id]);

  const handleRate = async (score: number) => {
    if (question.studentRating != null || ratingLoading) return;
    setRatingLoading(true);
    try {
      await rateSolvedQuestion(question.id, score);
    } finally {
      setRatingLoading(false);
    }
  };

  const isTeacherOrAdmin = role === 'teacher' || role === 'admin';
  const isOwnerStudent = appUser?.uid === question.studentId;

  return (
    <Overlay label="Soru ve çözümleri" className="vk-solution" onClose={dismiss}>
      <div className="solution-body space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-[11px] font-bold">
                {question.topic}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {question.studentName} • {question.gradeLevel}
              </span>
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-1.5">{question.title}</h3>
            {question.description && (
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{question.description}</p>
            )}
          </div>
          <button
            type="button"
            aria-label="Çözümleri kapat"
            onClick={() => history.back()}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Soru Görseli</span>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-2">
              <ZoomImage
                src={question.imageUrl}
                alt={question.title}
                className="w-full max-h-96 object-contain rounded-xl"
              />
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold text-teal-700 dark:text-teal-400 flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" />
              {question.status !== 'cozuldu' && question.solvedBy ? 'Önceki çözüm' : 'Öğretmen çözümü'}
            </span>
            <div className="rounded-2xl border border-teal-200 dark:border-teal-800/70 bg-slate-50 dark:bg-slate-900 p-2 flex items-center justify-center">
              {question.solutionImageUrl ? (
                <ZoomImage
                  src={question.solutionImageUrl}
                  alt="Resmi öğretmen çözümü"
                  className="w-full max-h-96 object-contain rounded-xl"
                />
              ) : question.solutionNote ? (
                <p className="whitespace-pre-wrap p-3 leading-relaxed">{question.solutionNote}</p>
              ) : (
                <div className="text-center p-6 space-y-2.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Henüz resmi öğretmen çözümü eklenmedi.
                  </p>
                  <button
                    type="button"
                    onClick={solve}
                    className="vk-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold"
                  >
                    <PenTool className="h-3.5 w-3.5" />
                    Kalemle Çözüm Öner
                  </button>
                </div>
              )}
            </div>
            {question.solvedByName && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Çözen Öğretmen:{' '}
                <strong className="text-slate-800 dark:text-slate-200">{question.solvedByName}</strong>
              </p>
            )}
          </div>
        </div>

        {question.solutionNote && question.solutionImageUrl && (
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4">
            <p className="text-xs font-bold text-[#0F2942] dark:text-teal-400 mb-1">
              Öğretmen Açıklaması
            </p>
            <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap">
              {question.solutionNote}
            </p>
          </div>
        )}

        {isOwnerStudent && question.status === 'cozuldu' && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              {question.studentRating
                ? `Bu çözümü ${question.studentRating}/5 olarak puanladınız.`
                : 'Öğretmen çözümünü puanla:'}
            </span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = (question.studentRating || 0) >= star;
                return (
                  <button
                    key={star}
                    type="button"
                    disabled={question.studentRating != null || ratingLoading}
                    aria-label={star + ' yıldız'}
                    onClick={() => handleRate(star)}
                    className={`p-1.5 rounded-lg transition ${
                      active
                        ? 'text-amber-500'
                        : 'text-slate-300 dark:text-slate-700 hover:text-amber-400'
                    }`}
                  >
                    <Star className={`h-5 w-5 ${active ? 'fill-amber-400' : ''}`} />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h4 className="text-sm font-bold text-[#0F2942] dark:text-white flex items-center gap-2">
              <Users className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              Topluluk Çözümleri ({communitySolutions.length})
            </h4>
            <button
              type="button"
              onClick={solve}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/60 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300 text-xs font-bold"
            >
              <PenTool className="h-3.5 w-3.5" />
              Ben de Kalemle Çözeyim
            </button>
          </div>

          {communitySolutions.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Bu soru için henüz topluluk çözümü paylaşılmamış. İlk çözen sen olabilirsin!
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {communitySolutions.map((sol) => {
                const canDelete = role === 'admin' || sol.authorId === appUser?.uid;
                return (
                  <div
                    key={sol.id}
                    className={`rounded-2xl border p-3.5 space-y-2.5 bg-slate-50 dark:bg-slate-900 ${
                      sol.isTeacherApproved
                        ? 'border-teal-300 dark:border-teal-700 bg-teal-50/30 dark:bg-teal-950/20'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {sol.authorName}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300 uppercase">
                          {sol.authorRole === 'teacher'
                            ? 'Öğretmen'
                            : sol.authorRole === 'admin'
                              ? 'Admin'
                              : 'Öğrenci'}
                        </span>
                        {sol.isTeacherApproved && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 text-[10px] font-bold">
                            <Award className="h-3 w-3" />
                            Öğretmen Onaylı
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {isTeacherOrAdmin && appUser && (
                          <button
                            type="button"
                            onClick={() =>
                              approveCommunitySolution(
                                question.id,
                                sol.id,
                                appUser.uid,
                                !sol.isTeacherApproved,
                              )
                            }
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold ${
                              sol.isTeacherApproved
                                ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                                : 'bg-teal-600 text-white'
                            }`}
                          >
                            {sol.isTeacherApproved ? 'Onayı Kaldır' : 'Onayla'}
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => deleteCommunitySolution(question.id, sol.id)}
                            className="p-1 text-slate-400 hover:text-rose-600"
                            title="Çözümü Sil"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <ZoomImage
                      src={sol.imageUrl}
                      alt={`${sol.authorName} çözümü`}
                      className="w-full max-h-72 object-contain rounded-xl bg-white border border-slate-200 dark:border-slate-700"
                    />

                    {sol.note && (
                      <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                        {sol.note}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Overlay>
  );
};
