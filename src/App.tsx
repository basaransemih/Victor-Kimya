import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ProtectedRoute } from '@/components/common/ProtectedRoute';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { AppLayout } from '@/components/common/AppLayout';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { LoginPage } from '@/pages/LoginPage';
const StudentDashboard = lazy(() => import('@/pages/StudentDashboard').then(m => ({default: m.StudentDashboard})));
const QuestionPoolPage = lazy(() => import('@/pages/QuestionPoolPage').then(m => ({default: m.QuestionPoolPage})));

const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const TeacherDashboard = lazy(() => import('./pages/TeacherDashboard'));
const SolveQuestionPage = lazy(() =>
  import('@/pages/SolveQuestionPage').then((m) => ({ default: m.SolveQuestionPage })),
);
const LectureNotesPage = lazy(() =>
  import('@/pages/LectureNotesPage').then((m) => ({ default: m.LectureNotesPage })),
);
const ChatHubPage = lazy(() => import('@/pages/ChatHubPage').then((m) => ({ default: m.ChatHubPage })));
const AdminDashboard = lazy(() =>
  import('@/pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard })),
);

const HomeRedirect: React.FC = () => {
  const { firebaseUser, role, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner label="Oturum kontrol ediliyor..." />;
  }

  if (!firebaseUser) {
    return <Navigate to="/login" replace />;
  }

  const target = role === 'teacher' ? '/teacher' : role === 'admin' ? '/admin' : '/student';
  return <Navigate to={target} replace />;
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <ErrorBoundary>
            <Suspense fallback={<LoadingSpinner />}>
              <Routes>
                <Route path="/" element={<HomeRedirect />} />
                <Route path="/login" element={<LoginPage />} />

                <Route
                  element={
                    <ProtectedRoute allowedRoles={['student', 'teacher', 'admin']}>
                      <AppLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route path="/student" element={<StudentDashboard />} />
                  <Route path="/pool" element={<QuestionPoolPage />} />
                  <Route path="/pool/solve/:questionId" element={<SolveQuestionPage />} />
                  <Route path="/notes" element={<LectureNotesPage />} />
                  <Route path="/chat" element={<ChatHubPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route
                    path="/teacher"
                    element={
                      <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                        <TeacherDashboard />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <AdminDashboard />
                      </ProtectedRoute>
                    }
                  />
                </Route>

                <Route path="*" element={<HomeRedirect />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
