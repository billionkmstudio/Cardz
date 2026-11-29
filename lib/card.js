// Shared card schema: validation, legacy migration and vCard output (used by Pages Functions).
export const TEXT_FIELDS = ['name', 'org', 'title', 'email', 'url', 'note'];
export const THEMES = ['business', 'cyber', 'art', 'family'];
const OLD_THEMES = { vermilion: 'business', ink: 'cyber', harbour: 'business', minimal: 'business' };
export const themeOf = t => THEMES.includes(t) ? t : (OLD_THEMES[t] || 'business');
export const PHONE_TYPES = ['mobile', 'work', 'home', 'other'];
const PHOTO_RE = /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/;
const MAX_PHOTO = 120000;

// Old cards stored a single "tel" string; UK numbers written as 07… become +44.
export function legacyPhone(tel) {
  const t = String(tel || '').trim();
  if (!t) return [];
  const m = t.match(/^\+(\d{1,4})[\s-]*(.*)$/);
  if (m) return [{ cc: '+' + m[1], num: m[2].replace(/[^\d\s-]/g, '').trim(), type: 'mobile' }];
  return [{ cc: '+44', num: t.replace(/[^\d\s-]/g, '').replace(/^0/, '').trim(), type: 'mobile' }];
}

export function clean(card) {
  const out = {};
  for (const k of TEXT_FIELDS) out[k] = String(card?.[k] ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').slice(0, 300);
  if (out.url && !/^https?:\/\/[^\s"'<>]+$/i.test(out.url)) out.url = '';
  if (out.email && !/^[^\s@?&#<>"']+@[^\s@?&#<>"']+\.[^\s@?&#<>"']+$/.test(out.email)) out.email = '';
  let phones = Array.isArray(card?.phones) ? card.phones : legacyPhone(card?.tel);
  out.phones = phones.slice(0, 3).map(p => ({
    cc: /^\+\d{1,4}$/.test(p?.cc) ? p.cc : '+44',
    num: String(p?.num ?? '').replace(/[^\d\s-]/g, '').trim().slice(0, 20),
    type: PHONE_TYPES.includes(p?.type) ? p.type : 'mobile'
  })).filter(p => p.num.replace(/\D/g, '').length >= 4);
  out.theme = themeOf(card?.theme);
  const p = String(card?.photo ?? '');
  out.photo = p && p.length <= MAX_PHOTO && PHOTO_RE.test(p) ? p : '';
  return out;
}

export const e164 = p => p.cc + String(p.num).replace(/\D/g, '');

const vEsc = s => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
const VTYPE = { mobile: 'CELL', work: 'WORK,VOICE', home: 'HOME,VOICE', other: 'VOICE' };

export function vcard(d, withPhoto = true) {
  const L = ['BEGIN:VCARD', 'VERSION:3.0'];
  const n = (d.name || '').trim();
  L.push('N:' + vEsc(n) + ';;;;', 'FN:' + vEsc(n));
  if (d.org) L.push('ORG:' + vEsc(d.org));
  if (d.title) L.push('TITLE:' + vEsc(d.title));
  for (const p of d.phones || []) L.push(`TEL;TYPE=${VTYPE[p.type] || 'VOICE'}:${e164(p)}`);
  if (d.email) L.push('EMAIL;TYPE=INTERNET:' + d.email.trim());
  if (/^https?:\/\//i.test(d.url || '')) L.push('URL:' + d.url.trim());
  if (d.note) L.push('NOTE:' + vEsc(d.note));
  if (withPhoto && d.photo) {
    const line = 'PHOTO;ENCODING=b;TYPE=JPEG:' + (d.photo.split(',')[1] || '');
    let out = line.slice(0, 75);
    for (let i = 75; i < line.length; i += 74) out += '\r\n ' + line.slice(i, i + 74);
    L.push(out);
  }
  L.push('END:VCARD');
  return L.join('\r\n') + '\r\n';
}
