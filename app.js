"use strict";
/* A taula: dades, formularis i pantalles. */

/* ============ NOTA ============
   Pes de cada aspecte. Si en deixes algun de buit, es reparteix entre els altres. */
const PES={m:50,q:25,l:15,s:10};
const ASP={m:'Menjar',q:'Relació qualitat-preu',l:'Local i ambient',s:'Servei'};
const CATS={rest:'Restaurant',japo:'Japonès',cafe:'Cafeteria',bar:'Bar'};
const MESOS=['gener','febrer','març','abril','maig','juny','juliol','agost','setembre','octubre','novembre','desembre'];
const MC=['gen','febr','març','abr','maig','juny','jul','ag','set','oct','nov','des'];

/* ============ UTILITATS ============ */
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const avui=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());};
const nid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const fmt=n=>n==null?'—':String(Math.round(n*100)/100).replace('.',',');
const mitjana=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const euros=p=>p?'€'.repeat(p):'';
const pl=(n,a,b)=>n+' '+(n===1?a:b);
const junta=a=>a.filter(Boolean).map(esc).join(' · ');
function dataTxt(d){const [y,m,x]=d.split('-');return x?(+x)+' '+MC[m-1]+' '+y:MESOS[m-1]+' '+y;}
function compta(a){const o=new Map();a.forEach(x=>{if(x)o.set(x,(o.get(x)||0)+1);});return [...o].sort((x,y)=>y[1]-x[1]);}

/* ============ DADES ============ */
const KEY='a-taula-v1',KD='a-taula-esborrany';
const fresc=()=>({v:1,app:'a-taula',llocs:{},visites:[],receptes:{}});
/* Còpies d'abans de les receptes: hi afegeix el que falta */
const migra=o=>{o.receptes=o.receptes||{};return o;};
let S=fresc();
try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&o.app==='a-taula')S=migra(o);}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));grupCanvi();return true;}catch(e){alert('No s\'ha pogut desar: el dispositiu no té prou espai.');return false;}}

/* Fotos a IndexedDB, reduïdes perquè no ocupin massa */
let dbp=null;
function db(){return dbp||(dbp=new Promise((ok,ko)=>{const r=indexedDB.open('a-taula',1);r.onupgradeneeded=()=>r.result.createObjectStore('fotos');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error);}));}
async function fdb(mode,f){const d=await db();return new Promise((ok,ko)=>{const t=d.transaction('fotos',mode),r=f(t.objectStore('fotos'));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>ko(t.error);});}
const fotoPosa=(id,b)=>fdb('readwrite',s=>s.put(b,id)),fotoTreu=id=>fdb('readwrite',s=>s.delete(id)).catch(()=>{}),fotoLlegeix=id=>fdb('readonly',s=>s.get(id));
const URLS={};
async function fotoURL(id){if(!URLS[id]){const b=await fotoLlegeix(id).catch(()=>null);if(b)URLS[id]=URL.createObjectURL(b);}return URLS[id];}
function pintaFotos(arrel){(arrel||document).querySelectorAll('img[data-f]').forEach(async i=>{const u=await fotoURL(i.dataset.f);if(u)i.src=u;});}
async function redueix(f){
  const u=URL.createObjectURL(f),im=new Image();
  try{await new Promise((ok,ko)=>{im.onload=ok;im.onerror=ko;im.src=u;});
    const k=Math.min(1,1280/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');
    c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.78));if(!b)throw 0;return b;
  }finally{URL.revokeObjectURL(u);}
}

/* ============ CÀLCULS ============ */
function notaVisita(v){
  let s=0,w=0;for(const k in PES)if(v.asp&&v.asp[k]!=null){s+=v.asp[k]*PES[k];w+=PES[k];}
  if(w)return Math.round(s/w*10)/10;
  return v.nota!=null?v.nota:v.matcha!=null?v.matcha:null;
}
const visDe=id=>S.visites.filter(v=>v.lloc===id).sort(perData);
const perData=(a,b)=>{const x=a.data.length===7?a.data+'-00':a.data,y=b.data.length===7?b.data+'-00':b.data;return x<y?1:x>y?-1:(b.o||0)-(a.o||0);};
function notaLloc(id){const n=visDe(id).map(notaVisita).filter(x=>x!=null);if(n.length)return Math.round(mitjana(n)*100)/100;const l=S.llocs[id];return l.nota!=null?l.nota:l.matcha!=null?l.matcha:null;}
function matchaLloc(id){const n=visDe(id).map(v=>v.matcha).filter(x=>x!=null);if(n.length)return Math.round(mitjana(n)*100)/100;const m=S.llocs[id].matcha;return m!=null?m:null;}
const nota=(n,xl)=>'<span class="nota'+(xl?' xl':'')+(n==null?'':n>=9.5?' n4':n>=8.5?' n3':n>=7?' n2':' n1')+'">'+fmt(n)+'</span>';
const fotoDe=id=>{for(const v of visDe(id))if(v.fotos&&v.fotos.length)return v.fotos[0];return null;};
const anys=()=>[...new Set([String(new Date().getFullYear()),...S.visites.map(v=>v.data.slice(0,4))])].sort();
const valors=f=>compta(f).map(x=>x[0]);

/* ============ NAVEGACIÓ ============ */
const IC={
  visites:'<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  llocs:'<path d="M7 3v7a2.5 2.5 0 0 0 5 0V3M9.500 12.500V21M17 21v-7M17 14c-2 0-2.500-2-2.500-5S15.500 3 17 3z"/>',
  pendents:'<path d="M6 4h12v16l-6-4.500L6 20z"/>',
  pin:'<path d="M12 21c-4-4.500-6.500-7.800-6.500-11a6.500 6.500 0 0 1 13 0c0 3.200-2.500 6.500-6.500 11z"/><circle cx="12" cy="10" r="2.300"/>',
  receptes:'<path d="M12 6.500C10 5 7 4.500 4 5v13.500c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500V20"/>',
  resum:'<path d="M4 20h16M7 16v-4M12 16V6M17 16V9"/>'};
