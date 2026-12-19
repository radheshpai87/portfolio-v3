'use client';

import { useEffect, useState } from 'react';
import { homelab, gear } from '../data';
import { useInView } from '../hooks';
import SectionHead from './SectionHead';
import './Homelab.css';

const STATUS_BASE = (process.env.NEXT_PUBLIC_LAB_STATUS_URL || 'https://status.radhesh.me').replace(/\/$/, '');
const HISTORY = 60; // two minutes at one sample every 2 s

/**
 * Streams the server's metrics while `on` (section on screen, tab visible).
 * Returns the recent samples, or an empty list (then we show the saved reading).
 */
function useLabStream(on) {
  const [samples, setSamples] = useState([]);
  useEffect(() => {
    if (!on || typeof EventSource === 'undefined') return;
    const es = new EventSource(`${STATUS_BASE}/stream`);
    es.onmessage = (e) => {
      try {
        const sample = JSON.parse(e.data);
        setSamples((s) => [...s, sample].slice(-HISTORY));
      } catch {
        /* ignore a bad frame */
      }
    };
    es.onerror = () => {
      if (es.readyState === EventSource.CLOSED) setSamples([]);
    };
    return () => es.close();
  }, [on]);
  return samples;
}

function useVisible() {
  const [v, setV] = useState(true);
  useEffect(() => {
    const f = () => setV(!document.hidden);
    f();
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, []);
  return v;
}

const speed = (n) => (n == null ? '–' : n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB/s` : `${Math.round(n / 1024)} KB/s`);
const uptime = (s) => (s >= 86400 ? `${Math.floor(s / 86400)} days` : `${Math.floor(s / 3600)} hours`);

/** Filled line chart of the recent samples; newest at the right edge. */
function Chart({ values, floor }) {
  const v = values.filter((x) => x != null);
  if (v.length < 2) return <svg className="stat-chart" viewBox="0 0 100 32" aria-hidden="true" />;
  const max = Math.max(floor, ...v) * 1.15;
  const pts = v.map((y, i) => `${(i / (v.length - 1)) * 100},${32 - (y / max) * 30}`);
  return (
    <svg className="stat-chart" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
      <polygon points={`0,32 ${pts.join(' ')} 100,32`} />
      <polyline points={pts.join(' ')} />
    </svg>
  );
}

function Stat({ label, value, unit, children }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value">
        {value}
        {unit && <small>{unit}</small>}
      </span>
      {children}
    </div>
  );
}

export default function Homelab() {
  const [ref, inView] = useInView({ threshold: 0.1 });
  const visible = useVisible();
  const samples = useLabStream(inView && visible);
  const live = samples.length > 0;
  const n = live ? samples[samples.length - 1] : homelab.saved;
  const total = n.containers ?? homelab.saved.containers;
  const healthy = n.healthy ?? total;

  return (
    <section id="lab" className="section lab">
      <div className="wrap">
        <SectionHead id="lab" title="the laptop in the corner" kicker="My client work runs on it. Lid closed." />

        <div ref={ref} className={`box mono reveal ${inView ? 'in' : ''}`}>
          <p className="box-head">
            <span className="t-fn">{homelab.host}</span>
            <span className={`box-live ${live ? 'is-live' : ''}`}>{live ? '● live' : 'last reading'}</span>
            {live && <span className="t-dim">up {uptime(n.uptime_s)}</span>}
          </p>

          <div className="stats">
            <Stat label="cpu" value={Math.round(n.cpu_pct ?? 0)} unit="%">
              <Chart values={samples.map((s) => s.cpu_pct)} floor={20} />
            </Stat>
            <Stat label="memory" value={(n.mem_used_kb / 1048576).toFixed(1)} unit={` / ${(n.mem_total_kb / 1048576).toFixed(1)} GB`}>
              <span className="stat-meter" aria-hidden="true">
                <i style={{ width: `${(n.mem_used_kb / n.mem_total_kb) * 100}%` }} />
              </span>
            </Stat>
            <Stat label="temperature" value={n.cpu_temp_c ?? '–'} unit="°C">
              <Chart values={samples.map((s) => s.cpu_temp_c)} floor={60} />
            </Stat>
            <Stat label="network" value={speed((n.rx_bps ?? 0) + (n.tx_bps ?? 0))}>
              <Chart values={samples.map((s) => (s.rx_bps ?? 0) + (s.tx_bps ?? 0))} floor={20000} />
            </Stat>
          </div>

          <div
            className="arch"
            role="img"
            aria-label="Architecture diagram: visitors connect over HTTPS to Cloudflare Edge, which routes through an outbound cloudflared tunnel with no open ports to alpine-server running web apps, databases with backups, and live telemetry containers on Alpine Linux with Tailscale and battery UPS."
          >
            <div className="arch-stage">
              <div className="arch-node">
                <span className="arch-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="13" rx="2" />
                    <path d="M8 21h8M12 17v4" />
                  </svg>
                </span>
                <div className="arch-node-text">
                  <strong>you</strong>
                  <span>visitor browser</span>
                </div>
              </div>

              <div className="arch-link" aria-hidden="true">
                <span className="arch-link-label">https</span>
                <span className="arch-link-line" />
              </div>

              <div className="arch-node arch-node--edge">
                <span className="arch-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M17.5 19H7a4.5 4.5 0 0 1-.4-8.98A5.5 5.5 0 0 1 17.3 9a4 4 0 0 1 .2 10Z" />
                  </svg>
                </span>
                <div className="arch-node-text">
                  <strong>cloudflare</strong>
                  <span>dns · tls · edge</span>
                </div>
              </div>

              <div className="arch-link arch-link--tunnel" aria-hidden="true">
                <span className="arch-link-label">cloudflared tunnel</span>
                <span className="arch-link-line" />
                <span className="arch-link-sub">outbound · 0 open ports</span>
              </div>

              <div className="arch-host">
                <div className="arch-host-head">
                  <span className="arch-host-title">
                    <i className={`arch-dot ${live ? 'is-live' : ''}`} aria-hidden="true" />
                    {homelab.host}
                  </span>
                  <span className="arch-host-badge">
                    {healthy}/{total} healthy
                  </span>
                </div>

                <div className="arch-layers">
                  <div className="arch-layer">
                    <span className="arch-layer-name">apps &amp; proxy</span>
                    <span className="arch-layer-desc">web · apis · reverse proxy</span>
                  </div>
                  <div className="arch-layer">
                    <span className="arch-layer-name">data &amp; backup</span>
                    <span className="arch-layer-desc">postgres · scheduled dumps</span>
                  </div>
                  <div className="arch-layer">
                    <span className="arch-layer-name">observability</span>
                    <span className="arch-layer-desc">sse 2 s · metrics agent</span>
                  </div>
                </div>

                <div className="arch-matrix">
                  <div className="cubes" aria-hidden="true">
                    {Array.from({ length: total }, (_, i) => (
                      <i key={i} className={i < healthy ? 'is-up' : ''} style={{ '--i': i }} />
                    ))}
                  </div>
                  <span className="arch-matrix-label">docker runtime</span>
                </div>

                <div className="arch-host-foot">
                  <span>alpine 3.24</span>
                  <span>cloudflared</span>
                  <span>tailscale</span>
                  <span>battery ups</span>
                </div>
              </div>
            </div>
          </div>

          <dl className="box-specs">
            {homelab.specs.map(([k, v]) => (
              <div key={k}>
                <dt className="stat-label">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <ul className="gear mono" aria-label="What I use">
          {gear.map((g) => (
            <li key={g.name}>
              <span className="stat-label">{g.label}</span>
              <strong>{g.name}</strong>
              <span className="gear-specs">{g.specs.join(' · ')}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
