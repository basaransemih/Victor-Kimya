import React, { useEffect, useState } from 'react';
import { QuestionUploadForm } from '@/components/student/QuestionUploadForm';
import { StudentQuestionList } from '@/components/student/StudentQuestionList';
import { SolutionViewer } from '@/components/student/SolutionViewer';
import { useAuth } from '@/contexts/AuthContext';
import { subscribeStudentQuestions } from '@/services/questionService';
import { Question } from '@/types/question';

export const StudentDashboard: React.FC = () => {
  const { appUser } = useAuth();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null);

  useEffect(() => {
    if (!appUser?.uid) return;
    const unsub = subscribeStudentQuestions(appUser.uid, setQuestions);
    return () => unsub();
  }, [appUser?.uid]);

  return (
    <>
      <main className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5">
          <QuestionUploadForm />
        </section>

        <section className="lg:col-span-7">
          <StudentQuestionList
            questions={questions}
            onSelectQuestion={(q) => setSelectedQuestion(q)}
          />
        </section>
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