const ico=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+IC[k]+'</svg>';
let route='visites',any=String(new Date().getFullYear()),FX=null,F=null,avisT='',conf=null;
let LL={q:'',cat:'',ciutat:'',ord:'nota'};
const pila=[];
/* Google Maps: l'enllaç exacte si l'has enganxat; si no, una cerca pel nom i la ciutat */
const mapsURL=l=>l.mapa||'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent((l.nom+' '+(l.ciutat||'')).trim());
const pin=l=>'<a class="pin" target="_blank" rel="noopener" href="'+esc(mapsURL(l))+'" aria-label="Obre '+esc(l.nom)+' a Google Maps">'+ico('pin')+'</a>';
function llegeixMapa(t){ // accepta també el text sencer que comparteix Google Maps
  const m=String(t||'').match(/https?:\/\/\S+/);if(!m)return null;
  try{const u=new URL(m[0]),h=u.hostname;return /^(maps\.app\.goo\.gl|goo\.gl|g\.co|maps\.apple\.com|maps\.apple)$/.test(h)||/^(www\.|maps\.)?google\.[a-z.]{2,6}$/.test(h)?u.href.replace(/^http:/,'https:'):null;}catch(e){return null;}
}
function comprovaMapa(){const t=(F.mapa||'').trim(),u=t?llegeixMapa(t):'';if(u==null){$('ferr').innerHTML='<div class="confirm">L\'enllaç de Google Maps no és vàlid. A Google Maps, toca Comparteix i copia l\'enllaç, o deixa el camp buit.</div>';scrollTo(0,0);return false;}F.mapa=u;return true;}
function go(r){pila.length=0;route=r;conf=null;avisT='';render();scrollTo(0,0);}
function obre(r){pila.push([route,FX,scrollY]);route=r;conf=null;render();scrollTo(0,0);}
function enrere(){const p=pila.pop()||['visites',null,0];route=p[0];FX=p[1];conf=null;if(route==='lloc'&&!S.llocs[FX]||route==='recepta'&&!S.receptes[RX])return enrere();render();scrollTo(0,p[2]);}
function render(){
  const f=route==='form'||route==='flloc'||route==='frec';
  $('tabs').style.display=f?'none':'flex';$('top').style.display=f?'none':'flex';
  const t=(k,l)=>'<button class="'+(route===k||k==='llocs'&&(route==='pendents'||route==='lloc')||k==='visites'&&['grup','gvis','persona'].includes(route)||k==='llocs'&&['gllocs','glloc'].includes(route)||k==='receptes'&&route==='recepta'?'on':'')+'" onclick="go(\''+k+'\')">'+ico(k)+(k==='visites'&&route!=='grup'&&novetats()?'<i class="punt"></i>':'')+l+'</button>';
  $('tabs').innerHTML=t('visites','Visites')+t('llocs','Llocs')+'<button class="mes" onclick="'+(route==='receptes'||route==='recepta'?'novaRecepta()" aria-label="Afegeix una recepta"':route==='pendents'?'nouPendent()" aria-label="Afegeix un pendent"':'novaVisita()" aria-label="Apunta una visita"')+'><span><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span></button>'+t('receptes','Receptes')+t('resum','Resum');
  $('view').innerHTML={visites:vVisites,llocs:vLlocs,pendents:vPendents,resum:vResum,lloc:vLloc,form:vForm,flloc:vFLloc,ajustos:vAjustos,receptes:vReceptes,recepta:vRecepta,frec:vFRec,grup:vGrup,gvis:vGVis,persona:vPersona,gllocs:vGLlocs,glloc:vGLloc,preus:vPreus}[route]();
  if(route==='receptes')filtraR();
  if(route==='llocs'){filtra();const c=document.querySelector('.chips'),o=c.querySelector('.on');if(o)c.scrollLeft=o.offsetLeft-c.clientWidth/2+o.offsetWidth/2;}
  if(route==='gllocs')filtraG();
  pintaFotos();pintaGF();
}
const tria=()=>{const a=anys(),i=a.indexOf(any);return '<div class="any"><button class="btn" aria-label="Any anterior" '+(i<=0?'disabled style="opacity:.3"':'')+' onclick="any=\''+a[i-1]+'\';render()">‹</button><span class="serif">'+any+'</span><button class="btn" aria-label="Any següent" '+(i>=a.length-1?'disabled style="opacity:.3"':'')+' onclick="any=\''+a[i+1]+'\';render()">›</button></div>';};
const tornar=t=>'<div class="tornar"><button class="btn ghost" onclick="enrere()">← '+(t||'Torna')+'</button></div>';

/* ============ VISITES ============ */
function vVisites(){
  let h=capV();
  if(!Object.keys(S.llocs).length&&!Object.keys(S.receptes).length)h+='<div class="card"><h2>Benvinguda</h2><p class="sub">Si tens un fitxer de dades o una còpia, importa\'l. Si no, toca + i apunta la primera visita.</p><label class="btn pri">Importa un fitxer<input class="sr" type="file" accept=".json,application/json,text/plain" onchange="importa(this)"></label><p class="muted" id="impm"></p></div>';
  if(S.visites.length>5&&Date.now()-(S.copia||0)>21*864e5)h+='<div class="confirm row" style="justify-content:space-between"><span style="flex:1">Fa dies que no deses cap còpia de seguretat.</span><button class="btn" onclick="go(\'ajustos\')">Desa-la</button></div>';
  h+=tria();
  const vs=S.visites.filter(v=>v.data.startsWith(any)).sort(perData);
  if(!vs.length)return h+'<div class="card buit0"><p class="sub">Encara no hi ha cap visita el '+any+'.</p><button class="btn pri" onclick="novaVisita()">Apunta\'n una</button></div>';
  for(let m=12;m;m--){const x=vs.filter(v=>+v.data.slice(5,7)===m);if(!x.length)continue;
    const n=x.map(notaVisita).filter(y=>y!=null);
    h+='<div class="mesos"><b>'+MESOS[m-1][0].toUpperCase()+MESOS[m-1].slice(1)+'</b><span class="muted">'+pl(x.length,'visita','visites')+(n.length?' · mitjana '+fmt(Math.round(mitjana(n)*10)/10):'')+'</span></div><div class="card llista">'+x.map(v=>{const l=S.llocs[v.lloc];
      return '<div class="item"><button class="obre" onclick="fitxa(\''+l.id+'\')">'+(v.fotos&&v.fotos[0]?'<img data-f="'+v.fotos[0]+'" alt="">':'')+'<span class="c"><span class="n">'+esc(l.nom)+'</span><br><span class="m">'+junta([v.data.length>7?'dia '+(+v.data.slice(8)):'',l.ciutat,l.tipus,euros(l.preu),v.emp?'per emportar':''])+'</span></span>'+nota(notaVisita(v))+'</button>'+pin(l)+'</div>';}).join('')+'</div>';}
  return h;
}

