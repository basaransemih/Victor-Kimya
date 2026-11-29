import React from 'react';
import { Hash } from 'lucide-react';
import { ChemistryChannels } from '@/components/chat/ChemistryChannels';

export const ChatHubPage: React.FC = () => {
  return (
    <main className="max-w-7xl mx-auto px-3 sm:px-4 py-3 sm:py-6 space-y-3 sm:space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-[#0F2942] dark:text-white flex items-center gap-2">
            <Hash className="h-5 w-5 text-teal-600 dark:text-teal-400" />
            Kimya Topluluk Sohbeti
          </h1>
          <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Konu kanallarında öğretmenler ve öğrencilerle yalnızca kimya üzerine tartışın.
          </p>
        </div>
      </div>

      <ChemistryChannels />
    </main>
  );
};
