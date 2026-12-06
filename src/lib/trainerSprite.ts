// Builds the trainer battle sprite as a grid of colored pixels.
// An original drawing (not traced from any game or artist): a trainer in a battle pose, one arm
// pointing up, a Poké Ball in the other hand. Every part is painted with a letter; the letter is
// turned into the player's chosen color, its shadow or its highlight. A dark outline is added
// around the whole figure afterwards, the way handheld-era battle sprites look.

import { mix, type TrainerLook } from './trainer';

export const SPRITE_W = 41;
export const SPRITE_H = 63;
export const PLATFORM_H = 68;

type Grid = (string | null)[][];
type Run = [y: number, x: number, s: string];

const OUTLINE = '#18141f';
const SHADOW_TINT = '#1a1030';

// Letters: S skin, T tee, J jacket panel, U upper sleeve, A forearm sleeve, Y cuff, L jacket trim,
// P pants, O shoes, W white, K near-black, M mouth, B ball red, H hair, C hat, X inner outline.
// Lowercase = shadow of that letter. Digits = highlights: 1 hair, 2 hat, 3 jacket, 4 shoes.
const BODY: Run[] = [
  // raised arm: pointing finger, fist, cuff, sleeve
  [1, 9, 'SS'], [2, 9, 'SS'], [3, 9, 'Ss'], [4, 9, 'Ss'],
  [5, 5, 'SSSSSs'], [6, 5, 'ssssSs'], [7, 4, 'SSSSSSs'], [8, 4, 'sSSSSSs'], [9, 6, 'sssss'],
  [10, 5, 'YYYYYY'], [11, 5, 'YYYYYY'],
  [12, 5, 'AAAAa'], [13, 5, 'AAAAa'], [14, 5, 'A3AAa'], [15, 5, 'A3AAa'], [16, 5, 'AAAAa'], [17, 5, 'AAAAa'],
  [18, 5, 'UUUUu'], [19, 5, 'UUUUu'], [20, 6, 'UUUUu'], [21, 6, 'UUUUu'],
  [22, 7, 'UUUUu'], [23, 7, 'UUUUUu'], [24, 8, 'UUUUUu'],

  // head
  [10, 15, 'SSSSSSSSSS'],
  [11, 14, 'SSSSSSSSSSSS'],
  [12, 14, 'SSSSSSSSSSss'], [13, 14, 'SSSSSSSSSSss'], [14, 14, 'SSSSSSSSSSss'],
  [15, 14, 'SSKKSSSKKSss'],
  [16, 13, 'SSSWKSSSWKSsss'],
  [17, 13, 'SSSWKSSSWKSsss'],
  [18, 13, 'sSSSSSSSSSSsss'],
  [19, 14, 'SSSSSsSSSSss'],
  [20, 14, 'SSSSSSSSSSss'],
  [21, 14, 'SSSSMMMSSSss'],
  [22, 15, 'SSSSSSSSss'],
  [23, 16, 'SSSSSSss'],
  [24, 17, 'ssssss'],

  // torso: open jacket over a tee, right arm hanging with the ball
  [25, 8, 'UUUUJJJL'], [25, 16, 'TTTTTTtt'], [25, 24, 'Ljjjjuuu'],
  [26, 9, 'UUUJJJL'], [26, 16, 'TTTTTTtt'], [26, 24, 'Ljjjjuuuu'],
  [27, 10, 'UUJJJL'], [27, 16, 'TTTTTTtt'], [27, 24, 'LjjjjUuuuu'],
  ...rows(28, 35, (y) => [[y, 11, 'J3JJL'], [y, 16, 'TTTTTTtt'], [y, 24, 'LjjjjXUuuu']] as Run[]),
  ...rows(36, 39, (y) => [[y, 11, 'J3JJL'], [y, 16, 'TTTTTTtt'], [y, 24, 'LjjjjXAaaa']] as Run[]),
  [40, 11, 'J3JJL'], [40, 16, 'TTTTTTtt'], [40, 24, 'LjjjjXYYYY'],
  [41, 11, 'JJJJL'], [41, 16, 'TTTTTTtt'], [41, 24, 'Ljjjj'],
  [42, 11, 'JJJJL'], [42, 16, 'TTTTTTtt'], [42, 24, 'Ljjjj'],
  [43, 11, 'jjjjL'], [43, 16, 'tttttttt'], [43, 24, 'Ljjjj'],

  // Poké Ball, then the fingers wrapped around it
  [39, 34, 'BBBBB'], [40, 33, 'BWBBBBB'], [41, 33, 'BBBBBBb'], [42, 33, 'KKKWKKK'],
  [43, 33, 'WWWWWww'], [44, 33, 'WWWWWww'], [45, 34, 'wwwww'],
  [41, 30, 'SSS'], [42, 30, 'SSSS'], [43, 30, 'sSSS'], [44, 31, 'sss'],

  // pants
  [44, 12, 'PPPPPPPPPPPPPpppp'], [45, 12, 'PPPPPPPPPPPPPpppp'],
  [46, 12, 'PPPPPPPppPPPPpppp'], [47, 12, 'PPPPPPPppPPPPpppp'],
  ...rows(48, 51, (y) => [[y, 11, 'PPPPPPpp'], [y, 21, 'PPPPPppp']] as Run[]),
  [52, 10, 'PPpPPPpp'], [52, 22, 'PPpPPppp'],
  ...rows(53, 55, (y) => [[y, 10, 'PPPPPPpp'], [y, 22, 'PPPPPppp']] as Run[]),
  ...rows(56, 58, (y) => [[y, 9, 'PPPPPPpp'], [y, 23, 'PPPPPppp']] as Run[]),

  // shoes
  [59, 9, 'O4OOOOOo'], [59, 23, 'O4OOOOOo'],
  [60, 7, 'OOOOOOOOoo'], [60, 23, 'OOOOOOOOoo'],
  [61, 7, 'wwwwwwwwww'], [61, 23, 'wwwwwwwwww'],
];

