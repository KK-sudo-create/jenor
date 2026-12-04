// Order emails via Gmail SMTP (app password). Pink Jenora template (same look as the enquiry emails).
const nodemailer = require('nodemailer');
const { PRODUCT_NAME, AMOUNT, CURRENCY, WHATSAPP } = require('./shop');

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let transport;
function getTransport() {
  if (transport) return transport;
  if (process.env.MAIL_DRY_RUN) transport = nodemailer.createTransport({ jsonTransport: true });   // local testing, sends nothing
  else {
    const user = process.env.GMAIL_USER, pass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
    if (!user || !pass) return null;
    transport = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user, pass } });
  }
  return transport;
}

async function send({ to, subject, html, replyTo }) {
  const t = getTransport();
  if (!t) { console.warn('Gmail not configured, email skipped:', subject); return false; }
  try {
    const info = await t.sendMail({
      from: `"Jenora Studio" <${process.env.GMAIL_USER || 'noreply@jenorastudio.com'}>`,
      to, subject, html, replyTo: replyTo || process.env.OWNER_EMAIL || process.env.GMAIL_USER,
    });
    if (process.env.MAIL_DRY_RUN) { require('fs').appendFileSync(process.env.MAIL_DRY_RUN, JSON.stringify({ to, subject, html }) + '\n'); }
    console.log('Email sent:', subject, '→', to, info.messageId || '');
    return true;
  } catch (e) {
    console.error('Email failed:', subject, e.message);
    return false;
  }
}

/* ---------- template ---------- */
const FONT = "Georgia,'Times New Roman',serif";
const shell = (inner) => `<!doctype html><html><body style="margin:0;padding:0;background:#f9f9f9">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8c6d1"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:6px"><tr><td style="padding:30px 30px 26px;font-family:${FONT};color:#2b0f1a;font-size:16px;line-height:1.55">
${inner}
<p style="margin:26px 0 0;font-size:13px;color:#8a6070">Jenora Studio · Sharjah Tower, Opposite Ansar Mall, Al Taawun, Sharjah, UAE<br>WhatsApp +${WHATSAPP}</p>
</td></tr></table></td></tr></table></body></html>`;

const row = (k, v, extra = '') => `<tr><td style="width:38%;background:#fff1f4;color:#7a3550;font-weight:bold;font-size:14px;padding:14px 16px;border-top:1px solid #f0a6b8;font-family:${FONT}">${k}</td><td style="padding:14px 16px;border-top:1px solid #f0a6b8;font-family:${FONT};${extra}">${v}</td></tr>`;
const table = (rows) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #f0a6b8;border-radius:14px;border-collapse:separate;overflow:hidden;margin:18px 0"><tbody>${rows}</tbody></table>`;

function launchInfo() {
  const { LAUNCH_ISO, LAUNCH_DATE_TEXT, WORKSHOP_ACCESS_URL } = process.env;
  const text = LAUNCH_DATE_TEXT || '6 December 2026';
  const launched = LAUNCH_ISO && Date.now() >= new Date(LAUNCH_ISO).getTime();
  return { text, launched, url: WORKSHOP_ACCESS_URL };
}

function detailsRows(o) {
  const { text } = launchInfo();
  return row('Name', esc(o.name)) + row('WhatsApp', esc(o.phone)) +
    row('Email', esc(o.email), 'color:#e63946') + row('Workshop', esc(PRODUCT_NAME)) +
    row('Fee / Total', `${esc(CURRENCY)} ${esc(o.amount || AMOUNT)} · Total ${esc(CURRENCY)} ${esc(o.amount || AMOUNT)}`) +
    row('Access date', esc(text)) +
    row('Reference', `<b>${esc(o.orderId)}</b>`) + row('Payment ID', esc(o.trackingId || '-'));
}

function accessNote() {
  const { text, launched, url } = launchInfo();
  const box = (inner) => `<div style="border:2px solid #f5c518;background:#fff8dc;border-radius:16px;padding:16px 18px;margin:6px 0 0;font-size:15px">${inner}</div>`;
  if (launched && url) return box(`<b>Your workshop is live.</b> Watch it any time, pause and replay as you like:<br><br><a href="${esc(url)}" style="background:#e63946;color:#fff;padding:11px 22px;border-radius:999px;text-decoration:none;font-weight:bold;display:inline-block">Watch the workshop</a>`);
  if (launched) return box(`<b>Your workshop is live.</b> We are sending your personal access link to this email address shortly. Please check your spam folder too.`);
  return box(`<b>When do I get access?</b><br>The workshop becomes available on <b>${esc(text)}</b>. We will email your access link to this address on launch day. Nothing else is needed from you. You can then watch online anytime, pause, replay and learn at your own pace.`);
}

async function sendCustomerEmail(o) {
  const html = shell(`<h2 style="margin:0 0 10px;color:#e63946;font-size:24px">Thank you, ${esc(String(o.name).split(' ')[0])}! 🎄</h2>
<p style="margin:0">Your payment was successful and your place in the <b>${esc(PRODUCT_NAME)}</b> is confirmed. Your details are below:</p>
${table(detailsRows(o))}${accessNote()}
<p style="margin:18px 0 0;font-size:15px">Craft materials (pipe cleaners and supplies) are purchased separately from our <a href="https://jenorastudio.com/store" style="color:#e63946">Jenora Studio store</a>.</p>
<p style="margin:10px 0 0;font-size:15px">Questions? Just reply to this email or message us on <a href="https://wa.me/${WHATSAPP}" style="color:#e63946">WhatsApp</a>.</p>`);
  return send({ to: o.email, subject: `Order Confirmed: ${PRODUCT_NAME} (${o.orderId})`, html });
}

async function sendOwnerEmail(o) {
  const to = process.env.OWNER_EMAIL || process.env.GMAIL_USER;
  if (!to) return false;
  const html = shell(`<p style="margin:0">A new registration has been submitted. Details below:</p>
${table(detailsRows(o) + row('Address', `${esc(o.address || '-')}, ${esc(o.city || '')}, ${esc(o.state || '')}`) + row('Source', esc(o.src || 'direct')))}
<p style="margin:0;font-size:14px;color:#8a6070">Keep these emails: they are your list of buyers to send the access link to on launch day.</p>`);
  return send({ to, subject: `New order received: ${o.orderId} (${CURRENCY} ${o.amount || AMOUNT})`, html, replyTo: o.email });
}

module.exports = { sendCustomerEmail, sendOwnerEmail, esc };
