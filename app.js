/* Cardz front end · © 2026 Billion Studio */
{
const VERSION='1.2.0';
const KEY='xcard.v1',GKEY='xcard.guest.v1';
const SAMPLE={name:'陳大文',org:'Billion Studio',title:'創辦人',tel:'07700 900123',email:'hello@example.com',url:'https://billionstudio.co.uk',note:'',photo:'',mode:'direct',sample:true};
const FIELDS=['name','org','title','tel','email','url','note'];
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=u=>/^https?:\/\//i.test(u||'')?u:'';
const HOSTED=/^https?:$/.test(location.protocol)&&!!location.hostname&&!/claude|anthropic|usercontent/.test(location.hostname);
const api=(p,o)=>fetch(p,o).then(r=>r.ok?r.json():Promise.reject(r.status));
function track(e){if(!HOSTED)return;try{const b=JSON.stringify({e});navigator.sendBeacon?navigator.sendBeacon('/api/event',new Blob([b],{type:'application/json'})):fetch('/api/event',{method:'POST',body:b,keepalive:true,headers:{'content-type':'application/json'}})}catch(x){}}

function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.name!==undefined)return {...SAMPLE,...d}}catch(e){}return {...SAMPLE}}
function store(){try{localStorage.setItem(KEY,JSON.stringify(data));return true}catch(e){return false}}

/* ---- legacy link format (#c=…, cards without server copy) ---- */
function b64uEnc(str){const b=new TextEncoder().encode(str);let s='';b.forEach(x=>s+=String.fromCharCode(x));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function b64uDec(s){s=s.replace(/-/g,'+').replace(/_/g,'/');const bin=atob(s);return new TextDecoder().decode(Uint8Array.from(bin,c=>c.charCodeAt(0)))}
const packCard=d=>FIELDS.map(k=>(d[k]||'').replace(/\u001f/g,'')).join('\u001f');
function unpackCard(s){const a=s.split('\u001f'),o={};FIELDS.forEach((k,i)=>o[k]=(a[i]||'').slice(0,300));return o}
function guestFromHash(){const m=location.hash.match(/^#c=([\w-]+)$/);if(!m)return null;try{const g=unpackCard(b64uDec(m[1]));g.cid='';return g.name||g.tel||g.email?g:null}catch(e){return null}}

/* ---- vCard ---- */
const vEsc=s=>String(s).replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/([,;])/g,'\\$1');
function vcard(d,withPhoto){
  const L=['BEGIN:VCARD','VERSION:3.0'],n=(d.name||'').trim();
  L.push('N:'+vEsc(n)+';;;;','FN:'+vEsc(n));
  if(d.org)L.push('ORG:'+vEsc(d.org));
  if(d.title)L.push('TITLE:'+vEsc(d.title));
  if(d.tel)L.push('TEL;TYPE=CELL:'+d.tel.replace(/[^\d+]/g,''));
  if(d.email)L.push('EMAIL;TYPE=INTERNET:'+d.email.trim());
  if(safeUrl(d.url))L.push('URL:'+d.url.trim());
  if(d.note)L.push('NOTE:'+vEsc(d.note));
  if(withPhoto&&d.photo){
    const line='PHOTO;ENCODING=b;TYPE=JPEG:'+(d.photo.split(',')[1]||'');let out=line.slice(0,75);
    for(let i=75;i<line.length;i+=74)out+='\r\n '+line.slice(i,i+74);
    L.push(out);
  }
  L.push('END:VCARD');return L.join('\r\n')+'\r\n';
}

/* ---- QR ---- */
function qrSvg(text){
  qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8'];
  let q;
  for(const lvl of ['M','L']){try{q=qrcode(0,lvl);q.addData(text,'Byte');q.make();break}catch(e){q=null}}
  if(!q)return '<p class="empty">資料過長，無法生成 QR 碼，請縮短備註。</p>';
  const n=q.getModuleCount(),m=2;let p='';
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))p+=`M${c+m} ${r+m}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n+m*2} ${n+m*2}" shape-rendering="crispEdges" role="img" aria-label="QR 碼"><rect width="100%" height="100%" fill="#fff"/><path d="${p}" fill="#16181d"/></svg>`;
}