const SHORT: Run[] = [
  [8, 15, 'HHHHHHHHHH'],
  [9, 14, 'H1HHHHHHHHHh'],
  [10, 13, 'HH11HHHHHHHHhh'],
  [11, 13, 'HHHHHHHHHHHHhh'],
  [12, 13, 'HHHHH'], [12, 19, 'HHHHHHhh'],
  [13, 13, 'HHH'], [13, 17, 'H'], [13, 22, 'HHhhh'],
  [14, 13, 'HH'], [14, 24, 'hhh'],
  [15, 13, 'H'], [15, 25, 'hh'],
];

const HAIR: Record<TrainerLook['hairStyle'], () => Run[]> = {
  short: () => SHORT,
  spiky: () => [
    [3, 19, 'H'],
    [4, 14, 'H'], [4, 19, 'HH'], [4, 24, 'H'],
    [5, 14, 'HH'], [5, 18, 'H1H'], [5, 23, 'Hh'],
    [6, 14, 'H1HHHHHHHHh'],
    [7, 12, 'HH1HHHHHHHHHhh'],
    [9, 12, 'H'], [10, 12, 'H'],
    ...SHORT,
  ],
  afro: () => {
    const out: Run[] = [];
    const cx = 19.5, cy = 10, rx = 10, ry = 9;
    for (let y = 1; y <= 19; y++) {
      for (let x = 9; x <= 30; x++) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (d > 1) continue;
        if (y >= 13 && x >= 14 && x <= 25) continue; // leave the face showing
        const curl = (x * 3 + y * 5) % 7 === 0;
        const c = x > cx + 1 && d > 0.45 ? (curl ? 'H' : 'h') : curl ? '1' : 'H';
        out.push([y, x, c]);
      }
    }
    return out;
  },
  long: () => [
    ...SHORT,
    [11, 12, 'H'],
    ...rows(12, 26, (y) => [[y, 12, 'HH'], [y, 26, 'Hh']] as Run[]),
    [27, 12, 'H'], [27, 27, 'h'],
  ],
  ponytail: () => [
    ...SHORT,
    [11, 27, 'HH'],
    [12, 26, 'HKKh'],
    ...rows(13, 18, (y) => [[y, 27, 'HHh']] as Run[]),
    [19, 27, 'Hh'], [20, 27, 'Hh'], [21, 27, 'Hh'], [22, 27, 'h'],
  ],
};

type Hat = { runs: Run[]; bottom: number; minX: number; maxX: number };
const HATS: Record<Exclude<TrainerLook['hat'], 'none'>, Hat> = {
  cap: {
    bottom: 12, minX: 11, maxX: 26,
    runs: [
      [5, 15, 'CCCCCCCCCc'],
      [6, 14, '2CCCCCCWCCcc'],
      [7, 13, 'C2CCCCCWCCCCcc'],
      [8, 13, 'CCCCCCWWWCCCcc'],
      [9, 13, 'CCCCCCCWCCCCcc'],
      [10, 13, 'CCCCCCWCCCCCcc'],
      [11, 11, 'CCCCCCCCCCCCCCcc'],
      [12, 11, 'ccccccc'],
    ],
  },
  beanie: {
    bottom: 11, minX: 12, maxX: 27,
    runs: [
      [2, 18, 'WWWW'], [3, 18, 'WWww'],
      [4, 16, 'CCCCCCCC'],
      [5, 14, 'C2CCCCCCCCcc'],
      [6, 13, 'C22CCCCCCCCCcc'],
      [7, 13, 'CCCCCCCCCCCCcc'], [8, 13, 'CCCCCCCCCCCCcc'], [9, 13, 'CCCCCCCCCCCCcc'],
      [10, 12, '2c2c2c2c2c2c2c2c'], [11, 12, '2c2c2c2c2c2c2c2c'],
    ],
  },
};

