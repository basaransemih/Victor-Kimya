import React, { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { LoadingSpinner } from './LoadingSpinner';

export const AppLayout: React.FC = () => {
  return (
    <div className="vk-layout min-h-screen bg-[#F6F7F9] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-8">
      <a href="#content" className="skip-content">
        İçeriğe geç
      </a>
      <Navbar />
      <div id="content" tabIndex={-1}>
        <Suspense fallback={<LoadingSpinner label="Sayfa yükleniyor..." />}>
          <Outlet />
        </Suspense>
      </div>
    </div>
  );
};
