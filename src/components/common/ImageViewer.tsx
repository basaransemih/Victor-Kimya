import { useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import { Maximize, Minus, Plus, X } from 'lucide-react';
import { Overlay, swipe } from './Overlay';

type ImageProps = {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  decoding?: 'async';
};
type Point = { x: number; y: number };
const initial = { x: 0, y: 0, scale: 1 };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const middle = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const clamp = (v: number, max: number) => Math.min(max, Math.max(-max, v));

export function ZoomImage(props: ImageProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={
          'block min-w-12 min-h-12 cursor-zoom-in ' +
          (props.className?.includes('h-full') ? 'w-full h-full' : '')
        }
        aria-label={props.alt + ' görselini büyüt'}
        onClick={() => setOpen(true)}
      >
        <img {...props} />
      </button>
      {open && <ImageViewer src={props.src} alt={props.alt} onClose={() => setOpen(false)} />}
    </>
  );
}

type ViewerProps = ImageProps & {
  noteId?: string;
  onClose: () => void;
  onStep?: (step: number) => void;
};
export function ImageViewer({ src, alt, noteId, onClose, onStep }: ViewerProps) {
  const [controls, show] = useState(true);
  const [error, fail] = useState(false);
  const [view, render] = useState(initial);
  const current = useRef(initial);
  const surface = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const points = useRef(new Map<number, Point>()).current;
  const gesture = useRef({ start: initial as Point, multiple: false, moved: false, edge: false });
  const tap = useRef<{ at: number; point: Point; timer: number }>();
  function clearTap() {
    clearTimeout(tap.current?.timer);
    tap.current = undefined;
  }
  function change(scale: number, from: Point = initial, to: Point = from) {
    const old = current.current;
    scale = Math.min(5, Math.max(1, scale));
    const box = surface.current!,
      image = img.current;
    const xLimit = Math.max(0, ((image?.offsetWidth || 0) * scale - box.clientWidth) / 2);
    const yLimit = Math.max(0, ((image?.offsetHeight || 0) * scale - box.clientHeight) / 2);
    current.current = {
      x: clamp(to.x + ((old.x - from.x) * scale) / old.scale, xLimit),
      y: clamp(to.y + ((old.y - from.y) * scale) / old.scale, yLimit),
      scale,
    };
    render(current.current);
  }
  useLayoutEffect(() => {
    clearTap();
    points.clear();
    fail(false);
    show(true);
    change(1);
    const observer = new ResizeObserver(() => change(current.current.scale));
    observer.observe(surface.current!);
    return () => {
      observer.disconnect();
      clearTap();
    };
  }, [src, alt, noteId, points]);
  function position(e: PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2 };
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = position(e);
    if (!points.size)
      gesture.current = {
        start: p,
        moved: false,
        multiple: false,
        edge: Math.abs(p.x) > e.currentTarget.clientWidth / 2 - 24,
      };
    else {
      gesture.current.multiple = true;
      clearTap();
    }
    points.set(e.pointerId, p);
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const prev = points.get(e.pointerId);
    if (!prev) return;
    const p = position(e),
      g = gesture.current;
    const [a, b] = points.values();
    points.set(e.pointerId, p);
    if (distance(g.start, p) > 8) {
      g.moved = true;
      clearTap();
    }
    if (points.size === 2) {
      const [c, d] = points.values();
      change(
        (current.current.scale * distance(c, d)) / Math.max(1, distance(a, b)),
        middle(a, b),
        middle(c, d),
      );
    } else if (points.size === 1 && current.current.scale > 1) change(current.current.scale, prev, p);
  }
  function end(e: PointerEvent<HTMLDivElement>) {
    if (!points.delete(e.pointerId)) return;
    if (e.type === 'pointercancel') {
      gesture.current.multiple = true;
      clearTap();
      return;
    }
    const g = gesture.current,
      p = position(e);
    if (points.size || g.multiple) return;
    if (g.moved || distance(g.start, p) > 8) {
      const step = swipe(p.x - g.start.x, p.y - g.start.y);
      if (step && !g.edge && current.current.scale === 1) onStep?.(step);
      return;
    }
    const last = tap.current;
    clearTap();
    if (last && performance.now() - last.at < 310 && distance(last.point, p) < 36) {
      change(current.current.scale === 1 ? 2.5 : 1, p, initial);
      show(true);
    } else
      tap.current = {
        point: p,
        at: performance.now(),
        timer: window.setTimeout(() => {
          show((v) => !v);
          tap.current = undefined;
        }, 310),
      };
  }
  return (
    <Overlay
      label="Görsel"
      className="bg-slate-950 text-white"
      onClose={onClose}
      onStep={view.scale === 1 ? onStep : undefined}
    >
      <div
        ref={surface}
        className="absolute inset-0 flex items-center justify-center overflow-hidden touch-none select-none"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      >
        {error ? (
          <p>Görsel yüklenemedi.</p>
        ) : (
          <img
            ref={img}
            draggable={false}
            className="pointer-events-none max-h-full max-w-full"
            src={src}
            alt={alt}
            onError={() => fail(true)}
            style={{
              transform: 'translate(' + view.x + 'px,' + view.y + 'px) scale(' + view.scale + ')',
            }}
          />
        )}
      </div>
      <div onFocus={() => show(true)} className={controls ? '' : 'opacity-0 pointer-events-none'}>
        <button
          className="vk-close absolute right-3 rounded-full bg-slate-900/90"
          aria-label="Görseli kapat"
          onClick={() => history.back()}
        >
          <X />
        </button>
        <div className="vk-zoom absolute flex items-center rounded-full bg-slate-900/95 left-1/2 -translate-x-1/2 px-2">
          <button
            aria-label="Uzaklaştır"
            disabled={view.scale <= 1}
            onClick={() => change(view.scale - 0.5)}
          >
            <Minus />
          </button>
          <output className="w-16 text-center">%{Math.round(view.scale * 100)}</output>
          <button
            aria-label="Yakınlaştır"
            disabled={view.scale >= 5}
            onClick={() => change(view.scale + 0.5)}
          >
            <Plus />
          </button>
          <button aria-label="Sığdır" onClick={() => change(1)}>
            <Maximize size={20} />
          </button>
        </div>
      </div>
    </Overlay>
  );
}
