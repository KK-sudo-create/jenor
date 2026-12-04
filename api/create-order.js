const { encrypt } = require('../lib/ccavenue');
const { AMOUNT, CURRENCY, PRODUCT_NAME } = require('../lib/shop');

const CCAV_URL =
  process.env.CCAV_URL ||
  'https://secure.ccavenue.ae/transaction/transaction.do?command=initiateTransaction';

const clean = (v, max = 100) => String(v || '').replace(/[&=]/g, ' ').trim().slice(0, max);

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { CCAV_MERCHANT_ID, CCAV_ACCESS_CODE, CCAV_WORKING_KEY } = process.env;
  if (!CCAV_MERCHANT_ID || !CCAV_ACCESS_CODE || !CCAV_WORKING_KEY) {
    return res.status(500).json({ error: 'Payment is not configured yet.' });
  }

  const d = req.body || {};
  const fields = {};
  if (clean(d.name).length < 2) fields.name = 'Please enter your full name';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean(d.email))) fields.email = 'Please enter a valid email';
  if (clean(d.phone).replace(/\D/g, '').length < 8) fields.phone = 'Please enter a valid phone number';
  if (clean(d.address).length < 3) fields.address = 'Please enter your address';
  if (clean(d.area).length < 2) fields.area = 'Please enter your area';
  if (!clean(d.emirate)) fields.emirate = 'Please select your emirate';
  if (Object.keys(fields).length) return res.status(400).json({ error: 'Please check your details.', fields });

  const orderId = 'JEN' + Date.now() + Math.floor(Math.random() * 90 + 10);
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const base = `https://${host}`;

  const params = new URLSearchParams({
    merchant_id: CCAV_MERCHANT_ID,
    order_id: orderId,
    currency: CURRENCY,
    amount: AMOUNT,
    redirect_url: `${base}/api/payment-response`,
    cancel_url: `${base}/api/payment-response`,
    language: 'EN',
    billing_name: clean(d.name),
    billing_address: clean(d.address, 150),
    billing_city: clean(d.area, 50),
    billing_state: clean(d.emirate, 50),
    billing_zip: '00000',
    billing_country: 'United Arab Emirates',
    billing_tel: clean(d.phone, 20),
    billing_email: clean(d.email, 80),
    merchant_param1: clean(d.src, 30),
  }).toString();

  res.status(200).json({
    orderId,
    action: CCAV_URL,
    encRequest: encrypt(params, CCAV_WORKING_KEY),
    accessCode: CCAV_ACCESS_CODE,
  });
};
