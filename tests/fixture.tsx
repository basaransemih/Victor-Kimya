import React from 'react';
import { createRoot } from 'react-dom/client';
import { initializeApp } from 'firebase/app';
import { connectFirestoreEmulator, getFirestore, doc, setDoc, waitForPendingWrites } from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';
import { BrowserRouter } from 'react-router-dom';
import '../src/index.css';

const role = location.search.slice(1);
const user = { uid: role, role, displayName: role, isBanned: false };
const app = initializeApp({ projectId: 'demo-victor-kimya', apiKey: 'demo', appId: 'demo' });
export const db = getFirestore(app);
export const functions = getFunctions(app);
connectFirestoreEmulator(db, '127.0.0.1', 8080, { mockUserToken: { sub: role, role } });
export const useAuth = () => ({ appUser: user, role });
export const useTheme = () => ({ theme: 'light' });
window.flushWrites = () => waitForPendingWrites(db);
window.tryWrite = async (path, data) => {
  try {
    await setDoc(doc(db, path), data);
    return true;
  } catch (e) {
    return e.code;
  }
};
Promise.all([
  import('../src/pages/AdminDashboard'),
  import('../src/pages/LectureNotesPage'),
  import('../src/pages/ChatHubPage'),
  import('../src/components/common/Navbar'),
]).then(([{ AdminDashboard }, { LectureNotesPage }, { ChatHubPage }, { Navbar }]) => {
  createRoot(document.querySelector('#root')).render(
    <BrowserRouter>
      <div className="pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-8">
        <Navbar />
        {location.pathname === '/admin' ? (
          <AdminDashboard />
        ) : location.pathname === '/chat' ? (
          <ChatHubPage />
        ) : (
          <LectureNotesPage />
        )}
      </div>
    </BrowserRouter>,
  );
});
