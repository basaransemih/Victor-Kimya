import React, { useEffect, useState } from 'react';
import { Camera, X } from 'lucide-react';
import { QuestionUploadForm } from '@/components/student/QuestionUploadForm';
import { StudentQuestionList } from '@/components/student/StudentQuestionList';
import { SolutionViewer } from '@/components/student/SolutionViewer';
import { useAuth } from '@/contexts/AuthContext';
import { subscribeStudentQuestions } from '@/services/questionService';
import { Question } from '@/types/question';

export const StudentDashboard: React.FC = () => {
  const { appUser } = useAuth();
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [failed, fail] = useState(false);
  const [attempt, retry] = useState(0);
  const [asking, showForm] = useState(false);
  const [created, confirmCreation] = useState(false);
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null);

  useEffect(() => {
    if (!appUser?.uid) return;
    fail(false);
    setQuestions(null);
    return subscribeStudentQuestions(appUser.uid, setQuestions, () => fail(true));
  }, [appUser?.uid, attempt]);

  return (
    <main className="vk-questions max-w-7xl mx-auto px-4 py-6">
      <header className="study-header">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Sorularım</h1>
        </div>
        <button
          aria-expanded={asking}
          aria-controls="ask"
          className="lg:hidden vk-primary px-4 flex items-center gap-2 font-bold"
          onClick={() => {
            showForm(!asking);
            confirmCreation(false);
          }}
        >
          {asking ? <X size={20} /> : <Camera aria-hidden size={20} />}
          {asking ? 'Formu gizle' : 'Soru sor'}
        </button>
      </header>
      {created && (
        <p role="status" className="vk-accent my-4 lg:hidden">
          Sorun havuza eklendi.
        </p>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        <section
          id="ask"
          className={'min-w-0 lg:col-span-5 lg:order-last lg:block ' + (asking ? '' : 'hidden')}
        >
          <QuestionUploadForm
            onCreated={() => {
              showForm(false);
              confirmCreation(true);
            }}
          />
        </section>
        <section className="min-w-0 lg:col-span-7">
          {failed ? (
            <div role="alert">
              Sorular yüklenemedi.{' '}
              <button className="vk-primary" onClick={() => retry(attempt + 1)}>
                Tekrar dene
              </button>
            </div>
          ) : questions ? (
            <StudentQuestionList questions={questions} onSelectQuestion={setSelectedQuestion} />
          ) : (
            <p role="status">Sorular yükleniyor…</p>
          )}
        </section>
      </div>
      {selectedQuestion && (
        <SolutionViewer
          question={questions?.find((q) => q.id === selectedQuestion.id) ?? selectedQuestion}
          onClose={() => setSelectedQuestion(null)}
        />
      )}
    </main>
  );
};