/* ============ LLOCS ============ */
const cap2llocs=()=>'<div class="seg" role="group" style="margin-bottom:12px">'+[['llocs','Hi he anat'],['pendents','Pendents'],...(gHiHa()?[['gllocs','Del grup']]:[])].map(([k,n])=>'<button class="'+(route===k?'on':'')+'" onclick="go(\''+k+'\')">'+n+'</button>').join('')+'</div>';
function vLlocs(){
  const L=Object.values(S.llocs).filter(l=>!l.pendent);
  if(LL.cat==='buffet'&&!L.some(l=>l.buffet))LL.cat='';
  const cs=[['','Tots'],['matcha','Matcha'],['japo','Japos'],['cafe','Cafeteries'],['rest','Restaurants'],['buffet','Bufets'],['bar','Bars']];
  return cap2llocs()+'<div class="chips" role="group">'+cs.map(([k,n])=>'<button class="'+(LL.cat===k?'on':'')+'" onclick="LL.cat=\''+k+'\';render()">'+n+'</button>').join('')+'</div>'+
    '<div class="filt"><input type="search" placeholder="Cerca" aria-label="Cerca" value="'+esc(LL.q)+'" oninput="LL.q=this.value;filtra()"><select aria-label="Ciutat" onchange="LL.ciutat=this.value;filtra()"><option value="">Ciutat</option>'+valors(L.map(l=>l.ciutat)).map(c=>'<option '+(LL.ciutat===c?'selected':'')+'>'+esc(c)+'</option>').join('')+'</select></div>'+
    '<div class="filt"><select aria-label="Ordre" style="max-width:none;flex:1" onchange="LL.ord=this.value;filtra()">'+[['nota','Millor nota primer'],['recent','Visita més recent primer'],['preu','Més barats primer'],['nom','Per nom']].map(([k,n])=>'<option value="'+k+'" '+(LL.ord===k?'selected':'')+'>'+n+'</option>').join('')+'</select></div><div id="res"></div>';
}
function filtra(){
  const q=norm(LL.q),mt=LL.cat==='matcha',nt=id=>mt?matchaLloc(id):notaLloc(id);
  let r=Object.values(S.llocs).filter(l=>!l.pendent&&(!LL.cat||(mt?matchaLloc(l.id)!=null:LL.cat==='buffet'?l.buffet:l.cat===LL.cat))&&(!LL.ciutat||l.ciutat===LL.ciutat)&&(!q||norm([l.nom,l.ciutat,l.tipus].join(' ')).includes(q)));
  const nn=(a,b)=>(nt(b.id)==null?-1:nt(b.id))-(nt(a.id)==null?-1:nt(a.id))||a.nom.localeCompare(b.nom,'ca');
  const ult=l=>{const v=visDe(l.id)[0];return v?v.data:'';};
  r.sort(LL.ord==='nom'?(a,b)=>a.nom.localeCompare(b.nom,'ca'):LL.ord==='recent'?(a,b)=>ult(b).localeCompare(ult(a))||nn(a,b):LL.ord==='preu'?(a,b)=>(a.preu||9)-(b.preu||9)||nn(a,b):nn);
  $('res').innerHTML='<p class="muted" style="margin:0 2px 8px">'+pl(r.length,'lloc','llocs')+(mt?' · nota del matcha':'')+'</p>'+(r.length?'<div class="card llista">'+r.map((l,i)=>{const f=fotoDe(l.id),n=visDe(l.id).length;
    return '<div class="item"><button class="obre" onclick="fitxa(\''+l.id+'\')">'+(f?'<img data-f="'+f+'" alt="">':LL.ord==='nota'?'<span class="pos">'+(i+1)+'</span>':'')+'<span class="c"><span class="n">'+esc(l.nom)+'</span><br><span class="m">'+junta([l.ciutat,l.tipus||CATS[l.cat],euros(l.preu),n>1?n+' visites':'',!mt&&!n&&l.nota==null&&l.matcha!=null?'nota del matcha':''])+'</span></span>'+nota(nt(l.id))+'</button>'+pin(l)+'</div>';}).join('')+'</div>':'<div class="card buit0"><p class="sub" style="margin:0">Cap lloc amb aquests filtres.</p></div>');
  pintaFotos($('res'));
}

