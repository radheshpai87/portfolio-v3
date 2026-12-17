'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { projects, groups } from '../data';
import { useInView, useTilt } from '../hooks';
import SectionHead from './SectionHead';
import './Work.css';


function TerminalShot() {
  return (
    <pre className="fx-term" aria-label="Terminal session of the password manager">
      <span className="t-dim">$</span> python pass_vault.py{'\n'}
      <span className="t-fn">[?]</span> master password: <span className="t-dim">••••••••••••</span>
      {'\n'}
      <span className="t-str">[+]</span> vault unlocked <span className="t-dim">(mysql://localhost/vault)</span>
      {'\n\n'}
      <span className="t-dim">vault&gt;</span> add github.com{'\n'}
      {'  '}username: <span className="t-str">radheshpai87</span>
      {'\n'}
      {'  '}password: <span className="t-dim">••••••••</span>
      {'\n'}
      <span className="t-str">[+]</span> saved entry #4{'\n\n'}
      <span className="t-dim">vault&gt;</span> list{'\n'}
      <span className="t-dim">{'  '}id  site            user</span>
      {'\n'}
      {'  '}1   mail.google.com radz{'\n'}
      {'  '}2   linkedin.com    radheshpai{'\n'}
      {'  '}4   github.com      radheshpai87{'\n\n'}
      <span className="t-dim">vault&gt;</span> <span className="fx-term-cursor" />
    </pre>
  );
}

function Placeholder({ p }) {
  return (
    <div className="fx-ph" aria-hidden="true">
      <span className="fx-ph-kind mono">{p.kind}</span>
      <span className="fx-ph-title">{p.title}</span>
      <span className="fx-ph-sig mono">
        {p.ret} {p.sym}({p.params});
      </span>
    </div>
  );
}

// One request per package per visit, shared by every time the project is opened.
const downloads = new Map();

function WeeklyDownloads({ pkg }) {
  const [count, setCount] = useState(null);
  useEffect(() => {
    let alive = true;
    if (!downloads.has(pkg)) {
      downloads.set(
        pkg,
        fetch(`https://api.npmjs.org/downloads/point/last-week/${pkg}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((j) => j?.downloads ?? null)
          .catch(() => null)
      );
    }
    downloads.get(pkg).then((n) => alive && setCount(n));
    return () => {
      alive = false;
    };
  }, [pkg]);

  if (count == null) return null;
  return (
    <p className="fx-npm mono">
      <span aria-hidden="true">↓</span> <strong>{count.toLocaleString('en-IN')}</strong> weekly downloads on npm
    </p>
  );
}

function Detail({ p }) {
  const href = p.live || p.github;
  const Shot = href ? 'a' : 'div';
  const tilt = useTilt(4);

  return (
    <article className="fx-view" key={p.id} aria-live="polite">
      <p className="fx-view-head mono">
        {p.kind} <span className="t-dim">· {p.year}</span>
        {p.private && <span className="fx-badge">client · closed source</span>}
      </p>

      <h3 className="fx-title">{p.title}</h3>
      {p.npm && <WeeklyDownloads pkg={p.npm} />}
      {p.production && (
        <p className="fx-prod mono">
          <span className="fx-prod-dot" aria-hidden="true" /> in production ·{' '}
          <a href={p.production.href} target="_blank" rel="noopener noreferrer">
            {p.production.label} <span aria-hidden="true">↗</span>
          </a>{' '}
          <span className="t-dim">· {p.production.note}</span>
        </p>
      )}
      {(p.award || p.event) && (
        <p className={`fx-award mono ${p.award ? 'is-win' : ''}`}>
          <span aria-hidden="true">{p.award ? '★' : '◆'}</span> {p.award || p.event}
        </p>
      )}
      <code className="fx-sig">
        <span className="t-ty">{p.ret}</span> <span className="t-fn">{p.sym}</span>
        <span className="t-dim">(</span>
        {p.params === 'void' ? <span className="t-kw">void</span> : <span>{p.params}</span>}
        <span className="t-dim">);</span>
        {p.comment && <span className="t-cm"> {p.comment}</span>}
      </code>

      <Shot
        className="fx-shot tilt"
        {...tilt}
        {...(href ? { href, target: '_blank', rel: 'noopener noreferrer', 'aria-label': `Open ${p.title}` } : {})}
      >
        <div className="fx-shot-bar mono" aria-hidden="true">
          <span className="fx-shot-dots">
            <i />
            <i />
            <i />
          </span>
          <span className="fx-shot-url">{(p.live || p.github || (p.id === 'pwm' ? 'tty1 · illustrative session' : `~/projects/${p.sym}`)).replace(/^https?:\/\//, '')}</span>
        </div>
        <div className="fx-shot-img" style={p.image ? { '--shot': `url(${p.image})` } : undefined}>
          {p.image ? (
            <img src={p.image} alt={`Screenshot of ${p.title}`} loading="lazy" decoding="async" />
          ) : p.id === 'pwm' ? (
            <TerminalShot />
          ) : (
            <Placeholder p={p} />
          )}
          {href && (
            <span className="fx-shot-open mono" aria-hidden="true">
              open ↗
            </span>
          )}
        </div>
      </Shot>

      <div className="fx-body">
        <p className="fx-desc">{p.description}</p>

        <div className="fx-imports mono">
          <div className="fx-imports-head t-cm">; imports</div>
          <ul>
            {p.tech.map((t) => (
              <li key={t}>
                <span className="t-kw">call</span> {t}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="fx-actions">
        <a
          className="btn"
          href={p.github || undefined}
          target="_blank"
          rel="noopener noreferrer"
          aria-disabled={!p.github}
          tabIndex={p.github ? undefined : -1}
        >
          {p.github ? 'source' : p.private ? 'source: private' : 'source: on request'} <span className="arr" aria-hidden="true">↗</span>
        </a>
        <a
          className="btn btn--solid"
          href={p.live || undefined}
          target="_blank"
          rel="noopener noreferrer"
          aria-disabled={!p.live}
          tabIndex={p.live ? undefined : -1}
        >
          {p.live ? 'run live' : 'no live build'} <span className="arr" aria-hidden="true">↗</span>
        </a>
        {p.links?.map(([label, href]) => (
          <a key={href} className="btn" href={href} target="_blank" rel="noopener noreferrer">
            {label} <span className="arr" aria-hidden="true">↗</span>
          </a>
        ))}
      </div>
    </article>
  );
}

const norm = (s) => s.toLowerCase();
const matches = (p, q) =>
  !q || [p.title, p.sym, p.kind, ...p.tech].some((t) => norm(t).includes(q));

export default function Work({ selected, onSelect }) {
  const [ref, inView] = useInView({ threshold: 0.1 });
  const listRef = useRef(null);
  const filterRef = useRef(null);
  const [query, setQuery] = useState('');
  const q = norm(query.trim());
  const list = useMemo(() => projects.filter((p) => matches(p, q)), [q]);

  const p = projects.find((x) => x.id === selected) ?? projects[0];
  const idx = list.findIndex((x) => x.id === p.id);

  // Press "/" anywhere in this section to jump to the filter.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== '/' || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      const r = document.getElementById('work')?.getBoundingClientRect();
      if (!r || r.bottom < 0 || r.top > window.innerHeight) return;
      e.preventDefault();
      filterRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const move = (d) => {
    if (!list.length) return;
    const next = idx < 0 ? 0 : (idx + d + list.length) % list.length;
    onSelect(list[next].id);
    const btn = listRef.current?.querySelectorAll('button')[next];
    btn?.focus({ preventScroll: true });
    btn?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  const onKey = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'j' || e.key === 'ArrowRight') {
      e.preventDefault();
      move(1);
    } else if (e.key === 'ArrowUp' || e.key === 'k' || e.key === 'ArrowLeft') {
      e.preventDefault();
      move(-1);
    }
  };

  const onFilterKey = (e) => {
    if (e.key === 'Enter' && list[0]) {
      onSelect(list[0].id);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      listRef.current?.querySelector('button')?.focus();
    } else if (e.key === 'Escape') {
      setQuery('');
    }
  };

  return (
    <section id="work" className="section work">
      <div className="wrap">
        <SectionHead
          id="work"
          title="selected work"
        />

        <div ref={ref} className={`fx reveal ${inView ? 'in' : ''}`}>
          <div className="fx-list">
            <div className="fx-list-head mono">
              <span>functions</span>
              <span className="t-dim">
                {list.length}/{projects.length}
              </span>
            </div>
            <label className="fx-filter mono">
              <span className="t-dim" aria-hidden="true">
                /
              </span>
              <input
                ref={filterRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onFilterKey}
                placeholder="filter: name, tech…"
                aria-label="Filter projects by name or technology"
              />
              {query && (
                <button className="fx-filter-x" onClick={() => setQuery('')} aria-label="Clear filter">
                  ✕
                </button>
              )}
            </label>
            <ul ref={listRef} onKeyDown={onKey} aria-label="Projects">
              {list.map((x, i) => (
                <li key={x.id}>
                  {!q && x.group !== list[i - 1]?.group && (
                    <span className="fx-group mono">{groups.find((g) => g.id === x.group)?.label}</span>
                  )}
                  <button
                    className={`fx-item ${x.id === p.id ? 'is-sel' : ''}`}
                    aria-current={x.id === p.id ? 'true' : undefined}
                    onClick={() => onSelect(x.id)}
                  >
                    <span className="fx-sym mono">
                      {x.sym}
                      {x.award && (
                        <span className="fx-star" title={x.award}>
                          {' '}★
                        </span>
                      )}
                    </span>
                    <span className="fx-name">
                      {x.title}
                      {x.production && (
                        <span className="fx-live" title={`in production at ${x.production.label}`}>
                          {' '}● live
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              ))}
              {!list.length && <li className="fx-empty mono">; no symbols match "{query}"</li>}
            </ul>
            <div className="fx-list-foot mono">
              <kbd>↑</kbd>
              <kbd>↓</kbd> step <span className="t-dim">·</span> <kbd>/</kbd> filter
            </div>
          </div>

          <Detail p={p} />
        </div>
      </div>
    </section>
  );
}
