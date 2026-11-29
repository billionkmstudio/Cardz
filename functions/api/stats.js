// /api/stats – owner-only (header "x-stats-key" must equal the STATS_KEY secret)
//   GET  → daily counters + number of cards
//   POST {action:"delete", id} → remove a card (abuse reports, or owners who lost their browser data)
//   POST {action:"dismiss", key} → remove a handled report
import { rateLimited, readJson, safeEqual, tooMany } from '../../lib/guard.js';
import { STAT_WRITE_CAP } from '../../lib/stats.js';

async function authorised(request, env) {
  if (!env.STATS_KEY || env.STATS_KEY.length < 16) return false;
  if (await rateLimited(request, 'statskey', 20, 3600)) return null;
  return safeEqual(request.headers.get('x-stats-key') || '', env.STATS_KEY);
}
const deny = ok => ok === null ? tooMany() : new Response('Forbidden', { status: 403, headers: { 'cache-control': 'no-store' } });

async function listAll(env, prefix) {
  const out = []; let cursor;
  do {
    const page = await env.CARDS.list({ prefix, cursor });
    out.push(...page.keys.map(k => k.name));
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  return out;
}

export async function onRequestGet({ request, env }) {
  const ok = await authorised(request, env); if (!ok) return deny(ok);
  if (!env.CARDS) return Response.json({ error: 'kv_missing' }, { status: 503 });
  const recent = (await listAll(env, 'stat:')).sort().slice(-90);
  const days = await Promise.all(recent.map(async k => ({ day: k.slice(5), ...(await env.CARDS.get(k, 'json')) })));
  const cards = (await listAll(env, 'card:')).length;
  const reportKeys = (await listAll(env, 'report:')).sort().slice(0, 100);
  const reports = (await Promise.all(reportKeys.map(async key => ({ key, ...(await env.CARDS.get(key, 'json')) })))).filter(r => r.id);
  return Response.json({ cards, days, cap: STAT_WRITE_CAP, reports }, { headers: { 'cache-control': 'no-store' } });
}

export async function onRequestPost({ request, env }) {
  const ok = await authorised(request, env); if (!ok) return deny(ok);
  const body = await readJson(request, 2000);
  if (body && body.action === 'dismiss' && /^report:\d{13}:[A-Za-z0-9]{8}:[0-9a-f-]{8}$/.test(body.key || '')) {
    await env.CARDS.delete(body.key);
    return Response.json({ ok: true });
  }
  if (!body || body.action !== 'delete' || !/^[A-Za-z0-9]{8}$/.test(body.id || '')) return Response.json({ error: 'bad_request' }, { status: 400 });
  const exists = await env.CARDS.get('card:' + body.id);
  if (!exists) return Response.json({ error: 'not_found' }, { status: 404 });
  await env.CARDS.delete('card:' + body.id);
  return Response.json({ ok: true });
}
