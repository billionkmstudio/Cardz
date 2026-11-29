// POST /api/event {e} → +1 on an aggregate daily counter. Stores no personal data.
import { bump, EVENTS } from '../../lib/stats.js';
import { rateLimited, readJson } from '../../lib/guard.js';
const CLIENT_EVENTS = EVENTS.filter(e => !['card_create', 'card_update', 'card_delete', 'vcf_open', 'guest_view', 'report'].includes(e));

export async function onRequestPost({ request, env, waitUntil }) {
  const body = await readJson(request, 200);
  if (body && CLIENT_EVENTS.includes(body.e) && !(await rateLimited(request, 'event', 30, 3600))) waitUntil(bump(env, body.e));
  return new Response(null, { status: 204 });
}
