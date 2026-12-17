'use client';

import { useState } from 'react';
import { profile } from '../data';
import { useInView } from '../hooks';
import SectionHead from './SectionHead';
import './Contact.css';

// Next only inlines NEXT_PUBLIC_* when each one is written out in full.
const env = {
  NEXT_PUBLIC_EMAILJS_SERVICE_ID: process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID,
  NEXT_PUBLIC_EMAILJS_TEMPLATE_ID: process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID,
  NEXT_PUBLIC_EMAILJS_AUTO_REPLY_TEMPLATE_ID: process.env.NEXT_PUBLIC_EMAILJS_AUTO_REPLY_TEMPLATE_ID,
  NEXT_PUBLIC_EMAILJS_PUBLIC_KEY: process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY,
};
const EMAILJS = {
  service: env.NEXT_PUBLIC_EMAILJS_SERVICE_ID,
  template: env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID,
  autoReply: env.NEXT_PUBLIC_EMAILJS_AUTO_REPLY_TEMPLATE_ID,
  key: env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY,
};
const emailjsReady = Boolean(EMAILJS.service && EMAILJS.template && EMAILJS.key);

const EMPTY = { name: '', email: '', subject: '', message: '', company: '' };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(f) {
  const e = {};
  if (f.name.trim().length < 2) e.name = 'tell me your name';
  if (!EMAIL_RE.test(f.email.trim())) e.email = "that email doesn't look right";
  if (f.message.trim().length < 10) e.message = 'a little more detail, please (10+ chars)';
  return e;
}

