import { lazy, Suspense } from 'react';
import { ChemistryTable } from './ChemistryTable';
const PdfReader = lazy(() => import('./PdfReader'));
import { useEffect, useRef, useState } from 'react';
import { Type, ArrowLeft, ChevronLeft, ChevronRight, Expand } from 'lucide-react';
import { Overlay, swipe } from './common/Overlay';
import { ImageViewer } from './common/ImageViewer';
import type { useNotes } from '@/hooks/useNotes';

export function NoteReader({ feed }: { feed: ReturnType<typeof useNotes> }) {
  const { sequence, active, select, loading, error, retry, offline } = feed;
  const index = sequence.findIndex((n) => n.id === active);
  const note = sequence[index];
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const moved = useRef(false);
  const [zoom, setZoom] = useState(false);
  const [failed, setFailed] = useState('');
  const [large, setLarge] = useState(() => localStorage.getItem('vk-reading') === 'large');
  const body = useRef<HTMLDivElement>(null);
  const step = (delta: number) => {
    const next = sequence[index + delta];
    if (!next) return;
    if (zoom && !next.imageUrl) setZoom(false);
    select(next.id);
  };
  useEffect(() => {
    body.current?.scrollTo(0, 0);
    setFailed('');
    if (!note?.imageUrl) setZoom(false);
    for (const n of [sequence[index - 1], sequence[index + 1]]) {
      if (n?.imageUrl) {
        const img = new Image();
        img.src = n.imageUrl;
      }
    }
  }, [active]);
  if (!note) return null;
  return (
    <Overlay label="Ders notu" className="vk-reader" onClose={() => select(null)} onStep={step}>
      <div className="mx-auto flex h-full max-w-4xl flex-col">
        <header className="flex items-center gap-2 border-b border-slate-500/20 px-3 py-1">
          <button aria-label="Notlara dön" onClick={() => history.back()}>
            <ArrowLeft />
          </button>
          <span className="vk-accent font-bold text-sm">{note.topic}</span>
          <span aria-live="polite" className="ml-auto text-sm shrink-0">
            Not {index + 1}
          </span>
          <button
            aria-label="Büyük yazı ve geniş satır aralığı"
            aria-pressed={large}
            onClick={() => {
              setLarge(!large);
              localStorage.setItem('vk-reading', large ? 'normal' : 'large');
            }}
          >
            <Type aria-hidden size={21} />
          </button>
        </header>
        <div
          ref={body}
          className="flex-1 overflow-y-auto overscroll-contain [touch-action:pan-y_pinch-zoom] pb-8"
          onPointerDown={(e) => {
            moved.current = false;
            start.current =
              e.isPrimary &&
              e.pointerType !== 'mouse' &&
              e.clientX > 24 &&
              e.clientX < innerWidth - 24 &&
              !(e.target as Element).closest('button:not(.vk-sheet),input,table,a')
                ? { id: e.pointerId, x: e.clientX, y: e.clientY }
                : null;
          }}
          onPointerCancel={() => {
            start.current = null;
            moved.current = true;
          }}
          onPointerUp={(e) => {
            const p = start.current;
            start.current = null;
            if (!p || e.pointerId !== p.id || window.getSelection()?.toString()) return;
            const delta = swipe(e.clientX - p.x, e.clientY - p.y);
            if (delta) {
              moved.current = true;
              step(delta);
            }
          }}
        >
          <div className="px-4 py-5">
            <h2 className="text-xl font-extrabold" aria-live="polite">
              {note.title}
            </h2>
            <p className="vk-meta mt-1">
              {note.gradeLevel} · {note.authorName}
            </p>
          </div>
          {note.imageUrl &&
            (failed === note.id ? (
              <p className="mx-4">
                Görsel yüklenemedi. <button onClick={() => setFailed('')}>Tekrar dene</button>
              </p>
            ) : (
              <button
                className="vk-sheet relative block cursor-zoom-in"
                aria-label="Not görselini büyüt"
                onClick={(e) => {
                  if (!moved.current || !e.detail) setZoom(true);
                }}
              >
                <img
                  key={note.id}
                  className="w-full rounded-lg"
                  src={note.imageUrl}
                  alt={note.title}
                  draggable={false}
                  onError={() => setFailed(note.id)}
                />
                <span className="absolute right-2 top-2 rounded-full bg-slate-900/80 text-white p-2">
                  <Expand size={18} />
                </span>
              </button>
            ))}
          {note.pdf && (
            <Suspense fallback={<p>PDF hazırlanıyor…</p>}>
              <PdfReader key={note.id} note={note} />
            </Suspense>
          )}
          {note.table && <ChemistryTable key={note.id} value={note.table} />}
          <p
            className={
              'mx-auto mt-5 max-w-[70ch] px-4 whitespace-pre-wrap ' +
              (large ? 'text-[22px] leading-[1.85]' : 'text-[17px] leading-[1.6]')
            }
          >
            {note.content}
          </p>
        </div>
        {offline && <p className="text-center text-sm">Çevrimdışı · Kayıtlı notlar</p>}
        <footer className="flex flex-wrap items-center justify-between border-t border-slate-500/20 px-3 py-2">
          <button disabled={!index} onClick={() => step(-1)}>
            <ChevronLeft size={20} />
            Önceki
          </button>
          {error ? (
            <button onClick={retry}>Tekrar dene</button>
          ) : loading ? (
            <span role="status">Yükleniyor…</span>
          ) : null}
          <button
            className="vk-primary"
            disabled={!sequence[index + 1] && (!feed.more || feed.loading || feed.error)}
            onClick={() => (sequence[index + 1] ? step(1) : feed.load())}
          >
            {!sequence[index + 1] && feed.more ? 'Daha fazla' : 'Sonraki'}
            <ChevronRight size={20} />
          </button>
        </footer>
      </div>
      {zoom && note.imageUrl && (
        <ImageViewer
          noteId={note.id}
          src={note.imageUrl}
          alt={note.title}
          onClose={() => setZoom(false)}
          onStep={step}
        />
      )}
    </Overlay>
  );
}