/* ============ FITXA ============ */
const ambMi=v=>{const a=[...(v.tags||[]).filter(perf).map(nomP),...(v.qui?[v.qui]:[])];return a.length?'amb '+a.join(', '):'';};
function fitxa(id){if(route==='lloc')FX=id,render();else{obre('lloc');FX=id;render();}}
function vLloc(){
  if(!FX||!S.llocs[FX])return '';
  const l=S.llocs[FX],vs=visDe(l.id),m=matchaLloc(l.id),n=notaLloc(l.id);
  let h=tornar()+'<div class="card"><div class="cap"><div><h2>'+esc(l.nom)+'</h2><p class="sub" style="margin:0">'+junta([l.ciutat,l.tipus,CATS[l.cat]!==l.tipus?CATS[l.cat]:'',l.buffet?'bufet':'',euros(l.preu)])+'</p></div>'+(l.pendent?'':nota(n,true))+'</div>'+
    (m!=null&&(m!==n||vs.length)?'<p class="sub" style="margin:12px 0 0">Matcha: <b>'+fmt(m)+'</b></p>':'')+(l.txt?'<p class="sub" style="margin:12px 0 0;white-space:pre-line">'+esc(l.txt)+'</p>':'')+
    '<div class="row" style="margin-top:16px"><button class="btn pri" onclick="novaVisita(\''+l.id+'\')">'+(vs.length?'Hi he tornat':'Hi he anat')+'</button><a class="btn" target="_blank" rel="noopener" href="'+esc(mapsURL(l))+'">Google Maps</a><button class="btn" onclick="editaLloc(\''+l.id+'\')">Edita</button></div></div>';
  h+=alGrup(l);
  if(vs.length)h+='<div class="card"><h3>'+pl(vs.length,'visita','visites')+(vs.length>1?' · la nota és la mitjana':'')+'</h3>'+vs.map(v=>{
    const a=Object.keys(ASP).filter(k=>v.asp&&v.asp[k]!=null);
    return '<div class="vis"><div class="cap"><div><b>'+dataTxt(v.data)+'</b><br><span class="muted">'+junta([v.emp?'per emportar':'',ambMi(v),dins()&&v.priv?'només per a mi':''])+'</span></div>'+nota(notaVisita(v))+'</div>'+
      (a.length||v.matcha!=null?'<div class="mini">'+a.map(k=>'<div><span>'+(k==='q'?'Qualitat-preu':ASP[k])+'</span><b>'+fmt(v.asp[k])+'</b></div>').join('')+(v.matcha!=null?'<div><span>Matcha</span><b>'+fmt(v.matcha)+'</b></div>':'')+'</div>':'')+
      ((v.plats||[]).length?'<div>'+v.plats.map(p=>'<span class="tag '+(p.r===1?'si':p.r===0?'no':'')+'">'+esc(p.n)+(p.r===1?' · repetiria':p.r===0?' · no repetiria':'')+'</span>').join('')+'</div>':'')+
      (v.txt?'<p style="margin:10px 0 0;white-space:pre-line">'+esc(v.txt)+'</p>':'')+
      ((v.fotos||[]).length?'<div class="fotos" style="margin-top:12px">'+v.fotos.map(f=>'<button onclick="visor(\''+f+'\')" aria-label="Amplia la foto"><img data-f="'+f+'" alt=""></button>').join('')+'</div>':'')+
      '<button class="btn ghost" style="margin:6px 0 -8px -16px" onclick="editaVisita(\''+v.id+'\')">Edita la visita</button></div>';}).join('')+'</div>';
  return h;
}
async function visor(id){$('capa').innerHTML='<div class="visor" onclick="$(\'capa\').innerHTML=\'\'"><img data-f="'+id+'" alt=""></div>';pintaFotos($('capa'));}

/* ============ FORMULARI DE VISITA ============ */
let fNoves=[];
function novaVisita(id){
  const l=id&&S.llocs[id];
  F={nou:true,id:nid('v'),lloc:id||null,nom:l?l.nom:'',ciutat:l?l.ciutat:'',cat:l?l.cat:'rest',tipus:l?l.tipus:'',preu:l?l.preu:0,buffet:l?!!l.buffet:false,mapa:l?l.mapa||'':'',data:avui(),asp:{},matcha:null,emp:false,qui:'',plats:[{n:'',r:null}],txt:'',fotos:[]};
  try{const d=JSON.parse(localStorage.getItem(KD));if(d&&d.nou&&d.data&&d.fotos&&!id&&(d.nom||d.txt||d.fotos.length)){F=d;F.recup=true;}}catch(e){}
  fNoves=[];obre('form');
}
function editaVisita(id){
  const v=S.visites.find(x=>x.id===id),l=S.llocs[v.lloc];
  F=JSON.parse(JSON.stringify(Object.assign({asp:{},matcha:null,qui:'',txt:'',fotos:[]},v,{nom:l.nom,ciutat:l.ciutat,cat:l.cat,tipus:l.tipus,preu:l.preu,buffet:!!l.buffet,mapa:l.mapa||''})));
  F.plats=[...(F.plats||[]),{n:'',r:null}];fNoves=[];obre('form');
}
function esborrany(){if(F&&F.nou&&(route==='form'||route==='frec'))try{localStorage.setItem(route==='form'?KD:KR,JSON.stringify(F));}catch(e){}}
function set(k,v,r){F[k]=v;esborrany();if(r){const y=scrollY;render();scrollTo(0,y);}}
const dl=(id,a)=>'<datalist id="'+id+'">'+a.map(x=>'<option value="'+esc(x)+'">').join('')+'</datalist>';
const seg=(k,o)=>'<div class="seg" role="group">'+o.map(([v,n])=>'<button type="button" class="'+(F[k]===v?'on':'')+'" aria-pressed="'+(F[k]===v)+'" onclick="set(\''+k+'\','+(typeof v==='number'?'F.'+k+'==='+v+'?0:'+v:'\''+v+'\'')+',1)">'+n+'</button>').join('')+'</div>';
const camp=(k,n,x,t)=>'<label class="camp"><span>'+n+'</span><input type="text" value="'+esc(F[k])+'" autocomplete="off" oninput="set(\''+k+'\',this.value)" '+(x||'')+'></label>';
function campsLloc(){
  const L=Object.values(S.llocs);
  return '<div class="dos">'+camp('ciutat','Ciutat','list="dl-c"')+camp('tipus','Tipus de menjar','list="dl-t"')+'</div>'+dl('dl-c',valors(L.map(l=>l.ciutat)))+dl('dl-t',valors(L.map(l=>l.tipus)))+
    '<span class="lab">Què és</span>'+seg('cat',Object.entries(CATS))+(F.cat==='japo'?'<label class="sw">És un bufet<input type="checkbox" '+(F.buffet?'checked':'')+' onchange="set(\'buffet\',this.checked)"></label>':'')+
    '<span class="lab">Preu</span>'+seg('preu',[1,2,3,4].map(n=>[n,euros(n)]));
}
const blocFotos=()=>'<div class="card"><h3>Fotos</h3><div class="fotos">'+F.fotos.map((f,i)=>'<div><img data-f="'+f+'" alt=""><button class="x" aria-label="Treu la foto" onclick="F.fotos.splice('+i+',1);set(\'x\',0,1)">✕</button></div>').join('')+'<label>+ Afegeix<input class="sr" type="file" accept="image/*" multiple onchange="afegeixFotos(this)"></label></div><p class="muted" id="fmsg" style="margin:8px 0 0"></p></div>';
const vAsp=k=>k==='matcha'?F.matcha:F.asp[k];
function filaAsp(k,n){const v=vAsp(k);
  return '<div class="asp"><div class="l"><label for="r-'+k+'">'+n+'</label><span class="v" id="v-'+k+'">'+valAsp(k)+'</span></div><input id="r-'+k+'" type="range" min="0" max="10" step="0.25" value="'+(v==null?7:v)+'" class="'+(v==null?'buit':'')+'" oninput="posaAsp(\''+k+'\',+this.value)" onchange="posaAsp(\''+k+'\',+this.value)" onclick="posaAsp(\''+k+'\',+this.value)"></div>';}
