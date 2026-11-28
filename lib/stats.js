// Aggregate usage counters in KV: one JSON object per UTC day, e.g. stat:2026-11-28 → {"card_create":3,"vcf_open":12}
// No personal data, IP addresses or identifiers are stored.
export const EVENTS = ['card_create', 'card_update', 'card_delete', 'vcf_open', 'guest_view',
  'share', 'download', 'guest_send_wa', 'guest_send_sms', 'guest_send_email', 'guest_cta'];

export async function bump(env, event) {
  if (!env.CARDS || !EVENTS.includes(event)) return;
  try {
    const key = 'stat:' + new Date().toISOString().slice(0, 10);
    const day = (await env.CARDS.get(key, 'json')) || {};
    day[event] = (day[event] || 0) + 1;
    await env.CARDS.put(key, JSON.stringify(day));
  } catch (e) { /* statistics must never break the service */ }
}
