"use strict";
/* Omple un lloc a partir de l'enllaç de Google Maps.
   La fitxa es llegeix amb Jina Reader (r.jina.ai), un servei públic i gratuït que obre la pàgina per nosaltres.
   Si algun dia falla, els camps s'omplen a mà com sempre. */
const LECTOR='https://r.jina.ai/';
async function llegeixWeb(u,h,ms){const r=await fetch(LECTOR+u,{headers:Object.assign({Accept:'application/json'},h),signal:AbortSignal.timeout(ms||25000)});if(!r.ok)throw new Error(r.status);const d=(await r.json()).data||{};return {url:d.finalUrl||d.url||u,t:d.text||d.html||d.content||''};}

/* El que ja diu l'adreça, sense connexió */
function deURL(u){
  const o={};let x;try{x=new URL(u);}catch(e){return o;}
  const p=x.pathname.match(/\/place\/([^/@]+)/),q=x.searchParams,net=s=>{try{return decodeURIComponent(s.replace(/\+/g,' ')).trim();}catch(e){return s.replace(/\+/g,' ').trim();}};
  if(p)o.nom=net(p[1]);
  else{const n=q.get('name')||q.get('q')||q.get('query');if(n&&!/^[-\d.,\s]+$/.test(n)){const a=n.split(',');o.nom=a[0].trim();if(a.length>1)o.adr=a.slice(1).join(',').trim();}}
  if(q.get('address'))o.adr=q.get('address');
  const c=u.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/)||u.match(/@(-?[\d.]+),(-?[\d.]+)/)||(q.get('coordinate')||q.get('ll')||'').match(/^(-?[\d.]+),(-?[\d.]+)/);
  if(c)o.lat=+c[1],o.lon=+c[2];
  if(o.nom&&/^[-\d.°'"NSEWO\s]+$/.test(o.nom))delete o.nom;
  return o;
}
/* El text de la fitxa de Google Maps */
function deFitxa(t){
  const L=t.split('\n').map(s=>s.trim()).filter(Boolean),o={},i=L.findIndex(s=>/^\([\d.,\s]+\)$/.test(s));
  if(i>=0)for(const s of L.slice(i+1,i+4)){const v=s.replace(/·.*$/,'').trim();if(/^(visió general|vista general|overview)$/i.test(v))break;if(/^(tancat|cerrado|permanently|temporarily|temporalment)/i.test(v)){o.tancat=/perman/i.test(v);continue;}if(/€|\$/.test(v)){o.rang=v;continue;}if(!o.tipus&&v&&v.length<60)o.tipus=v;}
  const plus=L.map(s=>s.match(/^[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,3}\s+(.+)$/)).find(Boolean);if(plus)o.ciutat=plus[1].split(',')[0].trim();
  const j=L.findIndex(s=>/^(comparteix|compartir|share)$/i.test(s)),ad=L.slice(j+1).find(s=>s.length<140&&/,/.test(s)&&/\b\d{4,5}\b/.test(s)&&!/[!?]/.test(s));if(ad)o.adr=ad;
  o.web=L.slice(j+1).find(s=>/^(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/\S*)?$/i.test(s)&&!/google\./.test(s))||'';o.com=preuComentaris(t);
  return o;
}
/* Tipus de Google → les teves categories */
const TIP=[[/sushi/,'japo','Sushi'],[/ramen/,'japo','Ramen'],[/japon|izakaya|yakitori|udon|teppan|yakiniku/,'japo','Japonès'],
 [/matcha|\bte\b|teteria|tetería/,'cafe','Matcha'],[/esmorzar-dinar|brunch/,'cafe','Brunch'],[/gelat|helad|ice cream/,'cafe','Gelats'],[/pastiss|pastel|postres|dessert|rebosteria|confiter/,'cafe','Pastisseria'],[/fleca|forn|panader|bakery/,'cafe','Fleca'],[/cafet|\bcafè|\bcafé|coffee|esmorzar|desayun/,'cafe','Cafeteria'],
 [/pizz/,'rest','Pizza'],[/hamburgues|burger/,'rest','Hamburgueses'],[/crep/,'rest','Crepes'],[/bar de tapes|bar de tapas/,'bar','Tapes'],[/tapes|tapas/,'rest','Tapes'],[/vins|vinos|wine|vermut|cocte|còctel|cervese|cervec|taverna|\bpub\b|^bar\b|gastrobar|discoteca/,'bar','Bar'],
 [/italià|italian/,'rest','Italià'],[/mediterr/,'rest','Mediterrani'],[/catalan/,'rest','Català'],[/coreà|korean/,'rest','Coreà'],[/xin(è|e)s|chin/,'rest','Xinès'],[/taco|taquer/,'rest','Tacos'],[/mexic|mèxic/,'rest','Mexicà'],[/tailand|thai/,'rest','Tailandès'],[/vietnam/,'rest','Vietnamita'],[/índia|hindú|indi(an|o)|punjab/,'rest','Indi'],[/graella|brasa|parrill|carn\b|carne|grill|steak|asador/,'rest','Carn a la brasa'],[/marisc|peix|seafood|pescad/,'rest','Peix i marisc'],[/arros|arroc|paella/,'rest','Arrossos'],[/vegeta|vegà/,'rest','Vegetarià'],[/alta cuina|fine dining|alta cocina/,'rest','Alta cuina'],[/pok(e|é)|hawai/,'rest','Poke'],[/lliban|leban|israel|orient mitj/,'rest','Orient Mitjà'],[/peru/,'rest','Peruà'],[/grec|greek|grieg/,'rest','Grec'],[/franc/,'rest','Francès'],[/entrepans|bocad|sandwich/,'rest','Entrepans']];
function traduTipus(g,nom){
  const s=(g||'').toLowerCase(),fs=TIP.find(([r])=>r.test(s))||(/^restaurant[e]?$|^$|asi(à|a)tic/.test(s)?TIP.slice(0,3).find(([r])=>r.test((nom||'').toLowerCase())):null);
  if(fs){return {cat:fs[1],tipus:fs[2]};}
  if(/botiga|tienda|supermer|mercat|centre comercial|hotel/.test(s))return {cat:null,tipus:''};
  const r=(g||'').replace(/^restaurant[e]?\s*/i,'').replace(/^(de cuina|de cocina|de|d'|d’)\s*/i,'').trim();
  return {cat:s?'rest':null,tipus:r?r[0].toUpperCase()+r.slice(1):''};
}
/* ============ PREU ============
   1) Google, amb la clau. 2) El que hi ha posat algú del grup. 3) La carta de la web del local. 4) Els comentaris que es veuen a la fitxa. */
const num=s=>+String(s).replace(',','.');
function preuComentaris(t){ // només quan diuen clarament què costa per persona, o el menú o bufet
  const a=[];for(const m of t.matchAll(/(\d{1,3}(?:[.,]\d{1,2})?)\s?(?:€|euros?)\s?(?:per|por|x|\/|cada|la|a)?\s?(?:persona|person\b|pers\b|pp\b|p\.\s?p|cabeza|barba|cadascú|cadascun|cada un)/gi))a.push(num(m[1]));
  if(!a.length)for(const m of t.matchAll(/(?:men[uú]|buff?et)[^\n€]{0,60}?(\d{1,3}(?:[.,]\d{1,2})?)\s?(?:€|euros?)/gi))a.push(num(m[1]));
  const b=a.filter(x=>x>=5&&x<=250).sort((x,y)=>x-y);return b.length?b[b.length>>1]:0;
}
const preusDe=t=>[...t.matchAll(/€\s?(\d{1,3}(?:[.,]\d{1,2})?)(?![\d.,])|(\d{1,3}(?:[.,]\d{1,2})?)\s?(?:€|eur\b|euros)/gi)].map(m=>num(m[1]||m[2]));
const senseEuro=t=>[...t.matchAll(/(?:^|\s)(\d{1,2}[.,]\d{1,2})(?=\s|$)/g)].map(m=>num(m[1])); // cartes que no posen el símbol
function preuCarta(P,cat){ // dels preus dels plats a una despesa per persona, aproximada
  const p=P.filter(x=>x>=(cat==='cafe'?1.5:3)&&x<=120).sort((a,b)=>a-b);if(p.length<8)return 0;
  return Math.round(p[Math.floor(p.length*.7)]*(cat==='cafe'?1.7:cat==='bar'?2:1.9));
}
const FORAW=/(^|\.)(instagram|facebook|tiktok|tripadvisor|thefork|eltenedor|google|glovoapp|ubereats|just-eat|wa|whatsapp|booking|covermanager)\./i;
async function preuWeb(web,cat){
  if(!web||FORAW.test(web))return null;
  const r=await llegeixWeb('https://'+web,{'X-Return-Format':'html','X-Locale':'es-ES'},30000),d=new DOMParser().parseFromString(r.t,'text/html');
  const j=(r.t.match(/"priceRange"\s*:\s*"([^"]{1,30})"/)||[])[1]||'';
  if(/^\s*[€$]{1,4}\s*$/.test(j))return {preu:j.trim().length,rang:'',font:'segons la web del local'};
  const jn=[...j.matchAll(/\d{1,3}/g)].map(m=>+m[0]);if(jn.length&&/€|eur/i.test(j)){const e=mitjana(jn.slice(0,2));return {preu:nivell(e),rang:Math.round(e)+' €',font:'segons la web del local'};}
  const ls=[...new Set([...d.querySelectorAll('a[href]')].filter(a=>/carta|men[uú]|food|platos|plats|dinner|lunch|comida/i.test(a.textContent+' '+a.getAttribute('href'))).map(a=>{try{const u=new URL(a.getAttribute('href'),r.url||'https://'+web);u.hash='';return /^https?:$/.test(u.protocol)&&!FORAW.test(u.hostname)?u.href:'';}catch(e){return '';}}).filter(u=>u&&u!==r.url&&!/\.(jpe?g|png|webp|zip)$/i.test(u)))];
  d.querySelectorAll('script,style,noscript').forEach(x=>x.remove());let P=preusDe(d.body?d.body.textContent:'');
  for(const u of ls.sort((a,b)=>/pdf|carta/i.test(b)-/pdf|carta/i.test(a)).slice(0,3)){if(P.length>=25)break;try{const y=await llegeixWeb(u,{'X-Locale':'es-ES'},30000),a=preusDe(y.t);P=P.concat(a.length>5?a:senseEuro(y.t));}catch(e){}}
  const e=preuCarta(P,cat);return e?{preu:nivell(e),rang:e+' €',font:'segons la carta de la web'}:null;
}
/* Prova les fonts per ordre i es queda la primera que en sap res */
async function buscaPreu(o,cat,avisa){
  let mal='';
  if(clauG())try{const p=await google(o);if(p&&p.preu)return Object.assign(p,{font:'segons Google'});}catch(e){mal=/KEY|PERMISSION|INVALID/.test(e.message)?'La clau de Google no funciona: mira-la als ajustos.':/EXHAUSTED|429/.test(e.message)?'La clau de Google ha arribat al límit d\'avui.':'';}
  if(dins()){const v=G.c.v.find(v=>!jo(v.autora)&&v.d.preu&&mateix(v,o.nom,o.ciutat));if(v)return {preu:v.d.preu,rang:'',font:'segons '+nomP(v.autora),mal};}
  try{avisa('Mirant la carta…');const p=await preuWeb(o.web,cat);if(p)return Object.assign(p,{mal});}catch(e){}
  if(o.com)return {preu:nivell(o.com),rang:Math.round(o.com)+' €',font:'segons un comentari',mal};
  return {preu:0,mal};
}
/* La clau de Google es desa al dispositiu o, si hi ha grup, la comparteix qui l'administra. No va mai a les còpies ni al GitHub */
const KG='a-taula-clau-google';
const clauMeva=()=>{try{return localStorage.getItem(KG)||'';}catch(e){return '';}},clauG=()=>clauMeva()||dins()&&G.c.g&&G.c.g.clau_google||'';
const nivell=e=>e<15?1:e<30?2:e<60?3:4;
async function google(o,clau){
  const b={textQuery:[o.nom,o.adr||o.ciutat].filter(Boolean).join(', '),languageCode:'ca',maxResultCount:1};
  if(o.lat!=null)b.locationBias={circle:{center:{latitude:o.lat,longitude:o.lon},radius:300}};
  const r=await fetch('https://places.googleapis.com/v1/places:searchText',{method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':clau||clauG(),'X-Goog-FieldMask':'places.displayName,places.location,places.primaryTypeDisplayName,places.priceLevel,places.priceRange,places.formattedAddress,places.googleMapsUri'},body:JSON.stringify(b),signal:AbortSignal.timeout(12000)});
  const j=await r.json();if(!r.ok)throw new Error(((j.error||{}).status||r.status)+'');const x=(j.places||[])[0];if(!x)return null;
  if(o.lat!=null&&x.location&&Math.abs(x.location.latitude-o.lat)+Math.abs(x.location.longitude-o.lon)>.01)return null; // és un altre local
  const g=x.priceRange||{},n=m=>m&&m.units!=null?+m.units:null,i=n(g.startPrice),f=n(g.endPrice),eur=(g.startPrice||g.endPrice||{}).currencyCode==='EUR';
  const niv={PRICE_LEVEL_INEXPENSIVE:1,PRICE_LEVEL_MODERATE:2,PRICE_LEVEL_EXPENSIVE:3,PRICE_LEVEL_VERY_EXPENSIVE:4}[x.priceLevel]||0;
  return {preu:eur&&(i!=null||f!=null)?nivell(i!=null&&f!=null?(i+f)/2:i!=null?i:f):niv,rang:eur&&i!=null?i+(f!=null?'–'+f:'+')+' €':'',tipus:(x.primaryTypeDisplayName||{}).text||'',nom:(x.displayName||{}).text||'',adr:x.formattedAddress||'',mapa:x.googleMapsUri||''};
}
async function ciutatDe(lat,lon){try{const r=await fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=14&accept-language=ca&lat='+lat+'&lon='+lon,{signal:AbortSignal.timeout(9000)}),a=(await r.json()).address||{};return a.city||a.town||a.village||a.municipality||'';}catch(e){return '';}}
/* Nom, ciutat i tipus */
async function llegeixLloc(u){
  let o=deURL(u),er=null;
  for(let i=0;i<2;i++){try{const r=await llegeixWeb(u,Object.assign({'X-Return-Format':'text','X-Wait-For-Selector':'h1','X-Locale':'ca-ES'},i?{'X-No-Cache':'true'}:{})),f=deFitxa(r.t);o=Object.assign({},o,deURL(r.url),f);if(f.tipus||f.ciutat)break;}catch(e){er=e;}}
  if(!o.nom)throw er||new Error('sense nom');
  if(!o.ciutat&&o.lat!=null)o.ciutat=await ciutatDe(o.lat,o.lon);
  if(!o.ciutat&&o.adr){const m=o.adr.match(/\b\d{4,5}\s+([^,\d]+)/);if(m)o.ciutat=m[1].trim();}
  return Object.assign(o,{google:o.tipus},traduTipus(o.tipus,o.nom));
}

/* ============ AL FORMULARI ============
   Només toca els camps buits o els que havia omplert l'app; el que has escrit tu no es canvia. */
let AU={f:null,v:{},u:'',msg:'',t:0};
const estatAU=()=>{if(AU.f!==F)AU={f:F,v:{},u:F.mapa||'',msg:'',t:0};return AU;};
function campEnllac(){
  const a=estatAU();
  return '<div class="camp enl"><label for="f-mapa"><span>Enllaç de Google Maps</span></label><div><input type="text" id="f-mapa" inputmode="url" autocomplete="off" placeholder="Enganxa\'l i s\'omple sol" value="'+esc(F.mapa)+'" oninput="posaMapa(this.value)">'+(navigator.clipboard&&navigator.clipboard.readText?'<button type="button" class="btn" onclick="enganxa()">Enganxa</button>':'')+'</div><p class="muted" id="f-au" role="status">'+(a.msg||'')+'</p></div>';
}
function digues(m,a){a.msg=m;if(AU===a&&$('f-au'))$('f-au').innerHTML=m;}
async function enganxa(){try{const t=await navigator.clipboard.readText();$('f-mapa').value=t;posaMapa(t,1);}catch(e){$('f-mapa').focus();}}
function posaMapa(v,ja){
  const a=estatAU();set('mapa',v);clearTimeout(a.t);const u=llegeixMapa(v);
  if(!v.trim())return a.u='',digues('',a);if(!u)return digues(/^https?:/.test(v.trim())?'Aquest enllaç no és de Google Maps.':'',a);
  if(u!==a.u)a.t=setTimeout(()=>omple(u),ja?0:400);
}
async function omple(u){
  const X=F,a=estatAU();a.u=u;digues('Llegint la fitxa…',a);
  const viu=()=>F===X&&a.u===u&&(route==='form'||route==='flloc');let o;
  try{o=await llegeixLloc(u);}catch(e){if(viu())digues((navigator.onLine===false?'Sense connexió no puc llegir la fitxa.':'No he pogut llegir la fitxa.')+' L\'enllaç queda guardat. <button type="button" onclick="omple(AU.u)">Torna-ho a provar</button>',a);return;}
  if(!viu())return;
  X.mapa=u;const fet=[],posa=(k,v,n)=>{if(!v)return;const buit=!X[k]||X[k]===a.v[k]||k==='cat'&&X.nou&&!X.lloc&&!a.v.cat&&X.cat==='rest';if(!buit)return;if(X[k]!==v||a.v[k]!==v){if(n)fet.push(n);}X[k]=v;a.v[k]=v;};
  const igual=(k,v)=>valors(Object.values(S.llocs).map(l=>l[k])).find(x=>norm(x)===norm(v))||v;
  posa('nom',o.nom,'nom');
  if(route==='form'&&X.nou){const l=Object.values(S.llocs).find(x=>norm(x.nom)===norm(X.nom));
    if(l&&X.lloc!==l.id){X.lloc=l.id;['ciutat','cat','tipus','preu'].forEach(k=>{if(l[k]&&(!X[k]||X[k]===a.v[k]||k==='cat'))a.v[k]=X[k]=l[k];});X.buffet=!!l.buffet;}else if(!l){if(X.lloc)['ciutat','cat','tipus','preu'].forEach(k=>{if(a.v[k]!=null&&X[k]===a.v[k])X[k]=k==='preu'?0:k==='cat'?'rest':'';});X.lloc=null;}}
  posa('ciutat',o.ciutat&&igual('ciutat',o.ciutat),'ciutat');posa('cat',o.cat);posa('tipus',o.tipus&&igual('tipus',o.tipus),'tipus');
  const txt=x=>'He omplert '+x.slice(0,-1).join(', ')+(x.length>1?' i ':'')+x[x.length-1]+'.',fi=x=>(fet.length?txt(fet):'Ja ho tenies tot omplert.')+(o.tancat?' <b>Google diu que ha tancat definitivament.</b>':'')+(x?' '+x:'');
  if(X.preu&&X.preu!==a.v.preu){a.msg=fi('');set('x',0,1);return;}
  const di=t=>{if(viu()&&$('f-au'))$('f-au').innerHTML=a.msg=fi(t);};a.msg=fi('Buscant el preu…');set('x',0,1);
  const p=await buscaPreu(o,X.cat,di);if(!viu())return;
  if(p.preu){posa('preu',p.preu,'preu');if(!X.tipus&&p.tipus){const t=traduTipus(p.tipus,o.nom);posa('tipus',t.tipus&&igual('tipus',t.tipus),'tipus');}}else if(a.v.preu&&X.preu===a.v.preu){X.preu=0;delete a.v.preu;}
  a.msg=fi((p.preu?(p.rang?'Uns '+esc(p.rang)+' per persona, ':'El preu, ')+esc(p.font)+(/carta|comentari/.test(p.font)?' (aproximat).':'.'):'No he trobat el preu enlloc: posa\'l tu.')+(p.mal?' '+p.mal:''));set('x',0,1);
}
/* ============ OMPLIR ELS PREUS QUE FALTEN ============ */
let PR=null;
const sensePreu=()=>Object.values(S.llocs).filter(l=>!l.preu);
const semblen=(a,b)=>{const x=norm(a).split(' ').filter(w=>w.length>2),y=norm(b);return !x.length||x.filter(w=>y.includes(w)).length>=x.length/2;};
async function ompleTots(){
  const L=sensePreu(),cp=valors(Object.values(S.llocs).map(l=>l.ciutat))[0]||'';const R=PR={n:L.length,fet:0,r:[],mal:'',cp};obre('preus');
  const cua=L.slice(),fes=async()=>{while(cua.length&&PR===R&&!R.mal){const l=cua.shift();try{const p=await google(Object.assign({nom:l.nom,ciutat:l.ciutat||cp},l.mapa?deURL(l.mapa):{},{nom:l.nom}));if(p&&p.preu)R.r.push({id:l.id,p,ok:!!l.ciutat&&semblen(l.nom,p.nom)&&norm(p.adr).includes(norm(l.ciutat))||!!l.mapa&&semblen(l.nom,p.nom)});}catch(e){if(/KEY|PERMISSION|INVALID|EXHAUSTED|429/.test(e.message))R.mal=/EXHAUSTED|429/.test(e.message)?'La clau ha arribat al límit d\'avui. Demà pots continuar.':'La clau de Google no funciona.';}R.fet++;if($('prn'))$('prn').textContent='Mirant '+R.fet+' de '+R.n+'…';}};
  await Promise.all([fes(),fes(),fes()]);R.fi=true;if(PR===R&&route==='preus')render();
}
function vPreus(){const R=PR;if(!R)return tornar();
  if(!R.fi)return tornar()+'<div class="card"><h2>Buscant preus</h2><p class="sub" id="prn" style="margin:0" role="status">Mirant '+R.fet+' de '+R.n+'…</p></div>';
  R.r.sort((a,b)=>b.ok-a.ok);
  return tornar()+'<div class="card"><h2>'+(R.r.length?pl(R.r.length,'preu trobat','preus trobats'):'Cap preu trobat')+'</h2><p class="sub">'+(R.mal?R.mal+' ':'')+(R.r.length?'Mira que l\'adreça sigui la del teu local. He deixat sense marcar els que no tinc clars.':'Google no en té el preu.')+'</p>'+R.r.map((x,i)=>{const l=S.llocs[x.id];return l?'<label class="prr"><input type="checkbox" '+(x.ok?'checked':'')+' onchange="PR.r['+i+'].ok=this.checked"><span><b>'+esc(l.nom)+'</b> '+euros(x.p.preu)+(x.p.rang?' <small>'+esc(x.p.rang)+'</small>':'')+'<small>'+esc(x.p.nom)+', '+esc(x.p.adr)+'</small></span></label>':'';}).join('')+(R.r.length?'<button class="btn pri big" style="margin-top:14px" onclick="desaPreus()">Desa els marcats</button>':'')+'</div>';
}
function desaPreus(){PR.r.filter(x=>x.ok&&S.llocs[x.id]).forEach(x=>{const l=S.llocs[x.id];l.preu=x.p.preu;if(!l.mapa&&llegeixMapa(x.p.mapa))l.mapa=llegeixMapa(x.p.mapa);});PR=null;save();enrere();}
/* Ajustos */
const cardClau=()=>{const n=sensePreu().length,k=clauG(),adm=dins()&&G.jo.admin,seva=!clauMeva()&&k;
  return '<div class="card"><h2>Preu automàtic</h2><p class="sub">Quan enganxes un enllaç de Google Maps, l\'app busca el preu'+(k?' a Google i, si no en té,':'')+' a la carta de la web i als comentaris que es veuen a la fitxa.</p>'+
  (k&&n?'<button class="btn pri" onclick="ompleTots()">Omple els '+n+' que falten</button><div style="height:14px"></div>':'')+
  (seva&&!adm?'<p class="muted" style="margin:0">Fas servir la clau de Google del grup.</p>':
  (k?'':'<p class="sub">Per tenir el preu de Google cal una clau gratuïta, sense targeta'+(dins()?'. Amb la teva n\'hi ha prou per a totes':'')+':</p><p class="sub">1. Obre <a class="link" href="https://developers.google.com/maps/demo-key" target="_blank" rel="noopener">la pàgina de la clau</a> amb el teu Gmail i demana una Demo Key.<br>2. Copia-la i enganxa-la aquí.</p>')+
  '<label class="camp"><span>Clau de Google</span><input type="text" id="kg" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="AIza…" value="'+esc(k)+'"></label><div class="row"><button class="btn'+(k?'':' pri')+'" onclick="desaClau(this)">Desa i prova-la</button>'+(k?'<button class="btn" onclick="treuClau()">Treu-la</button>':'')+'</div><p class="muted" id="kgm" role="status" style="margin:10px 0 0">'+(adm?'La fan servir totes les del grup.':'Es queda només en aquest dispositiu, fora de les còpies.')+'</p>')+'</div>';};
const clauGrup=async k=>{if(dins()&&G.jo.admin){await gFetch('/rest/v1/grup?id=eq.1',{m:'PATCH',j:{clau_google:k||null},h:{Prefer:'return=minimal'}});if(G.c.g)G.c.g.clau_google=k||null;gSave();}};
async function treuClau(){localStorage.removeItem(KG);try{await clauGrup('');}catch(e){}render();}
async function desaClau(b){
  const k=$('kg').value.trim(),m=$('kgm');if(!k)return treuClau();b.disabled=true;m.textContent='Provant-la…';
  try{const p=await google({nom:'Cerveseria Catalana',ciutat:'Barcelona'},k);localStorage.setItem(KG,k);await clauGrup(k).catch(()=>{});m.textContent=p&&p.preu?'Funciona. A partir d\'ara el preu s\'omplirà sol.':'La clau respon, però no ha tornat cap preu. L\'he desat igualment.';}
  catch(e){m.textContent=/KEY|INVALID|PERMISSION/.test(e.message)?'Google no accepta aquesta clau. Revisa que l\'hagis copiat sencera i que tingui activada la Places API (New).':'No he pogut provar-la. Mira la connexió i torna-hi.';}
  b.disabled=false;
}
