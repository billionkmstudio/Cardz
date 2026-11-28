// POST /api/event {e} → +1 on an aggregate daily counter. Stores no personal data.
import { bump, EVENTS } from '../../lib/stats.js';
const CLIENT_EVENTS = EVENTS.filter(e => !['card_create', 'card_update', 'card_delete', 'vcf_open', 'guest_view'].includes(e));

export async function onRequestPost({ request, env, waitUntil }) {
  try {
    if ((+request.headers.get('content-length') || 0) < 200) {
      const { e } = await request.json();
      if (CLIENT_EVENTS.includes(e)) waitUntil(bump(env, e));
    }
  } catch { /* ignore */ }
  return new Response(null, { status: 204 });
}
