import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

type Props = {
  children: ReactNode;
  label: string;
  onClose: () => void;
  onStep?: (step: number) => void;
  className: string;
};

let lockCount = 0;
let originalOverflow = '';

// Each dialog owns one history entry, independent of how many notes are read.
export function Overlay({ children, label, onClose, onStep, className }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const handlers = useRef({ onClose, onStep });
  handlers.current = { onClose, onStep };

  useEffect(() => {
    const dialog = ref.current!;
    if (lockCount++ === 0) originalOverflow = document.body.style.overflow;
    const previous = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    let disposed = false;
    let pushed = false;
    const id = Math.random().toString(36);
    const top = () => history.state?.viewer === id;
    const pop = () => {
      if (pushed && !top() && Array.from(document.querySelectorAll('dialog[open]')).pop() === dialog) {
        pushed = false;
        handlers.current.onClose();
      }
    };
    const key = (e: KeyboardEvent) => {
      if (!top() || (e.target instanceof HTMLElement && e.target.matches('input, textarea, select'))) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        handlers.current.onStep?.(e.key === 'ArrowRight' ? 1 : -1);
      }
    };
    const back = () => {
      if (top()) history.back();
    };
    const native = Capacitor.isNativePlatform() ? App.addListener('backButton', back) : null;
    queueMicrotask(() => {
      if (disposed) return;
      history.pushState({ ...history.state, viewer: id }, '');
      pushed = true;
    });
    window.addEventListener('popstate', pop);
    window.addEventListener('keydown', key);
    return () => {
      disposed = true;
      window.removeEventListener('popstate', pop);
      window.removeEventListener('keydown', key);
      void native?.then((h) => h.remove());
      if (pushed && top()) history.back();
      dialog.close();
      if (--lockCount === 0) document.body.style.overflow = originalOverflow;
      previous?.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <dialog
      ref={ref}
      className={'vk-dialog ' + className}
      aria-label={label}
      onCancel={(e) => {
        e.stopPropagation();
        e.preventDefault();
        history.back();
      }}
    >
      {children}
    </dialog>,
    document.body,
  );
}

export function swipe(dx: number, dy: number) {
  return Math.abs(dx) >= 56 && Math.abs(dx) >= Math.abs(dy) * 1.5 ? -Math.sign(dx) : 0;
}
