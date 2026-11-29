import React, { useEffect, useRef, useState } from 'react';
import {
  Eraser,
  Highlighter,
  Pen,
  Redo2,
  RotateCcw,
  Send,
  Tablet,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useCanvasDrawing } from '@/hooks/useCanvasDrawing';
import { exportCompositeSolution, renderStrokesToContext } from '@/utils/canvasExport';

interface SolutionCanvasProps {
  questionImageUrl: string;
  questionTitle: string;
  mode?: 'official' | 'community';
  onSubmitSolution: (blob: Blob, note: string) => Promise<void>;
  onCancelAction: () => Promise<void>;
}

const PEN_COLORS = [
  { label: 'Siyah', value: '#0f172a' },
  { label: 'Kırmızı', value: '#dc2626' },
  { label: 'Mavi', value: '#2563eb' },
  { label: 'Yeşil', value: '#059669' },
];

const HIGHLIGHTER_COLORS = [
  { label: 'Sarı Fosfor', value: '#facc15' },
  { label: 'Turkuaz Fosfor', value: '#22d3ee' },
  { label: 'Pembe Fosfor', value: '#f472b6' },
];

export const SolutionCanvas: React.FC<SolutionCanvasProps> = ({
  questionImageUrl,
  questionTitle,
  mode = 'official',
  onSubmitSolution,
  onCancelAction,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const {
    strokes,
    allStrokes,
    canUndo,
    canRedo,
    tool,
    setTool,
    color,
    setColor,
    size,
    setSize,
    stylusOnly,
    setStylusOnly,
    startStroke,
    appendPoint,
    endStroke,
    undo,
    redo,
    clearAll,
  } = useCanvasDrawing();

  const [extraSpaceRatio, setExtraSpaceRatio] = useState<number>(0.35);
  const [solutionNote, setSolutionNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgAspect, setImgAspect] = useState<number>(4 / 3);

  useEffect(() => {
    const syncCanvasSize = () => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));

      const ctx = canvas.getContext('2d');
      if (ctx) {
        renderStrokesToContext(ctx, allStrokes, canvas.width, canvas.height);
      }
    };

    syncCanvasSize();
    const observer = new ResizeObserver(syncCanvasSize);
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [allStrokes, extraSpaceRatio, imgAspect]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderStrokesToContext(ctx, allStrokes, canvas.width, canvas.height);
  }, [allStrokes]);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
      pressure: e.pressure && e.pressure > 0 ? e.pressure : 0.5,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    startStroke(getNormalizedPoint(e), e.pointerType);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.buttons === 0 && e.pointerType === 'mouse') return;
    appendPoint(getNormalizedPoint(e), e.pointerType);
  };

  const handlePointerUp = () => {
    endStroke();
  };

  const handleSubmit = async () => {
    setError(null);
    if (strokes.length === 0 && solutionNote.trim().length === 0) {
      setError('Lütfen soru üzerine kalemle çözüm çizin veya yazılı açıklama ekleyin.');
      return;
    }

    setSubmitting(true);
    try {
      const compositeBlob = await exportCompositeSolution(
        questionImageUrl,
        strokes,
        extraSpaceRatio
      );
      await onSubmitSolution(compositeBlob, solutionNote);
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Çözüm gönderilirken bir hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  const palette = tool === 'highlighter' ? HIGHLIGHTER_COLORS : PEN_COLORS;

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setTool('pen');
              if (HIGHLIGHTER_COLORS.some((c) => c.value === color)) {
                setColor('#dc2626');
              }
            }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
              tool === 'pen'
                ? 'bg-[#0F2942] dark:bg-teal-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Pen className="h-4 w-4" />
            Kalem
          </button>

          <button
            type="button"
            onClick={() => {
              setTool('highlighter');
              setColor('#facc15');
            }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
              tool === 'highlighter'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Highlighter className="h-4 w-4" />
            Fosforlu
          </button>

          <button
            type="button"
            onClick={() => setTool('eraser')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition ${
              tool === 'eraser'
                ? 'bg-rose-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Eraser className="h-4 w-4" />
            Silgi
          </button>

          <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-1" />

          {tool !== 'eraser' && (
            <div className="flex items-center gap-1.5">
              {palette.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setColor(c.value)}
                  title={c.label}
                  className={`h-7 w-7 rounded-full border-2 transition ${
                    color === c.value
                      ? 'border-[#0F2942] dark:border-white scale-110 shadow'
                      : 'border-slate-300 dark:border-slate-600 opacity-85 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c.value }}
                />
              ))}
            </div>
          )}

          <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-1" />

          <div className="flex items-center gap-2 px-2">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Kalınlık: {size}px
            </span>
            <input
              type="range"
              min={2}
              max={14}
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              className="w-20 accent-[#0F2942] dark:accent-teal-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStylusOnly((v) => !v)}
            className={`flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold border transition ${
              stylusOnly
                ? 'bg-teal-50 dark:bg-teal-950/60 border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-300'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
            title="Açıkken avuç içi dokunuşlarını yok sayar, yalnızca kalem (stylus) çizer"
          >
            <Tablet className="h-3.5 w-3.5" />
            {stylusOnly ? 'Sadece Kalem' : 'Kalem + Dokunmatik'}
          </button>

          <button
            type="button"
            onClick={undo}
            disabled={!canUndo}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 text-slate-700 dark:text-slate-200"
            title="Geri Al"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={!canRedo}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 text-slate-700 dark:text-slate-200"
            title="İleri Al"
          >
            <Redo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={clearAll}
            disabled={!canUndo}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-100 dark:hover:bg-rose-950/50 disabled:opacity-40 text-slate-700 dark:text-slate-200 hover:text-rose-700"
            title="Çizimi Temizle"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl p-3 space-y-2 shadow-sm">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
          <span className="truncate font-bold text-slate-800 dark:text-white">{questionTitle}</span>
          <div className="flex items-center gap-2 shrink-0">
            <span>Alt Çözüm Alanı:</span>
            <select
              value={extraSpaceRatio}
              onChange={(e) => setExtraSpaceRatio(Number(e.target.value))}
              className="rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <option value={0}>Yok</option>
              <option value={0.35}>Orta (+%35)</option>
              <option value={0.7}>Geniş (+%70)</option>
            </select>
          </div>
        </div>

        <div className="overflow-auto max-h-[70vh] rounded-xl border border-slate-200 dark:border-slate-700 bg-white">
          <div
            ref={containerRef}
            className="relative w-full mx-auto bg-white"
            style={{ maxWidth: '960px' }}
          >
            <img
              src={questionImageUrl}
              alt={questionTitle}
              onLoad={(e) => {
                const { naturalWidth, naturalHeight } = e.currentTarget;
                if (naturalWidth && naturalHeight) {
                  setImgAspect(naturalWidth / naturalHeight);
                }
              }}
              className="w-full h-auto block select-none pointer-events-none"
            />
            {extraSpaceRatio > 0 && (
              <div
                className="w-full bg-white border-t border-dashed border-slate-300 flex items-end justify-end p-3 select-none pointer-events-none"
                style={{
                  aspectRatio: `${imgAspect / extraSpaceRatio}`,
                }}
              >
                <span className="text-[11px] text-slate-300 font-medium">
                  Victor Kimya Çözüm Alanı
                </span>
              </div>
            )}

            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="absolute inset-0 w-full h-full touch-none-canvas cursor-crosshair"
            />
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3 shadow-sm">
        {error && (
          <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Yazılı Çözüm Açıklaması (Opsiyonel)
          </label>
          <textarea
            rows={2}
            value={solutionNote}
            onChange={(e) => setSolutionNote(e.target.value)}
            placeholder="Önemli kimyasal kuralı veya püf noktasını özetleyebilirsiniz..."
            className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0F2942] dark:focus:border-teal-500 resize-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={submitting}
            onClick={onCancelAction}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition"
          >
            <RotateCcw className="h-4 w-4" />
            {mode === 'official' ? 'Kilidi Bırak (Havuza İade Et)' : 'Vazgeç ve Havuza Dön'}
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0F2942] dark:bg-teal-600 hover:bg-[#173a5e] dark:hover:bg-teal-500 disabled:opacity-60 text-white font-bold text-sm transition shadow-sm"
          >
            <Send className="h-4 w-4" />
            {submitting
              ? 'Görsel Birleştiriliyor ve Yükleniyor...'
              : mode === 'official'
              ? 'Resmi Çözümü Gönder'
              : 'Topluluk Çözümümü Paylaş'}
          </button>
        </div>
      </div>
    </div>
  );
};
