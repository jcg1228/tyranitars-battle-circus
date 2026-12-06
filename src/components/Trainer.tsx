import { useState, type ReactNode } from 'react';
import { DEFAULT_LOOK, isLight, SCENES, spriteUrl, type TrainerLook } from '../lib/trainer';

/** A Showdown trainer sprite (80×80 pixel art), flipped if the player chose to face the other way. */
export default function Trainer({ look, size = 160, title }: { look: TrainerLook; size?: number; title?: string }) {
  const [broken, setBroken] = useState<string | null>(null);
  const file = broken === look.sprite ? DEFAULT_LOOK.sprite : look.sprite;
  return (
    <img
      className={`trainer${look.flip ? ' flip' : ''}`}
      src={spriteUrl(file)}
      alt={title ?? 'Trainer'}
      width={size}
      height={size}
      loading="lazy"
      onError={() => setBroken(look.sprite)}
    />
  );
}

/** The trainer standing on a patch in their chosen scene, with an optional sidekick beside them. */
export function TrainerStage({
  look,
  size = 160,
  title,
  sidekick,
  className = '',
}: {
  look: TrainerLook;
  size?: number;
  title?: string;
  sidekick?: ReactNode;
  className?: string;
}) {
  const scene = SCENES.find((s) => s.id === look.scene) ?? SCENES[0];
  const [fill, rim, edge] = scene.patch;
  return (
    <div
      className={`trainer-stage ${className}`}
      style={{ background: scene.sky,['--patch' as string]: fill, ['--rim' as string]: rim, ['--edge' as string]: edge }}
    >
      <div className="stage-ground" style={{ background: scene.ground }} />
      <div className="stage-patch" />
      <div className="stage-cast">
        <Trainer look={look} size={size} title={title} />
        {sidekick}
      </div>
    </div>
  );
}

/** Name plate in the player's color, with their title underneath. */
export function NamePlate({ name, look, small = false }: { name: string; look: TrainerLook; small?: boolean }) {
  return (
    <div
      className={`name-plate${small ? ' small' : ''}`}
      style={{ background: look.plate, color: isLight(look.plate) ? 'var(--ink)' : '#fff' }}
    >
      <span className="pixel name-plate-name">{name}</span>
      {look.title && <span className="name-plate-title">{look.title}</span>}
    </div>
  );
}
