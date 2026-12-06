import type { TrainerLook } from '../lib/trainer';

const EYE = '#1b1b22';
const SHADE = 'rgba(0,0,0,0.18)';
const SHINE = 'rgba(255,255,255,0.28)';

/** An original pixel trainer, drawn from scratch on a 32×48 grid in layers:
 *  shoes, pants, shirt, skin, hair, hat. Not based on any game's trainer design. */
export default function Trainer({ look, size = 96, title }: { look: TrainerLook; size?: number; title?: string }) {
  const { hat, hatColor, hair, skin, shirt, pants, shoes } = look;
  return (
    <svg
      className="trainer"
      viewBox="0 0 32 48"
      width={size * (32 / 48)}
      height={size}
      shapeRendering="crispEdges"
      role="img"
      aria-label={title ?? 'Trainer'}
    >
      {/* shoes */}
      <rect x="8" y="42" width="7" height="4" fill={shoes} />
      <rect x="17" y="42" width="7" height="4" fill={shoes} />
      <rect x="8" y="45" width="7" height="1" fill={SHADE} />
      <rect x="17" y="45" width="7" height="1" fill={SHADE} />
      <rect x="9" y="42" width="3" height="1" fill={SHINE} />
      <rect x="18" y="42" width="3" height="1" fill={SHINE} />

      {/* pants: hips, then two legs */}
      <rect x="10" y="31" width="12" height="5" fill={pants} />
      <rect x="10" y="36" width="5" height="6" fill={pants} />
      <rect x="17" y="36" width="5" height="6" fill={pants} />
      <rect x="14" y="36" width="1" height="6" fill={SHADE} />
      <rect x="21" y="31" width="1" height="11" fill={SHADE} />

      {/* shirt: torso and sleeves */}
      <rect x="9" y="20" width="14" height="12" fill={shirt} />
      <rect x="6" y="21" width="3" height="7" fill={shirt} />
      <rect x="23" y="21" width="3" height="7" fill={shirt} />
      <rect x="20" y="20" width="3" height="12" fill={SHADE} />
      <rect x="9" y="30" width="14" height="2" fill={SHADE} />
      <rect x="10" y="21" width="2" height="5" fill={SHINE} />

      {/* skin: hands, neck, face */}
      <rect x="6" y="28" width="3" height="3" fill={skin} />
      <rect x="23" y="28" width="3" height="3" fill={skin} />
      <rect x="14" y="18" width="4" height="2" fill={skin} />
      <rect x="10" y="8" width="12" height="10" fill={skin} />
      <rect x="20" y="8" width="2" height="10" fill={SHADE} />

      {/* face */}
      <rect x="13" y="12" width="2" height="3" fill={EYE} />
      <rect x="18" y="12" width="2" height="3" fill={EYE} />
      <rect x="13" y="12" width="1" height="1" fill="#fff" />
      <rect x="18" y="12" width="1" height="1" fill="#fff" />
      <rect x="15" y="16" width="3" height="1" fill={SHADE} />

      {/* hair: sides always, top only without a hat */}
      <rect x="9" y="7" width="2" height="8" fill={hair} />
      <rect x="21" y="7" width="2" height="8" fill={hair} />
      {hat === 'none' && (
        <>
          <rect x="9" y="4" width="14" height="5" fill={hair} />
          <rect x="11" y="9" width="4" height="1" fill={hair} />
          <rect x="18" y="9" width="3" height="1" fill={hair} />
          <rect x="11" y="4" width="5" height="1" fill={SHINE} />
        </>
      )}

      {/* hats */}
      {hat === 'cap' && (
        <>
          <rect x="9" y="3" width="14" height="6" fill={hatColor} />
          <rect x="10" y="2" width="12" height="1" fill={hatColor} />
          <rect x="8" y="8" width="17" height="2" fill={hatColor} />
          <rect x="8" y="9" width="17" height="1" fill={SHADE} />
          <rect x="11" y="3" width="4" height="2" fill={SHINE} />
          <rect x="20" y="3" width="3" height="5" fill={SHADE} />
        </>
      )}
      {hat === 'beanie' && (
        <>
          <rect x="14" y="0" width="4" height="2" fill={hatColor} />
          <rect x="10" y="2" width="12" height="2" fill={hatColor} />
          <rect x="9" y="4" width="14" height="4" fill={hatColor} />
          <rect x="9" y="7" width="14" height="3" fill={hatColor} />
          <rect x="9" y="7" width="14" height="3" fill={SHADE} />
          <rect x="11" y="3" width="3" height="2" fill={SHINE} />
          <rect x="11" y="8" width="1" height="2" fill={SHINE} />
          <rect x="15" y="8" width="1" height="2" fill={SHINE} />
          <rect x="19" y="8" width="1" height="2" fill={SHINE} />
        </>
      )}
    </svg>
  );
}
