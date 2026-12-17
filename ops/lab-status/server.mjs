// lab-status: streams public-safe host metrics for radhesh.me's homelab section.
// No dependencies. One sampler, many viewers: cost does not grow with visitors.
//
//   GET /stream       Server-Sent Events, one JSON sample every 2 s
//   GET /status.json  the latest sample
//
// Only aggregate numbers leave the box: no IPs, ports, hostnames or container names.
import { createServer } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';

const PORT = Number(process.env.PORT || 3099);
const HOST = process.env.HOST || '127.0.0.1';
const PROC = process.env.PROC || '/proc';
const SYS = process.env.SYS || '/sys';
const CONTAINERS_FILE = process.env.CONTAINERS_FILE || '/srv/lab-status/containers.json';
const EVERY_MS = 2000;
const MAX_CLIENTS = 300;
const ORIGINS = (process.env.ORIGINS || 'https://radhesh.me,https://www.radhesh.me').split(',');

const read = (p) => {
  try {
    return readFileSync(p, 'utf8');
  } catch {
    return '';
  }
};

// CPU: delta of /proc/stat between samples.
let prevCpu = null;
function cpuPct() {
  const f = read(`${PROC}/stat`).split('\n')[0].trim().split(/\s+/).slice(1).map(Number);
  const idle = f[3] + (f[4] || 0);
  const total = f.reduce((a, b) => a + b, 0);
  let pct = null;
  if (prevCpu) {
    const dt = total - prevCpu.total;
    pct = dt > 0 ? Math.round((1 - (idle - prevCpu.idle) / dt) * 1000) / 10 : 0;
  }
  prevCpu = { idle, total };
  return pct;
}

// Network: bytes/s on real interfaces only (no lo, docker, veth, tailscale).
let prevNet = null;
function netRates() {
  const now = Date.now();
  let rx = 0;
  let tx = 0;
  for (const line of read(`${PROC}/net/dev`).split('\n').slice(2)) {
    const [name, rest] = line.split(':');
    if (!rest) continue;
    const ifc = name.trim();
    if (/^(lo|docker|br-|veth|tailscale|virbr)/.test(ifc)) continue;
    const n = rest.trim().split(/\s+/).map(Number);
    rx += n[0];
    tx += n[8];
  }
  let out = { rx_bps: null, tx_bps: null };
  if (prevNet) {
    const dt = (now - prevNet.t) / 1000;
    out = { rx_bps: Math.max(0, Math.round((rx - prevNet.rx) / dt)), tx_bps: Math.max(0, Math.round((tx - prevNet.tx) / dt)) };
  }
  prevNet = { t: now, rx, tx };
  return out;
}

function cpuTemp() {
  try {
    for (const z of readdirSync(`${SYS}/class/thermal`)) {
      if (read(`${SYS}/class/thermal/${z}/type`).trim() === 'x86_pkg_temp') {
        return Math.round(Number(read(`${SYS}/class/thermal/${z}/temp`)) / 1000);
      }
    }
  } catch {
    /* no thermal info */
  }
  return null;
}

function sample() {
  const mem = Object.fromEntries(
    read(`${PROC}/meminfo`)
      .split('\n')
      .map((l) => l.match(/^(\w+):\s+(\d+)/))
      .filter(Boolean)
      .map((m) => [m[1], Number(m[2])])
  );
  const bat = read(`${SYS}/class/power_supply/BAT0/capacity`).trim();
  let containers = null;
  try {
    containers = JSON.parse(read(CONTAINERS_FILE)); // { total, healthy }, written by cron
  } catch {
    /* not written yet */
  }
  return {
    ts: new Date().toISOString(),
    cpu_pct: cpuPct(),
    load: Number(read(`${PROC}/loadavg`).split(' ')[0]),
    mem_used_kb: mem.MemTotal - mem.MemAvailable,
    mem_total_kb: mem.MemTotal,
    cpu_temp_c: cpuTemp(),
    ...netRates(),
    uptime_s: Math.floor(Number(read(`${PROC}/uptime`).split(' ')[0])),
    battery_pct: bat ? Number(bat) : null,
    on_battery: read(`${SYS}/class/power_supply/BAT0/status`).trim() === 'Discharging',
    containers: containers?.total ?? null,
    healthy: containers?.healthy ?? null,
  };
}

const clients = new Set();
let latest = sample();
setInterval(() => {
  latest = sample();
  const msg = `data: ${JSON.stringify(latest)}\n\n`;
  for (const res of clients) res.write(msg);
}, EVERY_MS);

function cors(req, res) {
  const o = req.headers.origin;
  if (o && (ORIGINS.includes(o) || /^http:\/\/localhost:\d+$/.test(o))) res.setHeader('Access-Control-Allow-Origin', o);
  res.setHeader('Vary', 'Origin');
}

createServer((req, res) => {
  cors(req, res);
  if (req.method !== 'GET') return res.writeHead(405).end();
  const path = req.url.split('?')[0];

  if (path === '/status.json') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify(latest));
  }

  if (path === '/stream') {
    if (clients.size >= MAX_CLIENTS) return res.writeHead(503, { 'Retry-After': '30' }).end();
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write(`retry: 5000\ndata: ${JSON.stringify(latest)}\n\n`);
    clients.add(res);
    const ping = setInterval(() => res.write(': ping\n\n'), 15000);
    req.on('close', () => {
      clearInterval(ping);
      clients.delete(res);
    });
    return;
  }

  res.writeHead(404).end();
}).listen(PORT, HOST, () => console.log(`lab-status on ${HOST}:${PORT}`));
