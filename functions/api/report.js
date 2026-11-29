// POST /api/report {id, reason, details?, email?} → abuse report stored for the owner to review on /stats.html.
// Reports expire after 180 days. Only what the reporter types is stored (no IP address).
import { rateLimited, readJson, tooMany } from '../../lib/guard.js';
import { bump } from '../../lib/stats.js';
import { notifyReport } from '../../lib/notify.js';

const REASONS = ['fraud', 'illegal', 'impersonation', 'image', 'other'];
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export async function onRequestPost({ request, env, waitUntil }) {
  if (!env.CARDS) return json({ error: 'kv_missing' }, 503);
  if (await rateLimited(request, 'report', 5, 3600)) return tooMany();
  const b = await readJson(request, 4000);
  if (!b || !/^[A-Za-z0-9]{8}$/.test(b.id || '') || !REASONS.includes(b.reason)) return json({ error: 'bad_request' }, 400);
  if (!(await env.CARDS.get('card:' + b.id))) return json({ error: 'not_found' }, 404);
  const clip = (s, n) => String(s || '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, n);
  let email = clip(b.email, 120);
  if (email && !/^[^\s@?&#<>"']+@[^\s@?&#<>"']+\.[^\s@?&#<>"']+$/.test(email)) email = '';
  const at = Date.now();
  const key = `report:${String(9999999999999 - at).padStart(13, '0')}:${b.id}:${crypto.randomUUID().slice(0, 8)}`; // newest first when listed
  const rec = { id: b.id, reason: b.reason, details: clip(b.details, 500), email, at };
  await env.CARDS.put(key, JSON.stringify(rec), { expirationTtl: 60 * 60 * 24 * 180 });
  waitUntil(bump(env, 'report'));
  waitUntil(notifyReport(env, new URL(request.url).origin, rec));
  return json({ ok: true });
}
