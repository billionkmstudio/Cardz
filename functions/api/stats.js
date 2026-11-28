// GET /api/stats (header "x-stats-key" must equal the STATS_KEY secret) → daily counters + card total
export async function onRequestGet({ request, env }) {
  const key = request.headers.get('x-stats-key') || '';
  if (!env.STATS_KEY || key !== env.STATS_KEY) return new Response('Forbidden', { status: 403 });
  if (!env.CARDS) return Response.json({ error: 'kv_missing' }, { status: 503 });

  const days = [];
  let cursor;
  do {
    const page = await env.CARDS.list({ prefix: 'stat:', cursor });
    days.push(...page.keys.map(k => k.name));
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  const recent = days.sort().slice(-90);
  const rows = await Promise.all(recent.map(async k => ({ day: k.slice(5), ...(await env.CARDS.get(k, 'json')) })));

  let cards = 0;
  cursor = undefined;
  do {
    const page = await env.CARDS.list({ prefix: 'card:', cursor });
    cards += page.keys.length;
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);

  return Response.json({ cards, days: rows }, { headers: { 'cache-control': 'no-store' } });
}
