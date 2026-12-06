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

/** A chunky pixel cloud: stacked blocks with a lit top edge. */
function Cloud({ x, y, w, tone }: { x: number; y: number; w: number; tone: 'a' | 'b' }) {
  const body = tone === 'a' ? '#3a2d7c' : '#2c2366';
  const lit = tone === 'a' ? '#6a58b8' : '#4f40a0';
  return (
    <g>
      <rect x={x + w * 0.2} y={y} width={w * 0.35} height={14} fill={lit} />
      <rect x={x + w * 0.5} y={y + 8} width={w * 0.3} height={14} fill={lit} />
      <rect x={x + w * 0.2} y={y + 6} width={w * 0.35} height={22} fill={body} />
      <rect x={x + w * 0.5} y={y + 14} width={w * 0.3} height={18} fill={body} />
      <rect x={x} y={y + 20} width={w} height={18} fill={body} />
      <rect x={x + w * 0.08} y={y + 16} width={w * 0.15} height={6} fill={lit} />
    </g>
  );
}

// Pine trees along the near ridge: [x, height].
const PINES: [number, number][] = [
  [30, 34], [62, 26], [92, 38], [150, 30], [182, 40], [214, 28], [262, 34], [300, 24],
  [680, 30], [716, 40], [748, 26], [800, 36], [836, 28], [880, 40], [918, 30], [960, 36],
];

// Stars peeking between the clouds: [x, y].
const STARS: [number, number][] = [
  [60, 40], [140, 22], [250, 60], [330, 18], [420, 46], [560, 24], [640, 58], [710, 16], [790, 40], [900, 26], [960, 64], [480, 12],
];

/** The mountain summit at a stormy dusk: purple storm clouds, stars, a sunset glow,
 *  snow-capped ranges, pine ridges, green foothills, lightning, and a rocky peak
 *  for whoever stands on it (Tyranitar). All original art, no game assets. */
