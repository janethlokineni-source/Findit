'use client';

/**
 * Client-side privacy & performance image processor:
 * 1. Resizes image to max 800px on longest side
 * 2. Compresses to JPEG (~60-100KB)
 * 3. Drawing onto HTML5 Canvas automatically strips all EXIF metadata (including GPS coordinates!)
 * 4. Computes a 64-bit difference hash (dHash) + 12-bin color histogram for instant matching
 */
export interface ProcessedImage {
  dataUrl: string;
  imageHash: string;
  colorHist: number[];
  originalSizeKb: number;
  compressedSizeKb: number;
}

export async function processImageClient(file: File): Promise<ProcessedImage> {
  const originalSizeKb = Math.round(file.size / 1024);

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };
    image.src = url;
  });

  const MAX_DIM = 800;
  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (width > MAX_DIM || height > MAX_DIM) {
    if (width >= height) {
      height = Math.round((height / width) * MAX_DIM);
      width = MAX_DIM;
    } else {
      width = Math.round((width / height) * MAX_DIM);
      height = MAX_DIM;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  ctx.drawImage(img, 0, 0, width, height);

  // Compress until <= 100KB or quality 0.45
  let quality = 0.8;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  while (dataUrl.length * 0.75 > 100 * 1024 && quality > 0.45) {
    quality -= 0.1;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }

  const compressedSizeKb = Math.round((dataUrl.length * 0.75) / 1024);

  // Compute 9x8 grayscale dHash (64-bit hex)
  const hashCanvas = document.createElement('canvas');
  hashCanvas.width = 9;
  hashCanvas.height = 8;
  const hCtx = hashCanvas.getContext('2d')!;
  hCtx.drawImage(canvas, 0, 0, 9, 8);
  const hData = hCtx.getImageData(0, 0, 9, 8).data;

  let bits = '';
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const idx1 = (y * 9 + x) * 4;
      const idx2 = (y * 9 + (x + 1)) * 4;
      const g1 = 0.299 * hData[idx1] + 0.587 * hData[idx1 + 1] + 0.114 * hData[idx1 + 2];
      const g2 = 0.299 * hData[idx2] + 0.587 * hData[idx2 + 1] + 0.114 * hData[idx2 + 2];
      bits += g1 > g2 ? '1' : '0';
    }
  }

  let imageHash = '';
  for (let i = 0; i < 64; i += 4) {
    imageHash += parseInt(bits.slice(i, i + 4), 2).toString(16);
  }

  // Compute 12-bin color histogram on 32x32 sample
  const histCanvas = document.createElement('canvas');
  histCanvas.width = 32;
  histCanvas.height = 32;
  const cCtx = histCanvas.getContext('2d')!;
  cCtx.drawImage(canvas, 0, 0, 32, 32);
  const cData = cCtx.getImageData(0, 0, 32, 32).data;

  const bins = new Array(12).fill(0);
  const totalPixels = 32 * 32;
  for (let i = 0; i < cData.length; i += 4) {
    const r = cData[i] / 255;
    const g = cData[i + 1] / 255;
    const b = cData[i + 2] / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;

    if (max < 0.2) {
      bins[0]++; // dark/black
    } else if (min > 0.8 && d < 0.15) {
      bins[1]++; // white/light
    } else if (d < 0.12) {
      bins[2]++; // gray/silver
    } else {
      let h = 0;
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
      const binIdx = 3 + Math.min(8, Math.floor(h * 9));
      bins[binIdx]++;
    }
  }

  const colorHist = bins.map((v) => Math.round((v / totalPixels) * 1000) / 1000);

  return {
    dataUrl,
    imageHash,
    colorHist,
    originalSizeKb,
    compressedSizeKb,
  };
}
