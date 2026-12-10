/**
 * Lightweight image similarity using:
 * 1. 64-bit Perceptual Hash (dHash) Hamming similarity
 * 2. 12-bin RGB/Hue Color Histogram intersection
 *
 * Client-side canvas computes both when compressing uploaded photos.
 * For seeded SVG data URLs or items without photos, a deterministic fallback
 * derives a color histogram from the SVG fill colors or item color tags.
 */

export function hammingSimilarity(hashA: string, hashB: string): number {
  if (!hashA || !hashB || hashA.length !== hashB.length) return 0;
  let diffBits = 0;
  const totalBits = hashA.length * 4;

  for (let i = 0; i < hashA.length; i++) {
    const a = parseInt(hashA[i], 16);
    const b = parseInt(hashB[i], 16);
    if (Number.isNaN(a) || Number.isNaN(b)) return 0;
    let xor = a ^ b;
    while (xor > 0) {
      diffBits += xor & 1;
      xor >>= 1;
    }
  }

  return Math.max(0, 1 - diffBits / totalBits);
}

export function histogramSimilarity(histA: number[], histB: number[]): number {
  if (!histA.length || !histB.length || histA.length !== histB.length) return 0;
  let intersection = 0;
  let sumA = 0;
  let sumB = 0;
  for (let i = 0; i < histA.length; i++) {
    const a = Math.max(0, histA[i] || 0);
    const b = Math.max(0, histB[i] || 0);
    intersection += Math.min(a, b);
    sumA += a;
    sumB += b;
  }
  const denom = Math.max(sumA, sumB);
  if (denom === 0) return 0;
  return Math.max(0, Math.min(1, intersection / denom));
}

export function computeImageSimilarity(params: {
  hashA?: string;
  hashB?: string;
  histA?: number[];
  histB?: number[];
}): number | null {
  const hasHash = Boolean(params.hashA && params.hashB);
  const hasHist = Boolean(params.histA?.length && params.histB?.length);

  if (!hasHash && !hasHist) return null;

  const hashScore = hasHash ? hammingSimilarity(params.hashA!, params.hashB!) : 0;
  const histScore = hasHist ? histogramSimilarity(params.histA!, params.histB!) : 0;

  if (hasHash && hasHist) {
    return 0.45 * hashScore + 0.55 * histScore;
  }
  return hasHist ? histScore : hashScore;
}
