"use strict";
/* El grup d'amigues: comptes, visites compartides, etiquetes, m'agrada i comentaris.
   El que és teu continua vivint al mòbil; al grup n'hi puja una còpia, tret del que marques «Només per a mi». */
const KG2='a-taula-grup',FORA='https://paulagaya.github.io/a-taula/';
const gBuit=()=>({url:'',clau:'',ses:null,pujat:{},fot:{},vist:0,c:{p:[],v:[],a:[],m:[],g:null}});
let G=gBuit();try{const o=JSON.parse(localStorage.getItem(KG2));if(o)G=Object.assign(gBuit(),o);}catch(e){}
function gSave(){try{localStorage.setItem(KG2,JSON.stringify(G));}catch(e){try{localStorage.setItem(KG2,JSON.stringify(Object.assign({},G,{c:Object.assign({},G.c,{v:G.c.v.slice(0,150),m:[],a:[]})})));}catch(x){}}}
const gBase=()=>(GRUP.url||G.url||'').replace(/\/+$/,''),gClau=()=>GRUP.url?GRUP.clau:G.clau,gHiHa=()=>!!(gBase()&&gClau()),dins=()=>!!(gHiHa()&&G.ses&&G.jo);
let GE={msg:'',estat:'',form:{mode:'nou',codi:'',nom:'',mail:'',pw:'',tot:true},q:'',nous:false};
const escJ=s=>esc(JSON.stringify(s));

/* ============ CONNEXIÓ ============ */
class GErr extends Error{constructor(m,st){super(m);this.st=st;}}
async function gFetch(cami,o){
  o=o||{};const h=Object.assign({apikey:gClau()},o.h);
  if(!o.anon){const t=await gToken();h.Authorization='Bearer '+t;}
  if(o.j!==undefined){h['Content-Type']='application/json';}
  let r;try{r=await fetch(gBase()+cami,{method:o.m||(o.j!==undefined||o.b?'POST':'GET'),headers:h,body:o.j!==undefined?JSON.stringify(o.j):o.b,signal:AbortSignal.timeout(o.ms||20000)});}catch(e){throw new GErr('xarxa',0);}
  if(o.cru&&r.ok)return r;
  const t=await r.text();let j=null;try{j=t?JSON.parse(t):null;}catch(e){}
  if(!r.ok)throw new GErr((j&&(j.error_code||j.message||j.msg||j.error_description||j.error))||String(r.status),r.status);
  return j;
}
function posaSes(j){G.ses={at:j.access_token,rt:j.refresh_token,fi:Date.now()+(j.expires_in||3600)*1000,uid:j.user&&j.user.id||G.ses&&G.ses.uid};gSave();}
let tokP=null;
async function gToken(){
  if(!G.ses)throw new GErr('sense_sessio',401);if(G.ses.fi-Date.now()>60000)return G.ses.at;
  if(!tokP)tokP=(async()=>{try{posaSes(await gFetch('/auth/v1/token?grant_type=refresh_token',{anon:1,j:{refresh_token:G.ses.rt}}));}catch(e){if(e.st>=400&&e.st<500){G.ses=null;gSave();}throw e;}finally{tokP=null;}})();
  await tokP;return G.ses.at;
}
const TXE={xarxa:'No hi ha connexió amb el grup. Torna-ho a provar.',invalid_credentials:'El correu o la contrasenya no són correctes.',user_already_exists:'Aquest correu ja té compte: toca «Ja tinc compte».',email_exists:'Aquest correu ja té compte: toca «Ja tinc compte».',weak_password:'La contrasenya ha de tenir almenys 6 caràcters.',codi_incorrecte:'Aquest codi no és el del grup. Demana\'l a qui t\'hi ha convidat.',email_address_invalid:'Aquest correu no és vàlid.',validation_failed:'Revisa el correu i la contrasenya.',signup_disabled:'Al Supabase, els registres nous estan desactivats.',over_request_rate_limit:'Massa intents seguits. Espera uns minuts.'};
const txErr=e=>TXE[e.message]||(/perfils_nom|duplicate/.test(e.message)?'Ja hi ha algú amb aquest nom al grup. Posa-hi una inicial.':/PGRST202|Could not find the function|does not exist|schema cache/i.test(e.message)?'La base de dades encara no està preparada: falta executar el fitxer supabase.sql.':'No ha funcionat ('+e.message+').');

