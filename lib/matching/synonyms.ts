export const ITEM_SYNONYM_GROUPS: string[][] = [
  ['bottle', 'flask', 'tumbler', 'hydroflask', 'thermos', 'sipper', 'waterbottle'],
  ['earphones', 'earbuds', 'airpods', 'headphones', 'pods', 'headset', 'buds'],
  ['phone', 'smartphone', 'mobile', 'iphone', 'android', 'cellphone', 'handset'],
  ['wallet', 'purse', 'cardholder', 'billfold', 'pouch'],
  ['keys', 'key', 'keychain', 'keyring', 'fob'],
  ['bag', 'backpack', 'rucksack', 'tote', 'satchel', 'duffel', 'sling'],
  ['id', 'card', 'badge', 'pass', 'studentid', 'campusid'],
  ['laptop', 'macbook', 'notebook', 'chromebook', 'ultrabook', 'computer'],
  ['book', 'textbook', 'novel', 'journal', 'binder', 'diary'],
  ['glasses', 'spectacles', 'sunglasses', 'eyewear', 'shades'],
  ['charger', 'adapter', 'cable', 'powerbank', 'usbc'],
  ['watch', 'smartwatch', 'applewatch', 'fitbit', 'timepiece'],
];

export const COLOR_SYNONYM_MAP: Record<string, string> = {
  navy: 'blue',
  cobalt: 'blue',
  azure: 'blue',
  teal: 'blue',
  cyan: 'blue',
  sky: 'blue',
  indigo: 'blue',
  royal: 'blue',
  crimson: 'red',
  maroon: 'red',
  scarlet: 'red',
  burgundy: 'red',
  ruby: 'red',
  charcoal: 'black',
  obsidian: 'black',
  matte: 'black',
  jet: 'black',
  ivory: 'white',
  cream: 'white',
  pearl: 'white',
  grey: 'gray',
  slate: 'gray',
  metallic: 'silver',
  chrome: 'silver',
  steel: 'silver',
  emerald: 'green',
  olive: 'green',
  mint: 'green',
  sage: 'green',
  lime: 'green',
  violet: 'purple',
  lavender: 'purple',
  lilac: 'purple',
  magenta: 'pink',
  rose: 'pink',
  coral: 'pink',
  tan: 'brown',
  beige: 'brown',
  khaki: 'brown',
  leather: 'brown',
  amber: 'orange',
  gold: 'yellow',
  golden: 'yellow',
};

const CANONICAL_ITEM_MAP: Record<string, string> = {};
for (const group of ITEM_SYNONYM_GROUPS) {
  const canonical = group[0];
  for (const term of group) {
    CANONICAL_ITEM_MAP[term] = canonical;
  }
}

export function normalizeColor(color: string): string {
  const c = color.trim().toLowerCase();
  return COLOR_SYNONYM_MAP[c] || c;
}

export function canonicalizeToken(token: string): string {
  const t = token.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!t) return '';
  if (CANONICAL_ITEM_MAP[t]) return CANONICAL_ITEM_MAP[t];
  if (COLOR_SYNONYM_MAP[t]) return COLOR_SYNONYM_MAP[t];
  // Simple plural stripping
  if (t.length > 4 && t.endsWith('s')) {
    const singular = t.slice(0, -1);
    if (CANONICAL_ITEM_MAP[singular]) return CANONICAL_ITEM_MAP[singular];
    return singular;
  }
  return t;
}
