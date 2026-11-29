/* Cardz owner stats page */
{
const $ = id => document.getElementById(id);
const COLS = [['card_create','新名片'],['card_update','更新'],['card_delete','刪除'],['vcf_open','開啟 .vcf'],['guest_view','開啟名片頁'],
  ['guest_send_wa','回傳 WhatsApp'],['guest_send_sms','回傳短訊'],['guest_send_email','回傳電郵'],['share','分享'],['download','下載'],['guest_cta','製作名片連結']];
const sum = (rows, k) => rows.reduce((a, r) => a + (+r[k] || 0), 0);
const key = () => $('key').value.trim();
try { $('key').value = sessionStorage.getItem('cardz.statskey') || ''; } catch (e) {}
async function load() {
  if (!key()) return;
  $('msg').textContent = '載入中…';
  try {
    const r = await fetch('/api/stats', { headers: { 'x-stats-key': key() } });
    if (r.status === 429) { $('msg').textContent = '嘗試次數過多，請一小時後再試。'; return; }
    if (r.status === 403) { $('msg').textContent = '密鑰不正確。'; return; }
    if (!r.ok) { $('msg').textContent = '未能載入統計（' + r.status + '）。'; return; }
    const d = await r.json();
    try { sessionStorage.setItem('cardz.statskey', key()); } catch (e) {}
    const last30 = d.days.slice(-30);
    const sends = k => sum(k, 'guest_send_wa') + sum(k, 'guest_send_sms') + sum(k, 'guest_send_email');
    const k = [[d.cards, '現存名片'], [sum(last30, 'card_create'), '30 日內新名片'], [sum(last30, 'vcf_open') + sum(last30, 'guest_view'), '30 日內掃描'], [sends(last30), '30 日內回傳聯絡']];
    $('kpis').innerHTML = k.map(x => `<div class="kpi"><b>${Number(x[0]).toLocaleString()}</b><span>${x[1]}</span></div>`).join('');
    const rows = d.days.slice().reverse();
    $('tbl').innerHTML = '<tr><th>日期</th>' + COLS.map(c => `<th>${c[1]}</th>`).join('') + '</tr>' +
      (rows.length ? rows.map(r => `<tr><td>${String(r.day).replace(/[^\d-]/g, '')}${(+r._writes || 0) >= d.cap ? ' *' : ''}</td>` + COLS.map(c => `<td>${+r[c[0]] || 0}</td>`).join('') + '</tr>').join('') : `<tr><td colspan="${COLS.length + 1}">暫時未有數據。</td></tr>`);
    $('capNote').textContent = rows.some(r => (+r._writes || 0) >= d.cap) ? `* 當日統計已達每日上限（${d.cap} 次），之後的事件未有計算。用量持續增加時，可考慮升級 Cloudflare Workers Paid。` : '';
    $('msg').textContent = ''; $('out').hidden = false;
  } catch (e) { $('msg').textContent = '未能連接伺服器。'; }
}
$('login').onsubmit = e => { e.preventDefault(); load(); };
let armed = false;
$('delForm').onsubmit = async e => {
  e.preventDefault();
  const m = $('delId').value.trim().match(/(?:\/v\/|#k=|^)([A-Za-z0-9]{8})(?:\.vcf)?$/);
  if (!m) { $('delMsg').textContent = '找不到有效的名片編號。'; return; }
  if (!armed) { armed = true; $('delGo').textContent = '再次點按確認刪除 ' + m[1]; return; }
  armed = false; $('delGo').textContent = '刪除此名片';
  try {
    const r = await fetch('/api/stats', { method: 'POST', headers: { 'x-stats-key': key(), 'content-type': 'application/json' }, body: JSON.stringify({ action: 'delete', id: m[1] }) });
    $('delMsg').textContent = r.ok ? '已刪除名片 ' + m[1] + '。' : r.status === 404 ? '找不到此名片（可能已被刪除）。' : r.status === 429 ? '嘗試次數過多，請稍後再試。' : '刪除失敗（' + r.status + '）。';
    if (r.ok) { $('delId').value = ''; load(); }
  } catch (e) { $('delMsg').textContent = '未能連接伺服器。'; }
};
$('delId').oninput = () => { armed = false; $('delGo').textContent = '刪除此名片'; };
if (key()) load();
}
