import { HOST_LINES, type HostMoment } from '../content/hostLines';

export type HostVars = Record<string, string | number>;

/** Fills {placeholders}. Unknown placeholders are left as they are. */
export function fillLine(line: string, vars: HostVars = {}): string {
  return line.replace(/\{(\w+)\}/g, (m, key: string) => (key in vars ? String(vars[key]) : m));
}

const lastIndex = new Map<HostMoment, number>();

/** Picks a random line for a moment, never the same one twice in a row. */
export function pickLine(moment: HostMoment, vars?: HostVars, rng: () => number = Math.random): string {
  const lines: readonly string[] = HOST_LINES[moment];
  let i = Math.floor(rng() * lines.length);
  const last = lastIndex.get(moment);
  if (lines.length > 1 && i === last) i = (i + 1) % lines.length;
  lastIndex.set(moment, i);
  return fillLine(lines[i], vars);
}
