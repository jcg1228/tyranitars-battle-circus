// Sound (slice 6): the mute switch, Pokémon cries from Showdown, and little draft sound effects.
// Effects are made on the fly with the browser's Web Audio (short chiptune blips), so there are no
// audio files to license or download. Browsers block sound until the first tap, so we unlock on it.
// Everything fails silently: a missing cry or a blocked speaker never breaks the draft.

import { useSyncExternalStore } from 'react';
import { SHOWDOWN } from './config';

const MUTE_KEY = 'bc.muted';
let muted = typeof localStorage !== 'undefined' && localStorage.getItem(MUTE_KEY) === '1';
const listeners = new Set<() => void>();

export function isMuted() {
  return muted;
}

export function setMuted(m: boolean) {
  muted = m;
  try {
    localStorage.setItem(MUTE_KEY, m ? '1' : '0');
  } catch {
    // Private mode: just don't remember it.
  }
  listeners.forEach((l) => l());
}

/** Sound on/off, remembered on this device and shared by every part of the page. */
export function useMuted(): [boolean, (m: boolean) => void] {
  const m = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => muted,
  );
  return [m, setMuted];
}

// ---------------------------------------------------------------- Web Audio

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
  return ctx;
}

// Unlock audio on the first tap anywhere.
if (typeof window !== 'undefined') {
  const unlock = () => {
    audio();
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
}

type Note = [freq: number, start: number, length: number];

function blips(notes: Note[], wave: OscillatorType = 'square', volume = 0.06) {
  if (muted) return;
  const ac = audio();
  if (!ac || ac.state !== 'running') return;
  const t0 = ac.currentTime + 0.01;
  for (const [freq, start, len] of notes) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, t0 + start);
    gain.gain.setValueAtTime(volume, t0 + start);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + start + len);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0 + start);
    osc.stop(t0 + start + len + 0.02);
  }
}

export type Sfx = 'turn' | 'pick' | 'ban' | 'tick' | 'anchors' | 'done';

/** A short sound effect. */
export function sfx(kind: Sfx) {
  switch (kind) {
    case 'turn': // your turn: a bright rising ding-ding
      return blips([[784, 0, 0.12], [1175, 0.12, 0.22]]);
    case 'pick': // a Poké Ball click and a little fanfare
      return blips([[523, 0, 0.08], [659, 0.08, 0.08], [784, 0.16, 0.16]]);
    case 'ban': // falling off the mountain
      return blips([[392, 0, 0.12], [262, 0.12, 0.2]], 'triangle', 0.09);
    case 'tick': // the last few seconds
      return blips([[1046, 0, 0.05]], 'square', 0.035);
    case 'anchors':
      return blips([[523, 0, 0.1], [523, 0.12, 0.1], [784, 0.24, 0.24]]);
    case 'done': // draft over
      return blips([[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1046, 0.36, 0.36]]);
  }
}

// ---------------------------------------------------------------- Cries

const cryUrl = (id: string) => `${SHOWDOWN.play}/audio/cries/${id}.mp3`;

/** Plays a Pokémon's cry: the forme's first (e.g. tyranitar-mega), then the base species. */
export function playCry(sprite: string, base?: string) {
  if (muted || typeof Audio === 'undefined') return;
  const ids = [...new Set([sprite, base, sprite.split('-')[0]].filter((x): x is string => !!x))];
  const tryNext = (i: number) => {
    if (i >= ids.length) return;
    const a = new Audio(cryUrl(ids[i]));
    a.volume = 0.5;
    a.onerror = () => tryNext(i + 1);
    void a.play().catch(() => {});
  };
  tryNext(0);
}
