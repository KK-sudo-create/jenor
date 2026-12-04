// GET /api/recent-orders → latest PAID orders for the popup (emirate + minutes ago only; no personal data).
const { recentOrders } = require('../lib/store');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=15');
  const maxAgeMs = (Number(process.env.POPUP_MAX_AGE_DAYS) || 30) * 864e5;
  const from = process.env.POPUP_SHOW_FROM ? new Date(process.env.POPUP_SHOW_FROM).getTime() : 0;   // set when going live to hide test orders
  const now = Date.now();
  const list = (await recentOrders(10))
    .filter((o) => o.ts >= from && now - o.ts <= maxAgeMs)
    .slice(0, 5)
    .map((o) => ({ emirate: o.emirate || 'the UAE', ts: o.ts }));
  res.status(200).json({ orders: list, now });
};
