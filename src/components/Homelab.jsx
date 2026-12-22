'use client';

import { useCallback, useEffect, useState } from 'react';
import { homelab } from '../data';
import { useInView, useMedia, useReducedMotion } from '../hooks';
import SectionHead from './SectionHead';
import Devices from './Devices';
import { SERVICES } from '../three/labLayout';
import LabBoard from './LabBoard';
import LabStills from './LabStills';
import './Homelab.css';

const STATUS_BASE = (process.env.NEXT_PUBLIC_LAB_STATUS_URL || 'https://status.radhesh.me').replace(/\/$/, '');

function useLabStream(on) {
  const [sample, setSample] = useState(null);
  useEffect(() => {
    if (!on || typeof EventSource === 'undefined') return;
    const es = new EventSource(`${STATUS_BASE}/stream`);
    es.onmessage = (e) => {
      try {
        setSample(JSON.parse(e.data));
      } catch {
        /* ignore malformed frame */
      }
    };
    es.onerror = () => {
      if (es.readyState === EventSource.CLOSED) setSample(null);
    };
    return () => es.close();
  }, [on]);
  return sample;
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

/** True once the page has loaded and gone quiet: time to build the 3D models, before anyone scrolls to them. */
function useSettled() {
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    let timer = 0;
    const later = () => {
      timer = setTimeout(() => (window.requestIdleCallback ?? setTimeout)(() => setSettled(true)), 1200);
    };
    if (document.readyState === 'complete') later();
    else window.addEventListener('load', later, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('load', later);
    };
  }, []);
  return settled;
}

const speed = (n) => (n == null ? '–' : n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB/s` : `${Math.round(n / 1024)} KB/s`);
const uptime = (s) => (s >= 86400 ? `${Math.floor(s / 86400)}d` : `${Math.floor(s / 3600)}h`);

const MODES = [
  { id: 'all', label: 'everything', info: 'Each chip is something this laptop runs. Pick one to follow a request to it.' },
  { id: 'request', label: 'request', info: 'Visitors reach Cloudflare, then come down a tunnel the laptop dialled out itself, so no port is open to the internet.' },
  { id: 'stats', label: 'live stats', info: 'lab_status reads the kernel every 2 seconds and streams it to this page. The CPU, memory, battery and fans follow it.' },
  { id: 'backup', label: 'backup', info: 'Client databases are dumped and encrypted every night.' },
  { id: 'admin', label: 'admin', info: 'I get in over Tailscale, a private WireGuard network. Beszel watches the host and its containers.' },
];

export default function Homelab() {
  const [sectionRef, inView] = useInView({ threshold: 0.05 });
  const near = useSettled();
  const [stageRef, stageInView] = useInView({ threshold: 0.35 });
  const reduced = useReducedMotion();
  const [noGL, setNoGL] = useState(false);
  const onFail = useCallback(() => setNoGL(true), []);
  const flat = useMedia('(max-width: 860px)') || noGL;
  const visible = useVisible();
  const sample = useLabStream(inView && visible);
  const [cover, setCover] = useState(null); // null until the visitor touches it
  const [mode, setMode] = useState('all');
  const [svc, setSvc] = useState(null);

  const open = cover === null ? stageInView || reduced : !cover;
  const live = sample !== null;
  const n = { ...homelab.saved, ...sample };
  const info = (svc ? SERVICES : MODES).find((x) => x.id === (svc ?? mode)).info;

  return (
    <section id="lab" ref={sectionRef} className="section lab">
      <div className="wrap">
        <SectionHead id="lab" title="the laptop in the corner" kicker="My client work runs on it. Lid closed." />

        {flat ? (
          <LabStills n={n} days={live ? Math.floor(n.uptime_s / 86400) : 0} />
        ) : (
          <>
            <div ref={stageRef}>
              <LabBoard
                near={near}
                reduced={reduced}
                onFail={onFail}
                n={n}
                live={live}
                up={live ? `up ${uptime(n.uptime_s)}` : 'last reading'}
                net={speed((n.rx_bps ?? 0) + (n.tx_bps ?? 0))}
                mode={mode}
                svc={svc}
                open={open}
                onPick={(id) => setSvc((s) => (s === id ? null : id))}
              />
            </div>
            <div className="lab-foot mono">
                <div className="lab-modes" role="group" aria-label="What to trace">
                  {MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={!svc && mode === m.id}
                      onClick={() => {
                        setMode(m.id);
                        setSvc(null);
                      }}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <button type="button" className="lab-cover" onClick={() => setCover(open)}>
                  {open ? 'put the cover back' : 'take the cover off'}
                </button>
                <p aria-live="polite">{info}</p>
              </div>
              <dl className="sr-only">
                {homelab.specs.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            <Devices near={near} reduced={reduced} onFail={onFail} />
          </>
        )}
      </div>
    </section>
  );
}