const valAsp=k=>{const v=vAsp(k);return v==null?'<span class="muted">sense nota</span>':fmt(v)+'<button type="button" onclick="posaAsp(\''+k+'\',null)" aria-label="Treu la nota">Treu</button>';};
function posaAsp(k,v){if(k==='matcha')F.matcha=v;else if(v==null)delete F.asp[k];else F.asp[k]=v;$('r-'+k).classList.toggle('buit',v==null);$('v-'+k).innerHTML=valAsp(k);$('tot').innerHTML=nota(notaForm(),true);esborrany();}
const notaForm=()=>notaVisita({asp:F.asp,nota:F.nota,matcha:F.matcha});
function vForm(){
  const mes=F.data.length===7,noms=Object.values(S.llocs).map(l=>l.nom);
  return '<div class="any" style="margin-top:4px"><button class="btn ghost" style="padding:0 6px" onclick="cancela()">Cancel·la</button><b>'+(F.nou?'Nova visita':'Edita la visita')+'</b><button class="btn pri" style="padding:0 16px" onclick="desaVisita()">Desa</button></div>'+
    '<div id="ferr">'+(F.recup?'<div class="confirm row"><span style="flex:1">He recuperat la visita que tenies a mitges.</span><button class="btn" onclick="descarta()">Descarta-la</button></div>':'')+'</div>'+
    '<div class="card">'+campEnllac()+'<label class="camp"><span>Lloc</span><input type="text" id="f-nom" value="'+esc(F.nom)+'" list="dl-n" autocomplete="off" placeholder="Nom del restaurant" oninput="set(\'nom\',this.value);lligaLloc()" '+(F.lloc&&!F.nou?'readonly':'')+'></label>'+dl('dl-n',noms)+'<div id="f-lloc">'+campsLloc()+'</div>'+
    '<div class="dos" style="align-items:end"><label class="camp"><span>'+(mes?'Mes':'Data')+'</span><input type="'+(mes?'month':'date')+'" value="'+F.data+'" onchange="if(this.value)set(\'data\',this.value)"></label><label class="sw" style="margin-bottom:14px;min-height:46px">Per emportar<input type="checkbox" '+(F.emp?'checked':'')+' onchange="set(\'emp\',this.checked,1)"></label></div></div>'+
    '<div class="card"><h3>Notes</h3>'+Object.keys(ASP).filter(k=>!(F.emp&&k==='l'&&F.asp.l==null)).map(k=>filaAsp(k,ASP[k])).join('')+filaAsp('matcha','Matcha <span class="muted">(a part, si en prens)</span>')+
    '<div class="total"><span><b>Nota final</b><br><span class="muted">Menjar '+PES.m+'% · qualitat-preu '+PES.q+'% · ambient '+PES.l+'% · servei '+PES.s+'%</span></span><span id="tot">'+nota(notaForm(),true)+'</span></div></div>'+
    '<div class="card"><h3>Què has demanat</h3>'+F.plats.map((p,i)=>'<div class="plat"><input type="text" aria-label="Plat" placeholder="Plat o beguda" value="'+esc(p.n)+'" oninput="F.plats['+i+'].n=this.value;esborrany()"><button type="button" class="'+(p.r===1?'si':p.r===0?'no':'')+'" onclick="repet('+i+')">'+(p.r===1?'Repetiria':p.r===0?'No repetiria':'Repetiries?')+'</button></div>').join('')+'<button class="btn ghost" style="margin-left:-16px" onclick="F.plats.push({n:\'\',r:null});set(\'x\',0,1)">+ Un altre</button></div>'+
    '<div class="card">'+camp('qui','Amb qui','list="dl-q"')+dl('dl-q',valors(S.visites.map(v=>v.qui)))+'<label class="camp" style="margin:0"><span>Comentari</span><textarea rows="3" oninput="set(\'txt\',this.value)">'+esc(F.txt)+'</textarea></label></div>'+
    campsGrup()+blocFotos()+
    '<button class="btn pri big" onclick="desaVisita()">Desa la visita</button>'+
    (F.nou?'':'<div style="margin-top:12px;text-align:center">'+(conf==='v'?'<div class="confirm">Esborrar aquesta visita i les seves fotos?<div class="row" style="justify-content:center;margin-top:10px"><button class="btn danger" onclick="esborraVisita()">Sí, esborra-la</button><button class="btn" onclick="conf=null;set(\'x\',0,1)">No</button></div></div>':'<button class="btn ghost" onclick="conf=\'v\';set(\'x\',0,1)">Esborra la visita</button>')+'</div>');
}
function lligaLloc(){ // si el nom ja existeix, n'agafa les dades
  const n=norm(F.nom),l=n&&Object.values(S.llocs).find(x=>norm(x.nom)===n);
  if(l&&F.lloc!==l.id){F.lloc=l.id;['ciutat','cat','tipus','preu'].forEach(k=>F[k]=l[k]||(k==='preu'?0:k==='cat'?'rest':''));F.buffet=!!l.buffet;if(l.mapa&&!F.mapa){F.mapa=l.mapa;estatAU().u=l.mapa;$('f-mapa').value=l.mapa;}$('f-lloc').innerHTML=campsLloc();esborrany();}
  else if(!l)F.lloc=null;
}
function repet(i){const p=F.plats[i];p.r=p.r==null?1:p.r===1?0:null;set('x',0,1);}
async function afegeixFotos(inp){
  const fs=[...inp.files],m=$('fmsg');m.textContent='Preparant '+pl(fs.length,'foto','fotos')+'…';const G=F;let mal=0;
  for(const f of fs){try{const b=await redueix(f),id=nid('f');await fotoPosa(id,b);fNoves.push(id);G.fotos.push(id);}catch(e){mal++;}}
  if(F!==G||route!=='form'&&route!=='frec')return;set('x',0,1);if(mal)$('fmsg').textContent=pl(mal,'foto no s\'ha pogut','fotos no s\'han pogut')+' afegir.';
}
function descarta(){localStorage.removeItem(KD);F.fotos.forEach(fotoTreu);enrere();}
function cancela(){fNoves.forEach(fotoTreu);if(F.nou){localStorage.removeItem(KD);F.fotos.forEach(fotoTreu);}F=null;enrere();}
function desaVisita(){
  const nom=F.nom.trim();if(!nom){$('ferr').innerHTML='<div class="confirm">Falta el nom del lloc.</div>';scrollTo(0,0);$('f-nom').focus();return;}
  if(!comprovaMapa())return;
  let l=F.lloc&&S.llocs[F.lloc];if(!l){l={id:nid('l'),nom};S.llocs[l.id]=l;}
  Object.assign(l,{ciutat:F.ciutat.trim(),cat:F.cat,tipus:F.tipus.trim(),preu:F.preu||0,buffet:F.cat==='japo'&&F.buffet,mapa:F.mapa,pendent:false});
  const i=S.visites.findIndex(v=>v.id===F.id),ant=i>=0?S.visites[i]:{o:Date.now()};
  const v=Object.assign({},ant,{id:F.id,lloc:l.id,data:F.data,asp:F.asp,matcha:F.matcha,emp:F.emp,qui:F.qui.trim(),plats:F.plats.filter(p=>p.n.trim()).map(p=>({n:p.n.trim(),r:p.r})),txt:F.txt.trim(),fotos:F.fotos,tags:F.priv?[]:F.tags||[],priv:!!F.priv,de:F.de});
  if(i>=0){(ant.fotos||[]).filter(f=>!v.fotos.includes(f)).forEach(fotoTreu);S.visites[i]=v;}else S.visites.push(v);
  fNoves.filter(f=>!v.fotos.includes(f)).forEach(fotoTreu);
  if(!save())return;
  localStorage.removeItem(KD);any=v.data.slice(0,4);const nou=F.nou;F=null;
  if(nou){pila.length=0;pila.push(['visites',null,0]);route='lloc';FX=l.id;render();scrollTo(0,0);}else enrere();
}
function esborraVisita(){const v=S.visites.find(x=>x.id===F.id);(v.fotos||[]).forEach(fotoTreu);S.visites=S.visites.filter(x=>x!==v);const l=S.llocs[v.lloc];if(!visDe(l.id).length&&l.nota==null&&l.matcha==null)delete S.llocs[l.id];save();F=null;enrere();}