/* ============ ENTRAR I SORTIR ============ */
function vEntra(){
  const f=GE.form,nou=f.mode==='nou',c=(k,n,t,x)=>'<label class="camp"><span>'+n+'</span><input type="'+t+'" value="'+esc(f[k])+'" oninput="GE.form.'+k+'=this.value" '+(x||'')+'></label>',n=S.visites.length+Object.values(S.llocs).filter(solt).length;
  return '<div class="card"><h2>'+(nou?'Entra al grup':'Hola de nou')+'</h2><p class="sub">'+(nou?'Veuràs on van les teves amigues i elles veuran on vas tu.':'Amb el correu i la contrasenya que vas triar.')+'</p><form onsubmit="event.preventDefault();entraGrup()">'+
    (nou?(G.primera?'':c('codi','Codi d\'invitació','text','autocomplete="off" autocapitalize="characters" spellcheck="false"'))+c('nom','El teu nom al grup','text','maxlength="30" autocomplete="given-name"'):'')+c('mail','Correu','email','autocomplete="email"')+c('pw','Contrasenya','password','minlength="6" autocomplete="'+(nou?'new':'current')+'-password"')+
    (nou&&n?'<label class="sw">Comparteix també el que ja tinc apuntat ('+n+')<input type="checkbox" '+(f.tot?'checked':'')+' onchange="GE.form.tot=this.checked"></label><p class="muted" style="margin:-4px 0 12px">Notes, plats, fotos, comentaris i amb qui hi vas anar. Si ho desactives, només es compartirà el que apuntis a partir d\'ara.</p>':'')+
    '<div class="row"><button class="btn pri" id="gb">'+(nou?'Entra al grup':'Entra')+'</button><button type="button" class="btn ghost" onclick="GE.form.mode=\''+(nou?'ja':'nou')+'\';GE.msg=\'\';render()">'+(nou?'Ja tinc compte':'Soc nova')+'</button></div><p class="muted" role="status" id="gm" style="margin:10px 0 0">'+esc(GE.msg)+'</p></form>'+(nou?'<p class="muted" style="margin:10px 0 0">El correu només serveix per entrar: les altres no el veuen. Guarda\'t la contrasenya, perquè l\'app no la pot recuperar.</p>':'')+'</div>';
}
async function entraGrup(){
  const f=GE.form,nou=f.mode==='nou',b=$('gb'),di=t=>{GE.msg=t;if($('gm'))$('gm').textContent=t;if($('gb'))$('gb').disabled=false;};
  if(nou&&!f.nom.trim())return di('Falta el teu nom.');if(!/.+@.+\..+/.test(f.mail.trim()))return di('Falta un correu vàlid.');if(f.pw.length<6)return di(TXE.weak_password);
  b.disabled=true;$('gm').textContent='Entrant…';
  try{
    const cr={email:f.mail.trim(),password:f.pw};
    if(!nou||GE.sm!==cr.email)G.ses=null;
    if(!G.ses){let j;
      if(nou)try{j=await gFetch('/auth/v1/signup',{anon:1,j:cr});}catch(e){if(!/already|exists/.test(e.message))throw e;try{j=await gFetch('/auth/v1/token?grant_type=password',{anon:1,j:cr});}catch(x){throw e;}}
      else j=await gFetch('/auth/v1/token?grant_type=password',{anon:1,j:cr});
      if(!j.access_token)return di('El compte s\'ha creat, però Supabase demana confirmar el correu. Cal desactivar «Confirm email» a Authentication.');
      posaSes(j);GE.sm=cr.email;}
    if(nou)await gFetch('/rest/v1/rpc/entra',{j:{p_codi:f.codi,p_nom:f.nom.trim()}});
    const p=await gFetch('/rest/v1/perfils?select=*&id=eq.'+G.ses.uid);
    if(!p.length){f.mode='nou';GE.msg='Aquest compte encara no és del grup: posa el codi i el teu nom.';return render();}
    G.jo=p[0];delete G.primera;if(nou&&!f.tot){S.visites.forEach(v=>v.priv=true);Object.values(S.llocs).filter(solt).forEach(l=>l.priv=true);save();}
    f.pw='';GE.msg='';gSave();await actualitza();go(G.jo.admin&&!GRUP.url?'ajustos':'grup');sincronitza();
  }catch(e){di(txErr(e));if(e.message==='codi_incorrecte')G.ses&&gSave();}
}
function surtGrup(){const u={url:G.url,clau:G.clau};G=Object.assign(gBuit(),u);gSave();conf=null;Object.keys(GU).forEach(k=>delete GU[k]);try{caches.delete('a-taula-fotos');}catch(e){}render();}
async function deixaGrup(b){
  b.disabled=true;b.textContent='Esborrant…';
  try{const f=Object.keys(G.fot);for(let i=0;i<f.length;i+=100)await gFetch('/storage/v1/object/fotos',{m:'DELETE',j:{prefixes:f.slice(i,i+100).map(x=>G.ses.uid+'/'+x+'.jpg')}});
    await gFetch('/rest/v1/perfils?id=eq.'+G.ses.uid,{m:'DELETE'});surtGrup();}catch(e){GE.msg=txErr(e);render();}
}

/* ============ PUJAR EL QUE ÉS MEU ============
   Compara el que hauria d'haver-hi al grup amb el que ja hi ha pujat, i només envia les diferències. */
