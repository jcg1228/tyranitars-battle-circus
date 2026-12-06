import { useState } from 'react';
import { SHOWDOWN } from '../lib/config';

const reducedMotion =
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Animated gen5 pixel sprite, falling back to the static one, the modern animated one,
 *  then the base species.
 *  Reduced motion skips straight to static. */
export default function Sprite({ id, base, alt, size = 96 }: { id: string; base?: string; alt: string; size?: number }) {
  const sources = [
    ...(reducedMotion ? [] : [`${SHOWDOWN.play}/sprites/gen5ani/${id}.gif`]),
    `${SHOWDOWN.play}/sprites/gen5/${id}.png`,
    // Newest Champions Megas have no gen5 sprite yet, only the modern animated one.
    ...(reducedMotion ? [] : [`${SHOWDOWN.play}/sprites/ani/${id}.gif`]),
    ...(base && base !== id ? [`${SHOWDOWN.play}/sprites/gen5/${base}.png`] : []),
  ];
  const [i, setI] = useState(0);
  return (
    <img
      className="sprite"
      src={sources[Math.min(i, sources.length - 1)]}
      alt={alt}
      width={size}
      height={size}
      loading="lazy"
      onError={() => setI((n) => (n < sources.length - 1 ? n + 1 : n))}
    />
  );
}
