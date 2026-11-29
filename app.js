/* Cardz front end · © 2026 Billion Studio */
import { T, COUNTRIES } from '/i18n.js';
import { clean, vcard, e164, legacyPhone, THEMES, PHONE_TYPES, themeOf } from '/lib/card.js';

const VERSION = '1.7.1';
const KEY = 'xcard.v1', GKEY = 'xcard.guest.v1', LKEY = 'cardz.lang';
const TEXT = ['name', 'org', 'title', 'email', 'url', 'note'];
const SAMPLES = {
  zh: { name: '陳大文', title: '創辦人', org: 'Billion Studio', email: 'hello@example.com', url: 'https://billionstudio.co.uk', note: '',
        phones: [{ cc: '+44', num: '7700 900123', type: 'mobile' }, { cc: '+852', num: '9123 4567', type: 'work' }] },
  en: { name: 'Alex Chan', title: 'Founder', org: 'Billion Studio', email: 'hello@example.com', url: 'https://billionstudio.co.uk', note: '',
        phones: [{ cc: '+44', num: '7700 900123', type: 'mobile' }, { cc: '+852', num: '9123 4567', type: 'work' }] }
};
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const HOSTED = /^https?:$/.test(location.protocol) && !!location.hostname && !/claude|anthropic|usercontent/.test(location.hostname);
const api = (p, o) => fetch(p, o).then(r => r.ok ? r.json() : Promise.reject(r.status));
function track(e) {
  if (!HOSTED) return;
  try { navigator.sendBeacon('/api/event', new Blob([JSON.stringify({ e })], { type: 'application/json' })); } catch (x) { }
}

/* ---------- language ---------- */
let lang = '';
try { lang = localStorage.getItem(LKEY) || ''; } catch (e) { }
if (!T[lang]) lang = /^zh/i.test(navigator.language || '') ? 'zh' : 'en';
const t = (k, v = {}) => String(T[lang][k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
const colon = () => lang === 'zh' ? '：' : ': ';
const ccName = cc => { const c = COUNTRIES.find(x => x[0] === cc); return c ? (lang === 'zh' ? c[1] : c[2]) : ''; };
const ccOptions = sel => COUNTRIES.map(c => `<option value="${c[0]}"${c[0] === sel ? ' selected' : ''}>${c[0]} ${esc(lang === 'zh' ? c[1] : c[2])}</option>`).join('');
const fmtPhone = p => `${p.cc} ${p.num}`;
const nationalNum = (cc, num) => { num = String(num || '').replace(/[^\d\s-]/g, '').trim(); return cc === '+39' ? num : num.replace(/^0+/, ''); };

/* ---------- storage ---------- */
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && !d.sample && (d.name || d.tel || d.phones)) {
      if (!Array.isArray(d.phones)) { d.phones = legacyPhone(d.tel); delete d.tel; }
      d.theme = themeOf(d.theme);
      return d;
    }
    if (d && d.mode) return { sample: true, mode: d.mode, theme: 'business' };
  } catch (e) { }
  return { sample: true, mode: 'direct', theme: 'business' };
}
let data = load();
function store() { try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch (e) { return false; } }
const view = () => data.sample ? { ...SAMPLES[lang], theme: data.theme || 'business', photo: '' } : data;
const cardOf = d => clean({ ...d });

