// Aggregate usage counters in KV: one JSON object per UTC day, e.g. stat:2026-11-28 → {"card_create":3,"vcf_open":12}
// No personal data, IP addresses or identifiers are stored.
// KV's free tier allows 1,000 writes a day, so counters stop at STAT_WRITE_CAP writes a day to leave the rest
// for saving cards. Counts above the cap are not recorded (the stats page says so).
export const EVENTS = ['card_create', 'card_update', 'card_delete', 'vcf_open', 'guest_view',
  'share', 'download', 'guest_send_wa', 'guest_send_sms', 'guest_send_email', 'guest_cta', 'report'];
export const STAT_WRITE_CAP = 500;

export async function bump(env, event) {
  if (!env.CARDS || !EVENTS.includes(event)) return;
  try {
    const key = 'stat:' + new Date().toISOString().slice(0, 10);
    const day = (await env.CARDS.get(key, 'json')) || {};
    if ((day._writes || 0) >= STAT_WRITE_CAP) return;
    day[event] = (day[event] || 0) + 1;
    day._writes = (day._writes || 0) + 1;
    await env.CARDS.put(key, JSON.stringify(day), { expirationTtl: 60 * 60 * 24 * 400 });
  } catch (e) { /* statistics must never break the service */ }
}
