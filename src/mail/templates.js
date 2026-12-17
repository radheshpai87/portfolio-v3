// The two contact-form emails. Email clients need tables and inline styles.
// Every visitor-supplied value goes through esc() before it reaches the HTML.

const ACCENT = '#0095b6';
const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const MONO = "SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace";

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** A rounded card: dark header with the portrait, light body. Nothing paints the area around it. */
function card({ preview, kicker, title, body, footer }) {
  return `<!doctype html><html><body style="margin:0;padding:0;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;border-collapse:separate;border:1px solid #e4e7e8;border-radius:16px;overflow:hidden;text-align:left;font-family:${SANS};">
  <tr><td style="background:#06181d;padding:22px 26px;">
    <table role="presentation" cellpadding="0" cellspacing="0"><tr>
      <td style="padding-right:16px;vertical-align:middle;"><img src="cid:portrait" width="56" height="56" alt="" style="display:block;border-radius:50%;"></td>
      <td style="vertical-align:middle;">
        <div style="font-family:${MONO};font-size:12px;color:#4fc3de;">${esc(kicker)}</div>
        <div style="margin-top:4px;font-size:21px;line-height:1.3;font-weight:700;color:#ffffff;">${esc(title)}</div>
      </td>
    </tr></table>
  </td></tr>
  <tr><td style="background:#ffffff;padding:26px;color:#1c2224;font-size:15px;line-height:1.65;">${body}</td></tr>
  <tr><td style="background:#f6f8f9;border-top:1px solid #e9ecee;padding:14px 26px;font-size:12px;color:#7a8488;">${footer}</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

const button = (href, label) =>
  `<a href="${esc(href)}" style="display:inline-block;background:${ACCENT};color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:11px 20px;border-radius:8px;">${esc(label)}</a>`;

const link = (href, label) => `<a href="${href}" style="color:${ACCENT};text-decoration:none;">${label}</a>`;

/** To me: who wrote, what they said, one button to answer. */
export function notification({ name, email, subject, message, time }) {
  const reply = `mailto:${encodeURIComponent(email).replace('%40', '@')}?subject=${encodeURIComponent('Re: ' + subject)}`;
  return {
    subject: `${name}: ${subject}`,
    text: `${subject}\n\nFrom: ${name} <${email}>\nSent: ${time} IST\n\n${message}\n`,
    html: card({
      preview: message.slice(0, 120),
      kicker: '$ new message',
      title: subject,
      body: `
    <div style="font-weight:700;font-size:16px;">${esc(name)}</div>
    <div style="font-size:13px;">${link(reply, esc(email))}</div>
    <div style="margin:18px 0 22px;padding:16px 18px;background:#f4f8f9;border-left:3px solid ${ACCENT};border-radius:0 10px 10px 0;white-space:pre-wrap;word-break:break-word;">${esc(message)}</div>
    ${button(reply, 'Reply')}`,
      footer: `Sent from the contact form on radhesh.me, ${esc(time)} IST`,
    }),
  };
}

/**
 * To the visitor. It never repeats their subject or message, so the form can't be used
 * to send someone else's words to a third party.
 */
export function autoReply({ name }) {
  // first word only, letters only: nothing resembling a link survives
  const first = (name.trim().split(/\s+/)[0] || '').replace(/[^\p{L}\p{M}'-]/gu, '').slice(0, 24);
  const hello = first ? `Hi ${first[0].toUpperCase()}${first.slice(1).toLowerCase()},` : 'Hi,';
  return {
    subject: 'Got your message',
    text: `${hello}\n\nThanks for writing. Your message reached me and I'll get back to you soon.\n\nRadhesh Pai\nTechnical Lead, Freelanzzers Tech\nhttps://radhesh.me\n`,
    html: card({
      preview: "Your message reached me. I'll get back to you soon.",
      kicker: '200 OK: delivered',
      title: 'Got your message',
      body: `
    <p style="margin:0 0 12px;">${esc(hello)}</p>
    <p style="margin:0 0 22px;">Thanks for writing. Your message reached me and I'll get back to you soon.</p>
    <p style="margin:0 0 22px;">Meanwhile, here's what I've been building.</p>
    ${button('https://radhesh.me/#work', 'See my work')}
    <div style="margin-top:26px;padding-top:18px;border-top:1px solid #e9ecee;">
      <div style="font-weight:700;">Radhesh Pai</div>
      <div style="font-size:13px;color:#7a8488;">Technical Lead, Freelanzzers Tech</div>
    </div>`,
      footer: `${link('https://radhesh.me', 'radhesh.me')} &nbsp;·&nbsp; ${link('https://github.com/radheshpai87', 'GitHub')} &nbsp;·&nbsp; ${link('https://www.linkedin.com/in/radheshpai/', 'LinkedIn')}`,
    }),
  };
}