const solt=l=>!l.pendent&&(l.nota!=null||l.matcha!=null)&&!S.visites.some(v=>v.lloc===l.id);
const resum=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h.toString(36)+s.length;};
function meu(){
  const o={},dl=l=>({ciutat:l.ciutat||'',cat:l.cat||'rest',tipus:l.tipus||'',preu:l.preu||0,mapa:l.mapa||'',buffet:!!l.buffet});
  S.visites.forEach(v=>{if(v.priv)return;const l=S.llocs[v.lloc];o[v.id]={id:v.id,lloc:l.nom,data:v.data,nota:notaVisita(v),d:Object.assign(dl(l),{asp:v.asp||{},matcha:v.matcha==null?null:v.matcha,emp:!!v.emp,qui:v.qui||'',plats:v.plats||[],txt:v.txt||'',fotos:v.fotos||[]}),tags:(v.tags||[]).filter(t=>G.c.p.some(p=>p.id===t))};});
  Object.values(S.llocs).filter(l=>solt(l)&&!l.priv).forEach(l=>{o['s_'+l.id]={id:'s_'+l.id,lloc:l.nom,data:null,nota:l.nota!=null?l.nota:null,d:Object.assign(dl(l),{matcha:l.matcha==null?null:l.matcha,txt:l.txt||'',fotos:[]}),tags:[]};});
  return o;
}
async function petita(b){const u=URL.createObjectURL(b),im=new Image();try{await new Promise((ok,ko)=>{im.onload=ok;im.onerror=ko;im.src=u;});const k=Math.min(1,1000/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(r,'image/jpeg',.72));}finally{URL.revokeObjectURL(u);}}
let sinP=null,sinT=0,denou=false;
function grupCanvi(){if(!dins())return;clearTimeout(sinT);sinT=setTimeout(sincronitza,600);}
function sincronitza(){if(!dins())return Promise.resolve();if(sinP){denou=true;return sinP;}sinP=puja().catch(e=>{estatG(e.message==='xarxa'?'Pendent de pujar: sense connexió.':'No s\'ha pogut pujar tot. '+txErr(e));}).finally(()=>{sinP=null;if(denou){denou=false;sincronitza();}});return sinP;}
function estatG(t){GE.estat=t;const e=$('gestat');if(e)e.textContent=t;}
async function puja(){
  const M=meu(),ids=Object.keys(M),canv=ids.filter(i=>G.pujat[i]!==resum(JSON.stringify(M[i]))),fora=Object.keys(G.pujat).filter(i=>!M[i]);
  const fs=new Set(ids.flatMap(i=>M[i].d.fotos));if(!canv.length&&!fora.length&&![...fs].some(f=>!G.fot[f])&&!Object.keys(G.fot).some(f=>!fs.has(f)))return estatG('');
  let n=0;const post=a=>gFetch('/rest/v1/visites?on_conflict=autora,id',{j:a,h:{Prefer:'resolution=merge-duplicates,return=minimal'}});
  for(const f of fs){if(G.fot[f])continue;estatG('Pujant fotos… '+(++n));const b=await fotoLlegeix(f).catch(()=>null);if(b){await gFetch('/storage/v1/object/fotos/'+G.ses.uid+'/'+f+'.jpg',{b:await petita(b),h:{'Content-Type':'image/jpeg','x-upsert':'true'},ms:60000});}G.fot[f]=1;gSave();}
  for(let i=0;i<canv.length;i+=40){estatG('Pujant visites…');const t=canv.slice(i,i+40);await post(t.map(k=>M[k]));t.forEach(k=>G.pujat[k]=resum(JSON.stringify(M[k])));gSave();}
  for(const i of fora){await gFetch('/rest/v1/visites?autora=eq.'+G.ses.uid+'&id=eq.'+encodeURIComponent(i),{m:'DELETE'});delete G.pujat[i];gSave();}
  const so=Object.keys(G.fot).filter(f=>!fs.has(f));if(so.length){await gFetch('/storage/v1/object/fotos',{m:'DELETE',j:{prefixes:so.map(x=>G.ses.uid+'/'+x+'.jpg')}});so.forEach(f=>delete G.fot[f]);gSave();}
  estatG('');await actualitza();if(route==='grup'||route==='gllocs')render();
}

/* ============ BAIXAR EL DE TOTHOM ============ */
let actT=0;
async function tots(cami){let o=[];for(let i=0;i<10;i++){const r=await gFetch(cami+'&limit=1000&offset='+o.length);o=o.concat(r);if(r.length<1000)break;}return o;}
async function actualitza(){
  if(!gHiHa()||!G.ses)return;
  const [p,v,a,m,g]=await Promise.all([gFetch('/rest/v1/perfils?select=id,nom,admin&order=creat'),tots('/rest/v1/visites?select=autora,id,lloc,data,nota,d,tags,creat&order=creat.desc,id'),tots('/rest/v1/agrada?select=autora,visita,qui&order=creat'),tots('/rest/v1/comentaris?select=id,autora,visita,qui,txt,creat&order=id'),gFetch('/rest/v1/grup?select=codi,clau_google')]);
  if(!p.some(x=>x.id===G.ses.uid)){G.jo=null;G.ses=null;GE.msg='Ja no ets en aquest grup.';gSave();return;}
  G.c={p,v:v.map(neta),a,m,g:g[0]||null};G.jo=p.find(x=>x.id===G.ses.uid);actT=Date.now();
  // Si algú s'ha tret d'una etiqueta, també es treu de la visita del mòbil (si no, tornaria a sortir en editar-la)
  const M=meu();let canvi=false;G.c.v.forEach(x=>{if(!jo(x.autora)||!M[x.id]||G.pujat[x.id]!==resum(JSON.stringify(M[x.id])))return;const l=S.visites.find(y=>y.id===x.id);if(l&&(l.tags||[]).some(t=>!x.tags.includes(t))){l.tags=l.tags.filter(t=>x.tags.includes(t));G.pujat[x.id]=resum(JSON.stringify(meu()[x.id]));canvi=true;}});
  if(canvi)save();gSave();
}
const T0=x=>typeof x==='string'?x:'';
function neta(v){const d=v.d||{},ar=x=>Array.isArray(x)?x:[];return Object.assign(v,{nota:v.nota==null?null:+v.nota,d:{ciutat:T0(d.ciutat),cat:CATS[d.cat]?d.cat:'rest',tipus:T0(d.tipus),preu:[1,2,3,4].includes(d.preu)?d.preu:0,mapa:llegeixMapa(T0(d.mapa))||'',buffet:!!d.buffet,asp:Object.fromEntries(Object.entries(d.asp||{}).filter(([k,x])=>ASP[k]&&typeof x==='number')),matcha:typeof d.matcha==='number'?d.matcha:null,emp:!!d.emp,qui:T0(d.qui),plats:ar(d.plats).filter(p=>p&&typeof p.n==='string').map(p=>({n:p.n,r:p.r===1?1:p.r===0?0:null})),txt:T0(d.txt),fotos:ar(d.fotos).filter(f=>/^[A-Za-z0-9_-]{1,40}$/.test(f))}});}
function refresca(ms){if(dins()&&Date.now()-actT>(ms||0))actualitza().then(()=>{if(['grup','gllocs','gvis','persona','glloc','visites'].includes(route)&&!(document.activeElement&&/INPUT|TEXTAREA/.test(document.activeElement.tagName))){const y=scrollY;render();scrollTo(0,y);}}).catch(e=>{if(e.message==='xarxa')estatG('Sense connexió: veus l\'última versió.');else if(!G.ses)render();});}
const GU={};
async function fotoGrup(uid,f){const k=uid+'/'+f;if(GU[k])return GU[k];
  if(G.ses&&uid===G.ses.uid){const l=await fotoURL(f);if(l)return GU[k]=l;}
  const c=await caches.open('a-taula-fotos').catch(()=>null),q='https://fotos.local/'+k;let r=c&&await c.match(q);
  if(!r){r=await gFetch('/storage/v1/object/authenticated/fotos/'+k+'.jpg',{cru:1});if(c)await c.put(q,r.clone()).catch(()=>{});}
  return GU[k]=URL.createObjectURL(await r.blob());}
