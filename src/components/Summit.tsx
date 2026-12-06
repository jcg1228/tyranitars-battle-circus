import type { ReactNode } from 'react';

/** Lightning bolt, drawn from scratch as a pixel-edged polygon. */
function Bolt({ className }: { className: string }) {
  return (
    <svg className={`bolt ${className}`} viewBox="0 0 60 160" aria-hidden shapeRendering="crispEdges">
      <polygon points="34,0 8,72 26,72 4,160 54,58 34,58 52,0" fill="var(--bolt)" />
      <polygon points="38,6 20,64 34,64 18,128 44,66 28,66 44,6" fill="var(--bolt-core)" />
    </svg>
  );
}

/** The mountain summit at night: storm clouds, lightning, distant ranges, and a
 *  rocky peak for whoever stands on it (Tyranitar). Original art, no game assets. */
export default function Summit({ children, size = 'large' }: { children: ReactNode; size?: 'large' | 'small' }) {
  return (
    <div className={`summit summit-${size}`}>
      <div className="summit-flash" aria-hidden />
      <Bolt className="bolt-a" />
      <Bolt className="bolt-b" />
      <Bolt className="bolt-c" />
      <svg className="summit-ranges" viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden shapeRendering="crispEdges">
        <polygon fill="var(--range-far)" points="0,200 0,110 60,70 120,100 190,40 260,90 320,60 400,110 470,50 540,95 610,30 690,85 760,55 840,100 910,45 1000,90 1000,200" />
        <polygon fill="var(--range-near)" points="0,200 0,150 80,120 150,145 230,100 300,140 380,125 450,160 560,160 630,120 700,145 780,105 860,140 930,115 1000,140 1000,200" />
      </svg>
      <div className="summit-peak" aria-hidden />
      <div className="summit-stand">{children}</div>
    </div>
  );
}
