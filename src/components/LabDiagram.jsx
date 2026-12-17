'use client';

// What runs on alpine-server, read from `docker ps` and the tunnel's routes.
const SAY = {
  request: 'A visitor reaches Cloudflare, which hands the request down a tunnel the server dialled out. Nothing dials in.',
  live: 'lab_status reads the machine every 2 seconds and streams the numbers above through the same tunnel.',
  backup: 'Databases are dumped on a schedule, and I pull copies to my laptop over Tailscale.',
};

export default function LabDiagram({ path }) {
  const on = (...paths) => (paths.includes(path) ? 'is-lit' : '');

  return (
    <figure className={`arch arch--${path}`}>
      <div className="arch-edge">
        <div className={`arch-node ${on('request', 'live')}`}>visitor</div>
        <span className={`arch-wire ${on('request', 'live')}`} aria-hidden="true" />
        <div className={`arch-node ${on('request', 'live')}`}>cloudflare</div>
        <span className={`arch-wire ${on('request', 'live')}`} aria-hidden="true" />
        <div className={`arch-node ${on('request', 'live')}`}>
          tunnel <small>outbound only</small>
        </div>
      </div>

      <span className={`arch-drop ${on('request', 'live')}`} aria-hidden="true" />

      <div className="arch-host">
        <p className="arch-title">
          alpine-server <span>· MacBook Pro 2012 · Alpine Linux · Docker</span>
        </p>
        <div className={`arch-node arch-bus ${on('request', 'live')}`}>cloudflared routes each hostname to its app</div>

        <div className="arch-apps">
          <div className={`arch-node ${on('request')}`}>
            web apps <small>one container each, or a small stack · Next.js behind the tunnel</small>
          </div>
          <span className={`arch-wire ${on('request')}`} aria-hidden="true" />
          <div className={`arch-node ${on('request', 'backup')}`}>
            databases <small>PostgreSQL per app, SQLite for the POS</small>
          </div>
        </div>

        <ul className="arch-ops">
          <li className={`arch-node ${on('live')}`}>
            lab_status <small>live stats · status.radhesh.me</small>
          </li>
          <li className="arch-node">
            beszel + agent <small>history and alerts</small>
          </li>
          <li className={`arch-node ${on('backup')}`}>
            backups <small>nightly database dumps</small>
          </li>
          <li className={`arch-node ${on('backup')}`}>
            tailscale <small>private admin, SSH only</small>
          </li>
        </ul>
      </div>

      <figcaption className="arch-say">{SAY[path]}</figcaption>
    </figure>
  );
}
