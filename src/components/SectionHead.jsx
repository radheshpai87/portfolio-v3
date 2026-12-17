'use client';

import { sections } from '../data';
import { useInView } from '../hooks';
import './SectionHead.css';

export default function SectionHead({ id, title, kicker }) {
  const [ref, inView] = useInView({ threshold: 0.4 });
  const i = sections.findIndex((s) => s.id === id);

  return (
    <header ref={ref} className={`sh ${inView ? 'in' : ''}`}>
      <p className="sh-label mono" aria-hidden="true">
        <span className="sh-n">{String(i + 1).padStart(2, '0')}</span> {sections[i].label}
      </p>
      <div className="sh-row">
        <h2 className="sh-title">{title}</h2>
        {kicker && <p className="sh-kicker">{kicker}</p>}
      </div>
    </header>
  );
}
