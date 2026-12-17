// Line-art for the margins beside the terminal window: the things this site is about.
// Pure SVG and CSS, so it costs no JavaScript. `pathLength="1"` lets every stroke draw itself in.
import './Assets.css';

const P = (props) => <path pathLength="1" {...props} />;
const R = (props) => <rect pathLength="1" {...props} />;
const C = (props) => <circle pathLength="1" {...props} />;

const ART = {
  terminal: (
    <>
      <R x="6" y="14" width="84" height="66" rx="8" />
      <P d="M6 30h84" />
      <C className="fill" cx="16" cy="22" r="2" />
      <C className="fill" cx="25" cy="22" r="2" />
      <P d="M20 44l10 9-10 9" />
      <P className="blink" d="M37 63h18" />
    </>
  ),
  git: (
    <>
      <P d="M28 8v80" />
      <P d="M28 66c0-16 40-10 40-30s-40-14-40-28" />
      <C className="node" cx="28" cy="78" r="6" />
      <C className="node" style={{ '--n': 1 }} cx="68" cy="37" r="6" />
      <C className="node" style={{ '--n': 2 }} cx="28" cy="16" r="6" />
    </>
  ),
  chip: (
    <>
      <R x="24" y="24" width="48" height="48" rx="6" />
      <R className="glow" x="37" y="37" width="22" height="22" rx="3" />
      <P d="M36 24V10M48 24V10M60 24V10M36 86V72M48 86V72M60 86V72M24 36H10M24 48H10M24 60H10M86 36H72M86 48H72M86 60H72" />
    </>
  ),
  containers: (
    <>
      <P d="M48 8l20 11v22L48 52 28 41V19zM28 19l20 11 20-11M48 30v22" />
      <P d="M26 46l20 11v22L26 90 6 79V57zM6 57l20 11 20-11M26 68v22" />
      <P d="M70 46l20 11v22L70 90 50 79V57zM50 57l20 11 20-11M70 68v22" />
    </>
  ),
  database: (
    <>
      <P d="M16 20c0-7 14-12 32-12s32 5 32 12-14 12-32 12-32-5-32-12z" />
      <P d="M16 20v56c0 7 14 12 32 12s32-5 32-12V20" />
      <P d="M16 39c0 7 14 12 32 12s32-5 32-12M16 57c0 7 14 12 32 12s32-5 32-12" />
      <C className="fill blink" cx="66" cy="67" r="2.5" />
    </>
  ),
  tunnel: (
    <>
      <P d="M30 42a14 14 0 0 1 2-28 20 20 0 0 1 37-2 15 15 0 0 1-1 30z" />
      <P className="flow" d="M48 46v24" />
      <R x="24" y="72" width="48" height="16" rx="4" />
      <C className="fill" cx="34" cy="80" r="2" />
      <P d="M52 80h12" />
    </>
  ),
  lock: (
    <>
      <R x="20" y="42" width="56" height="42" rx="8" />
      <P d="M32 42V30a16 16 0 0 1 32 0v12" />
      <C cx="48" cy="60" r="5" />
      <P d="M48 65v8" />
    </>
  ),
  laptop: (
    <>
      <P d="M16 56l8-18h48l8 18z" />
      <R x="8" y="56" width="80" height="8" rx="3" />
      <P d="M42 56h12" />
      <C className="fill blink" cx="80" cy="60" r="1.8" />
      <P className="rise" d="M34 30v-8M48 28V14M62 30v-8" />
    </>
  ),
};

// side, distance from the top (% of the screen), size factor, tilt
const LAYOUT = [
  ['terminal', 'l', 12, 1, -8],
  ['git', 'r', 18, 0.95, 6],
  ['chip', 'l', 38, 0.85, 10],
  ['tunnel', 'r', 41, 1, -5],
  ['containers', 'l', 62, 1, -6],
  ['database', 'r', 65, 0.85, 8],
  ['laptop', 'l', 84, 0.95, 5],
  ['lock', 'r', 86, 0.75, -10],
];

export default function Assets() {
  return (
    <div className="assets" aria-hidden="true">
      {LAYOUT.map(([name, side, top, scale, tilt], i) => (
        <svg
          key={name}
          className={`asset asset--${side}`}
          viewBox="0 0 96 96"
          style={{ top: `${top}%`, '--s': scale, '--tilt': `${tilt}deg`, '--i': i }}
        >
          {ART[name]}
        </svg>
      ))}
    </div>
  );
}
