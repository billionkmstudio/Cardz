// Cardz card store: GET /api/card?id=xxx  ·  POST /api/card {id?, token?, card}
// Needs a KV namespace bound as CARDS (Pages → Settings → Bindings).
const FIELDS = ['name', 'org', 'title', 'tel', 'email', 'url', 'note'];
const ID_RE = /^[A-Za-z0-9]{8}$/;
const PHOTO_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const MAX_PHOTO = 120000;

const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
});

function randomId(len) {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const b = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(b, x => abc[x % abc.length]).join('');
}
async function sha256(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(d), x => x.toString(16).padStart(2, '0')).join('');
}
function clean(card) {
  const out = {};
  for (const k of FIELDS) out[k] = String(card?.[k] ?? '').slice(0, 300);
  const p = String(card?.photo ?? '');
  out.photo = p && p.length <= MAX_PHOTO && PHOTO_RE.test(p) ? p : '';
  return out;
}

export async function onRequestGet({ request, env }) {
  if (!env.CARDS) return json({ error: 'kv_missing' }, 503);
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!ID_RE.test(id)) return json({ error: 'bad_id' }, 400);
  const rec = await env.CARDS.get('card:' + id, 'json');
  if (!rec) return json({ error: 'not_found' }, 404);
  return json({ id, card: rec.card });
}

export async function onRequestPost({ request, env }) {
  if (!env.CARDS) return json({ error: 'kv_missing' }, 503);
  if ((+request.headers.get('content-length') || 0) > 200000) return json({ error: 'too_large' }, 413);
  let body;
  try { body = await request.json(); } catch { return json({ error: 'bad_json' }, 400); }
  const card = clean(body.card);
  if (!card.name && !card.tel && !card.email) return json({ error: 'empty' }, 400);

  let id = body.id, token = body.token;
  if (id) {
    if (!ID_RE.test(id) || typeof token !== 'string') return json({ error: 'bad_id' }, 400);
    const rec = await env.CARDS.get('card:' + id, 'json');
    if (rec && rec.tokenHash !== await sha256(token)) return json({ error: 'forbidden' }, 403);
  } else {
    do { id = randomId(8); } while (await env.CARDS.get('card:' + id));
    token = randomId(32);
  }
  await env.CARDS.put('card:' + id, JSON.stringify({ card, tokenHash: await sha256(token), updated: Date.now() }));
  return json({ id, token });
}