/* ============ LLOC: EDITA I PENDENTS ============ */
function editaLloc(id){const l=S.llocs[id];F=Object.assign({txt:'',preu:0,mapa:''},JSON.parse(JSON.stringify(l)));obre('flloc');}
function nouPendent(){F={nou:true,pendent:true,nom:'',ciutat:'',cat:'rest',tipus:'',preu:0,buffet:false,mapa:'',txt:''};obre('flloc');}
function vFLloc(){
  const te=!F.nou&&visDe(F.id).length;
  return '<div class="any" style="margin-top:4px"><button class="btn ghost" style="padding:0 6px" onclick="F=null;enrere()">Cancel·la</button><b>'+(F.nou?'Nou pendent':'Edita el lloc')+'</b><button class="btn pri" style="padding:0 16px" onclick="desaLloc()">Desa</button></div><div id="ferr"></div>'+
    '<div class="card">'+campEnllac()+camp('nom','Lloc')+campsLloc()+'<label class="camp" style="margin:0"><span>'+(F.pendent?'Per què hi vols anar':'Notes del lloc')+'</span><textarea rows="3" oninput="set(\'txt\',this.value)">'+esc(F.txt)+'</textarea></label></div>'+
    (!F.nou&&!te&&!F.pendent?'<div class="card"><h3>Notes sense visita apuntada</h3>'+['nota','matcha'].map(k=>'<label class="camp"><span>'+(k==='nota'?'Nota general':'Nota del matcha')+'</span><input type="text" inputmode="decimal" value="'+(F[k]==null?'':fmt(F[k]))+'" onchange="const n=parseFloat(this.value.replace(\',\',\'.\'));F.'+k+'=isNaN(n)?null:Math.max(0,Math.min(10,n))"></label>').join('')+'</div>':'')+
    (F.nou?'':conf==='l'?'<div class="confirm">Esborrar '+esc(F.nom)+(te?' i '+pl(te,'visita','visites'):'')+'?<div class="row" style="margin-top:10px"><button class="btn danger" onclick="esborraLloc()">Sí, esborra-ho</button><button class="btn" onclick="conf=null;set(\'x\',0,1)">No</button></div></div>':'<div style="text-align:center"><button class="btn ghost" onclick="conf=\'l\';set(\'x\',0,1)">Esborra el lloc</button></div>');
}
function desaLloc(){
  F.nom=F.nom.trim();if(!F.nom){$('ferr').innerHTML='<div class="confirm">Falta el nom del lloc.</div>';return;}
  const rep=Object.values(S.llocs).find(l=>l.id!==F.id&&norm(l.nom)===norm(F.nom));
  if(rep){$('ferr').innerHTML='<div class="confirm">Ja tens un lloc que es diu així. Si és un altre local, afegeix-hi el carrer o el barri.</div>';scrollTo(0,0);return;}
  if(!comprovaMapa())return;
  const nou=F.nou;if(nou)F.id=nid('l');delete F.nou;delete F.x;F.ciutat=F.ciutat.trim();F.tipus=F.tipus.trim();S.llocs[F.id]=F;save();F=null;enrere();
}
function esborraLloc(){visDe(F.id).forEach(v=>(v.fotos||[]).forEach(fotoTreu));S.visites=S.visites.filter(v=>v.lloc!==F.id);delete S.llocs[F.id];save();F=null;enrere();}
function vPendents(){
  const p=Object.values(S.llocs).filter(l=>l.pendent).sort((a,b)=>a.nom.localeCompare(b.nom,'ca'));
  return cap2llocs()+(p.length?'<div style="text-align:right;margin-bottom:10px"><button class="btn pri" onclick="nouPendent()">Afegeix</button></div>':'')+
    (p.length?'<div class="card llista">'+p.map(l=>'<div class="item"><button class="c" style="border:0;background:none;padding:0;text-align:left" onclick="fitxa(\''+l.id+'\')"><span class="n">'+esc(l.nom)+'</span><br><span class="m">'+junta([l.ciutat,l.tipus||CATS[l.cat],euros(l.preu)])+(l.txt?'<br>'+esc(l.txt):'')+'</span></button><button class="btn" onclick="novaVisita(\''+l.id+'\')">Hi he anat</button>'+pin(l)+'</div>').join('')+'</div>':
    '<div class="card buit0"><p class="sub" style="margin:0">Apunta aquí els llocs que et recomanen. Quan hi vagis, passen a la llista amb la nota.</p><button class="btn pri" style="margin-top:14px" onclick="nouPendent()">Afegeix-ne un</button></div>');
}

