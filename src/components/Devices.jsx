'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { gear } from '../data';
import './Devices.css';

/** A 3D model that wakes on hover, on keyboard focus, or on tap. */
function Device({ kind, item, near, reduced, onFail }) {
  const [on, setOn] = useState(false);
  const canvas = useRef(null);
  const model = useRef(null);
  const awake = useRef(false);
  const specs = useId();

  useEffect(() => {
    if (!near) return;
    let gone = false;
    let made = null;
    Promise.all([import('../three/devices'), import('../three/kit')])
      .then(([m, { inTurn }]) => inTurn(() => (gone ? null : m[kind === 'laptop' ? 'createLaptop' : 'createPhone'](canvas.current, { specs: item.specs, reduced }))))
      .then((m) => {
        if (!m) return;
        if (gone) return m.dispose();
        made = m;
        model.current = m;
        m.wake(awake.current);
      })
      .catch(onFail);
    return () => {
      gone = true;
      model.current = null;
      made?.dispose();
    };
  }, [near, kind, item, reduced, onFail]);

  useEffect(() => {
    awake.current = on;
    model.current?.wake(on);
  }, [on]);

  return (
    <button
      type="button"
      className={`dev dev--${kind} ${on ? 'is-on' : ''}`}
      aria-label={`${item.name}, ${item.label}`}
      aria-describedby={specs}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setOn(true)}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        const r = e.currentTarget.getBoundingClientRect();
        model.current?.point(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
      }}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setOn(false)}
      onFocus={(e) => e.currentTarget.matches(':focus-visible') && setOn(true)}
      onBlur={() => setOn(false)}
      onClick={(e) => e.nativeEvent.pointerType !== 'mouse' && setOn((v) => !v)}
    >
      <span className="dev-scene">
        <canvas ref={canvas} aria-hidden="true" />
      </span>
      <span className="dev-name">
        {item.name}
        <small>{item.label}</small>
      </span>
      <span id={specs} className="sr-only">
        {item.specs.map(([k, v]) => `${k}: ${v}`).join(', ')}
      </span>
    </button>
  );
}

export default function Devices(props) {
  return (
    <div className="devs mono">
      <Device kind="laptop" item={gear.laptop} {...props} />
      <Device kind="phone" item={gear.phone} {...props} />
    </div>
  );
}