/* ---------- card rendering ---------- */
const ICON = {
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  note: '<path d="M5 4h14v11l-5 5H5z"/><path d="M14 20v-5h5"/>'
};
const icon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
let decoSeq = 0;
function deco(theme) {
  const n = ++decoSeq;
  if (theme === 'business') return { hd: '', card: '' };
  if (theme === 'cyber') return { hd: '', card: `<div class="deco"><svg aria-hidden="true"><defs><pattern id="cd${n}" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#8b9bb4" fill-opacity=".18"/></pattern><radialGradient id="cg${n}"><stop offset="0" stop-color="#3b82f6" stop-opacity=".28"/><stop offset="1" stop-color="#3b82f6" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#cd${n})"/><circle cx="90%" cy="0" r="160" fill="url(#cg${n})"/></svg></div>` };
  if (theme === 'art') return { hd: '', card: `<div class="deco"><svg viewBox="0 0 400 280" preserveAspectRatio="xMaxYMid slice" aria-hidden="true"><circle cx="392" cy="6" r="96" fill="#f3d9cc" opacity=".75"/><circle cx="330" cy="-6" r="44" fill="#e9e1c9" opacity=".8"/><circle cx="420" cy="270" r="90" fill="#dfe8dc" opacity=".8"/><path d="M286 252c24-18 52-18 76 0" stroke="#d8c7b2" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg></div>` };
  // family
  const dots = [[8, 12, '#ff8fab', 5], [22, 6, '#ffc857', 4], [88, 10, '#7bdff2', 6], [95, 30, '#ff8fab', 3], [70, 4, '#b9fbc0', 5], [92, 70, '#ffc857', 5], [80, 90, '#7bdff2', 4], [60, 96, '#ff8fab', 3]];
  const heart = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 3C0-1 6-1 6 3c0-4 6-4 6 0 0 4-6 7-6 9C6 10 0 7 0 3z" fill="${c}"/>`;
  return { hd: '', card: `<div class="deco"><svg viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${dots.map(([x, y, c, r]) => `<circle cx="${x * 4}" cy="${y * 2.8}" r="${r}" fill="${c}"/>`).join('')}${heart(338, 26, 1.6, '#ff6f91')}${heart(300, 228, 1.1, '#ffb3c6')}${heart(368, 160, 1, '#ff8fab')}<path d="M250 268c20-14 40 14 60 0s40 14 60 0" stroke="#ffb3c6" stroke-width="3" fill="none" stroke-linecap="round"/></svg></div>` };
}
const PHOTO_OK = p => /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(p || '');
function initials(d) { const n = (d.name || '?').trim() || '?'; return esc(/^[\x00-\x7F]/.test(n) ? n.slice(0, 1).toUpperCase() : n.slice(0, 1)); }
function phStyle(el, d) {
  if (PHOTO_OK(d.photo)) { el.style.backgroundImage = `url("${d.photo}")`; el.textContent = ''; }
  else { el.style.backgroundImage = ''; el.innerHTML = initials(d); }
}
const LETTER = { mobile: 'M', work: 'T', home: 'H', other: 'P' };
const CODEKEY = { mobile: 'mobile', work: 'work', home: 'home', other: 'phone' };
function paintCard(el, d) {
  const th = themeOf(d.theme), dc = deco(th);
  const phones = d.phones || [];
  const multiCc = new Set(phones.map(p => p.cc)).size > 1;
  const url = (d.url || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
  const items = [
    ...phones.map(p => ({ k: 'phone', type: p.type, v: fmtPhone(p), cc: multiCc ? ccName(p.cc) : '' })),
    d.email && { k: 'mail', v: d.email }, url && { k: 'web', v: url }, d.note && { k: 'note', v: d.note }
  ].filter(Boolean);
  let rowsHtml;
  if (th === 'business') {
    const L = { mail: 'E', web: 'W', note: 'N' };
    rowsHtml = items.map(it => `<div class="row"><b class="k">${it.k === 'phone' ? LETTER[it.type] || 'P' : L[it.k]}</b><span class="v">${esc(it.v)}</span><small>${esc(it.cc || '')}</small></div>`).join('');
  } else if (th === 'cyber') {
    const K = { mail: 'email', web: 'web', note: 'note' };
    rowsHtml = items.map((it, i) => `<div class="row"><i class="ln">${i + 1}</i><span class="key">${it.k === 'phone' ? CODEKEY[it.type] || 'phone' : K[it.k]}</span><span class="v">"${esc(it.v)}"</span>${it.cc ? `<small>// ${esc(it.cc)}</small>` : '<small></small>'}</div>`).join('')
      + `<div class="row cur"><i class="ln">${items.length + 1}</i><span class="caret"></span></div>`;
  } else {
    rowsHtml = items.map(it => `<div class="row">${icon(it.k)}<span class="v">${esc(it.v)}</span><small>${esc(it.k === 'phone' ? t('pt_' + it.type) + (it.cc ? ' · ' + it.cc : '') : '')}</small></div>`).join('');
  }
  const file = ((d.name || 'contact').trim().toLowerCase().replace(/[^\w㐀-鿿]+/g, '_').replace(/^_|_$/g, '') || 'contact') + '.vcf';
  el.className = 'card t-' + th;
  el.innerHTML = `${dc.card}${th === 'cyber' ? `<div class="bar"><i></i><i></i><i></i><span>${esc(file)}</span></div>` : ''}
    ${th === 'business' && d.org ? `<div class="co">${esc(d.org)}</div>` : ''}
    <div class="hd">${dc.hd}<div class="phw"><div class="ph"></div></div><div class="who"><div class="nm">${esc(d.name || t('noName'))}</div>
    ${d.title ? `<div class="ti">${esc(d.title)}</div>` : ''}${d.org && th !== 'business' ? `<div class="org">${esc(d.org)}</div>` : ''}</div></div>
    ${items.length || th === 'cyber' ? `<div class="ct">${rowsHtml}</div>` : ''}`;
  phStyle(el.querySelector('.ph'), d);
}

/* ---------- QR ---------- */
function qrSvg(text) {
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
  let q;
  for (const lvl of ['M', 'L']) { try { q = qrcode(0, lvl); q.addData(text, 'Byte'); q.make(); break; } catch (e) { q = null; } }
  if (!q) return `<p class="empty">${esc(t('tooLong'))}</p>`;
  const n = q.getModuleCount(), m = 2; let p = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) p += `M${c + m} ${r + m}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n + m * 2} ${n + m * 2}" shape-rendering="crispEdges" role="img" aria-label="QR"><rect width="100%" height="100%" fill="#fff"/><path d="${p}" fill="#16181d"/></svg>`;
}

/* ---------- link fallback (#c=…) when the server copy is unavailable ---------- */
function b64uEnc(str) { const b = new TextEncoder().encode(str); let s = ''; b.forEach(x => s += String.fromCharCode(x)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function b64uDec(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); const bin = atob(s); return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))); }
function guestFromHash() {
  const m = location.hash.match(/^#c=([\w-]+)$/); if (!m) return null;
  try {
    const raw = b64uDec(m[1]); let o;
    if (raw.startsWith('{')) o = JSON.parse(raw);
    else { const a = raw.split('\u001f'); o = { name: a[0], org: a[1], title: a[2], tel: a[3], email: a[4], url: a[5], note: a[6] }; }
    const c = clean(o); c.photo = ''; c.cid = '';
    return c.name || c.phones.length || c.email ? c : null;
  } catch (e) { return null; }
}

/* ---------- save / share files ---------- */
const fname = d => ((d.name || 'contact').replace(/[\\/:*?"<>|\s]+/g, '_')) + '.vcf';
function saveV(d, msg) {
  try {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([vcard(cardOf(d), true)], { type: 'text/vcard' }));
    a.download = fname(d); document.body.appendChild(a); a.click(); a.remove(); msg.textContent = t('downloaded'); track('download');
  } catch (e) { msg.textContent = t('noDownload'); }
}

/* ================= owner ================= */
const vcfLink = () => HOSTED && data.cid ? location.origin + '/v/' + data.cid : '';
const shareLink = () => {
  if (!HOSTED) return '';
  if (data.cid) return location.origin + '/#k=' + data.cid;
  const c = cardOf(data); delete c.photo;
  return location.origin + '/#c=' + b64uEnc(JSON.stringify(c));
};
async function publish() {
  if (!HOSTED || data.sample) return 'local';
  try {
    const r = await api('/api/card', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id: data.cid || undefined, token: data.ctok || undefined, card: cardOf(data) }) });
    data.cid = r.id; data.ctok = r.token; store(); return 'ok';
  } catch (e) { if (e === 403 && data.cid) { data.cid = ''; data.ctok = ''; return publish(); } return e === 429 ? 'busy' : 'fail'; }
}

