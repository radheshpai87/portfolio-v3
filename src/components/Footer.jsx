'use client';

import { profile } from '../data';
import './Footer.css';

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="foot-mark" aria-hidden="true">
          R4DH35H
        </div>

        <p className="blame mono">
          <span className="blame-sw" aria-hidden="true" />
          <span>
            <span className="t-dim">git blame --accent →</span> <span className="t-fn">#0095b6</span> Bondi Blue{' '}
            <span className="t-dim">(Apple iMac G3, 1998)</span>
            <span className="blame-msg">
              Its see-through case let you watch the machine work. Borrowed for the same reason: nothing here is
              hidden.
            </span>
          </span>
        </p>

        <div className="foot-row mono">
          <span>
            <span className="t-dim">[</span>process exited with code <span className="t-str">0</span>
            <span className="t-dim">]</span>
          </span>
        </div>
        <div className="foot-row foot-row--small mono">
          <span>
            © {year} {profile.name} · built from scratch with Next.js, self-hosted
          </span>
          <span>
            <a href={profile.github} target="_blank" rel="noopener noreferrer" className="foot-link">
              github
            </a>{' '}
            ·{' '}
            <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className="foot-link">
              linkedin
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
