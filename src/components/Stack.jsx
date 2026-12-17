'use client';

import { useState } from 'react';
import { modules, projects } from '../data';
import { useInView } from '../hooks';
import SectionHead from './SectionHead';
import './Stack.css';

const bySym = Object.fromEntries(projects.map((p) => [p.id, p]));

function Module({ m, index, onJump }) {
  const [hot, setHot] = useState(null);
  const sym = m.symbols.find((s) => s.name === hot);
  const refs = sym ? sym.xrefs.map((id) => bySym[id]).filter(Boolean) : [];

  return (
    <article className="mod reveal" style={{ '--d': `${index * 80}ms` }} onPointerLeave={() => setHot(null)}>
      <header className="mod-head mono">
        <span className="mod-lib">{m.lib}</span>
        <span className="t-dim">{m.note}</span>
      </header>

      <ol className="mod-syms mono">
        {m.symbols.map((s) => (
          <li key={s.name}>
            <button
              className={`sym ${hot === s.name ? 'is-hot' : ''}`}
              onPointerEnter={() => setHot(s.name)}
              onFocus={() => setHot(s.name)}
              onClick={() => setHot(s.name)}
              aria-describedby={`xr-${index}`}
            >
              <span className="sym-name">{s.name}</span>
              {s.tag && <span className="sym-tag">{s.tag}</span>}
              <span className="sym-x" aria-label={`${s.xrefs.length} projects`}>
                {s.xrefs.length ? `${s.xrefs.length}×` : '·'}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <footer className="mod-xr mono" id={`xr-${index}`} aria-live="polite">
        {/* lifted out of the flow, so a long list never changes the card's height */}
        <div className={`mod-xr-in ${refs.length ? 'has-refs' : ''}`}>
        {!sym && <span className="t-dim">; hover a symbol for xrefs</span>}
        {sym && refs.length === 0 && <span className="t-dim">; {sym.name}: used outside these projects</span>}
        {refs.length > 0 && (
          <>
            <span className="t-dim">xrefs →</span>
            {refs.map((p) => (
              <button key={p.id} className="xr" onClick={() => onJump(p.id)}>
                {p.sym}
              </button>
            ))}
          </>
        )}
        </div>
      </footer>
    </article>
  );
}

export default function Stack({ onSelect }) {
  const [ref, inView] = useInView({ threshold: 0.08 });

  const jump = (id) => {
    onSelect(id);
  };

  return (
    <section id="stack" className="section stack">
      <div className="wrap">
        <SectionHead
          id="stack"
          title="the stack"
          kicker="Hover a skill to see where I used it."
        />
        <div ref={ref} className={`mods ${inView ? 'in' : ''}`}>
          {modules.map((m, i) => (
            <Module key={m.lib} m={m} index={i} onJump={jump} />
          ))}
        </div>
      </div>
    </section>
  );
}