export default function Summit({ children, size = 'large' }: { children: ReactNode; size?: 'large' | 'small' }) {
  return (
    <div className={`summit summit-${size}`}>
      <svg className="summit-sky" viewBox="0 0 1000 400" preserveAspectRatio="xMidYMin slice" aria-hidden shapeRendering="crispEdges">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#140f38" />
            <stop offset="0.4" stopColor="#2e2272" />
            <stop offset="0.62" stopColor="#6b3291" />
            <stop offset="0.8" stopColor="#d4507a" />
            <stop offset="1" stopColor="#ff9a4d" />
          </linearGradient>
        </defs>
        <rect width="1000" height="400" fill="url(#sky)" />
        {STARS.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="4" height="4" fill="#fff6c4" opacity="0.85" />)}
        {/* moon peeking out */}
        <rect x="846" y="34" width="36" height="36" fill="#fff1b8" />
        <rect x="842" y="40" width="44" height="24" fill="#fff1b8" />
        <rect x="864" y="42" width="8" height="8" fill="#ecd98e" />
        <Cloud x={20} y={20} w={220} tone="b" />
        <Cloud x={300} y={4} w={260} tone="a" />
        <Cloud x={620} y={30} w={240} tone="b" />
        <Cloud x={810} y={60} w={200} tone="a" />
        <Cloud x={150} y={90} w={180} tone="a" />
      </svg>
      <div className="summit-flash" aria-hidden />
      <Bolt className="bolt-a" />
      <Bolt className="bolt-b" />
      <Bolt className="bolt-c" />
      <svg className="summit-ranges" viewBox="0 0 1000 240" preserveAspectRatio="xMidYMax slice" aria-hidden shapeRendering="crispEdges">
        {/* far range, purple, with snow caps */}
        <polygon fill="#5b4aa0" points="0,240 0,120 70,80 120,100 190,40 250,90 320,60 400,110 470,50 540,95 610,30 690,85 760,55 840,100 910,45 1000,90 1000,240" />
        <polygon fill="#4a3c8c" points="190,40 250,90 320,60 330,140 210,140" />
        <polygon fill="#4a3c8c" points="610,30 690,85 760,55 770,140 640,140" />
        <g fill="#f3efff">
          <polygon points="190,40 172,56 182,56 190,50 200,58 212,52" />
          <polygon points="470,50 452,66 462,66 470,60 480,68 490,62" />
          <polygon points="610,30 590,48 602,48 610,40 620,50 632,44" />
          <polygon points="910,45 892,62 902,62 910,54 920,64 930,58" />
          <polygon points="70,80 56,92 64,92 70,88 78,94 86,90" />
        </g>
        {/* mid range, ocean blue */}
        <polygon fill="#2f63a8" points="0,240 0,150 60,120 130,145 210,100 290,140 360,118 450,160 550,160 620,115 700,140 780,98 860,135 940,110 1000,130 1000,240" />
        <polygon fill="#3d78c2" points="210,100 230,112 214,124 196,112" />
        <polygon fill="#3d78c2" points="780,98 800,112 784,122 766,110" />
        <polygon fill="#244f8a" points="620,115 700,140 690,200 630,200" />
        {/* near ridge, deep teal, with pines */}
        <polygon fill="#1d4d5c" points="0,240 0,185 90,170 180,182 280,168 380,190 620,190 720,168 820,180 920,166 1000,178 1000,240" />
        <g fill="#163a48">
          {PINES.map(([x, h]) => (
            <polygon key={x} points={`${x},${178 - h} ${x - 9},${180 - h / 2} ${x - 4},${180 - h / 2} ${x - 12},${182} ${x + 12},${182} ${x + 4},${180 - h / 2} ${x + 9},${180 - h / 2}`} />
          ))}
        </g>
        {/* green foothills */}
        <polygon fill="#2f7a46" points="0,240 0,206 70,196 160,204 260,214 330,240" />
        <polygon fill="#2f7a46" points="1000,240 1000,204 930,196 840,204 740,214 670,240" />
        <polygon fill="#45a05a" points="0,206 70,196 120,199 60,204" />
        <polygon fill="#45a05a" points="1000,204 930,196 880,199 940,203" />
      </svg>
      <svg className="summit-peak" viewBox="0 0 460 140" preserveAspectRatio="none" aria-hidden shapeRendering="crispEdges">
        {/* whole peak (shadow tone) */}
        <polygon fill="#4a4279" points="0,140 20,122 40,122 58,100 80,100 98,78 118,78 135,52 155,52 170,30 175,18 285,18 290,30 305,52 325,52 342,78 362,78 380,100 402,100 420,122 440,122 460,140" />
        {/* lit left face */}
        <polygon fill="#8a7fbe" points="0,140 20,122 40,122 58,100 80,100 98,78 118,78 135,52 155,52 170,30 175,18 236,18 214,58 204,100 186,140" />
        {/* deep shadow on the far right */}
        <polygon fill="#332d5c" points="300,46 325,52 342,78 362,78 380,100 402,100 420,122 440,122 460,140 330,140 312,96" />
        {/* flat top where Tyranitar stands */}
        <rect x="175" y="18" width="110" height="6" fill="#b9b0e0" />
        <rect x="170" y="24" width="20" height="6" fill="#b9b0e0" />
        {/* cracks */}
        <g fill="none" stroke="#2a2550" strokeWidth="3">
          <polyline points="230,30 222,52 230,70 220,96" />
          <polyline points="120,92 132,104 126,120" />
          <polyline points="352,92 344,106 352,122" />
        </g>
        {/* boulders */}
        <polygon fill="#6e65a6" points="60,140 66,126 82,124 90,140" />
        <polygon fill="#9a90cc" points="66,126 82,124 78,130 68,132" />
        <polygon fill="#3d3668" points="384,140 390,128 404,126 414,140" />
        {/* grass tufts */}
        <g fill="#4fb04f">
          <polygon points="22,124 26,114 30,124" /><polygon points="30,124 35,110 40,124" />
          <polygon points="100,80 104,70 108,80" /><polygon points="108,80 113,68 118,80" />
          <polygon points="424,124 428,112 432,124" /><polygon points="432,124 437,116 442,124" />
          <polygon points="344,80 348,70 352,80" />
        </g>
      </svg>
      <div className="summit-stand">{children}</div>
    </div>
  );
}
