// Tiny order store for the "someone just enrolled" popup. Keeps only what the popup needs (emirate + time, no names).
// Production: Upstash Redis (Vercel → Storage → Upstash Redis). It injects KV_REST_API_URL / KV_REST_API_TOKEN.
// Fallback (local dev, or Redis not set up yet): a file in the temp folder. On Vercel that file is NOT shared between
// servers, so the popup will be unreliable until Redis is connected.
const fs = require('fs');
const os = require('os');
const path = require('path');

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const KEY = 'jenora:recent-orders';
const FILE = process.env.ORDER_STORE_FILE || path.join(os.tmpdir(), 'jenora-recent-orders.json');
const usingRedis = () => !!(URL_ && TOKEN);

async function redis(cmd) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}
const readFile = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return []; } };

async function addOrder(o) {            // o = { id, emirate, ts }  →  'new' | 'dup' | 'error'
  try {
    if (usingRedis()) {
      const fresh = await redis(['SET', `jenora:seen:${o.id}`, '1', 'NX', 'EX', 60 * 60 * 24 * 90]);
      if (fresh !== 'OK') return 'dup';   // already recorded (CCAvenue retry / refresh)
      await redis(['LPUSH', KEY, JSON.stringify(o)]);
      await redis(['LTRIM', KEY, 0, 49]);
    } else {
      const list = readFile();
      if (list.some((x) => x.id === o.id)) return 'dup';
      list.unshift(o);
      fs.writeFileSync(FILE, JSON.stringify(list.slice(0, 50)));
    }
    return 'new';
  } catch (e) { console.error('order store error', e.message); return 'error'; }
}

async function recentOrders(n = 10) {
  try {
    if (usingRedis()) return (await redis(['LRANGE', KEY, 0, n - 1])).map((s) => JSON.parse(s));
    return readFile().slice(0, n);
  } catch (e) { console.error('order store error', e.message); return []; }
}

module.exports = { addOrder, recentOrders, usingRedis };