function rows(from: number, to: number, f: (y: number) => Run[]): Run[] {
  const out: Run[] = [];
  for (let y = from; y <= to; y++) out.push(...f(y));
  return out;
}

function paint(grid: (string | null)[][], runs: Run[]) {
  for (const [y, x, s] of runs) {
    for (let i = 0; i < s.length; i++) if (s[i] !== '.') grid[y][x + i] = s[i];
  }
}

function emptyGrid(w: number, h: number): Grid {
  return Array.from({ length: h }, () => Array<string | null>(w).fill(null));
}

/** Letters → colors for this look. */
function colorsFor(look: TrainerLook): (ch: string) => string {
  const trim = '#e8e8ee';
  const jacketOn = look.outfit === 'jacket';
  const base: Record<string, string> = {
    S: look.skin,
    T: look.shirt,
    J: jacketOn ? look.jacket : look.shirt,
    U: jacketOn ? look.jacket : look.shirt,
    A: jacketOn ? look.jacket : look.skin,
    Y: jacketOn ? trim : look.skin,
    L: jacketOn ? trim : look.shirt,
    P: look.pants,
    O: look.shoes,
    W: '#f8f8f8',
    K: '#1b1b22',
    M: '#7a2e2e',
    B: '#e03434',
    H: look.hair,
    C: look.hatColor,
    X: OUTLINE,
  };
  const highlight: Record<string, string> = { '1': 'H', '2': 'C', '3': 'J', '4': 'O' };
  const cache = new Map<string, string>();
  return (ch) => {
    let c = cache.get(ch);
    if (c) return c;
    if (ch in highlight) {
      const b = base[highlight[ch]];
      // On a tee, the jacket sheen would show on the shirt; skip it.
      c = ch === '3' && !jacketOn ? b : mix(b, '#ffffff', 0.32);
    } else if (ch === ch.toLowerCase()) {
      const b = base[ch.toUpperCase()];
      c = mix(b, SHADOW_TINT, ch === 'w' ? 0.18 : 0.3);
    } else c = base[ch];
    cache.set(ch, c);
    return c;
  };
}

/** The finished sprite as rows of colors (null = see-through). */
export function buildSprite(look: TrainerLook, platform = false): (string | null)[][] {
  const g = emptyGrid(SPRITE_W, SPRITE_H);
  paint(g, BODY);

  // Hair, with anything a hat would hide taken away.
  const hat = look.hat === 'none' ? null : HATS[look.hat];
  const hair = HAIR[look.hairStyle]().filter(([y, x, s]) => {
    if (!hat) return true;
    if (y < hat.bottom - 3) return false;
    const end = x + s.length - 1;
    return !(y < hat.bottom && end >= hat.minX && x <= hat.maxX);
  });
  paint(g, hair);
  if (hat) paint(g, hat.runs);

  const color = colorsFor(look);
  const H = platform ? PLATFORM_H : SPRITE_H;
  const out: (string | null)[][] = Array.from({ length: H }, () => Array<string | null>(SPRITE_W).fill(null));
  if (platform) drawPlatform(out);

  // Colors, then a 1px outline everywhere the figure meets empty space.
  for (let y = 0; y < SPRITE_H; y++) {
    for (let x = 0; x < SPRITE_W; x++) {
      const ch = g[y][x];
      if (ch) out[y][x] = color(ch);
      else if ([[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dy, dx]) => g[y + dy]?.[x + dx])) out[y][x] = OUTLINE;
    }
  }
  return out;
}

/** The round patch of grass the trainer stands on. */
function drawPlatform(out: (string | null)[][]) {
  const cx = 20, cy = 61, rx = 19, ry = 5.5;
  const inside = (x: number, y: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
  for (let y = 0; y < out.length; y++) {
    for (let x = 0; x < SPRITE_W; x++) {
      if (inside(x, y)) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        const tuft = (x * 7 + y * 3) % 9 === 0;
        out[y][x] = d > 0.7 ? (y < cy ? '#f0dd7e' : '#cdb456') : tuft ? '#b6e88f' : y < cy - 1 ? '#8fd16f' : '#74bd5a';
      } else if ([[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dy, dx]) => inside(x + dx, y + dy))) {
        out[y][x] = '#3d6b2f';
      }
    }
  }
}

/** Merges each row into same-color runs, so the SVG has few rectangles. */
export function toRects(px: (string | null)[][]): { x: number; y: number; w: number; fill: string }[] {
  const rects: { x: number; y: number; w: number; fill: string }[] = [];
  px.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const fill = row[x];
      let w = 1;
      while (fill && row[x + w] === fill) w++;
      if (fill) rects.push({ x, y, w, fill });
      x += w;
    }
  });
  return rects;
}
