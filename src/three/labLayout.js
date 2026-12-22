// alpine-server drawn as the inside of the laptop it runs on: every service is a chip, every connection a trace.
// Public-safe: no IPs, ports, container names or client names.
export const SERVICES = [
  { id: 'clinic', name: 'clinic', sub: 'next.js', db: 'pg 16', bak: true, info: 'Clinic app with its own Postgres 16. Dumped and encrypted every night, kept for 30 days.' },
  { id: 'restro', name: 'restaurant SaaS', sub: 'caddy · web · api', db: 'pg 16', bak: true, info: 'Caddy in front of a web app and an API, with its own Postgres 16. Encrypted nightly; every Sunday a backup is restored to prove it works.' },
  { id: 'demo', name: 'clinic demo', sub: 'next.js', db: 'pg 16', info: 'A public demo of the clinic app, kept apart with its own Postgres 16.' },
  { id: 'naksha', name: 'naksha 3d', sub: 'private db network', db: 'pg 17', info: 'Bengaluru in 3D. Its Postgres 17 sits on a private network that only the app can reach.' },
  { id: 'pos', name: 'pos · realty', sub: 'no db server', db: 'files', info: 'Point of sale and a realty showcase. Small enough to keep their data in files on the SSD.' },
  { id: 'sites', name: 'websites', sub: 'agency · this one', info: 'The agency site and the page you are reading. Nothing stored.' },
];

export const WIDE = {
  view: [1400, 800], shell: [250, 6, 1140, 788], pcb: [282, 24, 1076, 540],
  parts: {
    visitor: [10, 150, 140, 50], cloudflare: [10, 286, 140, 68], laptop: [10, 445, 140, 50],
    cloudflared: [290, 290, 180, 60], tailscale: [290, 440, 180, 60],
    lab: [478, 56, 162, 50], beszel: [478, 132, 162, 50], cpu: [690, 60, 160, 134],
    clinic: [540, 262, 160, 76], restro: [730, 262, 160, 76], demo: [540, 362, 160, 76],
    naksha: [730, 362, 160, 76], pos: [540, 462, 160, 76], sites: [730, 462, 160, 76],
  },
  db: { restro: [975, 262, 145, 46], clinic: [975, 320, 145, 46], naksha: [975, 378, 145, 46], demo: [975, 436, 145, 46], pos: [975, 494, 145, 46] },
  bak: { restro: [1190, 262, 145, 46], clinic: [1190, 320, 145, 46] },
  fans: [[370, 150, 76], [1270, 150, 76]], ram: [1046, 64, 4, 24, 26, 32, 40], ssd: [958, 246, 392, 310], cells: [290, 588, 5, 200, 215, 176],
  ingress: [[80, 200], [80, 320], [380, 320], [505, 320]],
  toSvc: {
    clinic: [[505, 300], [660, 300], [660, 350], [935, 350], [935, 343], [975, 343]],
    restro: [[505, 248], [715, 248], [715, 300], [925, 300], [925, 285], [975, 285]],
    demo: [[505, 400], [660, 400], [660, 450], [935, 450], [935, 459], [975, 459]],
    naksha: [[505, 248], [715, 248], [715, 401], [975, 401]],
    pos: [[505, 500], [660, 500], [660, 550], [925, 550], [925, 517], [975, 517]],
    sites: [[505, 248], [715, 248], [715, 500], [760, 500]],
  },
  toBak: { restro: [[1100, 285], [1210, 285]], clinic: [[1100, 343], [1210, 343]] },
  stats: [[720, 81], [463, 81], [463, 250], [380, 250], [380, 320], [80, 320], [80, 175]],
  admin: [[80, 470], [488, 470], [488, 225], [560, 225], [560, 157], [720, 157]],
};
// Copper is routed with 45° corners, like a real board. Returns the corner points.
function trace(pts, cut) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [p, q, r] = [pts[i - 1], pts[i], pts[i + 1]];
    const a = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const b = Math.hypot(r[0] - q[0], r[1] - q[1]);
    const c = Math.min(cut, a / 2, b / 2);
    out.push([q[0] - ((q[0] - p[0]) / a) * c, q[1] - ((q[1] - p[1]) / a) * c]);
    out.push([q[0] + ((r[0] - q[0]) / b) * c, q[1] + ((r[1] - q[1]) / b) * c]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

function buildRoutes(l) {
  return [
    ...SERVICES.map((s) => ({ id: s.id, mode: 'request', parts: ['visitor', 'cloudflare', 'cloudflared', s.id, `db:${s.id}`], pts: [...l.ingress, ...l.toSvc[s.id]] })),
    ...SERVICES.filter((s) => s.bak).map((s) => ({ id: `bak:${s.id}`, svc: s.id, mode: 'backup', parts: [`db:${s.id}`, `bak:${s.id}`], pts: l.toBak[s.id] })),
    { id: 'stats', mode: 'stats', parts: ['cpu', 'lab', 'cloudflared', 'cloudflare', 'visitor'], pts: l.stats },
    { id: 'admin', mode: 'admin', parts: ['laptop', 'tailscale', 'beszel', 'cpu'], pts: l.admin },
  ].map((r) => ({ ...r, pts: trace(r.pts, 9) }));
}
WIDE.routes = buildRoutes(WIDE);