function renderOwner() {
  paintCard($('card'), view());
  const mode = data.mode || 'direct';
  [['mDirect', 'direct'], ['mLink', 'link'], ['mOff', 'offline']].forEach(([id, m]) => $(id).setAttribute('aria-selected', mode === m));
  let qr, cap = t('qrCap'), sub;
  if (mode === 'link') {
    const u = data.sample ? '' : shareLink();
    qr = qrSvg(u || vcard(cardOf(view()), false));
    if (u) { cap = t('capLink'); sub = t('subLink'); } else sub = HOSTED ? t('subPlain') : t('linkNA');
  } else if (mode === 'direct' && vcfLink()) {
    qr = qrSvg(vcfLink()); sub = t('subDirect');
  } else {
    qr = qrSvg(vcard(cardOf(view()), false));
    sub = mode === 'offline' ? t('subOffline') : HOSTED && !data.sample ? t('subUnsynced') : t('subPlain');
  }
  $('qr').innerHTML = qr; $('qrCap').textContent = cap; $('qrSub').textContent = sub;
  $('sampleNote').hidden = !data.sample;
}

/* editor state */
let draft = null;
function startDraft() {
  const d = data.sample ? { phones: [], theme: data.theme || 'business', photo: '' } : data;
  draft = { photo: d.photo || '', theme: d.theme || 'business', phones: (d.phones || []).map(p => ({ ...p })) };
  if (!draft.phones.length) draft.phones.push({ cc: lang === 'zh' ? '+852' : '+44', num: '', type: 'mobile' });
  for (const k of TEXT) $(k).value = data.sample ? '' : (data[k] || '');
}
function renderPhones() {
  $('phones').innerHTML = draft.phones.map((p, i) => `<div class="prow" data-i="${i}">
      <select data-f="cc" aria-label="${esc(t('lPhones'))}">${ccOptions(p.cc)}</select>
      <input data-f="num" type="tel" inputmode="tel" autocomplete="tel-national" maxlength="20" value="${esc(p.num)}" aria-label="${esc(t('lPhones'))} ${i + 1}">
      <select data-f="type" aria-label="${esc(t('lPhones'))}">${PHONE_TYPES.map(x => `<option value="${x}"${x === p.type ? ' selected' : ''}>${esc(t('pt_' + x))}</option>`).join('')}</select>
      <button type="button" class="x" data-rm="${i}" aria-label="${esc(t('rmPhone'))}">×</button></div>`).join('');
  $('addPhone').hidden = draft.phones.length >= 3;
}
function previewData() {
  const s = SAMPLES[lang], nm = $('name').value.trim();
  const phones = draft.phones.filter(p => String(p.num).replace(/\D/g, '').length >= 4).slice(0, 1).map(p => ({ ...p, num: nationalNum(p.cc, p.num) }));
  return { name: nm || s.name, title: nm ? $('title').value.trim() : s.title, org: nm ? $('org').value.trim() : s.org,
    phones: phones.length ? phones : (nm ? [] : s.phones.slice(0, 1)), email: nm ? $('email').value.trim() : s.email, photo: draft.photo };
}
function fitMinis() { document.querySelectorAll('.themes .mini').forEach(m => { const c = m.firstElementChild; if (c) c.style.zoom = m.clientWidth / 360; }); }
function renderThemes() {
  const pd = previewData();
  $('themes').innerHTML = THEMES.map(th => `<button type="button" data-th="${th}" aria-pressed="${draft.theme === th}"><div class="mini"><div></div></div>${esc(t('th_' + th))}</button>`).join('');
  $('themes').querySelectorAll('[data-th]').forEach(b => paintCard(b.querySelector('.mini > div'), { ...pd, theme: b.dataset.th }));
  fitMinis();
}
let miniTimer;
const refreshMinis = () => { clearTimeout(miniTimer); miniTimer = setTimeout(() => { if (draft && !$('vEdit').hidden) renderThemes(); }, 250); };
addEventListener('resize', fitMinis);
function renderEditor() { renderPhones(); renderThemes(); phStyle($('phPrev'), { name: $('name').value, photo: draft.photo }); }

