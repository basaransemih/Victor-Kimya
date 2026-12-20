import React from 'react';
import { BrandLogo } from './BrandLogo';

export const LoadingSpinner: React.FC<{ label?: string }> = ({
  label = 'Victor Kimya hazırlanıyor...',
}) => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F6F7F9] dark:bg-[#0B1120] text-slate-800 dark:text-slate-100 gap-4">
      <div className="animate-pulse">
        <BrandLogo size="lg" showText={false} />
      </div>
      <div className="flex items-center gap-2">
        <div className="h-4 w-4 rounded-full border-2 border-slate-300 dark:border-slate-700 border-t-[#0F2942] dark:border-t-teal-400 animate-spin" />
        <p role="status" className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
      </div>
    </div>
  );
};
