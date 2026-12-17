import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { commits, branches, certs, openSource } from '../data';
import { useInView, useMedia } from '../hooks';
import SectionHead from './SectionHead';
import './Log.css';

const NODE_Y = 19; // node sits this far from the top of each row
const MAIN = { id: 'main', lane: 0, color: 'var(--accent)' };
const laneOf = (c) => (branches.find((b) => b.id === c.branch) ?? MAIN).lane;
const colorOf = (id) => (branches.find((b) => b.id === id) ?? MAIN).color;

// Where each branch starts and ends, as row indices (rows are newest first).
const SPANS = branches.map((b) => {
  const rows = commits.map((c, i) => (c.branch === b.id ? i : -1)).filter((i) => i >= 0);
  return {
    ...b,
    tip: rows[0], // topmost commit on the branch
    fork: commits.findIndex((c) => c.hash === b.from), // main commit it leaves from (below)
    merge: b.to ? commits.findIndex((c) => c.hash === b.to) : -1, // main commit it joins (above)
  };
});

/** This row's slice of the commit graph: every lane that passes through it. */
function Graph({ c, i, gap, focus }) {
  const X = (lane) => 10 + lane * gap;
  const last = i === commits.length - 1;
  const x0 = X(0);
  const segs = [];

  for (const b of SPANS) {
    const x = X(b.lane);
    const top = b.merge >= 0 ? b.merge : b.tip; // where the lane begins (from the top)
    const style = { '--lc': b.color, opacity: focus && focus !== b.id ? 0.15 : undefined };
    if (i < top || i > b.fork) continue;

    if (i === b.merge) {
      // joins main here: curve from below into this node
      segs.push(
        <svg key={b.id + 'm'} className="g-curve" style={{ ...style, top: 0 }} width={x + 2} height={NODE_Y + 26}>
          <path d={`M${x} ${NODE_Y + 26} C ${x} ${NODE_Y + 8}, ${x0} ${NODE_Y + 12}, ${x0} ${NODE_Y}`} />
        </svg>,
        <span key={b.id + 'ml'} className="g-line" style={{ ...style, left: x, top: NODE_Y + 25, bottom: 0 }} />
      );
    } else if (i === b.fork) {
      // leaves main here: curve from this node up into the lane
      segs.push(
        <svg key={b.id + 'f'} className="g-curve" style={{ ...style, top: 0 }} width={x + 2} height={NODE_Y}>
          <path d={`M${x0} ${NODE_Y} C ${x0} ${NODE_Y - 12}, ${x} ${NODE_Y - 10}, ${x} 0`} />
        </svg>
      );
    } else if (i === top) {
      // open branch tip: the lane starts at this commit's node
      segs.push(<span key={b.id} className="g-line" style={{ ...style, left: x, top: NODE_Y, bottom: 0 }} />);
    } else {
      segs.push(<span key={b.id} className="g-line" style={{ ...style, left: x, top: 0, bottom: 0 }} />);
    }
  }

  const lane = laneOf(c);
  return (
    <div className="g" aria-hidden="true" style={{ width: X(SPANS.length) + 4 }}>
      <span
        className="g-line"
        style={{
          '--lc': MAIN.color,
          left: x0,
          top: i === 0 ? NODE_Y : 0,
          bottom: last ? `calc(100% - ${NODE_Y}px)` : 0,
          opacity: focus && focus !== 'main' ? 0.15 : undefined,
        }}
      />
      {segs}
      <span
        className={`g-node ${lane ? 'g-node--br' : ''} ${c.type === 'merge' ? 'g-node--merge' : ''} ${i === 0 ? 'g-node--head' : ''}`}
        style={{ '--lc': colorOf(c.branch), left: X(lane), top: NODE_Y, opacity: focus && focus !== c.branch ? 0.25 : undefined }}
      />
    </div>
  );
}

