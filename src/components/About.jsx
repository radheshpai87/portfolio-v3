'use client';

import { openSource, projects } from '../data';
import { useInView } from '../hooks';
import SectionHead from './SectionHead';
import './About.css';

const prs = openSource.reduce((n, o) => n + o.prs.length, 0);

// Field layout of the struct. Offsets are computed from sizes so they stay honest.
const FIELDS = [
  { type: 'char', size: 12, arr: true, name: 'name', val: <span className="t-str">"Radhesh Pai"</span> },
  { type: 'char', size: 16, arr: true, name: 'role', val: <span className="t-str">"Technical Lead"</span> },
  {
    type: 'org_t',
    size: 8,
    name: 'at',
    val: (
      <>
        <span className="t-str">"Freelanzzers Tech"</span>
      </>
    ),
  },
  { type: 'char', size: 16, arr: true, name: 'club', val: <span className="t-str">"President, YENTECH"</span> },
  { type: 'char', size: 24, arr: true, name: 'advises', val: <span className="t-str">"AWS Student Builder Group"</span> },
  { type: 'geo_t', size: 8, name: 'based', val: <span className="t-str">"Mangalore, IN"</span> },
  { type: 'geo_t', size: 8, name: 'grew_up', val: <span className="t-str">"Abu Dhabi, AE"</span> },
  {
    type: 'edu_t',
    size: 16,
    name: 'study',
    val: (
      <>
        <span className="t-str">"B.Tech CSE"</span> <span className="t-cm">/* Yenepoya, class of 2028 */</span>
      </>
    ),
  },
  {
    type: 'u8',
    size: 4,
    arr: true,
    name: 'langs',
    val: (
      <>
        <span className="t-dim">{'{'}</span> EN, HI, KOK, KN <span className="t-dim">{'}'}</span>
      </>
    ),
  },
  { type: 'float', size: 4, name: 'cgpa', val: <span className="t-num">9.43</span> },
  { type: 'u16', size: 2, name: 'projects', val: <span className="t-num">{projects.length}</span> },
  { type: 'u16', size: 2, name: 'merged_prs', val: <span className="t-num">{prs}</span> },
];

let off = 0;
const LAYOUT = FIELDS.map((f) => {
  const row = { ...f, off };
  off += f.size;
  return row;
});
const SIZE = off;

const h = (n) => '+0x' + n.toString(16).toUpperCase().padStart(2, '0');

export default function About() {
  const [ref, inView] = useInView({ threshold: 0.12 });

  return (
    <section id="about" className="section about">
      <div className="wrap">
        <SectionHead id="about" title="about" />

        <div ref={ref} className={`about-grid ${inView ? 'in' : ''}`}>
          <div className="about-prose">
            <p className="about-big reveal" style={{ '--d': '0ms' }}>
              I'm Radhesh, a CSE student in Mangalore who grew up in Abu Dhabi. I build software people actually run,
              and take things apart to see how they work.
            </p>
            <dl className="about-lines">
              <div className="reveal" style={{ '--d': '100ms' }}>
                <dt className="mono">build</dt>
                <dd>
                  As <b>Technical Lead at Freelanzzers Tech</b>, I ship products local businesses run on: restaurant
                  ordering, retail billing, and a clinic system that's live at a real clinic. Mostly{' '}
                  <b>Next.js, TypeScript, Python and PostgreSQL</b>, self-hosted in Docker on a 2012 MacBook.
                </dd>
              </div>
              <div className="reveal" style={{ '--d': '180ms' }}>
                <dt className="mono">lead</dt>
                <dd>
                  <b>President of YENTECH</b>, my college's tech club, where I've run hackathons and Google Cloud
                  events, and <b>Chief Advisor</b> to the AWS Student Builder Group.
                </dd>
              </div>
              <div className="reveal" style={{ '--d': '260ms' }}>
                <dt className="mono">break</dt>
                <dd>
                  Security-first by habit. I read binaries for fun and I'm working through ethical hacking and reverse
                  engineering, which is why this site looks like a terminal.
                </dd>
              </div>
            </dl>
          </div>

          <figure className="struct reveal" style={{ '--d': '150ms' }}>
            <figcaption className="struct-head mono">
              <span>
                <span className="t-dim">types.h</span> — struct radhesh
              </span>
              <span className="t-dim">sizeof = 0x{SIZE.toString(16).toUpperCase()}</span>
            </figcaption>
            <div className="struct-body mono">
              <div className="struct-line">
                <span className="t-kw">struct</span> <span className="t-ty">radhesh</span> <span className="t-dim">{'{'}</span>
              </div>
              <table>
                <caption className="sr-only">Facts about Radhesh, laid out as a C struct</caption>
                <tbody>
                  {LAYOUT.map((f, i) => (
                    <tr key={f.name} style={{ '--d': `${300 + i * 70}ms` }}>
                      <td className="s-off">{h(f.off)}</td>
                      <td className="s-ty">
                        <span className="t-ty">{f.type}</span>
                      </td>
                      <td className="s-name">
                        {f.name}
                        {f.arr && <span className="t-dim">[{f.size}]</span>}
                      </td>
                      <td className="s-val">
                        <span className="t-dim">= </span>
                        {f.val}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="struct-line">
                <span className="t-dim">{'};'}</span>
              </div>
            </div>
          </figure>
        </div>
      </div>
    </section>
  );
}
