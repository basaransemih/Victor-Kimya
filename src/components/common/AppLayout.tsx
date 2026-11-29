import React, { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { LoadingSpinner } from './LoadingSpinner';

export const AppLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#F6F7F9] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 pb-24 md:pb-8">
      <Navbar />
      <Suspense fallback={<LoadingSpinner label="Sayfa yükleniyor..." />}>
        <Outlet />
      </Suspense>
    </div>
  );
};
