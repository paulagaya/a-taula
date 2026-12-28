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
/* Preu: només amb la clau de Google (opcional). Es desa en aquest dispositiu i no va mai a les còpies ni al GitHub */
const KG='a-taula-clau-google';
const clauG=()=>{try{return localStorage.getItem(KG)||'';}catch(e){return '';}};
const nivell=e=>e<15?1:e<30?2:e<60?3:4;
async function google(o,clau){
  const b={textQuery:[o.nom,o.adr||o.ciutat].filter(Boolean).join(', '),languageCode:'ca',maxResultCount:1};
  if(o.lat!=null)b.locationBias={circle:{center:{latitude:o.lat,longitude:o.lon},radius:300}};
  const r=await fetch('https://places.googleapis.com/v1/places:searchText',{method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':clau||clauG(),'X-Goog-FieldMask':'places.displayName,places.location,places.primaryTypeDisplayName,places.priceLevel,places.priceRange'},body:JSON.stringify(b),signal:AbortSignal.timeout(12000)});
  const j=await r.json();if(!r.ok)throw new Error(((j.error||{}).status||r.status)+'');const x=(j.places||[])[0];if(!x)return null;
  if(o.lat!=null&&x.location&&Math.abs(x.location.latitude-o.lat)+Math.abs(x.location.longitude-o.lon)>.01)return null; // és un altre local
  const g=x.priceRange||{},n=m=>m&&m.units!=null?+m.units:null,i=n(g.startPrice),f=n(g.endPrice),eur=(g.startPrice||g.endPrice||{}).currencyCode==='EUR';
  const niv={PRICE_LEVEL_INEXPENSIVE:1,PRICE_LEVEL_MODERATE:2,PRICE_LEVEL_EXPENSIVE:3,PRICE_LEVEL_VERY_EXPENSIVE:4}[x.priceLevel]||0;
  return {preu:eur&&(i!=null||f!=null)?nivell(i!=null&&f!=null?(i+f)/2:i!=null?i:f):niv,rang:eur&&i!=null?i+(f!=null?'–'+f:'+')+' €':'',tipus:(x.primaryTypeDisplayName||{}).text||''};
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
  const G=F,a=estatAU();a.u=u;digues('Llegint la fitxa…',a);
  const viu=()=>F===G&&a.u===u&&(route==='form'||route==='flloc');let o;
  try{o=await llegeixLloc(u);}catch(e){if(viu())digues((navigator.onLine===false?'Sense connexió no puc llegir la fitxa.':'No he pogut llegir la fitxa.')+' L\'enllaç queda guardat. <button type="button" onclick="omple(AU.u)">Torna-ho a provar</button>',a);return;}
  if(!viu())return;
  G.mapa=u;const fet=[],posa=(k,v,n)=>{if(!v)return;const buit=!G[k]||G[k]===a.v[k]||k==='cat'&&G.nou&&!G.lloc&&!a.v.cat&&G.cat==='rest';if(!buit)return;if(G[k]!==v||a.v[k]!==v){if(n)fet.push(n);}G[k]=v;a.v[k]=v;};
  const igual=(k,v)=>valors(Object.values(S.llocs).map(l=>l[k])).find(x=>norm(x)===norm(v))||v;
  posa('nom',o.nom,'nom');
  if(route==='form'&&G.nou){const l=Object.values(S.llocs).find(x=>norm(x.nom)===norm(G.nom));
    if(l&&G.lloc!==l.id){G.lloc=l.id;['ciutat','cat','tipus','preu'].forEach(k=>{if(l[k]&&(!G[k]||G[k]===a.v[k]||k==='cat'))a.v[k]=G[k]=l[k];});G.buffet=!!l.buffet;}else if(!l){if(G.lloc)['ciutat','cat','tipus','preu'].forEach(k=>{if(a.v[k]!=null&&G[k]===a.v[k])G[k]=k==='preu'?0:k==='cat'?'rest':'';});G.lloc=null;}}
  posa('ciutat',o.ciutat&&igual('ciutat',o.ciutat),'ciutat');posa('cat',o.cat);posa('tipus',o.tipus&&igual('tipus',o.tipus),'tipus');
  const txt=x=>'He omplert '+x.slice(0,-1).join(', ')+(x.length>1?' i ':'')+x[x.length-1]+'.',fi=x=>(fet.length?txt(fet):'Ja ho tenies tot omplert.')+(o.tancat?' <b>Google diu que ha tancat definitivament.</b>':'')+(x?' '+x:'');
  a.msg=fi(clauG()?'Buscant el preu…':G.preu?'':'El preu, posa\'l tu.');set('x',0,1);
  if(!clauG())return;
  let p=null,mal='';try{p=await google(o);}catch(e){mal=/KEY|PERMISSION|INVALID/.test(e.message)?'La clau de Google no funciona: mira-la als ajustos.':/EXHAUSTED|429/.test(e.message)?'La clau ha arribat al límit d\'avui.':'No he pogut mirar el preu.';}
  if(!viu())return;
  if(p){posa('preu',p.preu,'preu');if(!G.tipus&&p.tipus){const t=traduTipus(p.tipus,o.nom);posa('tipus',t.tipus&&igual('tipus',t.tipus),'tipus');}}
  a.msg=fi(mal||(p&&p.preu?(p.rang?'Uns '+p.rang+' per persona.':''):'Google no en té el preu.'));set('x',0,1);
}
/* Ajustos */
const cardClau=()=>'<div class="card"><h2>Preu automàtic</h2><p class="sub">Amb un enllaç de Google Maps, l\'app ja omple el nom, la ciutat i el tipus. Per tenir també el preu cal una clau gratuïta de Google, sense targeta.</p>'+
  '<p class="sub">1. Obre <a class="link" href="https://developers.google.com/maps/demo-key" target="_blank" rel="noopener">la pàgina de la clau</a> amb el teu Gmail i demana una Demo Key.<br>2. Copia-la i enganxa-la aquí.</p>'+
  '<label class="camp"><span>Clau de Google</span><input type="text" id="kg" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="AIza…" value="'+esc(clauG())+'"></label><div class="row"><button class="btn pri" onclick="desaClau(this)">Desa i prova-la</button>'+(clauG()?'<button class="btn" onclick="localStorage.removeItem(KG);render()">Treu-la</button>':'')+'</div><p class="muted" id="kgm" role="status" style="margin:10px 0 0">Es queda només en aquest dispositiu, fora de les còpies.</p></div>';
async function desaClau(b){
  const k=$('kg').value.trim(),m=$('kgm');if(!k){localStorage.removeItem(KG);render();return;}b.disabled=true;m.textContent='Provant-la…';
  try{const p=await google({nom:'Cerveseria Catalana',ciutat:'Barcelona'},k);localStorage.setItem(KG,k);m.textContent=p&&p.preu?'Funciona. A partir d\'ara el preu s\'omplirà sol.':'La clau respon, però no ha tornat cap preu. L\'he desat igualment.';}
  catch(e){m.textContent=/KEY|INVALID|PERMISSION/.test(e.message)?'Google no accepta aquesta clau. Revisa que l\'hagis copiat sencera i que tingui activada la Places API (New).':'No he pogut provar-la. Mira la connexió i torna-hi.';}
  b.disabled=false;
}
