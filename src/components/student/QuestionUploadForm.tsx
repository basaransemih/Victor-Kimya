import React, { useRef, useState } from 'react';
import { Camera as CameraIcon, ImagePlus, Send, X } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { CHEMISTRY_TOPICS, GRADE_LEVELS } from '@/config/constants';
import { ChemistryTopic } from '@/types/question';
import { createQuestion } from '@/services/questionService';
import { useAuth } from '@/contexts/AuthContext';

interface QuestionUploadFormProps {
  onCreated?: () => void;
}

export const QuestionUploadForm: React.FC<QuestionUploadFormProps> = ({ onCreated }) => {
  const { appUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState<ChemistryTopic>('TYT Kimya');
  const [gradeLevel, setGradeLevel] = useState<string>(appUser?.gradeLevel || '12. Sınıf');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const setSelectedFile = (file: File) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setSelectedFile(file);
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
      const file = new File([blob], `kimya-soru-${Date.now()}.${ext}`, { type: mime });
      setSelectedFile(file);
    } catch (err) {
      console.warn('[Camera] İptal edildi veya hata:', err);
    }
  };

  const clearImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appUser) return;
    setError(null);
    setSuccessMsg(null);

    if (title.trim().length < 3) {
      setError('Lütfen en az 3 karakterlik kısa bir başlık yazın.');
      return;
    }
    if (!imageFile) {
      setError('Lütfen sorunun fotoğrafını çekin veya galeriden seçin.');
      return;
    }

    setSubmitting(true);
    try {
      await createQuestion({
        studentId: appUser.uid,
        studentName: appUser.displayName,
        topic,
        gradeLevel,
        title,
        description,
        imageFile,
      });

      setTitle('');
      setDescription('');
      clearImage();
      setSuccessMsg('Sorunuz soru havuzuna eklendi. Çözüm geldiğinde burada görünecek.');
      onCreated?.();
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Soru yüklenirken bir hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm space-y-4"
    >
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
        <div>
          <h2 className="text-base font-bold text-[#0F2942] dark:text-white">Soru sor</h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">JPEG, PNG veya WebP</p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300"
        >
          {error}
        </div>
      )}
      {successMsg && (
        <div
          role="status"
          className="rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 px-3.5 py-2.5 text-xs font-medium text-teal-800 dark:text-teal-300"
        >
          {successMsg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="question-1"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
          >
            Kimya Alt Dalı
          </label>
          <select
            id="question-1"
            value={topic}
            onChange={(e) => setTopic(e.target.value as ChemistryTopic)}
            className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus-visible:outline focus:border-[#0F2942] dark:focus:border-teal-500"
          >
            {CHEMISTRY_TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="question-2"
            className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
          >
            Sınıf / Seviye
          </label>
          <select
            id="question-2"
            value={gradeLevel}
            onChange={(e) => setGradeLevel(e.target.value)}
            className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0F2942] dark:focus:border-teal-500"
          >
            {GRADE_LEVELS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="question-3"
          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
        >
          Soru Başlığı
        </label>
        <input
          id="question-3"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={150}
          placeholder="Örn: Alkenlere HBr katılması Markovnikov kuralı"
          className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0F2942] dark:focus:border-teal-500"
        />
      </div>

      <div>
        <label
          htmlFor="question-4"
          className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
        >
          Takıldığın Nokta (Opsiyonel)
        </label>
        <textarea
          id="question-4"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={2000}
          placeholder="Hangi adımda zorlandığını yazabilirsin..."
          className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#0F2942] dark:focus:border-teal-500 resize-none"
        />
      </div>

      <div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />

        {previewUrl ? (
          <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
            <img
              src={previewUrl}
              alt="Soru önizleme"
              className="max-h-64 w-full object-contain mx-auto"
            />
            <button
              type="button"
              aria-label="Seçilen fotoğrafı kaldır"
              onClick={clearImage}
              className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-rose-600 hover:text-white shadow-sm transition"
              title="Görseli kaldır"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Capacitor.isNativePlatform() ? (
              <>
                <button
                  type="button"
                  onClick={() => handleNativeCamera(CameraSource.Camera)}
                  className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#0F2942] dark:hover:border-teal-500 bg-slate-50 dark:bg-slate-900 py-4 text-sm font-semibold text-slate-700 dark:text-slate-200 transition"
                >
                  <CameraIcon className="h-4 w-4 text-[#0F2942] dark:text-teal-400" />
                  Kameradan Çek
                </button>
                <button
                  type="button"
                  onClick={() => handleNativeCamera(CameraSource.Photos)}
                  className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-teal-600 bg-slate-50 dark:bg-slate-900 py-4 text-sm font-semibold text-slate-700 dark:text-slate-200 transition"
                >
                  <ImagePlus className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                  Galeriden Seç
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="sm:col-span-2 flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-[#0F2942] dark:hover:border-teal-500 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100/70 dark:hover:bg-slate-800/70 py-6 text-sm font-semibold text-slate-700 dark:text-slate-200 transition"
              >
                <ImagePlus className="h-5 w-5 text-[#0F2942] dark:text-teal-400" />
                <span>Soru Fotoğrafını Seç</span>
                <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                  Net bir soru fotoğrafı yükleyin
                </span>
              </button>
            )}
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="vk-primary w-full flex items-center justify-center gap-2 rounded-xl bg-[#0F2942] dark:bg-teal-600 hover:bg-[#173a5e] dark:hover:bg-teal-500 disabled:opacity-60 text-white font-bold py-3 text-sm transition shadow-sm"
      >
        <Send className="h-4 w-4" />
        {submitting ? 'Optimize Ediliyor ve Gönderiliyor...' : 'Soruyu Havuza Gönder'}
      </button>
    </form>
  );
};