let delArmed = false;
function armDel(on) { delArmed = on; $('delBtn').textContent = t(on ? 'delConfirm' : 'del'); }
function tab(edit) {
  $('vShow').hidden = edit; $('vEdit').hidden = !edit;
  $('tShow').setAttribute('aria-selected', !edit); $('tEdit').setAttribute('aria-selected', edit);
  if (edit) { startDraft(); renderEditor(); $('delBtn').hidden = !!data.sample; armDel(false); $('emsg').textContent = ''; }
  else renderOwner();
  $('msg').textContent = '';
}

function initOwner() {
  $('tShow').onclick = () => tab(false); $('tEdit').onclick = () => tab(true);
  const setMode = m => () => { data.mode = m; store(); renderOwner(); };
  $('mDirect').onclick = setMode('direct'); $('mLink').onclick = setMode('link'); $('mOff').onclick = setMode('offline');

  const syncPhone = e => {
    const row = e.target.closest('.prow'); if (!row || !e.target.dataset.f) return;
    draft.phones[+row.dataset.i][e.target.dataset.f] = e.target.value;
  };
  $('phones').addEventListener('input', syncPhone);
  $('phones').addEventListener('change', syncPhone);
  $('phones').addEventListener('click', e => {
    const b = e.target.closest('[data-rm]'); if (!b) return;
    draft.phones.splice(+b.dataset.rm, 1);
    if (!draft.phones.length) draft.phones.push({ cc: '+44', num: '', type: 'mobile' });
    renderPhones();
  });
  $('addPhone').onclick = () => {
    if (draft.phones.length >= 3) return;
    draft.phones.push({ cc: draft.phones[draft.phones.length - 1]?.cc || '+44', num: '', type: 'mobile' });
    renderPhones(); $('phones').querySelector('.prow:last-child input').focus();
  };
  $('themes').onclick = e => { const b = e.target.closest('[data-th]'); if (!b) return; draft.theme = b.dataset.th; renderThemes(); };
  $('name').oninput = () => { if (!draft.photo) phStyle($('phPrev'), { name: $('name').value }); };
  $('f').addEventListener('input', refreshMinis);
  $('f').addEventListener('change', refreshMinis);

  $('photo').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const img = new Image();
    img.onload = () => {
      const S = 320, c = document.createElement('canvas'); c.width = c.height = S; const s = Math.min(img.width, img.height);
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, S, S);
      draft.photo = c.toDataURL('image/jpeg', .82); phStyle($('phPrev'), draft); URL.revokeObjectURL(img.src); renderThemes();
    };
    img.onerror = () => { $('emsg').textContent = t('photoErr'); };
    img.src = URL.createObjectURL(f);
  };
  $('rmPhoto').onclick = () => { draft.photo = ''; phStyle($('phPrev'), { name: $('name').value }); renderThemes(); };

  $('f').onsubmit = async e => {
    e.preventDefault();
    const v = {}; TEXT.forEach(k => v[k] = $(k).value.trim());
    if (v.url && !/^https?:\/\//i.test(v.url)) v.url = 'https://' + v.url;
    if (v.email && !clean({ email: v.email }).email) { $('emsg').textContent = t('badEmail'); return; }
    if (v.url && !clean({ url: v.url }).url) { $('emsg').textContent = t('badUrl'); return; }
    v.phones = draft.phones.map(p => ({ cc: p.cc, num: nationalNum(p.cc, p.num), type: p.type })).filter(p => p.num.replace(/\D/g, '').length >= 4);
    if (!v.name || !(v.phones.length || v.email)) { $('emsg').textContent = t('needName'); return; }
    data = { ...(data.sample ? {} : data), ...v, theme: draft.theme, photo: draft.photo, mode: data.mode || 'direct', sample: false };
    delete data.tel;
    const ok = store(), btn = $('saveBtn'); btn.disabled = true; btn.textContent = t('saving');
    const r = await publish(); btn.disabled = false; btn.textContent = t('save');
    tab(false);
    $('msg').textContent = !ok ? t('cantStore') : r === 'ok' ? t('saved') : r === 'fail' ? t('syncFail') : r === 'busy' ? t('rateLimited') : t('savedLocal');
  };
  $('delBtn').onclick = async () => {
    if (!delArmed) { armDel(true); return; }
    const btn = $('delBtn'); btn.disabled = true;
    if (data.cid && HOSTED) {
      try { await api('/api/card', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: data.cid, token: data.ctok }) }); }
      catch (e) { if (e !== 404) { btn.disabled = false; armDel(false); $('emsg').textContent = t('delFail'); return; } }
    }
    try { localStorage.removeItem(KEY); } catch (e) { }
    data = { sample: true, mode: 'direct', theme: 'business' }; btn.disabled = false; tab(false);
    $('msg').textContent = t('deleted');
  };
  $('bSave').onclick = () => saveV(view(), $('msg'));
  $('bShare').onclick = async () => {
    const msg = $('msg'), d = view();
    try {
      const file = new File([vcard(cardOf(d), true)], fname(d), { type: 'text/vcard' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: d.name }); msg.textContent = t('shared'); track('share'); return; }
    } catch (e) { if (e && e.name === 'AbortError') { msg.textContent = ''; return; } }
    msg.textContent = t('noShare'); saveV(d, msg);
  };
  renderOwner();
  if (HOSTED && !data.sample && !data.cid) publish().then(r => { if (r === 'ok') renderOwner(); });
}