/* ---- card ---- */
function initials(d){const n=(d.name||'?').trim();return esc(/^[\x00-\x7F]/.test(n)?n.slice(0,1).toUpperCase():n.slice(0,1))}
function phStyle(el,d){if(d.photo&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d.photo)){el.style.backgroundImage=`url("${d.photo}")`;el.textContent=''}else{el.style.backgroundImage='';el.innerHTML=initials(d)}}
function paintCard(el,d){
  const rows=[['電話',d.tel],['電郵',d.email],['網站',(d.url||'').replace(/^https?:\/\//,'')],['備註',d.note]].filter(r=>r[1]);
  const sub=[d.title,d.org].filter(Boolean).map(esc).join(' · ');
  el.innerHTML=`<div class="ph"></div><div><div class="nm">${esc(d.name||'未填寫姓名')}</div><div class="ti">${sub}</div></div>
   ${rows.length?`<div class="ct">${rows.map(r=>`<span><b>${r[0]}</b>${esc(r[1])}</span>`).join('')}</div>`:''}<div class="seal" aria-hidden="true">名片</div>`;
  phStyle(el.querySelector('.ph'),d);
}

/* ---- save / share ---- */
const fname=d=>((d.name||'contact').replace(/[\\/:*?"<>|\s]+/g,'_'))+'.vcf';
function saveV(d,msg){
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([vcard(d,true)],{type:'text/vcard'}));a.download=fname(d);document.body.appendChild(a);a.click();a.remove();msg.textContent='已下載，開啟檔案即可加入聯絡人。';track('download')}
  catch(e){msg.textContent='此瀏覽器不支援下載。'}
}

/* ================= owner ================= */
let data=load();
const vcfLink=()=>HOSTED&&data.cid?location.origin+'/v/'+data.cid:'';
const shareLink=()=>!HOSTED?'':data.cid?location.origin+'/#k='+data.cid:location.origin+'/#c='+b64uEnc(packCard(data));

async function publish(){
  if(!HOSTED)return 'local';
  const card={};FIELDS.forEach(k=>card[k]=data[k]||'');card.photo=data.photo||'';
  try{
    const r=await api('/api/card',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id:data.cid||undefined,token:data.ctok||undefined,card})});
    data.cid=r.id;data.ctok=r.token;store();return 'ok';
  }catch(e){if(e===403&&data.cid){data.cid='';data.ctok='';return publish()}return 'fail'}
}

function renderOwner(){
  paintCard($('card'),data);
  const mode=data.mode||'direct';
  [['mDirect','direct'],['mLink','link'],['mOff','offline']].forEach(([id,m])=>$(id).setAttribute('aria-selected',mode===m));
  let qr,cap='請對方以手機相機掃描',sub;
  if(mode==='link'){
    const u=shareLink();
    qr=u?qrSvg(u):'<p class="empty">雙向交換須於已發佈的網站上使用。</p>';
    cap=u?'對方掃描後將開啟你的電子名片':'';
    sub=u?'對方可儲存你的聯絡人，並一鍵將其聯絡資料傳送給你。':'';
  }else if(mode==='direct'&&vcfLink()){
    qr=qrSvg(vcfLink());
    sub='對方將看到你的聯絡人資料（包括相片），點按「建立新聯絡人」即可儲存。對方手機須連接網絡。';
  }else{
    qr=qrSvg(vcard(data,false));
    sub=mode==='offline'?'離線模式毋須網絡連接，但不包含相片。'
      :HOSTED&&!data.sample?'名片尚未同步至伺服器，暫時未能附上相片。請於「編輯」頁重新儲存。'
      :'iPhone 及 Android 相機均會顯示「加入聯絡人」（此模式不包含相片）。';
  }
  $('qr').innerHTML=qr;$('qrCap').textContent=cap;$('qrSub').textContent=sub;
  $('sampleNote').hidden=!data.sample;
}
function fillForm(){for(const k of FIELDS)$(k).value=data.sample?'':(data[k]||'');phStyle($('phPrev'),data.sample?{name:''}:data);$('delBtn').hidden=data.sample;armDel(false);$('emsg').textContent=''}
function tab(edit){$('vShow').hidden=edit;$('vEdit').hidden=!edit;$('tShow').setAttribute('aria-selected',!edit);$('tEdit').setAttribute('aria-selected',edit);if(edit)fillForm();else renderOwner();$('msg').textContent=''}

let delArmed=false;
function armDel(on){delArmed=on;$('delBtn').textContent=on?'再次點按以確認刪除':'刪除名片及所有資料'}

function initOwner(){
  $('tShow').onclick=()=>tab(false);$('tEdit').onclick=()=>tab(true);
  const setMode=m=>()=>{data.mode=m;store();renderOwner()};
  $('mDirect').onclick=setMode('direct');$('mLink').onclick=setMode('link');$('mOff').onclick=setMode('offline');
  $('photo').onchange=e=>{
    const f=e.target.files[0];if(!f)return;
    const img=new Image();img.onload=()=>{
      const S=320,c=document.createElement('canvas');c.width=c.height=S;const s=Math.min(img.width,img.height);
      c.getContext('2d').drawImage(img,(img.width-s)/2,(img.height-s)/2,s,s,0,0,S,S);
      data.photo=c.toDataURL('image/jpeg',.82);phStyle($('phPrev'),data);URL.revokeObjectURL(img.src);
    };img.onerror=()=>{$('emsg').textContent='無法讀取此相片，請選擇其他檔案。'};img.src=URL.createObjectURL(f);
  };
  $('rmPhoto').onclick=()=>{data.photo='';phStyle($('phPrev'),data)};
  $('f').onsubmit=async e=>{
    e.preventDefault();
    const v={};FIELDS.forEach(k=>v[k]=$(k).value.trim());
    if(!v.name||!(v.tel||v.email)){$('emsg').textContent='請至少填寫姓名，以及電話或電郵。';return}
    Object.assign(data,v);data.sample=false;
    const ok=store(),btn=$('saveBtn');btn.disabled=true;btn.textContent='儲存中…';
    const r=await publish();btn.disabled=false;btn.textContent='儲存';
    tab(false);
    $('msg').textContent=!ok?'此瀏覽器不允許儲存資料，關閉頁面後資料將會遺失。'
      :r==='ok'?'已儲存，並已同步至伺服器。'
      :r==='fail'?'已儲存於本機，但未能同步至伺服器，QR 碼暫時不包含相片。請稍後再試。':'已儲存。';
  };
  $('delBtn').onclick=async()=>{
    if(!delArmed){armDel(true);return}
    const btn=$('delBtn');btn.disabled=true;
    if(data.cid&&HOSTED){
      try{await api('/api/card',{method:'DELETE',headers:{'content-type':'application/json'},body:JSON.stringify({id:data.cid,token:data.ctok})})}
      catch(e){if(e!==404){btn.disabled=false;armDel(false);$('emsg').textContent='未能刪除伺服器上的名片，請稍後再試，或電郵 info@billionstudio.app 要求刪除。';return}}
    }
    try{localStorage.removeItem(KEY)}catch(e){}
    data={...SAMPLE};btn.disabled=false;tab(false);
    $('msg').textContent='你的名片及所有相關資料已刪除。';
  };
  $('bSave').onclick=()=>saveV(data,$('msg'));
  $('bShare').onclick=async()=>{
    const msg=$('msg');
    try{
      const file=new File([vcard(data,true)],fname(data),{type:'text/vcard'});
      if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:data.name});msg.textContent='已分享。';track('share');return}
    }catch(e){if(e&&e.name==='AbortError'){msg.textContent='';return}}
    msg.textContent='此瀏覽器不支援直接分享，已改為下載 .vcf 檔案。';saveV(data,msg);
  };
  renderOwner();
  if(HOSTED&&!data.sample&&!data.cid)publish().then(r=>{if(r==='ok')renderOwner()});
}