function pintaGF(a){(a||document).querySelectorAll('img[data-gf]').forEach(i=>{const [u,f]=i.dataset.gf.split('/');fotoGrup(u,f).then(x=>{i.src=x;}).catch(()=>{i.closest('button')&&i.closest('button').remove();});});}
function visorG(k){$('capa').innerHTML='<div class="visor" onclick="$(\'capa\').innerHTML=\'\'"><img data-gf="'+k+'" alt=""></div>';pintaGF($('capa'));}

/* ============ PANTALLES ============ */
Object.assign(IC,{cor:'<path d="M12 19.500C7 16 4 13 4 9.500a4 4 0 0 1 8-1.500 4 4 0 0 1 8 1.500c0 3.500-3 6.500-8 10z"/>',com:'<path d="M4 5h16v11H10l-4.500 4V16H4z"/>',tag:'<path d="M4 4h8l8 8-8 8-8-8z"/><path d="M8 8v.1"/>'});
const COLP=['#7b9060','#b06c3b','#9c4f33','#5a6b43','#c18a52','#7a4a2b','#6b7f8a','#a8876a'];
const perf=id=>G.c.p.find(p=>p.id===id),nomP=id=>(perf(id)||{}).nom||'Algú',jo=id=>G.ses&&id===G.ses.uid;
const ava=(id,x)=>{const n=nomP(id),i=[...id].reduce((a,c)=>a+c.charCodeAt(0),0)%8;return '<span class="ava'+(x||'')+'" style="background:'+COLP[i]+'" aria-hidden="true">'+esc([...n][0]||'?').toUpperCase()+'</span>';};
const clauL=(n,c)=>norm(n)+'|'+norm(c),mateix=(v,n,c)=>norm(v.lloc)===norm(n)&&(!v.d.ciutat||!c||norm(v.d.ciutat)===norm(c));
const refV=v=>v.autora+'/'+v.id,busca=k=>G.c.v.find(v=>refV(v)===k);
const novetats=()=>dins()&&(G.c.v.some(v=>!jo(v.autora)&&v.data&&Date.parse(v.creat)>G.vist)||G.c.m.some(m=>jo(m.autora)&&!jo(m.qui)&&Date.parse(m.creat)>G.vist));
const capV=()=>gHiHa()?'<div class="seg" role="group" style="margin-bottom:12px">'+[['visites','Les meves'],['grup','Amigues']].map(([k,n])=>'<button class="'+(route===k?'on':'')+'" onclick="go(\''+k+'\')">'+n+(k==='grup'&&route!=='grup'&&novetats()?'<i class="punt" aria-label="Hi ha novetats"></i>':'')+'</button>').join('')+'</div>':'';
const ago=t=>{const m=(Date.now()-Date.parse(t))/6e4;return m<60?'fa una estona':m<1440?'fa '+pl(Math.round(m/60),'hora','hores'):m<10080?'fa '+pl(Math.round(m/1440),'dia','dies'):dataTxt(t.slice(0,10));};
const jaTinc=v=>Object.values(S.llocs).find(l=>mateix(v,l.nom,l.ciutat));
function peuV(v,gran){
  const a=G.c.a.filter(x=>x.autora===v.autora&&x.visita===v.id),mi=a.some(x=>jo(x.qui)),m=G.c.m.filter(x=>x.autora===v.autora&&x.visita===v.id).length,l=jaTinc(v),k=refV(v);
  return '<div class="gpeu"><button class="gi'+(mi?' on':'')+'" aria-pressed="'+mi+'" aria-label="M\'agrada" onclick="agrada(\''+k+'\')">'+ico('cor')+(a.length||'')+'</button>'+(gran?'':'<button class="gi" aria-label="Comentaris" onclick="obreV(\''+k+'\')">'+ico('com')+(m||'')+'</button>')+'<span style="flex:1"></span>'+
    (jo(v.autora)?'':l?'<span class="muted">'+(l.pendent?'És als teus pendents':'Ja hi has anat')+'</span>':'<button class="btn" onclick="vullAnar(\''+k+'\')">Vull anar-hi</button>')+pin({nom:v.lloc,ciutat:v.d.ciutat,mapa:v.d.mapa})+'</div>';
}
const ambQui=v=>[...v.tags.filter(perf).map(t=>jo(t)?'tu':nomP(t)),...(v.d.qui?[v.d.qui]:[])];
function tarja(v,gran){
  const d=v.d,k=refV(v),q=ambQui(v),fs=gran?d.fotos:d.fotos.slice(0,3);
  return '<article class="card gv"><div class="gcap"><button class="gqui" onclick="obreP(\''+v.autora+'\')">'+ava(v.autora)+'<span><b>'+esc(jo(v.autora)?'Tu':nomP(v.autora))+'</b><small>'+(v.data?dataTxt(v.data):'sense data')+(q.length?' · amb '+esc(q.join(', ')):'')+'</small></span></button>'+nota(v.nota!=null?v.nota:d.matcha)+'</div>'+
    '<button class="gll" onclick="'+(gran?'obreGL('+escJ([v.lloc,d.ciutat])+')':'obreV(\''+k+'\')')+'"><span class="serif">'+esc(v.lloc)+'</span><small>'+junta([d.ciutat,d.tipus||CATS[d.cat],euros(d.preu),d.emp?'per emportar':'',v.nota!=null&&d.matcha!=null?'matcha '+fmt(d.matcha):''])+'</small></button>'+
    (fs.length?'<div class="fotos" style="margin:10px 0">'+fs.map(f=>'<button onclick="visorG(\''+v.autora+'/'+f+'\')" aria-label="Amplia la foto"><img data-gf="'+v.autora+'/'+f+'" alt=""></button>').join('')+'</div>':'')+
    (d.txt?'<p class="gtx">'+esc(gran||d.txt.length<220?d.txt:d.txt.slice(0,200)+'…')+'</p>':'')+
    (gran?(Object.keys(d.asp).length?'<div class="mini">'+Object.keys(ASP).filter(x=>d.asp[x]!=null).map(x=>'<div><span>'+(x==='q'?'Qualitat-preu':ASP[x])+'</span><b>'+fmt(d.asp[x])+'</b></div>').join('')+'</div>':'')+(d.plats.length?'<div>'+d.plats.map(p=>'<span class="tag '+(p.r===1?'si':p.r===0?'no':'')+'">'+esc(p.n)+(p.r===1?' · repetiria':p.r===0?' · no repetiria':'')+'</span>').join('')+'</div>':''):'')+peuV(v,gran)+'</article>';
}
const etiq=()=>G.c.v.filter(v=>!jo(v.autora)&&v.tags.some(jo)&&v.data&&!S.visites.some(x=>x.de===refV(v)||x.data===v.data&&mateix(v,S.llocs[x.lloc].nom,S.llocs[x.lloc].ciutat)));
let GN=12;
function vGrup(){
  if(!dins())return capV()+vEntra();refresca(45000);const ant=G.vist;setTimeout(()=>{if(route==='grup'){G.vist=Date.now();gSave();}},1500);
  const f=G.c.v.filter(v=>v.data),E=etiq();
  return capV()+'<div class="gent">'+G.c.p.map(p=>'<button onclick="obreP(\''+p.id+'\')">'+ava(p.id,' g')+'<span>'+esc(jo(p.id)?'Tu':p.nom)+'</span></button>').join('')+'<button onclick="convida()"><span class="ava g mes2" aria-hidden="true">+</span><span>Convida</span></button></div><p class="muted" id="gestat" role="status">'+esc(GE.estat)+'</p>'+
    E.map(v=>'<div class="confirm"><b>'+esc(nomP(v.autora))+'</b> t\'ha etiquetat a <b>'+esc(v.lloc)+'</b>, '+dataTxt(v.data)+'.<div class="row" style="margin-top:10px"><button class="btn pri" onclick="copiaV(\''+refV(v)+'\')">Posa-hi la meva nota</button><button class="btn" onclick="treuEt(\''+refV(v)+'\',this)">Treu-me\'n</button></div></div>').join('')+
    (f.length?f.sort((a,b)=>Date.parse(b.creat)-Date.parse(a.creat)||(a.data<b.data?1:-1)).slice(0,GN).map(v=>tarja(v)).join('')+(f.length>GN?'<button class="btn big" onclick="GN+=20;const y=scrollY;render();scrollTo(0,y)">Mostra\'n més</button>':''):'<div class="card buit0"><p class="sub">Encara no hi ha cap visita. Convida les amigues i apunta la primera.</p><button class="btn pri" onclick="convida()">Convida</button></div>');
}
let GV=null,GP=null,GL=null;
function obreV(k){GV=k;obre('gvis');}function obreP(id){GP=id;obre('persona');}function obreGL(x){GL=x;obre('glloc');}
function vGVis(){const v=busca(GV);if(!v)return tornar()+'<div class="card"><p class="sub" style="margin:0">Aquesta visita ja no hi és.</p></div>';
  const m=G.c.m.filter(x=>x.autora===v.autora&&x.visita===v.id),a=G.c.a.filter(x=>x.autora===v.autora&&x.visita===v.id).map(x=>jo(x.qui)?'':nomP(x.qui)),ag=(a.includes('')?'T\'agrada'+(a.length>1?', i també a ':''):a.length?'Agrada a ':'')+esc(a.filter(Boolean).join(', '));
  return tornar()+tarja(v,1)+'<div class="card"><h3>Comentaris</h3>'+(a.length?'<p class="muted">'+ag+'.</p>':'')+m.map(c=>'<div class="gc">'+ava(c.qui)+'<div><b>'+esc(jo(c.qui)?'Tu':nomP(c.qui))+'</b> <small class="muted">'+ago(c.creat)+'</small><p>'+esc(c.txt)+'</p></div>'+(jo(c.qui)||jo(v.autora)||G.jo.admin?'<button class="btn ghost" aria-label="Esborra el comentari" onclick="treuCom('+(+c.id)+')">✕</button>':'')+'</div>').join('')+
    '<form class="gf" onsubmit="event.preventDefault();comenta(this)"><input type="text" maxlength="500" placeholder="Escriu un comentari" aria-label="Comentari" autocomplete="off"><button class="btn pri">Envia</button></form><p class="muted" id="gestat" role="status"></p></div>'+
    (G.jo.admin&&!jo(v.autora)?conf==='gv'?'<div class="confirm">Treure aquesta visita del grup? A la '+esc(nomP(v.autora))+' no se li esborra de l\'app, però ho podria tornar a pujar si l\'edita.<div class="row" style="margin-top:10px"><button class="btn danger" onclick="treuV()">Sí, treu-la</button><button class="btn" onclick="conf=null;render()">No</button></div></div>':'<button class="btn ghost" onclick="conf=\'gv\';render()">Treu-la del grup</button>':'');
}
function vPersona(){const p=perf(GP);if(!p)return tornar();const V=G.c.v.filter(v=>v.autora===GP),d=V.filter(v=>v.data).sort((a,b)=>a.data<b.data?1:-1),ns=V.map(v=>v.nota).filter(x=>x!=null),
  top=[...V].filter(v=>v.nota!=null).sort((a,b)=>b.nota-a.nota).slice(0,5),com=jo(GP)?0:new Set(V.filter(v=>G.c.v.some(x=>jo(x.autora)&&mateix(v,x.lloc,x.d.ciutat))).map(v=>norm(v.lloc))).size;
  return tornar()+'<div class="card"><div class="gcap"><span class="gqui">'+ava(p.id,' g')+'<span><b style="font-size:19px">'+esc(p.nom)+'</b><small>'+pl(new Set(V.map(v=>clauL(v.lloc,v.d.ciutat))).size,'lloc','llocs')+(ns.length?' · mitjana '+fmt(Math.round(mitjana(ns)*10)/10):'')+(com?' · '+pl(com,'lloc en comú','llocs en comú'):'')+'</small></span></span></div></div>'+
    (top.length?'<div class="card llista"><h3 style="padding-top:14px">Els seus preferits</h3>'+top.map((v,i)=>'<button class="item" onclick="obreV(\''+refV(v)+'\')"><span class="pos">'+(i+1)+'</span><span class="c"><span class="n">'+esc(v.lloc)+'</span><br><span class="m">'+junta([v.d.ciutat,v.d.tipus,euros(v.d.preu)])+'</span></span>'+nota(v.nota)+'</button>').join('')+'</div>':'')+d.slice(0,30).map(v=>tarja(v)).join('')+
    (G.jo.admin&&!jo(GP)?conf==='gp'?'<div class="confirm">Treure '+esc(p.nom)+' del grup? S\'esborrarà tot el que hi ha compartit.<div class="row" style="margin-top:10px"><button class="btn danger" onclick="treuP(this)">Sí, treu-la</button><button class="btn" onclick="conf=null;render()">No</button></div></div>':'<button class="btn ghost" onclick="conf=\'gp\';render()">Treu-la del grup</button>':'');
}
function agrupa(){const o=new Map();G.c.v.forEach(v=>{let k=clauL(v.lloc,v.d.ciutat);if(!o.has(k)){const a=[...o.values()].find(x=>mateix(v,x.nom,x.ciutat));if(a)k=a.k;}if(!o.has(k))o.set(k,{k,nom:v.lloc,ciutat:v.d.ciutat,V:[]});const x=o.get(k);x.V.push(v);if(!x.ciutat)x.ciutat=v.d.ciutat;});
  return [...o.values()].map(x=>{const per={};x.V.forEach(v=>{const n=v.nota!=null?v.nota:v.d.matcha;if(n!=null)(per[v.autora]=per[v.autora]||[]).push(n);});const m=Object.values(per).map(mitjana);x.qui=[...new Set(x.V.map(v=>v.autora))];x.n=m.length?Math.round(mitjana(m)*100)/100:null;const f=c=>(x.V.find(v=>v.d[c])||{d:{}}).d[c]||'';x.tipus=f('tipus');x.preu=f('preu');x.mapa=f('mapa');return x;});}
