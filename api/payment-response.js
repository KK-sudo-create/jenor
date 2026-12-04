const { decrypt, sign } = require('../lib/ccavenue');
const { AMOUNT } = require('../lib/shop');
const { addOrder } = require('../lib/store');
const { sendCustomerEmail, sendOwnerEmail } = require('../lib/email');

async function readBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  const raw = typeof req.body === 'string' ? req.body : Buffer.isBuffer(req.body) ? req.body.toString() : '';
  return Object.fromEntries(new URLSearchParams(raw));
}

// CCAvenue POSTs the customer's browser here. We verify, notify, then redirect (303) to a
// signed result page, so refreshing that page can never re-send emails or Purchase events.
function done(res, status, orderId) {
  const q = new URLSearchParams({ s: status, o: orderId || '', sig: sign(status, orderId || '') });
  res.statusCode = 303;
  res.setHeader('Location', `/api/order-result?${q}`);
  res.end();
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.statusCode = 303; res.setHeader('Location', '/checkout.html'); return res.end(); }

  try {
    const body = await readBody(req);
    if (!body.encResp) throw new Error('No response');
    const data = Object.fromEntries(new URLSearchParams(decrypt(body.encResp, process.env.CCAV_WORKING_KEY)));

    const orderId = data.order_id;
    const status = data.order_status;
    const amountOk = Math.abs(parseFloat(data.amount) - parseFloat(AMOUNT)) < 0.01;
    console.log('CCAvenue result', { orderId, status, amount: data.amount, tracking: data.tracking_id });

    if (status === 'Success' && amountOk) {
      const order = {
        orderId, name: data.billing_name, email: data.billing_email, phone: data.billing_tel,
        address: data.billing_address, city: data.billing_city, state: data.billing_state,
        amount: data.amount, trackingId: data.tracking_id, bankRef: data.bank_ref_no, src: data.merchant_param1,
      };
      // Record for the popup first. A repeated CCAvenue response for the same order never re-sends emails.
      const rec = await addOrder({ id: orderId, emirate: data.billing_state, ts: Date.now() });
      if (rec !== 'dup') await Promise.allSettled([sendCustomerEmail(order), sendOwnerEmail(order)]);
      return done(res, 'success', orderId);
    }
    if (status === 'Success') return done(res, 'verify', orderId); // paid but amount mismatch
    if (status === 'Aborted') return done(res, 'cancelled', orderId);
    return done(res, 'failed', orderId);
  } catch (e) {
    console.error('payment-response error', e.message);
    return done(res, 'error', '');
  }
};
