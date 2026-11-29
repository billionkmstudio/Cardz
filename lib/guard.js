// Abuse protection shared by Pages Functions.
// rateLimited(): per-IP counter kept only in Cloudflare's edge cache for the length of the window
// (never written to KV, never stored with any card), used to slow down spam and key guessing.
export async function rateLimited(request, bucket, max, windowSec) {
  try {
    const ip = request.headers.get('cf-connecting-ip') || 'unknown';
    const slot = Math.floor(Date.now() / 1000 / windowSec);
    const url = `https://rl.cardz.internal/${bucket}/${encodeURIComponent(ip)}/${slot}`;
    const cache = caches.default;
    const hit = await cache.match(url);
    const n = hit ? +(await hit.text()) || 0 : 0;
    if (n >= max) return true;
    await cache.put(url, new Response(String(n + 1), { headers: { 'cache-control': `max-age=${windowSec}` } }));
  } catch (e) { /* if the cache is unavailable, do not block real users */ }
  return false;
}

// readJson(): reads at most `limit` bytes of a JSON body, whatever Content-Length claims.
export async function readJson(request, limit = 200000) {
  try {
    if ((+request.headers.get('content-length') || 0) > limit) return null;
    const text = await request.text();
    if (text.length > limit) return null;
    return JSON.parse(text);
  } catch { return null; }
}

// Constant-time string comparison for secrets.
export function safeEqual(a, b) {
  a = String(a); b = String(b);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

export const tooMany = () => new Response(JSON.stringify({ error: 'rate_limited' }), {
  status: 429, headers: { 'content-type': 'application/json', 'retry-after': '600', 'cache-control': 'no-store' }
});