function vGLlocs(){if(!dins())return cap2llocs()+vEntra();refresca(45000);
  return cap2llocs()+'<div class="filt"><input type="search" placeholder="Cerca un lloc, una ciutat o un tipus" aria-label="Cerca" value="'+esc(GE.q)+'" oninput="GE.q=this.value;filtraG()"></div><label class="sw">Només on no he anat<input type="checkbox" '+(GE.nous?'checked':'')+' onchange="GE.nous=this.checked;filtraG()"></label><div id="gres"></div>';}
function filtraG(){const e=$('gres');if(!e)return;const q=norm(GE.q),r=agrupa().filter(x=>(!q||norm([x.nom,x.ciutat,x.tipus].join(' ')).includes(q))&&(!GE.nous||!x.qui.some(jo))).sort((a,b)=>(b.n==null?-1:b.n)-(a.n==null?-1:a.n)||b.qui.length-a.qui.length);
  e.innerHTML=r.length?'<div class="card llista">'+r.map(x=>'<div class="item"><button class="obre" onclick="obreGL('+escJ([x.nom,x.ciutat])+')"><span class="c"><span class="n">'+esc(x.nom)+'</span><br><span class="m">'+junta([x.ciutat,x.tipus,euros(x.preu)])+'</span><span class="avs">'+x.qui.map(i=>ava(i,' p')).join('')+'</span></span>'+nota(x.n)+'</button></div>').join('')+'</div>':'<div class="card buit0"><p class="sub" style="margin:0">Cap lloc.</p></div>';}