/* ================= guest ================= */
let host = null, guestBound = false;
function guestMessage(v) {
  const L = [t('mHello', { h: host.name || '' }), t('mIam', { n: v.name })];
  if (v.msg) L.push(v.msg);
  L.push('');
  if (v.tel) L.push(t('mPhone') + colon() + v.tel);
  if (v.email) L.push(t('mEmail') + colon() + v.email);
  if (v.title || v.org) L.push(t('mCompany') + colon() + [v.title, v.org].filter(Boolean).join(t('mSep')));
  L.push('', t('mVia'));
  return L.join('\n');
}
function buildGuest() {
  if (!host) return;
  const v = { name: $('g_name').value.trim(), email: $('g_email').value.trim(), org: $('g_org').value.trim(), title: $('g_title').value.trim(), msg: $('g_msg').value.trim() };
  const cc = $('g_cc').value, num = nationalNum(cc, $('g_tel').value);
  v.tel = num.replace(/\D/g, '').length >= 4 ? `${cc} ${num}` : '';
  try { localStorage.setItem(GKEY, JSON.stringify({ name: v.name, email: v.email, org: v.org, title: v.title, cc, tel: $('g_tel').value })); } catch (e) { }
  const phones = host.phones || [];
  $('sendToWrap').hidden = phones.length < 2;
  const sel = $('sendTo'), prev = sel.value;
  sel.innerHTML = phones.map((p, i) => `<option value="${i}">${esc(fmtPhone(p))} · ${esc(t('pt_' + p.type))}</option>`).join('');
  if (prev && +prev < phones.length) sel.value = prev;
  const to = phones[+sel.value || 0];
  const body = encodeURIComponent(guestMessage(v));
  const subj = encodeURIComponent(t('mSubject', { n: v.name }));
  const btns = [];
  if (to) {
    btns.push(`<a class="btn wa" data-c="wa" href="https://wa.me/${e164(to).slice(1)}?text=${body}" target="_blank" rel="noopener">${esc(t('sendWa'))}</a>`);
    btns.push(`<a class="btn alt" data-c="sms" href="sms:${e164(to)}?&body=${body}">${esc(t('sendSms'))}</a>`);
  }
  if (host.email) btns.push(`<a class="btn alt" data-c="email" href="mailto:${esc(host.email.trim())}?subject=${subj}&body=${body}">${esc(t('sendEmail'))}</a>`);
  $('sendRow').innerHTML = btns.join('') || `<p class="sample">${esc(t('gNoContact'))}</p>`;
  const ok = !!v.name && !!(v.tel || v.email);
  $('sendRow').querySelectorAll('a').forEach(a => {
    a.setAttribute('aria-disabled', !ok); a.style.opacity = ok ? 1 : .45;
    a.onclick = e => { if (!ok) { e.preventDefault(); $('gmsg').textContent = t('gNeed'); return; } track('guest_send_' + a.dataset.c); };
  });
}
function renderGuest() {
  if (!host) return;
  $('ownerTabs').hidden = true; $('vShow').hidden = true; $('vEdit').hidden = true; $('vGuest').hidden = false;
  if (host.name && !host.loading && !host.missing) document.title = t('cardTitle', { n: host.name });
  paintCard($('gcard'), host.loading ? { ...host, name: t('loading') } : host);
  $('gH').textContent = host.loading || host.missing ? t('gHplain') : t('gH', { n: host.name || t('someone') });
  const gs = $('gSave');
  gs.hidden = !!(host.loading || host.missing);
  gs.href = host.cid ? '/v/' + host.cid : '#';
  gs.onclick = host.cid ? () => track('download') : e => { e.preventDefault(); saveV(host, $('gmsg')); };
  $('gf').hidden = !!(host.missing);
  $('g_cc').innerHTML = ccOptions($('g_cc').value || host.phones?.[0]?.cc || (lang === 'zh' ? '+852' : '+44'));
  $('repOpen').parentElement.hidden = !host.cid;
  const picked = document.querySelector('input[name=rep]:checked')?.value;
  $('repReasons').innerHTML = ['fraud', 'illegal', 'impersonation', 'image', 'other'].map(r => `<label><input type="radio" name="rep" value="${r}"${r === picked ? ' checked' : ''}>${esc(t('r_' + r))}</label>`).join('');
  buildGuest();
}
function initGuest(h) {
  host = h;
  if (!guestBound) {
    guestBound = true;
    let g = {}; try { g = JSON.parse(localStorage.getItem(GKEY)) || {}; } catch (e) { }
    ['name', 'email', 'org', 'title'].forEach(k => { if (g[k]) $('g_' + k).value = g[k]; });
    if (g.tel) $('g_tel').value = g.tel;
    if (g.cc) $('g_cc').innerHTML = ccOptions(g.cc);
    $('gf').onsubmit = e => e.preventDefault();
    $('gf').addEventListener('input', buildGuest);
    $('gf').addEventListener('change', buildGuest);
    $('gCta').onclick = () => track('guest_cta');
    $('repOpen').onclick = () => { $('repForm').hidden = false; $('repOpen').hidden = true; $('repMsg').textContent = ''; };
    $('repCancel').onclick = () => { $('repForm').hidden = true; $('repOpen').hidden = false; };
    $('repForm').onsubmit = async e => {
      e.preventDefault();
      const reason = document.querySelector('input[name=rep]:checked')?.value;
      if (!reason) { $('repMsg').textContent = t('repNeed'); return; }
      const btn = $('repSend'); btn.disabled = true;
      try {
        await api('/api/report', { method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ id: host.cid, reason, details: $('repDetails').value, email: $('repEmail').value }) });
        $('repForm').hidden = true; $('repMsg').textContent = t('repThanks');
      } catch (err) { $('repMsg').textContent = t(err === 429 ? 'repBusy' : 'repFail'); }
      btn.disabled = false;
    };
  }
  renderGuest();
}

