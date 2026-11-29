import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Camera, PenTool, ShieldAlert } from 'lucide-react';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { SolutionCanvas } from '@/components/teacher/SolutionCanvas';
import { PhotoSolutionUploader } from '@/components/teacher/PhotoSolutionUploader';
import { useAuth } from '@/contexts/AuthContext';
import {
  submitCommunitySolution,
  submitSolution,
  subscribeQuestionById,
  unlockQuestion,
} from '@/services/questionService';
import { Question } from '@/types/question';

export const SolveQuestionPage: React.FC = () => {
  const { questionId } = useParams<{ questionId: string }>();
  const [searchParams] = useSearchParams();
  const { appUser, role } = useAuth();
  const navigate = useNavigate();

  const [question, setQuestion] = useState<Question | null>(null);
  const [loading, setLoading] = useState(true);
  const [inputMode, setInputMode] = useState<'canvas' | 'photo'>('canvas');

  const isTeacherOrAdmin = role === 'teacher' || role === 'admin';
  const requestedCommunity = searchParams.get('mode') === 'community';

  useEffect(() => {
    if (!questionId) return;
    const unsub = subscribeQuestionById(questionId, (q) => {
      setQuestion(q);
      setLoading(false);
    });
    return () => unsub();
  }, [questionId]);

  if (loading) {
    return <LoadingSpinner label="Soru çözüm ekranı hazırlanıyor..." />;
  }

  if (!question || !appUser) {
    return (
      <div className="max-w-xl mx-auto p-6 mt-12 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl text-center space-y-4 shadow-sm">
        <p className="text-sm text-slate-600 dark:text-slate-400">Soru bulunamadı.</p>
        <button
          onClick={() => navigate('/pool')}
          className="px-4 py-2 rounded-xl bg-[#0F2942] dark:bg-teal-600 text-white text-xs font-bold"
        >
          Soru Havuzuna Dön
        </button>
      </div>
    );
  }

  const isLockedByMe = question.status === 'cozuluyor' && question.lockedBy === appUser.uid;
  const canvasMode: 'official' | 'community' =
    !requestedCommunity && isTeacherOrAdmin && isLockedByMe ? 'official' : 'community';

  if (!requestedCommunity && isTeacherOrAdmin && !isLockedByMe) {
    return (
      <div className="max-w-xl mx-auto p-6 mt-12 bg-white dark:bg-[#111927] border border-amber-200 dark:border-amber-800 rounded-2xl text-center space-y-4 shadow-sm">
        <ShieldAlert className="h-8 w-8 text-amber-600 dark:text-amber-400 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Resmi Çözüm Kilidi Size Ait Değil
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Resmi çözüm göndermek için soruyu havuzdan kilitlemiş olmalısınız. Dilerseniz topluluk çözümü olarak ekleyebilirsiniz.
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => navigate('/pool')}
            className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold"
          >
            Soru Havuzuna Dön
          </button>
          <button
            onClick={() => navigate(`/pool/solve/${question.id}?mode=community`)}
            className="px-4 py-2 rounded-xl bg-[#0F2942] dark:bg-teal-600 text-white text-xs font-bold"
          >
            Topluluk Çözümü Ekle
          </button>
        </div>
      </div>
    );
  }

  const handleSubmit = async (blob: Blob, note: string) => {
    if (canvasMode === 'official') {
      await submitSolution(question.id, appUser.uid, appUser.displayName, blob, note);
    } else {
      await submitCommunitySolution(
        question.id,
        appUser.uid,
        appUser.displayName,
        role,
        blob,
        note
      );
    }
    navigate('/pool', { replace: true });
  };

  const handleCancel = async () => {
    if (canvasMode === 'official') {
      await unlockQuestion(question.id);
    }
    navigate('/pool', { replace: true });
  };

  return (
    <main className="max-w-6xl mx-auto px-4 py-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/pool')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0F2942] dark:hover:text-white transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Havuza Dön
        </button>

        <div className="flex items-center gap-3">
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
              canvasMode === 'official'
                ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 border-teal-200 dark:border-teal-800'
                : 'bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border-sky-200 dark:border-sky-800'
            }`}
          >
            {canvasMode === 'official' ? 'Resmi Öğretmen Çözümü' : 'Topluluk Çözümü'}
          </span>
          <div className="text-right">
            <span className="text-xs font-bold text-[#0F2942] dark:text-teal-400">
              {question.topic}
            </span>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {question.studentName} • {question.gradeLevel}
            </p>
          </div>
        </div>
      </div>

      {/* Çözüm Yöntemi Seçici: Kalemle Çiz vs Kağıttan Fotoğraf Yükle */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl p-2 shadow-sm">
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 px-2">
          Çözüm Yöntemi:
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setInputMode('canvas')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              inputMode === 'canvas'
                ? 'bg-[#0F2942] dark:bg-teal-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <PenTool className="h-3.5 w-3.5" />
            Ekranda Kalemle Çiz
          </button>
          <button
            type="button"
            onClick={() => setInputMode('photo')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              inputMode === 'photo'
                ? 'bg-[#0F2942] dark:bg-teal-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Camera className="h-3.5 w-3.5" />
            Kağıttan Fotoğraf Yükle
          </button>
        </div>
      </div>

      {question.description && (
        <div className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3 text-xs text-slate-700 dark:text-slate-300 shadow-sm">
          <span className="font-bold text-slate-900 dark:text-white">Öğrenci Notu: </span>
          {question.description}
        </div>
      )}

      {inputMode === 'canvas' ? (
        <SolutionCanvas
          questionImageUrl={question.imageUrl}
          questionTitle={question.title}
          mode={canvasMode}
          onSubmitSolution={handleSubmit}
          onCancelAction={handleCancel}
        />
      ) : (
        <PhotoSolutionUploader
          questionImageUrl={question.imageUrl}
          questionTitle={question.title}
          mode={canvasMode}
          onSubmitSolution={handleSubmit}
          onCancelAction={handleCancel}
        />
      )}
    </main>
  );
};