function vGLloc(){const V=G.c.v.filter(v=>mateix(v,GL[0],GL[1]));return tornar()+'<div class="cap" style="margin:0 2px 12px"><h2 class="serif" style="margin:0">'+esc(GL[0])+'</h2></div>'+(V.length?V.map(v=>tarja(v)).join(''):'<div class="card"><p class="sub" style="margin:0">Ja no hi ha cap visita.</p></div>');}
/* A la fitxa d'un lloc teu: qui més hi ha anat */
const alGrup=l=>{if(!dins())return '';const V=G.c.v.filter(v=>!jo(v.autora)&&mateix(v,l.nom,l.ciutat));return V.length?'<div class="card llista"><h3 style="padding-top:14px">Al grup també hi han anat</h3>'+V.map(v=>'<button class="item" onclick="obreV(\''+refV(v)+'\')">'+ava(v.autora)+'<span class="c"><span class="n">'+esc(nomP(v.autora))+'</span><br><span class="m">'+junta([v.data?dataTxt(v.data):'',v.d.txt.slice(0,60)])+'</span></span>'+nota(v.nota!=null?v.nota:v.d.matcha)+'</button>').join('')+'</div>':'';};
/* Al formulari de visita */
const campsGrup=()=>{if(!dins())return '';const a=G.c.p.filter(p=>!jo(p.id)),t=F.tags||[];return '<div class="card"><h3>Grup</h3>'+(a.length&&!F.priv?'<span class="lab">Etiqueta qui hi era</span><div class="etq">'+a.map(p=>'<button type="button" class="'+(t.includes(p.id)?'on':'')+'" aria-pressed="'+t.includes(p.id)+'" onclick="etiqueta(\''+p.id+'\')">'+ava(p.id,' p')+esc(p.nom)+'</button>').join('')+'</div>':'')+'<label class="sw" style="margin:0">Només per a mi<input type="checkbox" '+(F.priv?'checked':'')+' onchange="set(\'priv\',this.checked,1)"></label><p class="muted" style="margin:0">'+(F.priv?'No surt al grup.':'Les del grup la veuran sencera.')+'</p></div>';};
function etiqueta(id){const t=F.tags||[];set('tags',t.includes(id)?t.filter(x=>x!==id):[...t,id],1);}

