const { sign } = require('../lib/ccavenue');
const { AMOUNT, CURRENCY, PRODUCT_NAME, CONTACT_EMAIL, WHATSAPP } = require('../lib/shop');
const { esc } = require('../lib/email');

const wrap = (title, emoji, msg, extra = '', script = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title>
<style>body{font-family:system-ui,sans-serif;background:#faf6f1;margin:0;display:grid;place-items:center;min-height:100vh;padding:20px}
.c{background:#fff;max-width:480px;padding:36px 28px;border-radius:24px;box-shadow:0 8px 30px rgba(0,0,0,.08);text-align:center}
h1{margin:10px 0}p{color:#555;line-height:1.55}a.b{display:inline-block;margin-top:18px;background:#c0392b;color:#fff;padding:13px 24px;border-radius:999px;text-decoration:none;font-weight:700}</style>
</head><body><div class="c"><div style="font-size:48px">${emoji}</div><h1>${esc(title)}</h1><p>${msg}</p>${extra}</div>${script}</body></html>`;

const help = `<p style="font-size:14px">Need help? <a href="https://wa.me/${WHATSAPP}">WhatsApp us</a> or email <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.</p>`;
const retry = '<a class="b" href="/checkout.html">Try again</a>';

module.exports = (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  const { s, o = '', sig } = req.query || {};
  if (!s || sig !== sign(s, o) || (o && !/^JEN\d+$/.test(o))) {
    return res.status(400).send(wrap('Invalid link', '⚠️', 'Please start from the checkout page.', '<a class="b" href="/checkout.html">Go to checkout</a>'));
  }

  if (s === 'success') {
    const script = '';
    return res.status(200).send(wrap('Payment successful 🎉', '✅',
      `Thank you! Your order <b>${esc(o)}</b> is confirmed.<br>We have emailed your confirmation and access details. If you can't see it, check your spam folder.`,
      help + '<a class="b" href="/index.html">Back to home</a>', script));
  }
  if (s === 'cancelled') return res.status(200).send(wrap('Payment cancelled', '↩️', 'You cancelled the payment. No money was taken.', retry));
  if (s === 'verify') return res.status(200).send(wrap('We are checking your payment', '⏳', `We received your payment for order <b>${esc(o)}</b> but need to verify it manually. We will email you shortly.`, help));
  if (s === 'failed') return res.status(200).send(wrap('Payment not completed', '❌', 'Your payment did not go through and no order was placed.', retry));
  return res.status(200).send(wrap('Something went wrong', '⚠️', 'We could not verify your payment response. If money was deducted, please contact us with your order number.', help + retry));
};