/** A year divider between rows: every lane that is open here just passes straight through. */
function Pass({ i, gap, focus }) {
  const X = (lane) => 10 + lane * gap;
  return (
    <div className="g g--pass" aria-hidden="true" style={{ width: X(SPANS.length) + 4 }}>
      <span
        className="g-line"
        style={{ '--lc': MAIN.color, left: X(0), top: 0, bottom: 0, opacity: focus && focus !== 'main' ? 0.15 : undefined }}
      />
      {SPANS.filter((b) => (b.merge >= 0 ? b.merge : b.tip) <= i - 1 && b.fork >= i).map((b) => (
        <span
          key={b.id}
          className="g-line"
          style={{ '--lc': b.color, left: X(b.lane), top: 0, bottom: 0, opacity: focus && focus !== b.id ? 0.15 : undefined }}
        />
      ))}
    </div>
  );
}

// Year of each row; undated rows inherit the one above.
const YEARS = (() => {
  let last = '';
  return commits.map((c) => {
    const y = c.date === 'now' ? String(new Date().getFullYear()) : c.date?.match(/\d{4}/g)?.pop();
    if (y) last = y;
    return last;
  });
})();

/** A fanned stack of photos that follows the pointer while a commit is hovered. */
function PhotoStack({ photos, at }) {
  if (!photos || !at) return null;
  const w = Math.min(260, window.innerWidth * 0.6);
  // keep the stack on screen: flip left of the cursor near the right edge
  const left = at.x + w + 60 > window.innerWidth ? at.x - w - 40 : at.x + 28;
  const top = Math.min(Math.max(at.y - 120, 12), window.innerHeight - w * 1.35 - 12);
  return createPortal(
    <div className="pstack" style={{ left, top, width: w }} aria-hidden="true">
      {photos.slice(0, 4).map(([src], i) => (
        <img key={src} src={src} alt="" style={{ '--i': i, '--n': photos.length }} decoding="async" />
      ))}
    </div>,
    document.body
  );
}

const TYPE = {
  wip: 'wip',
  merge: 'merge',
  pr: 'pr',
  win: 'win',
  event: 'event',
  talk: 'talk',
  build: 'build',
  feat: 'feat',
  init: 'init',
  release: 'release',
  root: 'root',
};

