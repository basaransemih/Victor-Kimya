import React, { useState } from 'react';
import { AlertTriangle, Check, Trash2 } from 'lucide-react';
import {
  ContentReport,
  deleteReportedContent,
  dismissReport,
} from '@/services/adminService';

interface ModerationPanelProps {
  reports: ContentReport[];
}

export const ModerationPanel: React.FC<ModerationPanelProps> = ({ reports }) => {
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleDeleteContent = async (report: ContentReport) => {
    if (!window.confirm('Şikayet edilen içeriği kalıcı olarak kaldırmak istiyor musunuz?')) return;
    setBusyId(report.id);
    try {
      await deleteReportedContent({
        targetType: report.targetType,
        targetId: report.targetId,
        channelId: report.channelId || undefined,
        reportId: report.id,
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDismiss = async (reportId: string) => {
    setBusyId(reportId);
    try {
      await dismissReport(reportId);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
      <h2 className="text-base font-bold text-[#0F2942] dark:text-white flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
        Açık Moderasyon Şikayetleri ({reports.length})
      </h2>

      {reports.length === 0 ? (
        <p className="text-xs text-slate-500 py-6 text-center">
          Bekleyen içerik şikayeti bulunmuyor.
        </p>
      ) : (
        <div className="space-y-3">
          {reports.map((r) => (
            <div
              key={r.id}
              className="rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="space-y-1">
                <span className="text-[11px] font-bold uppercase text-amber-700 dark:text-amber-400">
                  {r.targetType === 'message' ? 'Sohbet Mesajı' : 'Soru'} • ID: {r.targetId}
                </span>
                <p className="text-xs text-slate-700 dark:text-slate-300">{r.reason}</p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => handleDismiss(r.id)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold"
                >
                  <Check className="h-3.5 w-3.5" />
                  Reddet
                </button>
                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => handleDeleteContent(r)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  İçeriği Kaldır
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
