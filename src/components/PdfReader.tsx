import { useEffect, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { readPdf } from '@/services/noteService';
import { loadPdf } from '@/services/pdf';
import { ZoomImage } from './common/ImageViewer';
import type { LectureNote } from '@/types/note';
import { Capacitor } from '@capacitor/core';

export default function PdfReader({ note }: { note: LectureNote }) {
  const [page, setPage] = useState(1);
  const [pdf, setPdf] = useState<PDFDocumentProxy>();
  const [preview, setPreview] = useState('');
  const [link, setLink] = useState('');
  const [error, fail] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let live = true,
      url = '',
      task: ReturnType<typeof loadPdf> | undefined;
    fail(false);
    setPdf(undefined);
    setLink('');
    setPreview('');
    readPdf(note)
      .then(async (bytes) => {
        if (!live) return;
        url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
        setLink(url);
        task = loadPdf(bytes);
        const doc = await task.promise;
        if (live) setPdf(doc);
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
      URL.revokeObjectURL(url);
      void task?.destroy();
    };
  }, [note.id, attempt]);
  useEffect(() => {
    if (!pdf) return;
    let live = true,
      url = '';
    let cancel: (() => void) | undefined;
    setPreview('');
    pdf
      .getPage(page)
      .then(async (p) => {
        if (!live) return;
        const canvas = document.createElement('canvas');
        const { width, height } = p.getViewport({ scale: 1 });
        const viewport = p.getViewport({ scale: Math.min(1800 / width, 3000 / height) });
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const job = p.render({ canvas, viewport });
        cancel = () => job.cancel();
        await job.promise;
        if (!live) return;
        canvas.toBlob((blob) => {
          if (!live) return;
          if (!blob) {
            fail(true);
            return;
          }
          url = URL.createObjectURL(blob);
          setPreview(url);
          p.cleanup();
        });
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
      cancel?.();
      URL.revokeObjectURL(url);
    };
  }, [pdf, page]);
  return (
    <section aria-label="PDF okuyucu" className="mx-3">
      <div className="flex items-center gap-3 text-sm vk-accent">
        <strong className="truncate">{note.pdf?.name}</strong>
        {link && !Capacitor.isNativePlatform() && (
          <a className="ml-auto shrink-0 underline" href={link} download={note.pdf?.name}>
            PDF indir
          </a>
        )}
      </div>
      {error ? (
        <button onClick={() => retry((n) => n + 1)}>PDF açılamadı. Tekrar dene</button>
      ) : pdf ? (
        <>
          <div className="flex items-center justify-between text-sm sticky top-0 z-10 bg-[var(--paper)]">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Geri
            </button>
            <span aria-live="polite">
              Sayfa {page} / {pdf.numPages}
            </span>
            <button disabled={page >= pdf.numPages} onClick={() => setPage(page + 1)}>
              İleri
            </button>
          </div>
          {preview ? (
            <ZoomImage src={preview} alt={'PDF sayfası ' + page} className="w-full" />
          ) : (
            <p>Sayfa hazırlanıyor…</p>
          )}
        </>
      ) : (
        <p role="status">PDF yükleniyor…</p>
      )}
    </section>
  );
}
