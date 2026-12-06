// The trainer look: six parts, each from a curated palette. Saved as JSON on the profile.

export type HatStyle = 'cap' | 'beanie' | 'none';
export type Swatch = { name: string; hex: string };

export interface TrainerLook {
  hat: HatStyle;
  hatColor: string;
  hair: string;
  skin: string;
  shirt: string;
  pants: string;
  shoes: string;
}

export const HAT_STYLES: { id: HatStyle; label: string }[] = [
  { id: 'cap', label: 'Cap' },
  { id: 'beanie', label: 'Beanie' },
  { id: 'none', label: 'No hat' },
];

const BRIGHTS: Swatch[] = [
  { name: 'Red', hex: '#d32f2f' },
  { name: 'Blue', hex: '#2160ad' },
  { name: 'Yellow', hex: '#f2c40c' },
  { name: 'Green', hex: '#3d8b3d' },
  { name: 'Purple', hex: '#7a4bb0' },
  { name: 'Orange', hex: '#e07020' },
  { name: 'Black', hex: '#2b2b33' },
  { name: 'White', hex: '#eeeeee' },
];

export const PALETTES: Record<Exclude<keyof TrainerLook, 'hat'>, { label: string; swatches: Swatch[] }> = {
  hatColor: { label: 'Hat color', swatches: BRIGHTS },
  hair: {
    label: 'Hair',
    swatches: [
      { name: 'Black', hex: '#222228' },
      { name: 'Dark brown', hex: '#4a2e1c' },
      { name: 'Brown', hex: '#7b4a2a' },
      { name: 'Blonde', hex: '#e6c15a' },
      { name: 'Red', hex: '#b2452a' },
      { name: 'Gray', hex: '#9a9aa2' },
      { name: 'Blue', hex: '#3b6fd0' },
      { name: 'Pink', hex: '#e07ab0' },
    ],
  },
  skin: {
    label: 'Skin tone',
    swatches: [
      { name: 'Very light', hex: '#ffe0c4' },
      { name: 'Light', hex: '#f4c9a0' },
      { name: 'Medium light', hex: '#e0a878' },
      { name: 'Medium', hex: '#c68650' },
      { name: 'Medium dark', hex: '#9a5f36' },
      { name: 'Dark', hex: '#6e4126' },
    ],
  },
  shirt: { label: 'Shirt', swatches: BRIGHTS },
  pants: {
    label: 'Pants',
    swatches: [
      { name: 'Denim', hex: '#3b5b8f' },
      { name: 'Navy', hex: '#1f2f55' },
      { name: 'Black', hex: '#2b2b33' },
      { name: 'Gray', hex: '#7a7f8a' },
      { name: 'Khaki', hex: '#b59a6a' },
      { name: 'Brown', hex: '#6b4a2e' },
      { name: 'Green', hex: '#3e5f3a' },
      { name: 'White', hex: '#e6e6e6' },
    ],
  },
  shoes: { label: 'Shoes', swatches: BRIGHTS },
};

export const PART_KEYS = Object.keys(PALETTES) as (keyof typeof PALETTES)[];

export const DEFAULT_LOOK: TrainerLook = {
  hat: 'cap',
  hatColor: '#d32f2f',
  hair: '#4a2e1c',
  skin: '#f4c9a0',
  shirt: '#2160ad',
  pants: '#3b5b8f',
  shoes: '#d32f2f',
};

/** Fills in anything missing or unknown, so old or empty profiles always draw. */
export function normalizeLook(raw: unknown): TrainerLook {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof TrainerLook, unknown>>;
  const look = { ...DEFAULT_LOOK };
  if (HAT_STYLES.some((h) => h.id === r.hat)) look.hat = r.hat as HatStyle;
  for (const k of PART_KEYS) {
    const v = r[k];
    if (typeof v === 'string' && PALETTES[k].swatches.some((s) => s.hex === v)) look[k] = v;
  }
  return look;
}

/** A random look, for the dice button and for new players. */
export function randomLook(rand: () => number = Math.random): TrainerLook {
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
  const look = { ...DEFAULT_LOOK, hat: pick(HAT_STYLES).id };
  for (const k of PART_KEYS) look[k] = pick(PALETTES[k].swatches).hex;
  return look;
}

/** True if the color is light enough to need a dark outline on swatches. */
export function isLight(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 186;
}
