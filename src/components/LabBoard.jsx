'use client';

import { useEffect, useRef } from 'react';
import { SERVICES } from '../three/labLayout';

/** The server in 3D. The canvas is a picture; the same choices exist as real buttons for keyboards. */
export default function LabBoard({ near, reduced, onPick, onFail, ...state }) {
  const box = useRef(null);
  const canvas = useRef(null);
  const model = useRef(null);
  const latest = useRef(state);
  const { n, live, up, net, mode, svc, open } = state;

  useEffect(() => {
    if (!near) return;
    let gone = false;
    let made = null;
    Promise.all([import('../three/macbook'), import('../three/kit')])
      .then(([m, { inTurn }]) => inTurn(() => (gone ? null : m.createMacbook(canvas.current, { reduced }))))
      .then((m) => {
        if (!m) return;
        if (gone) return m.dispose();
        made = m;
        model.current = m;
        m.set(latest.current);
      })
      .catch(() => onFail());
    return () => {
      gone = true;
      model.current = null;
      made?.dispose();
    };
  }, [near, reduced, onFail]);

  useEffect(() => {
    latest.current = { n, live, up, net, mode, svc, open };
    model.current?.set(latest.current);
  });

  const at = (e) => {
    const r = box.current.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2];
  };

  return (
    <div
      ref={box}
      className="lab-stage mono"
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse' || !model.current) return;
        box.current.style.cursor = model.current.point(...at(e)) ? 'pointer' : '';
      }}
      onPointerLeave={() => model.current?.leave()}
      onClick={(e) => {
        const id = model.current?.hit(...at(e));
        if (id) onPick(id);
      }}
    >
      <canvas ref={canvas} aria-hidden="true" />
      <div className="sr-only" role="group" aria-label="Trace a request to a service">
        {SERVICES.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={svc === s.id}
            onFocus={() => model.current?.focus(s.id)}
            onBlur={() => model.current?.focus(null)}
            onClick={(e) => {
              e.stopPropagation();
              onPick(s.id);
            }}
          >
            {s.name}
          </button>
        ))}
      </div>
    </div>
  );
}
