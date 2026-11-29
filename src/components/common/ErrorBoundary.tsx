import React from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Beklenmeyen bir hata oluştu.' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[ErrorBoundary]', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F7F9] dark:bg-[#0B1120] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center space-y-4 shadow-sm">
            <ShieldAlert className="h-8 w-8 text-amber-500 mx-auto" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Sayfa Yüklenirken Hata Oluştu
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">{this.state.message}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/pool';
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F2942] dark:bg-teal-600 text-white text-xs font-bold"
            >
              <RefreshCw className="h-4 w-4" />
              Soru Havuzuna Dön
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
