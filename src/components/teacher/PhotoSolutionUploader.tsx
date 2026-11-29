import React, { useRef, useState } from 'react';
import { Camera as CameraIcon, ImagePlus, RotateCcw, Send, X } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

interface PhotoSolutionUploaderProps {
  questionImageUrl: string;
  questionTitle: string;
  mode?: 'official' | 'community';
  onSubmitSolution: (blob: Blob, note: string) => Promise<void>;
  onCancelAction: () => Promise<void>;
}

export const PhotoSolutionUploader: React.FC<PhotoSolutionUploaderProps> = ({
  questionImageUrl,
  questionTitle,
  mode = 'official',
  onSubmitSolution,
  onCancelAction,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectFile = (file: File) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError(null);
  };

  const handleNativeCamera = async (source: CameraSource) => {
    try {
      const photo = await Camera.getPhoto({
        quality: 80,
        width: 1440,
        height: 1440,
        correctOrientation: true,
        allowEditing: false,
        resultType: CameraResultType.Uri,
        source,
      });

      const targetPath = photo.webPath || photo.dataUrl;
      if (!targetPath) return;
      const res = await fetch(targetPath);
      const blob = await res.blob();
      const mime = blob.type && blob.type.startsWith('image/') ? blob.type : 'image/jpeg';
      const ext = mime === 'image/png' ? 'png' : 'jpg';
      selectFile(new File([blob], `cozum-${Date.now()}.${ext}`, { type: mime }));
    } catch (err) {
      console.warn('[Camera] İptal edildi:', err);
    }
  };

  const clearPhoto = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(null);
    setPreviewUrl(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!imageFile) {
      setError('Lütfen kağıda çözdüğünüz cevabın fotoğrafını çekin veya galeriden seçin.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitSolution(imageFile, note);
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Çözüm fotoğrafı gönderilemedi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Sol: Referans Soru Fotoğrafı */}
        <div className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2 shadow-sm">
          <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
            Soru ({questionTitle})
          </p>
          <div className="rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2">
            <img
              src={questionImageUrl}
              alt={questionTitle}
              className="w-full max-h-80 object-contain rounded-lg"
            />
          </div>
        </div>

        {/* Sağ: Kağıttan Çözüm Fotoğrafı Yükleme */}
        <div className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3 shadow-sm">
          <p className="text-xs font-bold text-teal-700 dark:text-teal-400">
            Kağıttan Çözüm Fotoğrafın
          </p>

          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) selectFile(f);
            }}
            className="hidden"
          />

          {previewUrl ? (
            <div className="relative rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2">
              <img
                src={previewUrl}
                alt="Çözüm fotoğrafı önizleme"
                className="w-full max-h-80 object-contain rounded-lg"
              />
              <button
                type="button"
                onClick={clearPhoto}
                className="absolute top-3 right-3 p-1.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-rose-600 hover:text-white shadow-sm"
                title="Fotoğrafı Kaldır"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 py-6">
              {Capacitor.isNativePlatform() ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleNativeCamera(CameraSource.Camera)}
                    className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#0F2942] dark:hover:border-teal-500 bg-slate-50 dark:bg-slate-900 py-8 text-xs font-bold text-slate-700 dark:text-slate-200"
                  >
                    <CameraIcon className="h-6 w-6 text-[#0F2942] dark:text-teal-400" />
                    Kamerayla Çek
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNativeCamera(CameraSource.Photos)}
                    className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-teal-600 bg-slate-50 dark:bg-slate-900 py-8 text-xs font-bold text-slate-700 dark:text-slate-200"
                  >
                    <ImagePlus className="h-6 w-6 text-teal-600 dark:text-teal-400" />
                    Galeriden Seç
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="sm:col-span-2 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#0F2942] dark:hover:border-teal-500 bg-slate-50 dark:bg-slate-900 py-10 text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  <ImagePlus className="h-6 w-6 text-teal-600 dark:text-teal-400" />
                  <span>Çözüm Fotoğrafını Seç</span>
                  <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                    Kağıda yazdığın çözümün net fotoğrafını yükle
                  </span>
                </button>
              )}
            </div>
          )}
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
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Eklemek istediğin kısa açıklama veya sonuç..."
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
            type="submit"
            disabled={submitting}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0F2942] dark:bg-teal-600 hover:bg-[#173a5e] dark:hover:bg-teal-500 disabled:opacity-60 text-white font-bold text-sm transition shadow-sm"
          >
            <Send className="h-4 w-4" />
            {submitting
              ? 'Fotoğraf Optimize Ediliyor ve Gönderiliyor...'
              : mode === 'official'
              ? 'Resmi Çözümü Gönder'
              : 'Topluluk Çözümümü Paylaş'}
          </button>
        </div>
      </div>
    </form>
  );
};
