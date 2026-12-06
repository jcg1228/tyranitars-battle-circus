// The trainer look: three style choices plus colors from curated palettes. Saved as JSON on the profile.

export type HatStyle = 'cap' | 'beanie' | 'none';
export type HairStyle = 'short' | 'spiky' | 'afro' | 'long' | 'ponytail';
export type Outfit = 'jacket' | 'tee';
export type Swatch = { name: string; hex: string };

export interface TrainerLook {
  hat: HatStyle;
  hairStyle: HairStyle;
  outfit: Outfit;
  hatColor: string;
  hair: string;
  skin: string;
  jacket: string;
  shirt: string;
  pants: string;
  shoes: string;
}

export type StyleKey = 'hairStyle' | 'hat' | 'outfit';
export const STYLES: { [K in StyleKey]: { label: string; options: { id: TrainerLook[K]; label: string }[] } } = {
  hairStyle: {
    label: 'Hair style',
    options: [
      { id: 'short', label: 'Short' },
      { id: 'spiky', label: 'Spiky' },
      { id: 'afro', label: 'Afro' },
      { id: 'long', label: 'Long' },
      { id: 'ponytail', label: 'Ponytail' },
    ],
  },
  hat: {
    label: 'Hat',
    options: [
      { id: 'cap', label: 'Cap' },
      { id: 'beanie', label: 'Beanie' },
      { id: 'none', label: 'No hat' },
    ],
  },
  outfit: {
    label: 'Outfit',
    options: [
      { id: 'jacket', label: 'Jacket + tee' },
      { id: 'tee', label: 'Just a tee' },
    ],
  },
};
export const STYLE_KEYS = Object.keys(STYLES) as StyleKey[];
/** Kept for older code and tests. */
export const HAT_STYLES = STYLES.hat.options;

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

export type ColorKey = Exclude<keyof TrainerLook, StyleKey>;
export const PALETTES: Record<ColorKey, { label: string; swatches: Swatch[] }> = {
  hatColor: { label: 'Hat color', swatches: BRIGHTS },
  hair: {
    label: 'Hair color',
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
  jacket: { label: 'Jacket', swatches: BRIGHTS },
  shirt: { label: 'T-shirt', swatches: BRIGHTS },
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

export const PART_KEYS = Object.keys(PALETTES) as ColorKey[];

export const DEFAULT_LOOK: TrainerLook = {
  hat: 'cap',
  hairStyle: 'short',
  outfit: 'jacket',
  hatColor: '#d32f2f',
  hair: '#4a2e1c',
  skin: '#f4c9a0',
  jacket: '#2b2b33',
  shirt: '#d32f2f',
  pants: '#3b5b8f',
  shoes: '#2b2b33',
};

/** Fills in anything missing or unknown, so old or empty profiles always draw. */
export function normalizeLook(raw: unknown): TrainerLook {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const look = { ...DEFAULT_LOOK } as Record<keyof TrainerLook, string>;
  for (const k of STYLE_KEYS) {
    if ((STYLES[k].options as { id: string }[]).some((o) => o.id === r[k])) look[k] = r[k] as string;
  }
  for (const k of PART_KEYS) {
    const v = r[k];
    if (typeof v === 'string' && PALETTES[k].swatches.some((s) => s.hex === v)) look[k] = v;
  }
  return look as TrainerLook;
}

/** A random look, for the dice button and for new players. */
export function randomLook(rand: () => number = Math.random): TrainerLook {
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
  const look = { ...DEFAULT_LOOK } as Record<keyof TrainerLook, string>;
  for (const k of STYLE_KEYS) look[k] = pick(STYLES[k].options as { id: string }[]).id;
  for (const k of PART_KEYS) look[k] = pick(PALETTES[k].swatches).hex;
  return look as TrainerLook;
}

/** True if the color is light enough to need a dark outline on swatches. */
export function isLight(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 186;
}

/** Mixes a color toward another; used for the sprite's shadows and highlights. */
export function mix(hex: string, toward: string, amount: number): string {
  const a = parseInt(hex.slice(1), 16);
  const b = parseInt(toward.slice(1), 16);
  const ch = (n: number, s: number) => (n >> s) & 255;
  const out = [16, 8, 0].map((s) => Math.round(ch(a, s) + (ch(b, s) - ch(a, s)) * amount));
  return '#' + out.map((v) => v.toString(16).padStart(2, '0')).join('');
}
