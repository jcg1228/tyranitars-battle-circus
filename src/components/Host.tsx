import { useEffect, useState } from 'react';
import { type HostMoment } from '../content/hostLines';
import { SHOWDOWN } from '../lib/config';
import { pickLine, type HostVars } from '../lib/host';
import { prefersReducedMotion } from '../lib/motion';
import Summit from './Summit';

/** Tyranitar the host, with a Game Boy speech box.
 *  `scene`: Tyranitar towers on a stormy mountain summit, lightning behind him,
 *  and talks down to the players from above (home, rules, and later the draft screen).
 *  Without `scene`, he stands beside the speech box (small spots like the 404 page).
 *  Text types out letter by letter (instantly with reduced motion).
 *  Clicking the box finishes the line, or asks Tyranitar for another one. */
export default function Host({ moment, vars, line, size = 'large', scene = false }: {
  moment: HostMoment;
  vars?: HostVars;
  /** Say exactly this instead of a random line. Give the Host a `key` that changes with it. */
  line?: string;
  size?: 'large' | 'small';
  scene?: boolean;
}) {
  const [text, setText] = useState(() => line ?? pickLine(moment, vars));
  const [shown, setShown] = useState(prefersReducedMotion() ? Infinity : 0);

  const done = shown >= text.length;
  useEffect(() => {
    if (done) return;
    const t = window.setTimeout(() => setShown((n) => n + 1), 28);
    return () => window.clearTimeout(t);
  }, [done, shown]);

  const next = () => {
    if (!done) return setShown(Infinity);
    setText(pickLine(moment, vars));
    setShown(prefersReducedMotion() ? Infinity : 0);
  };

  const still = prefersReducedMotion();
  const px = scene ? (size === 'large' ? 288 : 192) : size === 'large' ? 192 : 96;
  const sprite = (
    <img
      className="host-sprite"
      src={`${SHOWDOWN.play}/sprites/${still ? 'gen5' : 'gen5ani'}/tyranitar.${still ? 'png' : 'gif'}`}
      alt="Tyranitar, the host"
      width={px}
      height={px}
    />
  );

  return (
    <div className={`host host-${size}${scene ? ' host-scene' : ''}`}>
      {scene ? <Summit size={size}>{sprite}</Summit> : sprite}
      <button type="button" className="speech" onClick={next} aria-label={`Tyranitar says: ${text} (tap for another line)`}>
        <span className="speech-name pixel">TYRANITAR</span>
        <span className="speech-text pixel" aria-hidden>
          {text.slice(0, shown)}
          <span className="speech-ghost">{text.slice(shown)}</span>
        </span>
        <span className={`speech-next${done ? ' on' : ''}`} aria-hidden>▼</span>
      </button>
      <span className="sr-only" aria-live="polite">{text}</span>
    </div>
  );
}