/* ============ RESUM ============ */
function dadesAny(y){
  const vs=S.visites.filter(v=>v.data.startsWith(y)).sort(perData),L=v=>S.llocs[v.lloc];
  const ids=[...new Set(vs.map(v=>v.lloc))],ns=vs.map(notaVisita).filter(n=>n!=null);
  const nl=id=>{const n=vs.filter(v=>v.lloc===id).map(notaVisita).filter(x=>x!=null);return n.length?Math.round(mitjana(n)*100)/100:null;};
  const top=ids.map(id=>({l:S.llocs[id],n:nl(id),f:(vs.find(v=>v.lloc===id&&v.fotos&&v.fotos.length)||{fotos:[]}).fotos[0]})).filter(x=>x.n!=null).sort((a,b)=>b.n-a.n);
  const mt=Object.values(S.llocs).map(l=>{const n=vs.filter(v=>v.lloc===l.id).map(v=>v.matcha).filter(x=>x!=null);return {l,n:n.length?Math.round(mitjana(n)*100)/100:l.any===+y?l.matcha:null};}).filter(x=>x.n!=null).sort((a,b)=>b.n-a.n);
  return {y,vs,ids,mitj:mitjana(ns),ns,top,mt,mes:MESOS.map((_,i)=>vs.filter(v=>+v.data.slice(5,7)===i+1).length),tipus:compta(vs.map(v=>L(v).tipus)),ciutats:compta(vs.map(v=>L(v).ciutat)),qui:compta(vs.flatMap(v=>(v.qui||'').split(/,| i /).map(s=>s.trim()))),fotos:vs.flatMap(v=>v.fotos||[]),emp:vs.filter(v=>v.emp).length,cuina:Object.values(S.receptes).map(r=>({r,n:r.cops.filter(c=>c.data.startsWith(y)).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n)};
}
const barres=(a,n)=>{const m=a[0]?a[0][1]:1;return '<div class="bars">'+a.slice(0,n).map(([k,v])=>'<span>'+esc(k)+'</span><i style="width:'+v*100/m+'%"></i><b>'+v+'</b>').join('')+'</div>';};
const columnes=(a,q)=>{const m=Math.max(1,...a);return '<div class="cols" role="img" aria-label="'+a.map((n,i)=>MESOS[i]+': '+n).join(', ')+'">'+a.map((n,i)=>'<div class="'+(q&&n<m?'q':'')+'">'+(n||'')+'<i style="height:'+n*70/m+'%"></i><span>'+MESOS[i][0]+'</span></div>').join('')+'</div>';};
function vResum(){
  const D=dadesAny(any);let h=tria();
  if(!D.vs.length)return h+'<div class="card buit0"><p class="sub" style="margin:0">Quan apuntis visites el '+any+', aquí en veuràs el resum.</p></div>';
  const ti=(n,l)=>'<div class="tile"><div class="n">'+n+'</div><div class="l">'+l+'</div></div>';
  h+='<button class="wbtn" onclick="obreWrapped(\''+any+'\')"><span class="serif">Wrapped '+any+'</span>'+(any===String(new Date().getFullYear())?'Com va l\'any fins ara':'El teu any a taula')+' →</button>'+
    '<div class="grid">'+ti(D.vs.length,D.vs.length===1?'visita':'visites')+ti(fmt(D.mitj==null?null:Math.round(D.mitj*10)/10),'nota mitjana')+ti(D.ids.length,'llocs diferents')+ti(D.ciutats.length,D.ciutats.length===1?'ciutat':'ciutats')+'</div>'+
    '<div class="card"><h3>Visites per mes</h3>'+columnes(D.mes)+'</div>'+
    (D.cuina.length?'<div class="card"><h3>A casa: '+pl(D.cuina.reduce((a,x)=>a+x.n,0),'recepta cuinada','receptes cuinades')+'</h3>'+barres(D.cuina.map(x=>[x.r.nom,x.n]),5)+'</div>':'')+(D.tipus.length?'<div class="card"><h3>Què menges més</h3>'+barres(D.tipus,6)+'</div>':'')+(D.ciutats.length?'<div class="card"><h3>On</h3>'+barres(D.ciutats,6)+'</div>':'')+
    '<div class="card"><h3>Top 10</h3>'+D.top.slice(0,10).map((x,i)=>'<button class="item" onclick="fitxa(\''+x.l.id+'\')"><span class="pos">'+(i+1)+'</span><span class="c"><span class="n">'+esc(x.l.nom)+'</span><br><span class="m">'+junta([x.l.ciutat,x.l.tipus])+'</span></span>'+nota(x.n)+'</button>').join('')+'</div>';
  return h;
}

/* ============ AJUSTOS I CÒPIES ============ */
function vAjustos(){
  const nf=[...S.visites,...Object.values(S.receptes)].reduce((a,v)=>a+(v.fotos||[]).length,0);
  return '<div class="tornar"><button class="btn ghost" onclick="go(\'visites\')">← Inici</button></div>'+cardGrup()+cardClau()+'<div class="card"><h2>Còpia de seguretat</h2><p class="sub">'+(dins()?'Les receptes, els pendents i el que marques «Només per a mi» es desen només en aquest dispositiu.':'Tot es desa només en aquest dispositiu.')+' Desa\'n una còpia de tant en tant a Fitxers o a iCloud Drive.'+(S.copia?' Última: '+new Date(S.copia).toLocaleDateString('ca-ES')+'.':'')+'</p>'+
    '<div class="row"><button class="btn pri" onclick="copia(this,true)">Desa una còpia'+(nf?' amb fotos':'')+'</button>'+(nf?'<button class="btn" onclick="copia(this,false)">Sense fotos</button>':'')+'</div></div>'+
    '<div class="card"><h2>Importa</h2><p class="sub">Substitueix el que hi ha ara pel contingut del fitxer.</p>'+(conf==='i'?'<div class="confirm">Tens '+pl(S.visites.length,'visita','visites')+' i '+pl(Object.keys(S.receptes).length,'recepta','receptes')+' a l\'app. Si importes, es perdran si no són a la còpia.</div>':'')+
    ((S.visites.length||Object.keys(S.receptes).length)&&conf!=='i'?'<button class="btn" onclick="conf=\'i\';render()">Importa una còpia</button>':'<label class="btn">Tria el fitxer<input class="sr" type="file" accept=".json,application/json,text/plain" onchange="importa(this)"></label>')+'<p class="muted" id="impm"></p></div>'+
    '<div class="card"><h2>Com es calcula la nota</h2><p class="sub" style="margin:0">Menjar '+PES.m+'%, qualitat-preu '+PES.q+'%, local i ambient '+PES.l+'% i servei '+PES.s+'%. Si deixes un aspecte buit, el seu pes es reparteix entre els altres. El matcha té nota a part.</p></div>';
}
const aText=b=>new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=ko;r.readAsDataURL(b);});
async function copia(btn,ambFotos){
  const t=btn.textContent;btn.textContent='Preparant…';btn.disabled=true;
  try{
    const o=Object.assign({},S,{fotos:undefined,copia:Date.now()});let parts=[JSON.stringify(o)];
    if(ambFotos){parts=[JSON.stringify(o).slice(0,-1)+',"fotos":{'];let c='';for(const v of [...S.visites,...Object.values(S.receptes)])for(const f of v.fotos||[]){const b=await fotoLlegeix(f);if(b){parts.push(c+JSON.stringify(f)+':"',await aText(b),'"');c=',';}}parts.push('}}');}
    const nom='a-taula-copia-'+avui()+'.json',bl=new Blob(parts,{type:'application/json'}),fi=()=>{S.copia=Date.now();save();btn.textContent='Desada ✓';};
    // L'iPhone només deixa compartir just després d'un toc: si preparar-la ha trigat massa, demana'n un altre
    const comparteix=async()=>{const f=new File([bl],nom,{type:'application/json'});
      if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});fi();}catch(e){if(e.name==='NotAllowedError'){btn.textContent='Còpia a punt: toca per desar-la';btn.onclick=comparteix;}else btn.textContent=t;}btn.disabled=false;return;}
      baixa(bl,nom);fi();btn.disabled=false;};
    await comparteix();
  }catch(e){btn.textContent='No s\'ha pogut desar';btn.disabled=false;}
}
function baixa(b,nom){const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=nom;document.body.appendChild(a);a.click();a.remove();}
async function importa(inp){
  const f=inp.files[0],m=$('impm');if(!f)return;m.textContent='Important…';
  try{
    const o=JSON.parse(await f.text());if(!o||o.app!=='a-taula'||!o.llocs||!Array.isArray(o.visites)||o.visites.some(v=>!o.llocs[v.lloc]||!/^\d{4}-\d\d/.test(v.data)))throw 0;
    const ids=/^[A-Za-z0-9_-]+$/;if(Object.keys(o.llocs).some(k=>!ids.test(k)||o.llocs[k].id!==k)||o.visites.some(v=>!ids.test(v.id)||(v.fotos||[]).some(x=>!ids.test(x))))throw 0;
    migra(o);if(Object.keys(o.receptes).some(k=>{const r=o.receptes[k];return !ids.test(k)||r.id!==k||!Array.isArray(r.cops)||!Array.isArray(r.fotos)||r.fotos.some(x=>!ids.test(x))||r.enllac&&!/^https?:\/\//.test(r.enllac);})||Object.values(o.llocs).some(l=>l.mapa&&!llegeixMapa(l.mapa)))throw 0;
    for(const k in o.fotos||{})await fotoPosa(k,await (await fetch(o.fotos[k])).blob());
    delete o.fotos;o.copia=o.copia||Date.now();S=o;save();const a=S.visites.map(v=>v.data.slice(0,4)).sort();any=a[a.length-1]||any;go('visites');
  }catch(e){m.textContent='Aquest fitxer no és una còpia vàlida d\'A taula.';}
}

/* ============ INICI ============ */
if(!S.visites.some(v=>v.data.startsWith(any))&&S.visites.length&&new Date().getMonth()===0)any=S.visites.map(v=>v.data.slice(0,4)).sort().pop();
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();}catch(e){}
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
