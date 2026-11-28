// Cardz card store (KV namespace bound as CARDS)
//   GET    /api/card?id=xxx          → public card
//   POST   /api/card {id?,token?,card} → create / update (update needs the owner token)
//   DELETE /api/card {id,token}       → delete
import { bump } from '../../lib/stats.js';

const FIELDS = ['name', 'org', 'title', 'tel', 'email', 'url', 'note'];
const ID_RE = /^[A-Za-z0-9]{8}$/;
const PHOTO_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const MAX_PHOTO = 120000;

const json = (obj, status = 200) => new Response(JSON.stringify(obj), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
});
function randomId(len) {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(len)), x => abc[x % abc.length]).join('');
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
async function readBody(request) {
  if ((+request.headers.get('content-length') || 0) > 200000) return null;
  try { return await request.json(); } catch { return null; }
}

export async function onRequestGet({ request, env, waitUntil }) {
  if (!env.CARDS) return json({ error: 'kv_missing' }, 503);
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!ID_RE.test(id)) return json({ error: 'bad_id' }, 400);
  const rec = await env.CARDS.get('card:' + id, 'json');
  if (!rec) return json({ error: 'not_found' }, 404);
  waitUntil(bump(env, 'guest_view'));
  return json({ id, card: rec.card });
}

export async function onRequestPost({ request, env, waitUntil }) {
  if (!env.CARDS) return json({ error: 'kv_missing' }, 503);
  const body = await readBody(request);
  if (!body) return json({ error: 'bad_request' }, 400);
  const card = clean(body.card);
  if (!card.name && !card.tel && !card.email) return json({ error: 'empty' }, 400);

  let id = body.id, token = body.token, created = false;
  if (id) {
    if (!ID_RE.test(id) || typeof token !== 'string') return json({ error: 'bad_id' }, 400);
    const rec = await env.CARDS.get('card:' + id, 'json');
    if (!rec || rec.tokenHash !== await sha256(token)) return json({ error: 'forbidden' }, 403);
  } else {
    do { id = randomId(8); } while (await env.CARDS.get('card:' + id));
    token = randomId(32); created = true;
  }
  await env.CARDS.put('card:' + id, JSON.stringify({ card, tokenHash: await sha256(token), updated: Date.now() }));
  waitUntil(bump(env, created ? 'card_create' : 'card_update'));
  return json({ id, token });
}

export async function onRequestDelete({ request, env, waitUntil }) {
  if (!env.CARDS) return json({ error: 'kv_missing' }, 503);
  const body = await readBody(request);
  if (!body || !ID_RE.test(body.id || '') || typeof body.token !== 'string') return json({ error: 'bad_request' }, 400);
  const rec = await env.CARDS.get('card:' + body.id, 'json');
  if (!rec) return json({ error: 'not_found' }, 404);
  if (rec.tokenHash !== await sha256(body.token)) return json({ error: 'forbidden' }, 403);
  await env.CARDS.delete('card:' + body.id);
  waitUntil(bump(env, 'card_delete'));
  return json({ ok: true });
}
