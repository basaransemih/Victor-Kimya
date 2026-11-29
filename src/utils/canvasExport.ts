import { getStroke } from 'perfect-freehand';

export type DrawingTool = 'pen' | 'highlighter' | 'eraser';

export interface StrokePoint {
  x: number; // 0..1 normalize koordinat (farklı ekran boyutları için bağımsız)
  y: number;
  pressure: number;
}

export interface StrokeItem {
  tool: DrawingTool;
  color: string;
  size: number;
  points: StrokePoint[];
}

export function getSvgPathFromStroke(stroke: number[][]): string {
  if (!stroke.length) return '';

  const d = stroke.reduce(
    (acc, [x0, y0], i, arr) => {
      const [x1, y1] = arr[(i + 1) % arr.length];
      acc.push(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
      return acc;
    },
    ['M', ...stroke[0], 'Q']
  );

  d.push('Z');
  return d.join(' ');
}

export function renderStrokesToContext(
  ctx: CanvasRenderingContext2D,
  strokes: StrokeItem[],
  width: number,
  height: number
): void {
  ctx.clearRect(0, 0, width, height);

  for (const stroke of strokes) {
    if (stroke.points.length === 0) continue;

    const scaledPoints = stroke.points.map((p) => [
      p.x * width,
      p.y * height,
      p.pressure,
    ]);

    const scaleFactor = width / 900;
    const strokeSize =
      stroke.tool === 'highlighter'
        ? stroke.size * 3.2 * scaleFactor
        : stroke.tool === 'eraser'
        ? stroke.size * 2.8 * scaleFactor
        : stroke.size * scaleFactor;

    const outlinePoints = getStroke(scaledPoints, {
      size: Math.max(2, strokeSize),
      thinning: stroke.tool === 'pen' ? 0.45 : 0,
      smoothing: 0.55,
      streamline: 0.5,
      simulatePressure: true,
    });

    const pathData = getSvgPathFromStroke(outlinePoints);
    if (!pathData) continue;

    const path = new Path2D(pathData);
    ctx.save();

    if (stroke.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = '#000000';
      ctx.globalAlpha = 1;
    } else if (stroke.tool === 'highlighter') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = stroke.color;
      ctx.globalAlpha = 0.35;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = stroke.color;
      ctx.globalAlpha = 1;
    }

    ctx.fill(path);
    ctx.restore();
  }
}

/**
 * Alt katmandaki öğrenci sorusu ile üst katmandaki öğretmen çizimlerini
 * tek bir PNG/JPEG görseli olarak birleştirir.
 */
export async function exportCompositeSolution(
  questionImageUrl: string,
  strokes: StrokeItem[],
  extraWhiteSpaceRatio = 0.35
): Promise<Blob> {
  const img = await loadCorsImage(questionImageUrl);
  const maxWidth = 1600;
  const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;

  const imgW = Math.round(img.naturalWidth * scale);
  const imgH = Math.round(img.naturalHeight * scale);
  const extraH = Math.round(imgH * extraWhiteSpaceRatio);
  const totalH = imgH + extraH;

  const finalCanvas = document.createElement('canvas');
  finalCanvas.width = imgW;
  finalCanvas.height = totalH;
  const finalCtx = finalCanvas.getContext('2d');
  if (!finalCtx) throw new Error('Çözüm tuvali oluşturulamadı.');

  // 1. Beyaz zemin ve alt katman soru görseli
  finalCtx.fillStyle = '#ffffff';
  finalCtx.fillRect(0, 0, imgW, totalH);
  finalCtx.drawImage(img, 0, 0, imgW, imgH);

  // Ekstra çözüm alanı ayırıcı çizgisi
  if (extraH > 0) {
    finalCtx.strokeStyle = '#e2e8f0';
    finalCtx.lineWidth = 2;
    finalCtx.beginPath();
    finalCtx.moveTo(0, imgH);
    finalCtx.lineTo(imgW, imgH);
    finalCtx.stroke();
  }

  // 2. Çizim katmanını ayrı bir şeffaf tuvalde oluştur (silginin soruyu silmemesi için)
  const drawCanvas = document.createElement('canvas');
  drawCanvas.width = imgW;
  drawCanvas.height = totalH;
  const drawCtx = drawCanvas.getContext('2d');
  if (!drawCtx) throw new Error('Çizim katmanı oluşturulamadı.');

  renderStrokesToContext(drawCtx, strokes, imgW, totalH);

  // 3. İki katmanı birleştir
  finalCtx.drawImage(drawCanvas, 0, 0);

  const pngBlob = await new Promise<Blob | null>((resolve) =>
    finalCanvas.toBlob(resolve, 'image/png')
  );
  if (pngBlob && pngBlob.size <= 4.8 * 1024 * 1024) {
    return pngBlob;
  }

  // Büyük görsellerde JPEG fallback
  const jpegBlob = await new Promise<Blob | null>((resolve) =>
    finalCanvas.toBlob(resolve, 'image/jpeg', 0.9)
  );
  if (!jpegBlob) throw new Error('Çözüm görseli dışa aktarılamadı.');
  return jpegBlob;
}

function loadCorsImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!url.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(
        new Error(
          'Soru görseli tuvale yüklenemedi. Lütfen tekrar deneyin.'
        )
      );
    img.src = url;
  });
}