function CopyEmail() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${profile.email}`;
    }
  };
  return (
    <button className="link-copy mono" onClick={copy} aria-live="polite">
      {copied ? '✓ copied' : 'copy'}
    </button>
  );
}

export default function Contact() {
  const [ref, inView] = useInView({ threshold: 0.1 });
  const [f, setF] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState({ state: 'idle' });

  const set = (k) => (e) => {
    const next = { ...f, [k]: e.target.value };
    setF(next);
    if (touched[k]) setErrors(validate(next));
  };
  const blur = (k) => () => {
    setTouched((t) => ({ ...t, [k]: true }));
    setErrors(validate(f));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate(f);
    setErrors(errs);
    setTouched({ name: true, email: true, message: true });
    if (Object.keys(errs).length) {
      setStatus({ state: 'invalid' });
      return;
    }
    // Bots fill hidden fields; people don't.
    if (f.company) {
      setStatus({ state: 'sent' });
      setF(EMPTY);
      return;
    }

    const params = {
      name: f.name.trim(),
      email: f.email.trim(),
      reply_to: f.email.trim(),
      subject: f.subject.trim() || 'Hello from radhesh.me',
      message: f.message.trim(),
      time: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
    };

    if (!emailjsReady) {
      // No mail service configured: hand off to the visitor's mail app.
      const body = `${params.message}\n\n— ${params.name} (${params.email})`;
      window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent(params.subject)}&body=${encodeURIComponent(body)}`;
      setStatus({ state: 'mailto' });
      return;
    }

    setStatus({ state: 'sending' });
    try {
      const { default: emailjs } = await import('@emailjs/browser');
      await emailjs.send(EMAILJS.service, EMAILJS.template, params, { publicKey: EMAILJS.key });
      if (EMAILJS.autoReply) {
        emailjs.send(EMAILJS.service, EMAILJS.autoReply, params, { publicKey: EMAILJS.key }).catch(() => {});
      }
      setStatus({ state: 'sent' });
      setF(EMPTY);
      setTouched({});
    } catch (err) {
      setStatus({ state: 'error', detail: err?.text || err?.message || 'network error' });
    }
  };

  const fieldErr = (k) => touched[k] && errors[k];

  return (
    <section id="contact" className="section contact">
      <div className="wrap">
        <SectionHead id="contact" title="open a connection" />

        <div ref={ref} className={`contact-grid ${inView ? 'in' : ''}`}>
          <div className="contact-left">
            <p className="contact-big reveal">
              Have a product to build, a role, or an interesting bug? <span>Let's talk.</span>
            </p>

            <ul className="links reveal" style={{ '--d': '100ms' }}>
              <li>
                <span className="links-k mono">email</span>
                <a href={`mailto:${profile.email}`} className="links-v">
                  {profile.email}
                </a>
                <CopyEmail />
              </li>
              <li>
                <span className="links-k mono">github</span>
                <a href={profile.github} target="_blank" rel="noopener noreferrer" className="links-v">
                  {profile.githubHandle} <span aria-hidden="true">↗</span>
                </a>
              </li>
              <li>
                <span className="links-k mono">linkedin</span>
                <a href={profile.linkedin} target="_blank" rel="noopener noreferrer" className="links-v">
                  {profile.linkedinHandle} <span aria-hidden="true">↗</span>
                </a>
              </li>
              <li>
                <span className="links-k mono">resume</span>
                <a href={profile.resume} target="_blank" rel="noopener noreferrer" className="links-v">
                  Radhesh_CV.pdf <span aria-hidden="true">↗</span>
                </a>
              </li>
            </ul>

          </div>

          <form className="form reveal" style={{ '--d': '120ms' }} onSubmit={submit} noValidate>
            <div className="form-head mono">
              <span>
                <span className="t-fn">connect</span>
                <span className="t-dim">(</span>radz<span className="t-dim">)</span>
              </span>
              <span className={`form-mode ${emailjsReady ? 'is-live' : ''}`}>
                {emailjsReady ? '● smtp ready' : '● via mail app'}
              </span>
            </div>

            <div className="form-row">
              <Field label="name" error={fieldErr('name')}>
                <input
                  name="name"
                  autoComplete="name"
                  value={f.name}
                  onChange={set('name')}
                  onBlur={blur('name')}
                  placeholder="Ada Lovelace"
                  aria-invalid={!!fieldErr('name')}
                  required
                />
              </Field>
              <Field label="email" error={fieldErr('email')}>
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={f.email}
                  onChange={set('email')}
                  onBlur={blur('email')}
                  placeholder="ada@example.com"
                  aria-invalid={!!fieldErr('email')}
                  required
                />
              </Field>
            </div>
            <Field label="subject" optional>
              <input name="subject" value={f.subject} onChange={set('subject')} placeholder="Internship / project / just saying hi" />
            </Field>
            <Field label="message" error={fieldErr('message')}>
              <textarea
                name="message"
                rows={5}
                value={f.message}
                onChange={set('message')}
                onBlur={blur('message')}
                placeholder="What are we building?"
                aria-invalid={!!fieldErr('message')}
                required
              />
            </Field>

            {/* Honeypot: hidden from people, irresistible to bots. */}
            <div className="hp" aria-hidden="true">
              <label>
                company
                <input name="company" tabIndex={-1} autoComplete="off" value={f.company} onChange={set('company')} />
              </label>
            </div>

            <div className="form-foot">
              <button className="btn btn--solid form-send" type="submit" disabled={status.state === 'sending'}>
                {status.state === 'sending' ? (
                  <>
                    <span className="spin" aria-hidden="true" /> sending…
                  </>
                ) : (
                  <>
                    send <span aria-hidden="true">⏎</span>
                  </>
                )}
              </button>
              <Response status={status} />
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}

function Field({ label, error, optional, children }) {
  return (
    <label className={`field ${error ? 'has-err' : ''}`}>
      <span className="field-l mono">
        --{label}
        {optional && <span className="t-dim"> (optional)</span>}
      </span>
      {children}
      {error && <span className="field-err mono">✕ {error}</span>}
    </label>
  );
}

function Response({ status }) {
  const map = {
    idle: null,
    invalid: ['err', '400 Bad Request', 'check the highlighted fields'],
    sending: ['dim', '…', 'opening socket'],
    sent: ['ok', '200 OK', "delivered. I'll reply within a day or two."],
    mailto: ['ok', '302 Found', 'handed off to your mail app. Hit send there.'],
    error: ['err', '503', `couldn't send (${status.detail}). Email me directly instead.`],
  };
  const r = map[status.state];
  return (
    <p className={`resp mono ${r ? `resp--${r[0]}` : ''}`} role="status" aria-live="polite">
      {r && (
        <>
          <b>HTTP/1.1 {r[1]}</b> <span>{r[2]}</span>
        </>
      )}
    </p>
  );
}
