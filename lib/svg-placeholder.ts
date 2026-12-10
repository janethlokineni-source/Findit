const COLOR_HEX: Record<string, string> = {
  blue: '#2563eb',
  navy: '#1e3a8a',
  black: '#1f2937',
  white: '#f8fafc',
  silver: '#94a3b8',
  red: '#dc2626',
  green: '#16a34a',
  yellow: '#eab308',
  pink: '#ec4899',
  purple: '#9333ea',
  brown: '#92400e',
  gray: '#64748b',
  orange: '#ea580c',
  gold: '#d97706',
};

const COLOR_HIST_INDEX: Record<string, number> = {
  black: 0,
  white: 1,
  gray: 2,
  silver: 2,
  red: 3,
  orange: 4,
  yellow: 5,
  gold: 5,
  green: 6,
  blue: 8,
  navy: 8,
  purple: 9,
  pink: 10,
  brown: 4,
};

const CATEGORY_PATHS: Record<string, string> = {
  bottle: 'M34 18h12v6l4 6v36a4 4 0 0 1-4 4H34a4 4 0 0 1-4-4V30l4-6v-6z',
  phone: 'M26 14h28a4 4 0 0 1 4 4v44a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4V18a4 4 0 0 1 4-4zm14 46a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  wallet: 'M18 24h44a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V28a4 4 0 0 1 4-4zm32 14h16v8H50a4 4 0 0 1 0-8z',
  keys: 'M28 24a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm10 10h26v6H56v6h-6v-6H38v-6z',
  bag: 'M22 28h36l4 34H18l4-34zm8-6a10 10 0 0 1 20 0v6H30v-6z',
  'ID card': 'M16 22h48a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V26a4 4 0 0 1 4-4zm12 10a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm14 2h18v4H42v-4zm0 8h14v4H42v-4z',
  earphones: 'M22 24h36a8 8 0 0 1 8 8v18a8 8 0 0 1-8 8H22a8 8 0 0 1-8-8V32a8 8 0 0 1 8-8zm6 12v10m24-10v10',
  laptop: 'M18 20h44a3 3 0 0 1 3 3v28H15V23a3 3 0 0 1 3-3zm-8 34h60l-4 6H14l-4-6z',
  book: 'M20 18h36a4 4 0 0 1 4 4v38a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4V22a4 4 0 0 1 4-4zm6 8h24v4H26v-4zm0 10h20v4H26v-4z',
  other: 'M40 16l22 12v24L40 64 18 52V28l22-12z',
};

export function generateSvgThumbnail(category: string, colorName: string): {
  dataUrl: string;
  imageHash: string;
  colorHist: number[];
} {
  const fill = COLOR_HEX[colorName.toLowerCase()] || '#f59e0b';
  const path = CATEGORY_PATHS[category] || CATEGORY_PATHS.other;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="160" height="160"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f172a"/><stop offset="100%" stop-color="#1e293b"/></linearGradient></defs><rect width="80" height="80" rx="14" fill="url(#g)"/><circle cx="40" cy="40" r="28" fill="${fill}" fill-opacity="0.18"/><path d="${path}" fill="${fill}" stroke="#f8fafc" stroke-opacity="0.35" stroke-width="2" stroke-linejoin="round"/></svg>`;

  const dataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

  // Deterministic 64-bit hash per category+color
  const catIdx = Object.keys(CATEGORY_PATHS).indexOf(category);
  const colIdx = COLOR_HIST_INDEX[colorName.toLowerCase()] ?? 2;
  const baseHex = ((catIdx + 1) * 0x1357 + (colIdx + 1) * 0x2468)
    .toString(16)
    .padStart(4, '0')
    .repeat(4)
    .slice(0, 16);

  const hist = new Array(12).fill(0.02);
  hist[0] = 0.25; // dark background
  hist[colIdx] = 0.55;

  return { dataUrl, imageHash: baseHex, colorHist: hist };
}
