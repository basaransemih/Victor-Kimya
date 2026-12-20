import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
GlobalWorkerOptions.workerSrc = workerUrl;

export function loadPdf(data: Uint8Array) {
  const task = getDocument({ data, stopAtErrors: true, maxImageSize: 24000000, useSystemFonts: true });
  return task;
}

export async function inspectPdf(bytes: Uint8Array) {
  if (new TextDecoder().decode(bytes.subarray(0, 5)) !== '%PDF-')
    throw Error('Geçerli bir PDF dosyası seçin.');
  const task = loadPdf(bytes.slice());
  try {
    const pdf = await task.promise;
    await pdf.getPage(1);
    return pdf.numPages;
  } catch {
    throw Error('PDF açılamadı. Şifresiz ve geçerli bir PDF seçin.');
  } finally {
    await task.destroy();
  }
}