/* ============ ACCIONS ============ */
const gAcc=async(f,ref)=>{try{await f();if(ref!==0)await actualitza();const y=scrollY;render();scrollTo(0,y);}catch(e){const y=scrollY;render();scrollTo(0,y);estatG(txErr(e));if(!$('gestat'))alert(txErr(e));}};
function agrada(k){const v=busca(k),i=G.c.a.findIndex(x=>x.autora===v.autora&&x.visita===v.id&&jo(x.qui)),q='autora=eq.'+v.autora+'&visita=eq.'+encodeURIComponent(v.id)+'&qui=eq.'+G.ses.uid,copia=G.c.a.slice();
  if(i>=0)G.c.a.splice(i,1);else G.c.a.push({autora:v.autora,visita:v.id,qui:G.ses.uid});const y=scrollY;render();scrollTo(0,y);
  gFetch('/rest/v1/agrada'+(i>=0?'?'+q:''),i>=0?{m:'DELETE'}:{j:{autora:v.autora,visita:v.id},h:{Prefer:'return=minimal'}}).then(gSave).catch(e=>{if(e.st===409)return;G.c.a=copia;gAcc(async()=>{throw e;});});}
function comenta(f){const i=f.querySelector('input'),t=i.value.trim(),v=busca(GV);if(!t)return;i.disabled=true;gFetch('/rest/v1/comentaris',{j:{autora:v.autora,visita:v.id,txt:t},h:{Prefer:'return=minimal'}}).then(()=>gAcc(async()=>{})).catch(e=>{i.disabled=false;estatG(txErr(e));});}
const treuCom=id=>gAcc(()=>gFetch('/rest/v1/comentaris?id=eq.'+id,{m:'DELETE'}));
function treuEt(k,b){b.disabled=true;const v=busca(k);gAcc(()=>gFetch('/rest/v1/rpc/treu_etiqueta',{j:{p_autora:v.autora,p_visita:v.id}}));}
function treuV(){const v=busca(GV);conf=null;gAcc(async()=>{await gFetch('/rest/v1/visites?autora=eq.'+v.autora+'&id=eq.'+encodeURIComponent(v.id),{m:'DELETE'});if(v.d.fotos.length)await gFetch('/storage/v1/object/fotos',{m:'DELETE',j:{prefixes:v.d.fotos.map(f=>v.autora+'/'+f+'.jpg')}});});}
function treuP(b){b.disabled=true;const id=GP,fs=G.c.v.filter(v=>v.autora===id).flatMap(v=>v.d.fotos.map(f=>id+'/'+f+'.jpg'));gAcc(async()=>{for(let i=0;i<fs.length;i+=100)await gFetch('/storage/v1/object/fotos',{m:'DELETE',j:{prefixes:fs.slice(i,i+100)}});await gFetch('/rest/v1/perfils?id=eq.'+id,{m:'DELETE'});await gFetch('/rest/v1/rpc/codi_nou',{j:{}});conf=null;enrere();});}
function vullAnar(k){const v=busca(k);if(jaTinc(v))return;const l={id:nid('l'),nom:v.lloc,pendent:true,ciutat:v.d.ciutat,cat:v.d.cat,tipus:v.d.tipus,preu:v.d.preu,buffet:v.d.buffet,mapa:v.d.mapa,txt:nomP(v.autora)+' hi va posar un '+fmt(v.nota!=null?v.nota:v.d.matcha)+'.'};S.llocs[l.id]=l;save();const y=scrollY;render();scrollTo(0,y);}
function copiaV(k){const v=busca(k),l=jaTinc(v);novaVisita(l?l.id:'x');F.lloc=l?l.id:null;Object.assign(F,{nom:l?l.nom:v.lloc,ciutat:l&&l.ciutat||v.d.ciutat,cat:l?l.cat:v.d.cat,tipus:l&&l.tipus||v.d.tipus,preu:l&&l.preu||v.d.preu,buffet:v.d.buffet,mapa:l&&l.mapa||v.d.mapa,data:v.data,emp:v.d.emp,de:k,tags:[v.autora,...v.tags.filter(t=>!jo(t))].filter(perf)});estatAU().u=F.mapa;render();}
async function convida(){const c=G.c.g&&G.c.g.codi||'',t='T\'he convidat a A taula, l\'app on apuntem els llocs on anem a menjar.\n\n1. Obre '+FORA+' i afegeix-la a la pantalla d\'inici.\n2. A Visites → Amigues, entra-hi amb aquest codi: '+c;
  if(!GRUP.url){go('ajustos');return;}
  if(navigator.share){try{await navigator.share({text:t});return;}catch(e){if(e.name==='AbortError')return;}}
  try{await navigator.clipboard.writeText(t);estatG('Invitació copiada. Enganxa-la al xat.');}catch(e){estatG('Codi del grup: '+c);}}

