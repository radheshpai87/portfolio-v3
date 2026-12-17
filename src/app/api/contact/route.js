import path from 'node:path';
import nodemailer from 'nodemailer';
import { profile } from '../../../data';
import { notification, autoReply } from '../../../mail/templates';

export const dynamic = 'force-dynamic';

const EMAIL_RE = /^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[^\s@<>(),;:"]{2,}$/;
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

// In-memory limits: one container, so this is enough.
const hits = new Map();
function allow(key, max, windowMs) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) return false;
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return true;
}

function mailer() {
  const user = process.env.GMAIL_USER || profile.email;
  const pass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s/g, '');
  // SMTP_URL lets tests point at a local fake server.
  if (process.env.SMTP_URL) return { user, transport: nodemailer.createTransport(process.env.SMTP_URL) };
  if (!pass) return null;
  return { user, transport: nodemailer.createTransport({ service: 'gmail', auth: { user, pass } }) };
}

const reply = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const oneLine = (v, max) => String(v ?? '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);

export function GET() {
  return reply(200, { ready: Boolean(mailer()) });
}

export async function POST(request) {
  // JSON only: a cross-site page can't send this without a preflight we never approve.
  if (!request.headers.get('content-type')?.startsWith('application/json')) return reply(415, { error: 'expected JSON' });
  const raw = await request.text();
  if (raw.length > 20_000) return reply(413, { error: 'message too long' });
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return reply(400, { error: 'bad request' });
  }

  // Bots fill the hidden field. Tell them it worked and drop it.
  if (body?.company) return reply(200, { ok: true });

  const data = {
    name: oneLine(body?.name, 80),
    email: oneLine(body?.email, 160),
    subject: oneLine(body?.subject, 120) || 'Hello from radhesh.me',
    message: String(body?.message ?? '').trim().slice(0, 5000),
    time: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }),
  };
  if (data.name.length < 2 || !EMAIL_RE.test(data.email) || data.message.length < 10) {
    return reply(400, { error: 'check your name, email and message' });
  }

  const mail = mailer();
  if (!mail) return reply(503, { error: 'not_configured' });

  const ip = request.headers.get('cf-connecting-ip') || 'local';
  if (!allow(`ip:${ip}`, 4, 10 * MINUTE) || !allow('all', 80, DAY)) {
    return reply(429, { error: 'too many messages, try later' });
  }

  const portrait = { filename: 'radhesh.png', path: path.join(process.cwd(), 'public', 'email-portrait.png'), cid: 'portrait' };
  const from = { name: 'radhesh.me', address: mail.user };
  try {
    await mail.transport.sendMail({
      from,
      to: mail.user,
      replyTo: { name: data.name, address: data.email },
      attachments: [portrait],
      ...notification(data),
    });
  } catch (err) {
    console.error('contact: send failed:', err.message);
    return reply(502, { error: 'mail server refused it' });
  }

  // The auto-reply goes to an address the visitor typed, so keep it rare. Its failure isn't theirs.
  if (allow(`to:${data.email.toLowerCase()}`, 1, 60 * MINUTE) && allow('auto', 30, DAY)) {
    await mail.transport
      .sendMail({
        from: { name: 'Radhesh Pai', address: mail.user },
        to: { name: '', address: data.email },
        attachments: [portrait],
        headers: { 'Auto-Submitted': 'auto-replied' },
        ...autoReply(data),
      })
      .catch((err) => console.error('contact: auto-reply failed:', err.message));
  }
  return reply(200, { ok: true });
}
