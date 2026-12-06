// The trainer look: a Showdown trainer sprite (and which outfit), which way they face, the scene behind
// them, the color of their name plate and a title the player writes. Saved as JSON on the profile.

import { TRAINERS, type TrainerGroup } from '../content/trainers';

export type Swatch = { name: string; hex: string };
export type SceneId = 'meadow' | 'summit' | 'beach' | 'snow' | 'cave' | 'sunset';

export interface TrainerLook {
  /** Sprite file name, e.g. 'hilbert' or 'red-gen3'. */
  sprite: string;
  flip: boolean;
  scene: SceneId;
  plate: string;
  title: string;
}

export const TITLE_MAX = 24;
export const SPRITE_BASE = 'https://play.pokemonshowdown.com/sprites/trainers/';
export const spriteUrl = (file: string) => `${SPRITE_BASE}${file}.png`;

export const SCENES: { id: SceneId; label: string; sky: string; ground: string; patch: [string, string, string] }[] = [
  { id: 'meadow', label: 'Meadow', sky: 'linear-gradient(180deg, #8fdcef 0%, #c9f1f4 35%, #e4fbf3 58%)', ground: '#a6e08f', patch: ['#8fd16f', '#f0dd7e', '#3d6b2f'] },
  { id: 'summit', label: 'Summit storm', sky: 'linear-gradient(180deg, #140f38 0%, #4a2a7a 45%, #ff9a4d 62%)', ground: '#7a6a8c', patch: ['#9b8aa8', '#c9bcd4', '#3a2f48'] },
  { id: 'beach', label: 'Beach', sky: 'linear-gradient(180deg, #5ec8f2 0%, #a8e6fa 40%, #4aa8d8 58%)', ground: '#f2dca0', patch: ['#f6e6b4', '#fff5d6', '#b8964e'] },
  { id: 'snow', label: 'Snowfield', sky: 'linear-gradient(180deg, #b9c9e8 0%, #e2ebf8 58%)', ground: '#f4f8ff', patch: ['#ffffff', '#cfe0f5', '#7d93b5'] },
  { id: 'cave', label: 'Cave', sky: 'linear-gradient(180deg, #2b2233 0%, #4a3c52 58%)', ground: '#6b5a48', patch: ['#8a7660', '#a89278', '#3a2f24'] },
  { id: 'sunset', label: 'Sunset', sky: 'linear-gradient(180deg, #ff7a59 0%, #ffb36b 35%, #ffe08a 58%)', ground: '#c8a46a', patch: ['#d8b67a', '#f0d79c', '#7a5a2e'] },
];

export const PLATE_COLORS: Swatch[] = [
  { name: 'Red', hex: '#d32f2f' },
  { name: 'Blue', hex: '#2160ad' },
  { name: 'Yellow', hex: '#f2c40c' },
  { name: 'Green', hex: '#3d8b3d' },
  { name: 'Purple', hex: '#7a4bb0' },
  { name: 'Orange', hex: '#e07020' },
  { name: 'Black', hex: '#2b2b33' },
  { name: 'White', hex: '#eeeeee' },
];

export const DEFAULT_LOOK: TrainerLook = { sprite: 'red', flip: false, scene: 'meadow', plate: '#d32f2f', title: '' };

const BY_SPRITE = new Map<string, TrainerGroup>();
for (const g of TRAINERS) for (const [file] of g.outfits) BY_SPRITE.set(file, g);

/** The trainer a sprite file belongs to (so the editor can show that trainer's other outfits). */
export const groupOf = (sprite: string): TrainerGroup | undefined => BY_SPRITE.get(sprite);

/** Keeps only printable characters, squashes spaces and caps the length. */
export function cleanTitle(raw: string): string {
  return raw.replace(/\s+/g, ' ').replace(/[\u0000-\u001f\u007f]/g, '').trimStart().slice(0, TITLE_MAX);
}

/** Fills in anything missing or unknown, so old (pre-Showdown) or empty profiles always draw. */
export function normalizeLook(raw: unknown): TrainerLook {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const look = { ...DEFAULT_LOOK };
  if (typeof r.sprite === 'string' && BY_SPRITE.has(r.sprite)) look.sprite = r.sprite;
  if (typeof r.flip === 'boolean') look.flip = r.flip;
  if (SCENES.some((s) => s.id === r.scene)) look.scene = r.scene as SceneId;
  if (typeof r.plate === 'string' && PLATE_COLORS.some((s) => s.hex === r.plate)) look.plate = r.plate;
  if (typeof r.title === 'string') look.title = cleanTitle(r.title).trim();
  return look;
}

/** A random trainer, outfit, scene and plate color, for the dice button. Keeps the title. */
export function randomLook(rand: () => number = Math.random, keep: Partial<TrainerLook> = {}): TrainerLook {
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
  const group = pick(TRAINERS);
  return {
    sprite: pick(group.outfits)[0],
    flip: rand() < 0.5,
    scene: pick(SCENES).id,
    plate: pick(PLATE_COLORS).hex,
    title: keep.title ?? '',
  };
}

/** True if the color is light enough to need dark text or a dark outline. */
export function isLight(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 186;
}
