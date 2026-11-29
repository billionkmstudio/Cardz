// GET /v/<id> → the card as a .vcf (with photo), so a phone camera scan opens "Add contact".
import { bump } from '../../lib/stats.js';
import { clean, vcard } from '../../lib/card.js';

export async function onRequestGet({ params, env, waitUntil }) {
  const id = String(params.id || '').replace(/\.vcf$/i, '');
  if (!env.CARDS || !/^[A-Za-z0-9]{8}$/.test(id)) return new Response('Not found', { status: 404 });
  const rec = await env.CARDS.get('card:' + id, 'json');
  if (!rec) return new Response('Not found', { status: 404 });
  waitUntil(bump(env, 'vcf_open'));
  const card = clean(rec.card);
  const file = (card.name || 'contact').replace(/[\\/:*?"<>|\s]+/g, '_');
  return new Response(vcard(card), {
    headers: {
      'content-type': 'text/vcard; charset=utf-8',
      'content-disposition': `inline; filename*=UTF-8''${encodeURIComponent(file)}.vcf`,
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex'
    }
  });
}