/* ================= guest ================= */
const GF=['name','tel','email','org','title','msg'];
function intlNum(t){t=(t||'').trim();const d=t.replace(/\D/g,'');if(!d)return '';if(t.startsWith('+'))return d;if(d.startsWith('00'))return d.slice(2);if(d.startsWith('0'))return '44'+d.slice(1);return d}
let guestBound=false;
function initGuest(host){
  $('ownerTabs').hidden=true;$('vShow').hidden=true;$('vEdit').hidden=true;$('vGuest').hidden=false;
  if(host.name)document.title=host.name+'｜Cardz 電子名片';
  paintCard($('gcard'),host);
  const nm=host.name||'對方';
  $('gH').textContent='留下你的聯絡資料給 '+nm;
  const old=$('gSave');
  if(host.cid){const a=document.createElement('a');a.className='btn';a.id='gSave';a.href='/v/'+host.cid;a.textContent='儲存聯絡人';a.style.cssText='display:grid;place-items:center;text-decoration:none';old.replaceWith(a)}
  else old.onclick=()=>saveV(host,$('gmsg'));
  if(!guestBound){
    guestBound=true;
    let g={};try{g=JSON.parse(localStorage.getItem(GKEY))||{}}catch(e){}
    GF.forEach(k=>{if(g[k]&&k!=='msg')$('g_'+k).value=g[k]});
    $('gf').onsubmit=e=>e.preventDefault();
    $('gCta').onclick=()=>track('guest_cta');
  }
  const build=()=>{
    const v={};GF.forEach(k=>v[k]=$('g_'+k).value.trim());
    try{const keep={...v};delete keep.msg;localStorage.setItem(GKEY,JSON.stringify(keep))}catch(e){}
    const lines=[`${host.name||''} 你好：`,`我是 ${v.name||''}。`];
    if(v.msg)lines.push(v.msg);
    lines.push('');
    if(v.tel)lines.push('電話：'+v.tel);
    if(v.email)lines.push('電郵：'+v.email);
    if(v.title||v.org)lines.push('公司：'+[v.title,v.org].filter(Boolean).join('，'));
    lines.push('','（經 Cardz 電子名片傳送）');
    const enc=encodeURIComponent(lines.join('\n'));
    const wa=intlNum(host.tel),sms=(host.tel||'').replace(/[^\d+]/g,'');
    const subj=encodeURIComponent('聯絡資料 – '+(v.name||''));
    const btns=[];
    if(wa)btns.push(`<a class="btn wa" data-c="wa" href="https://wa.me/${wa}?text=${enc}" target="_blank" rel="noopener">以 WhatsApp 傳送</a>`);
    if(sms)btns.push(`<a class="btn alt" data-c="sms" href="sms:${esc(sms)}?&body=${enc}">以短訊傳送</a>`);
    if(host.email)btns.push(`<a class="btn alt" data-c="email" href="mailto:${esc(host.email.trim())}?subject=${subj}&body=${enc}">以電郵傳送</a>`);
    $('sendRow').innerHTML=btns.join('')||'<p class="sample">對方的名片未提供電話或電郵。</p>';
    const ok=!!v.name&&!!(v.tel||v.email);
    $('sendRow').querySelectorAll('a').forEach(a=>{a.setAttribute('aria-disabled',!ok);a.style.opacity=ok?1:.45;
      a.onclick=e=>{if(!ok){e.preventDefault();$('gmsg').textContent='請先填寫姓名，以及電話或電郵。';return}track('guest_send_'+a.dataset.c)}});
  };
  $('gf').oninput=build;build();
}

$('ver').textContent=VERSION;
const km=location.hash.match(/^#k=([A-Za-z0-9]{8})$/);
if(km){
  initGuest({name:'載入中…',cid:''});
  api('/api/card?id='+km[1]).then(r=>initGuest({...r.card,cid:r.id}))
    .catch(()=>{paintCard($('gcard'),{name:'找不到此名片'});$('gSave').hidden=true;$('gf').hidden=true;$('gH').textContent='留下你的聯絡資料';$('gmsg').textContent='連結可能已失效，請對方重新出示 QR 碼。'});
}else{
  const host=guestFromHash();
  if(host)initGuest(host);else initOwner();
}
}
