import { bump } from '../../lib/stats.js';
// GET /v/<id> → the card as a .vcf (with photo), so a phone camera scan opens "Add contact".
const vEsc = s => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');

function vcard(d) {
  const L = ['BEGIN:VCARD', 'VERSION:3.0'];
  const n = (d.name || '').trim();
  L.push('N:' + vEsc(n) + ';;;;', 'FN:' + vEsc(n));
  if (d.org) L.push('ORG:' + vEsc(d.org));
  if (d.title) L.push('TITLE:' + vEsc(d.title));
  if (d.tel) L.push('TEL;TYPE=CELL:' + d.tel.replace(/[^\d+]/g, ''));
  if (d.email) L.push('EMAIL;TYPE=INTERNET:' + d.email.trim());
  if (/^https?:\/\//i.test(d.url || '')) L.push('URL:' + d.url.trim());
  if (d.note) L.push('NOTE:' + vEsc(d.note));
  if (d.photo) {
    const line = 'PHOTO;ENCODING=b;TYPE=JPEG:' + (d.photo.split(',')[1] || '');
    let out = line.slice(0, 75);
    for (let i = 75; i < line.length; i += 74) out += '\r\n ' + line.slice(i, i + 74);
    L.push(out);
  }
  L.push('END:VCARD');
  return L.join('\r\n') + '\r\n';
}

export async function onRequestGet({ params, env, waitUntil }) {
  const id = String(params.id || '').replace(/\.vcf$/i, '');
  if (!env.CARDS || !/^[A-Za-z0-9]{8}$/.test(id)) return new Response('Not found', { status: 404 });
  const rec = await env.CARDS.get('card:' + id, 'json');
  if (!rec) return new Response('Not found', { status: 404 });
  waitUntil(bump(env, 'vcf_open'));
  const file = (rec.card.name || 'contact').replace(/[\\/:*?"<>|\s]+/g, '_');
  return new Response(vcard(rec.card), {
    headers: {
      'content-type': 'text/vcard; charset=utf-8',
      'content-disposition': `inline; filename*=UTF-8''${encodeURIComponent(file)}.vcf`,
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex'
    }
  });
}
