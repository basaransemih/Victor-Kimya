import { ALLOWED_IMAGE_MIME_TYPES } from '@/config/constants';

export const MAX_FIRESTORE_DATA_URL_CHARS = 460_000;

export function validateImageFile(file: File | Blob, mimeType?: string): void {
  const type = mimeType || file.type;
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
    throw new Error('Yalnızca JPEG, PNG veya WEBP formatında görseller yüklenebilir.');
  }
  if (file.size === 0) {
    throw new Error('Boş dosya yüklenemez.');
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Görsel okunamadı.'));
      }
    };
    reader.onerror = () => reject(new Error('Görsel dönüştürme hatası.'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Görseli Firestore 1 MB belge sınırına güvenle sığacak şekilde
 * (maksimum ~460.000 karakter Base64) sıkıştırıp Data URL döndürür.
 */
export async function compressBlobToDataUrl(
  source: Blob,
  maxWidth = 1280,
  maxChars = MAX_FIRESTORE_DATA_URL_CHARS
): Promise<string> {
  validateImageFile(source);

  const bitmap = await createImageBitmap(source);
  let width = bitmap.width > maxWidth ? maxWidth : bitmap.width;
  let height = Math.round(bitmap.height * (width / bitmap.width));

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    throw new Error('Görsel sıkıştırma bağlamı oluşturulamadı.');
  }

  for (let pass = 0; pass < 3; pass++) {
    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);

    let quality = 0.84;
    while (quality >= 0.42) {
      const encoded = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', quality)
      );
      if (encoded) {
        const dataUrl = await blobToDataUrl(encoded);
        if (dataUrl.length <= maxChars) {
          bitmap.close();
          return dataUrl;
        }
      }
      quality -= 0.1;
    }

    // Boyut hala büyükse çözünürlüğü %25 düşür
    width = Math.round(width * 0.75);
    height = Math.round(height * 0.75);
  }

  bitmap.close();
  throw new Error('Görsel Firestore ücretsiz depolama sınırına sıkıştırılamadı. Lütfen daha küçük bir görsel seçin.');
}