/* ============ AJUSTOS DEL GRUP ============ */
function cardGrup(){
  if(dins())return '<div class="card"><h2>Grup d\'amigues</h2>'+(G.jo.admin&&!GRUP.url?'<div class="confirm">Falta un pas perquè les amigues hi puguin entrar: baixa <b>config.js</b> i puja\'l al GitHub, al costat dels altres fitxers.<div class="row" style="margin-top:10px"><button class="btn pri" onclick="baixaConfig()">Baixa config.js</button></div></div>':'')+
    '<p class="sub">Hi ets com a <b>'+esc(G.jo.nom)+'</b>'+(G.c.p.length>1?', amb '+pl(G.c.p.length-1,'persona més','persones més'):'. De moment ets l\'única')+'. Codi d\'invitació: <b class="codi">'+esc(G.c.g?G.c.g.codi:'')+'</b></p><p class="muted" id="gestat" role="status">'+esc(GE.estat||GE.msg)+'</p><div class="row">'+(GRUP.url?'<button class="btn pri" onclick="convida()">Convida</button>':'')+(G.jo.admin?'<button class="btn" onclick="gAcc(()=>gFetch(\'/rest/v1/rpc/codi_nou\',{j:{}}))">Codi nou</button>':'')+'<button class="btn" onclick="surtGrup()">Tanca la sessió</button></div>'+
    (conf==='gs'?'<div class="confirm" style="margin-top:12px">S\'esborrarà del grup tot el que hi has compartit. Al teu mòbil no es toca res.<div class="row" style="margin-top:10px"><button class="btn danger" onclick="deixaGrup(this)">Sí, deixa el grup</button><button class="btn" onclick="conf=null;render()">No</button></div></div>':'<button class="btn ghost" style="margin:6px 0 -8px -16px" onclick="conf=\'gs\';render()">Deixa el grup i esborra-ho</button>')+'</div>';
  if(gHiHa())return '<div class="card"><h2>Grup d\'amigues</h2><p class="sub">Comparteix on vas i mira on van les altres.</p><button class="btn pri" onclick="go(\'grup\')">Entra-hi</button></div>';
  return '<div class="card"><h2>Grup d\'amigues</h2><p class="sub">Per engegar-lo cal un projecte gratuït de Supabase. Quan el tinguis, enganxa aquí les dues dades.</p><label class="camp"><span>Project URL</span><input type="text" id="g-u" inputmode="url" autocomplete="off" autocapitalize="off" placeholder="https://xxxx.supabase.co"></label><label class="camp"><span>Clau pública (publishable o anon)</span><input type="text" id="g-k" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="sb_publishable_…"></label><button class="btn pri" onclick="connecta(this)">Connecta</button><p class="muted" id="g-m" role="status" style="margin:10px 0 0"></p></div>';
}
const esSecreta=k=>{if(/^sb_secret_/.test(k))return true;try{return JSON.parse(atob(k.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='service_role';}catch(e){return false;}};
async function connecta(b){
  const m=$('g-m'),k=$('g-k').value.trim();let u=$('g-u').value.trim();try{u=new URL(/^https?:/.test(u)?u:'https://'+u).origin;}catch(e){m.textContent='La Project URL no és vàlida.';return;}
  if(esSecreta(k)){$('g-k').value='';m.textContent='Aquesta és la clau secreta, i no ha de sortir mai de Supabase. Copia la «publishable».';return;}if(!k){m.textContent='Falta la clau pública.';return;}
  b.disabled=true;m.textContent='Provant-ho…';G.url=u;G.clau=k;
  try{const s=await gFetch('/auth/v1/settings',{anon:1});if(s.mailer_autoconfirm===false)throw new GErr('Falta un pas a Supabase: a Authentication → Sign In / Providers → Email, desactiva «Confirm email».');if(s.disable_signup)throw new GErr(TXE.signup_disabled);G.primera=true;gSave();GE.form.mode='nou';go('grup');}
  catch(e){G.url=G.clau='';b.disabled=false;m.textContent=e.st===undefined?e.message:e.st===401||e.st===403?'La clau no correspon a aquest projecte.':txErr(e);}
}
async function baixaConfig(){const t='/* Adreça i clau pública del grup a Supabase. La clau «publishable» (o «anon») és pública per disseny. No hi posis MAI la clau secreta. */\nconst GRUP='+JSON.stringify({url:G.url,clau:G.clau})+';\n',f=new File([t],'config.js',{type:'text/javascript'});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});return;}catch(e){if(e.name==='AbortError')return;}}baixa(f,'config.js');}

addEventListener('online',()=>sincronitza());
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&dins()){sincronitza();refresca(60000);}});
