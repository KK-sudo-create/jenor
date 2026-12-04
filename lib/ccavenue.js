const crypto = require('crypto');

const IV = Buffer.from([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]);
const keyFrom = (wk) => crypto.createHash('md5').update(wk).digest();

function encrypt(plain, workingKey) {
  const c = crypto.createCipheriv('aes-128-cbc', keyFrom(workingKey), IV);
  return c.update(plain, 'utf8', 'hex') + c.final('hex');
}

function decrypt(hex, workingKey) {
  const d = crypto.createDecipheriv('aes-128-cbc', keyFrom(workingKey), IV);
  return d.update(hex, 'hex', 'utf8') + d.final('utf8');
}

// Signs the result we redirect the customer to, so the thank-you page can't be forged.
const sign = (status, orderId) =>
  crypto.createHmac('sha256', process.env.CCAV_WORKING_KEY || '').update(`${status}|${orderId}`).digest('hex').slice(0, 32);

module.exports = { encrypt, decrypt, sign };
