'use client';

import { useEffect, useState } from 'react';
import { homelab } from '../data';
import { useInView } from '../hooks';
import SectionHead from './SectionHead';
import LabDiagram from './LabDiagram';
import './Homelab.css';

const TABS = [
  ['request', 'request'],
  ['live', 'live stats'],
  ['backup', 'backup'],
];



const STATUS_BASE = (process.env.NEXT_PUBLIC_LAB_STATUS_URL || 'https://status.radhesh.me').replace(/\/$/, '');
const HISTORY = 60; // samples kept for the sparkline (2 min at one per 2 s)

/**
 * Streams the server's metrics while `on` (section on screen, tab visible).
 * Returns { now, history } once connected, or null (then we show the saved reading).
 */
function useLabStream(on) {
  const [state, setState] = useState(null);
  useEffect(() => {
    if (!on || typeof EventSource === 'undefined') return;
    const es = new EventSource(`${STATUS_BASE}/stream`);
    es.onmessage = (e) => {
      try {
        const now = JSON.parse(e.data);
        setState((s) => ({
          now,
          history: [...(s?.history ?? []), now.cpu_pct].filter((v) => v != null).slice(-HISTORY),
        }));
      } catch {
        /* ignore a bad frame */
      }
    };
    es.onerror = () => {
      if (es.readyState === EventSource.CLOSED) setState(null);
    };
    return () => es.close();
  }, [on]);
  return state;
}

function useVisible() {
  const [v, setV] = useState(() => typeof document === 'undefined' || !document.hidden);
  useEffect(() => {
    const f = () => setV(!document.hidden);
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, []);
  return v;
}

const bytes = (n) => (n == null ? '–' : n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB/s` : `${Math.round(n / 1024)} KB/s`);

function Bar({ pct }) {
  return (
    <span className="gauge" aria-hidden="true">
      <i style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
    </span>
  );
}

function Spark({ data }) {
  if (data.length < 2) return <svg className="spark" viewBox="0 0 60 16" />;
  const max = Math.max(25, ...data);
  const pts = data.map((v, i) => `${60 - ((data.length - 1 - i) / (HISTORY - 1)) * 60},${16 - (v / max) * 15}`).join(' ');
  return (
    <svg className="spark" viewBox="0 0 60 16" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={pts} />
    </svg>
  );
}

/** htop-ish live readout; falls back to the saved one-line reading. */
function Live({ live }) {
  if (!live) return null;
  const n = live.now;
  const memPct = (n.mem_used_kb / n.mem_total_kb) * 100;
  return (
    <div className="live" aria-live="off">
      <div className="live-row">
        <span className="t-dim">cpu</span>
        <Bar pct={n.cpu_pct ?? 0} />
        <span className="live-num">{n.cpu_pct == null ? '–' : `${n.cpu_pct.toFixed(0)}%`}</span>
        <Spark data={live.history} />
      </div>
      <div className="live-row">
        <span className="t-dim">mem</span>
        <Bar pct={memPct} />
        <span className="live-num">
          {(n.mem_used_kb / 1048576).toFixed(1)} / {(n.mem_total_kb / 1048576).toFixed(1)} GB
        </span>
      </div>
      <p className="live-meta">
        {n.cpu_temp_c != null && <span>{n.cpu_temp_c}°C</span>}
        <span>load {n.load}</span>
        <span>
          ↓ {bytes(n.rx_bps)} ↑ {bytes(n.tx_bps)}
        </span>
        {n.on_battery && <span className="t-kw">on battery</span>}
      </p>
    </div>
  );
}

const days = (s) => {
  const d = Math.floor(s / 86400);
  return d >= 1 ? `${d} day${d > 1 ? 's' : ''}` : `${Math.floor(s / 3600)} h`;
};

const MOUNTAIN = [
  '        /\\',
  '   /\\  /  \\    /\\',
  '  /  \\/    \\  /  \\',
  ' /    \\     \\/    \\',
].join('\n');

/** The server's architecture; pick a journey and watch it travel. */
function Trace() {
  const [path, setPath] = useState('request');
  return (
    <div className="trace mono">
      <div className="trace-head">
        <span>
          <span className="t-fn">$</span> trace <span className="t-dim">--path</span>
        </span>
        <div className="trace-tabs" role="group" aria-label="Choose a journey">
          {TABS.map(([p, label]) => (
            <button key={p} className={p === path ? 'is-on' : ''} aria-pressed={p === path} onClick={() => setPath(p)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <LabDiagram path={path} />
    </div>
  );
}

export default function Homelab() {
  const [ref, inView] = useInView({ threshold: 0.1 });
  const visible = useVisible();
  const live = useLabStream(inView && visible);
  const n = live?.now;
  const reading = n ? `up ${days(n.uptime_s)}` : homelab.snapshot;
  const containers =
    n?.containers != null ? `${n.healthy}/${n.containers} containers healthy` : `${homelab.containers} containers, all healthy`;

  return (
    <section id="lab" className="section lab">
      <div className="wrap">
        <SectionHead
          id="lab"
          title="the laptop in the corner"
          kicker="My client projects run on a 2012 MacBook Pro with the lid closed."
        />

        <div ref={ref} className={`lab-grid reveal ${inView ? 'in' : ''}`}>
          <div className="motd mono">
            <pre className="motd-art" aria-hidden="true">
              {MOUNTAIN}
            </pre>
            <p className="motd-hi">
              <span className="t-fn">{homelab.host}</span> <span className="t-dim">· {reading}</span>
              <span className={`motd-live ${live ? 'is-live' : ''}`} title={n ? 'streaming from the server, every 2 s' : 'last saved reading'}>
                {live ? '● live' : 'saved'}
              </span>
            </p>

            <Live live={live} />

            <dl className="motd-specs">
              {homelab.specs.map(([k, v]) => (
                <div key={k}>
                  <dt className="t-dim">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>

            <p className="motd-apps">
              <span className="t-dim">
                {containers}{' '}
              </span>
              {homelab.apps.map(([label]) => (
                <span key={label} className="motd-app">
                  <i aria-hidden="true" />
                  {label}
                </span>
              ))}
            </p>
          </div>

          <Trace />
        </div>
      </div>
    </section>
  );
}
