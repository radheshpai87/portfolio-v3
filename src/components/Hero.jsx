'use client';

import { useEffect, useState } from 'react';
import { profile, projects, openSource } from '../data';
import { useInView, useReducedMotion } from '../hooks';
import { useSectionPager } from '../useSectionPager';
import Portrait from './Portrait';
import Work from './Work';
import About from './About';
import Stack from './Stack';
import Log from './Log';
import Contact from './Contact';
import Homelab from './Homelab';
import './Hero.css';

const LEET = { A: '4', E: '3', S: '5', I: '1' };

function Word({ word, offset }) {
  return (
    <span className="name-word">
      {Array.from(word).map((ch, i) => (
        <span className="ch" key={i} style={{ '--i': offset + i }}>
          <span className="ch-in">
            <span>{ch}</span>
            <span className="ch-alt">{LEET[ch] ?? ch}</span>
          </span>
        </span>
      ))}
    </span>
  );
}

function Uptime() {
  const [s, setS] = useState(0);
  useEffect(() => {
    const t0 = Date.now();
    const id = setInterval(() => setS(Math.floor((Date.now() - t0) / 1000)), 1000);
    return () => clearInterval(id);
  }, []);
  const m = Math.floor(s / 60);
  return (
    <>
      {m ? `${m} min${m > 1 ? 's' : ''}, ` : ''}
      {s % 60} sec<span className="t-dim"> on this page</span>
    </>
  );
}

const PS1 = (
  <>
    <span className="t-fn">radz</span>
    <span className="t-dim">@</span>portfolio<span className="t-dim">:</span>
    <span className="t-ty">~</span>
    <span className="t-dim">$</span>
  </>
);

// Each section prints below the last one, like command output, as you scroll down.
const SECTIONS = [
  { id: 'work', cmd: 'ls ~/work' },
  { id: 'about', cmd: 'cat about.md' },
  { id: 'stack', cmd: 'ls ~/stack' },
  { id: 'log', cmd: 'git log' },
  { id: 'lab', cmd: 'ssh radz@alpine-server' },
  { id: 'contact', cmd: './contact.sh' },
];

const PRS = openSource.reduce((n, o) => n + o.prs.length, 0);

/** One command's output. Always on the page; its command types itself when it scrolls into view. */
function Out({ cmd, children }) {
  const [ref, seen] = useInView({ threshold: 0, rootMargin: '0px 0px -12% 0px' });
  return (
    <div ref={ref} className={`out ${seen ? 'is-in' : ''}`}>
      <p className="term-line" aria-hidden="true">
        {PS1} <span className="typed" style={{ '--n': cmd.length }}>{cmd}</span>
      </p>
      {children}
    </div>
  );
}

export default function Hero() {
  useSectionPager();
  const reduced = useReducedMotion();
  const [run, setRun] = useState(false);
  const [selected, setSelected] = useState(projects[0].id);

  useEffect(() => {
    const t = requestAnimationFrame(() => setRun(true));
    return () => cancelAnimationFrame(t);
  }, []);

  // Picking a project from the skills list jumps back up to it.
  const pick = (id) => {
    setSelected(id);
    document.getElementById('work')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
  };

  const renderSection = (id) => {
    switch (id) {
      case 'work':
        return <Work selected={selected} onSelect={setSelected} />;
      case 'about':
        return <About />;
      case 'stack':
        return <Stack onSelect={pick} />;
      case 'log':
        return <Log />;
      case 'lab':
        return <Homelab />;
      case 'contact':
        return <Contact />;
      default:
        return null;
    }
  };

  const rows = [
    ['role', <>{profile.position} <span className="t-dim">@</span> {profile.company}</>],
    ['club', <>President <span className="t-dim">@</span> YENTECH <span className="t-dim">· ran 4 hackathons & Google Cloud events</span></>],
    ['aws', <>Chief Advisor <span className="t-dim">@</span> AWS Student Builder Group <span className="t-dim">· inaugural speaker</span></>],
    ['kernel', <>B.Tech CSE <span className="t-dim">· Yenepoya · CGPA 9.43 · class of 2028</span></>],
    [
      'packages',
      <>
        {projects.length} projects <span className="t-dim">·</span> {PRS} open-source PRs merged
      </>,
    ],
    ['wins', '1st @ Srinathon 2.0 · 3 prizes @ CodeSangram 3.0 · 2nd @ Singularity'],
    ['uptime', <Uptime />],
    [
      'contact',
      <a className="neo-link" href={`mailto:${profile.email}`}>
        {profile.email}
      </a>,
    ],
  ];

  return (
    <section id="top" className={`hero ${run ? 'is-run' : ''}`} aria-labelledby="hero-name">
      <div className="wrap">
        <div className="term">
          <div className="term-bar mono" aria-hidden="true">
            <span className="term-dots">
              <i />
              <i />
              <i />
            </span>
            <span className="term-title">radz@{profile.domain}: ~</span>
            <span className="term-meta">zsh</span>
          </div>

          <div className="term-body mono">
            <div className="first-screen">
              <p className="term-line" aria-hidden="true">
                {PS1} <span className="typed">neofetch</span>
              </p>

              <div className="neo">
                <div className="neo-art">
                  <Portrait start={run} delay={reduced ? 0 : 520} />
                  <p className="neo-cap t-dim" aria-hidden="true">
                    hover to see me in colour
                  </p>
                </div>

                <div className="neo-info">
                  <p className="neo-row neo-user" style={{ '--r': 0 }}>
                    <span className="t-fn">radhesh</span>
                    <span className="t-dim">@</span>
                    <span className="t-fn">{profile.domain}</span>
                  </p>

                  <h1
                    id="hero-name"
                    className="hero-name"
                    aria-label={profile.name}
                    style={{ '--r': 1 }}
                  >
                    <Word word="RADHESH" offset={0} />
                    <Word word="PAI" offset={7} />
                  </h1>

                  <p className="neo-row t-dim neo-sep" style={{ '--r': 2 }} aria-hidden="true">
                    {'─'.repeat(30)}
                  </p>

                  <dl className="neo-dl">
                    {rows.map(([k, v], i) => (
                      <div className="neo-row" key={k} style={{ '--r': i + 3 }}>
                        <dt className="t-fn">{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))}
                  </dl>

                  <div className="neo-row neo-blocks" style={{ '--r': rows.length + 3 }} aria-hidden="true">
                    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                      <i key={i} style={{ '--k': i }} />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="session">
              {SECTIONS.map((sec) => (
                <Out key={sec.id} cmd={sec.cmd}>
                  {renderSection(sec.id)}
                </Out>
              ))}
            </div>

            <p className="term-line term-end" aria-hidden="true">
              {PS1} <span className="cursor" />
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