export default function Log() {
  const [ref, inView] = useInView({ threshold: 0.08 });
  const [hover, setHover] = useState(null); // { hash, x, y }
  const active = hover && commits.find((c) => c.hash === hover.hash);

  // Tap elsewhere (touch) or scroll away closes the stack.
  useEffect(() => {
    if (!hover) return;
    const close = () => setHover(null);
    window.addEventListener('scroll', close, { passive: true });
    return () => window.removeEventListener('scroll', close);
  }, [hover]);

  const photoProps = (c) =>
    c.photos
      ? {
          onPointerMove: (e) => e.pointerType === 'mouse' && setHover({ hash: c.hash, x: e.clientX, y: e.clientY }),
          onPointerLeave: (e) => e.pointerType === 'mouse' && setHover(null),
          onClick: (e) => {
            if (e.target.closest('a')) return;
            setHover((h) => (h?.hash === c.hash ? null : { hash: c.hash, x: e.clientX, y: e.clientY }));
          },
          onFocus: (e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setHover({ hash: c.hash, x: r.left + r.width * 0.55, y: r.top + 20 });
          },
          onBlur: () => setHover(null),
          tabIndex: 0,
          'aria-label': `${c.msg}. Has ${c.photos.length} photo${c.photos.length > 1 ? 's' : ''}.`,
        }
      : {};
  const narrow = useMedia('(max-width: 640px)');
  const gap = narrow ? 14 : 22;
  const [focus, setFocus] = useState(null); // highlight one branch

  return (
    <section id="log" className="section log">
      <div className="wrap">
        <SectionHead
          id="log"
          title="commit history"
          kicker="Milestones on main. Everything else on its own branch."
        />

        <div ref={ref} className={`gitlog ${inView ? 'in' : ''}`}>
          <div className="gitlog-cmd mono">
            <span className="t-fn">$</span> git log --graph --oneline --decorate <span className="t-dim">--all</span>
            <span className="gitlog-legend" role="group" aria-label="Highlight a branch">
              {[MAIN, ...branches].map((b) => (
                <button
                  key={b.id}
                  style={{ '--lc': b.color }}
                  className={focus === b.id ? 'is-on' : ''}
                  aria-pressed={focus === b.id}
                  onClick={() => setFocus((f) => (f === b.id ? null : b.id))}
                >
                  <i aria-hidden="true" />
                  {b.id}
                </button>
              ))}
            </span>
          </div>

          <ol className="gitlog-rows">
            {commits.map((c, i) => [
              YEARS[i] !== YEARS[i - 1] && i > 0 && (
                <li key={'y' + YEARS[i]} className="yr" aria-hidden="true">
                  <Pass i={i} gap={gap} focus={focus} />
                  <span className="yr-label mono">{YEARS[i]}</span>
                </li>
              ),
              <li
                key={c.hash}
                className={`row ${laneOf(c) ? 'row--br' : ''} ${c.photos ? 'row--photos' : ''} ${hover?.hash === c.hash ? 'is-hot' : ''} ${focus && focus !== c.branch ? 'is-dim' : ''}`}
                style={{ '--d': `${i * 50}ms`, '--lc': colorOf(c.branch) }}
                {...photoProps(c)}
              >
                <Graph c={c} i={i} gap={gap} focus={focus} />

                <div className="row-main">
                  <div className="row-line mono">
                    <span className="row-hash">{c.hash}</span>
                    {c.refs?.map((r) => (
                      <span className="row-ref" key={r}>
                        {r}
                      </span>
                    ))}
                    <span className={`row-type row-type--${c.type}`}>{c.type === 'win' ? '★' : `${TYPE[c.type]}:`}</span>
                    {c.href ? (
                      <a className="row-msg row-pr" href={c.href} target="_blank" rel="noopener noreferrer">
                        {c.msg} <span aria-hidden="true">↗</span>
                      </a>
                    ) : (
                      <span className="row-msg">{c.msg}</span>
                    )}
                    {c.photos && (
                      <span className="row-cam" title="hover for photos">
                        {c.photos.length} photo{c.photos.length > 1 ? 's' : ''}
                      </span>
                    )}
                    {c.date && c.date !== 'now' && <span className="row-date">{c.date}</span>}
                  </div>
                  {c.body && <p className="row-body">{c.body}</p>}
                </div>
              </li>,
            ])}
          </ol>

          <PhotoStack photos={active?.photos} at={hover} />

          <div className="oss mono">
            <div>
              <span className="t-fn">$</span> gh pr list --author radheshpai87 --state merged{' '}
              <span className="t-dim"># open source</span>
            </div>
            {openSource.map((o) => (
              <details key={o.repo} className="oss-repo">
                <summary>
                  <a href={o.url} target="_blank" rel="noopener noreferrer" className="oss-name">
                    {o.repo}
                  </a>
                  <span className="oss-dots" aria-hidden="true" />
                  <span className="oss-meta">
                    <span className="t-fn">★{o.stars}</span> <span className="t-dim">·</span> {o.prs.length} PR
                    {o.prs.length > 1 ? 's' : ''} merged
                  </span>
                </summary>
                <ul>
                  {o.prs.map(([n, t]) => (
                    <li key={n}>
                      <a href={`https://github.com/${o.repo}/pull/${n}`} target="_blank" rel="noopener noreferrer">
                        <span className="t-dim">#{n}</span> {t}
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>

          <div className="gitlog-tags mono">
            <div>
              <span className="t-fn">$</span> git tag -l <span className="t-dim">'cert/*'</span>
            </div>
            <ul>
              {certs.map((t) => (
                <li key={t}>
                  <span className="tag-ico" aria-hidden="true">
                    ◆
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
