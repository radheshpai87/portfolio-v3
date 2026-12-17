'use client';

import { useReducedMotion } from '../hooks';

// Architecture of alpine-server, drawn from what's actually running on it.
// Coordinates are in a 560 × 430 viewBox.
const N = {
  visitor: { x: 20, y: 20, w: 110, h: 36, t: 'visitor' },
  cf: { x: 225, y: 20, w: 110, h: 36, t: 'cloudflare' },
  me: { x: 425, y: 20, w: 110, h: 36, t: 'my laptop' },
  cfd: { x: 205, y: 120, w: 150, h: 34, t: 'cloudflared' },
  ts: { x: 420, y: 120, w: 120, h: 34, t: 'tailscale' },
  lab: { x: 25, y: 200, w: 105, h: 46, t: 'lab_status', s: 'live stats' },
  apps: { x: 150, y: 200, w: 260, h: 46, t: '8 apps in docker', s: 'naksha · restro · pos · clinic×2 · realty · flz' },
  beszel: { x: 25, y: 290, w: 105, h: 34, t: 'beszel' },
  pg: { x: 150, y: 290, w: 260, h: 34, t: 'postgres ×4' },
  bk: { x: 150, y: 365, w: 260, h: 34, t: '/opt/backups', s: 'nightly · encrypted' },
};

// Wires (always drawn, dim).
const EDGES = [
  'M130 38 H225',
  'M280 56 V120',
  'M280 154 V200',
  'M280 246 V290',
  'M280 324 V365',
  'M480 120 V56',
  'M410 382 H480 V154',
  'M77 200 V137 H205',
  'M170 246 V268 H77 V290',
];

// Journeys: the route the dot travels, and which boxes light up.
const PATHS = {
  request: {
    d: 'M75 38 H280 V307',
    nodes: ['visitor', 'cf', 'cfd', 'apps', 'pg'],
    say: 'visitor → cloudflare → tunnel (dialled out, nothing dials in) → app → its database',
  },
  live: {
    d: 'M77 223 V137 H280 V38 H75',
    nodes: ['lab', 'cfd', 'cf', 'visitor'],
    say: 'the numbers above: sampled every 2 s, streamed out through the same tunnel',
  },
  backup: {
    d: 'M280 307 V382 H480 V38',
    nodes: ['pg', 'bk', 'ts', 'me'],
    say: 'databases → nightly encrypted dump → pulled to my laptop over tailscale',
  },
};

export default function LabDiagram({ path }) {
  const reduced = useReducedMotion();
  const p = PATHS[path];
  const lit = new Set(p.nodes);

  return (
    <figure className="dia">
      <svg viewBox="0 0 560 430" role="img" aria-label={`Architecture of alpine-server. ${p.say}`}>
        {/* the machine itself */}
        <rect className="dia-box-host" x="10" y="96" width="540" height="322" rx="10" />
        <text className="dia-host" x="24" y="112">
          alpine-server · MacBook Pro 2012 · Alpine 3.24
        </text>

        {EDGES.map((d) => (
          <path key={d} className="dia-edge" d={d} />
        ))}
        <path key={path} className="dia-route" d={p.d} />

        {Object.entries(N).map(([id, n]) => (
          <g key={id} className={`dia-node ${lit.has(id) ? 'is-lit' : ''}`}>
            <rect x={n.x} y={n.y} width={n.w} height={n.h} rx="6" />
            <text x={n.x + n.w / 2} y={n.y + (n.s ? n.h / 2 - 3 : n.h / 2 + 4)} textAnchor="middle">
              {n.t}
            </text>
            {n.s && (
              <text className="dia-sub" x={n.x + n.w / 2} y={n.y + n.h / 2 + 12} textAnchor="middle">
                {n.s}
              </text>
            )}
          </g>
        ))}

        <text className="dia-label" x="290" y="92">
          tunnel
        </text>
        <text className="dia-label" x="490" y="92">
          admin
        </text>

        {!reduced && (
          <circle key={'dot' + path} className="dia-dot" r="5">
            <animateMotion dur="2.6s" repeatCount="indefinite" path={p.d} rotate="auto" />
          </circle>
        )}
      </svg>
      <figcaption className="dia-say">{p.say}</figcaption>
    </figure>
  );
}