/* ---------- i18n ---------- */
function applyLang() {
  document.documentElement.lang = t('htmlLang');
  document.querySelectorAll('[data-i18n]').forEach(el => el.textContent = t(el.dataset.i18n));
  document.querySelectorAll('[data-i18n-html]').forEach(el => el.innerHTML = t(el.dataset.i18nHtml));
  document.querySelectorAll('[data-i18n-ph]').forEach(el => el.placeholder = t(el.dataset.i18nPh));
  document.querySelectorAll('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
  $('lnkPrivacy').href = t('privacyUrl'); $('lnkTerms').href = t('termsUrl');
  $('langBtn').textContent = t('langBtn'); $('langBtn').lang = lang === 'zh' ? 'en' : 'zh-Hant';
  document.title = t('title');
  if (host) renderGuest();
  else if (!$('vEdit').hidden && draft) { renderEditor(); armDel(delArmed); }
  else renderOwner();
}
$('langBtn').onclick = () => { lang = lang === 'zh' ? 'en' : 'zh'; try { localStorage.setItem(LKEY, lang); } catch (e) { } applyLang(); };

/* ---------- start ---------- */
$('ver').textContent = VERSION;
const km = location.hash.match(/^#k=([A-Za-z0-9]{8})$/);
if (km) {
  host = { loading: true, phones: [] };
  applyLang(); initGuest(host);
  api('/api/card?id=' + km[1])
    .then(r => initGuest({ ...r.card, cid: r.id }))
    .catch(() => { initGuest({ name: t('notFound'), missing: true, phones: [] }); $('gmsg').textContent = t('notFoundMsg'); });
} else {
  const h = guestFromHash();
  if (h) { host = h; applyLang(); initGuest(h); }
  else { initOwner(); applyLang(); }
}
