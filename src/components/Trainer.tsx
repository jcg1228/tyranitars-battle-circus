import { useMemo } from 'react';
import type { TrainerLook } from '../lib/trainer';
import { buildSprite, PLATFORM_H, SPRITE_H, SPRITE_W, toRects } from '../lib/trainerSprite';

/** The player's trainer as a battle sprite (see lib/trainerSprite.ts). `size` is the height in px. */
export default function Trainer({
  look,
  size = 96,
  title,
  platform = false,
}: {
  look: TrainerLook;
  size?: number;
  title?: string;
  platform?: boolean;
}) {
  const h = platform ? PLATFORM_H : SPRITE_H;
  const rects = useMemo(() => toRects(buildSprite(look, platform)), [look, platform]);
  return (
    <svg
      className="trainer"
      viewBox={`0 0 ${SPRITE_W} ${h}`}
      width={Math.round(size * (SPRITE_W / h))}
      height={size}
      shapeRendering="crispEdges"
      role="img"
      aria-label={title ?? 'Trainer'}
    >
      {rects.map((r) => (
        <rect key={`${r.y}-${r.x}`} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
      ))}
    </svg>
  );
}
