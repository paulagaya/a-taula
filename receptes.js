"use strict";
/* Receptes: llista, fitxa, formulari i mode cuina. */
const RC={esmorzar:'Esmorzar i brunch',plat:'Dinar i sopar',picar:'Per picar',dolc:'Dolços',beguda:'Begudes'};
const KR='a-taula-esborrany-recepta';
let RL={q:'',f:''},RX=null,RR=0,CU=null,RT=null,panyS=null;
const recs=()=>Object.values(S.receptes);
const feta=r=>r.cops.length>0||r.feta;
const notaRec=r=>{const n=r.cops.map(c=>c.nota).filter(x=>x!=null);return n.length?Math.round(mitjana(n)*100)/100:null;};
const linies=t=>String(t||'').split('\n').map(s=>s.trim()).filter(Boolean);
const temps=m=>!m?'':m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'');

/* Quantitats: «200 g d'arròs», «1/2 ceba», «1 ½ got», «2-3 alls», «1,5 l» */
const FR={'½':.5,'¼':.25,'¾':.75,'⅓':1/3,'⅔':2/3,'⅛':.125};
const UN='(?:\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+\\s*[½¼¾⅓⅔⅛]|[½¼¾⅓⅔⅛]|\\d+(?:[.,]\\d+)?)';
const RQ=new RegExp('^('+UN+')(?:\\s*[-–]\\s*('+UN+'))?(?![\\d%/])');
function aNum(s){s=s.trim();let t=0;for(const f in FR)if(s.includes(f)){t+=FR[f];s=s.replace(f,'').trim();}
  for(const p of s.split(/\s+/).filter(Boolean)){const [a,b]=p.split('/');t+=b?a/b:parseFloat(a.replace(/^(\d+)\.(\d{3})$/,'$1$2').replace(',','.'));}return t;}
function mostraQ(n){if(n>=20)return String(Math.round(n));const e=Math.floor(n+.02),d=n-e;for(const f in FR)if(f!=='⅛'&&Math.abs(d-FR[f])<.02)return (e?e+' ':'')+f;return fmt(n>=5?Math.round(n*10)/10:n);}
function ingr(l,k){ // {q, t}: quantitat ja escalada i la resta del text
  l=l.replace(/^[-•*·]\s*/,'');const m=l.match(RQ);if(!m)return {q:'',t:l};
  if(k===1)return {q:m[0],t:l.slice(m[0].length).trimStart(),junt:!/^\s/.test(l.slice(m[0].length))};
  return {q:mostraQ(aNum(m[1])*k)+(m[2]?'-'+mostraQ(aNum(m[2])*k):''),t:l.slice(m[0].length).trimStart(),junt:!/^\s/.test(l.slice(m[0].length))};
}
const ingrTxt=(l,k)=>{const i=ingr(l,k);return i.q?i.q+(i.junt?'':' ')+i.t:i.t;};
const passos=r=>linies(r.passos).map(s=>s.replace(/^(?:\d+\s*[.)\-]|[-•*])\s+/,''));
const escala=r=>r.racions?RR/r.racions:1;

/* ============ LLISTA ============ */
function vReceptes(){
  if(!recs().length)return '<div class="any"><span class="serif" style="font-size:26px">Receptes</span></div><div class="card buit0"><p class="sub">Apunta les receptes que has fet i les que vols provar. Pots enganxar-hi els ingredients i els passos tal com els tinguis.</p><button class="btn pri" onclick="novaRecepta()">Afegeix la primera</button></div>';
  const o=[['','Totes'],['feta','Fetes'],['per','Per fer'],...Object.entries(RC).filter(([k])=>recs().some(r=>r.cat===k))];
  return '<div class="any"><span class="serif" style="font-size:26px">Receptes</span><button class="btn pri" style="padding:0 16px" onclick="novaRecepta()">Afegeix</button></div>'+
    '<div class="chips" role="group">'+o.map(([k,n])=>'<button class="'+(RL.f===k?'on':'')+'" onclick="RL.f=\''+k+'\';render()">'+n+'</button>').join('')+'</div>'+
    '<div class="filt"><input type="search" placeholder="Cerca per nom o ingredient" aria-label="Cerca" value="'+esc(RL.q)+'" oninput="RL.q=this.value;filtraR()"></div><div id="res"></div>';
}
function filtraR(){
  const e=$('res');if(!e)return;const q=norm(RL.q);
  const r=recs().filter(x=>(!RL.f||(RL.f==='feta'?feta(x):RL.f==='per'?!feta(x):x.cat===RL.f))&&(!q||norm(x.nom+' '+x.ings).includes(q))).sort((a,b)=>(notaRec(b)==null?-1:notaRec(b))-(notaRec(a)==null?-1:notaRec(a))||a.nom.localeCompare(b.nom,'ca'));
  e.innerHTML=r.length?'<div class="card llista">'+r.map(x=>'<button class="item" onclick="recepta(\''+x.id+'\')">'+(x.fotos[0]?'<img data-f="'+x.fotos[0]+'" alt="">':'')+'<span class="c"><span class="n">'+esc(x.nom)+'</span><br><span class="m">'+junta([RC[x.cat],temps(x.temps),x.cops.length>1?x.cops.length+' cops':''])+'</span></span>'+(feta(x)?nota(notaRec(x)):'<span class="tag" style="margin:0">Per fer</span>')+'</button>').join('')+'</div>':'<div class="card buit0"><p class="sub" style="margin:0">Cap recepta amb aquests filtres.</p></div>';
  pintaFotos(e);
}

/* ============ FITXA ============ */
function recepta(id){obre('recepta');RX=id;RR=S.receptes[id].racions||0;render();}
function llistaIngr(r){return linies(r.ings).map(l=>/:$/.test(l)?'<li class="cap2">'+esc(l.slice(0,-1))+'</li>':(i=>'<li><label><input type="checkbox"><span>'+(i.q?'<b>'+esc(i.q)+'</b>'+(i.junt?'':' '):'')+esc(i.t)+'</span></label></li>')(ingr(l,escala(r)))).join('');}
function posaRac(d){RR=Math.max(1,RR+d);const r=S.receptes[RX];$('rac').textContent=pl(RR,'ració','racions');$('ings').innerHTML=llistaIngr(r);}
function vRecepta(){
  const r=S.receptes[RX];if(!r)return '';const ps=passos(r),n=notaRec(r),l=r.lloc&&S.llocs[r.lloc];
  return tornar()+(r.fotos[0]?'<button class="portada" onclick="visor(\''+r.fotos[0]+'\')" aria-label="Amplia la foto"><img data-f="'+r.fotos[0]+'" alt=""></button>':'')+
    '<div class="card"><div class="cap"><div><h2>'+esc(r.nom)+'</h2><p class="sub" style="margin:0">'+junta([RC[r.cat],temps(r.temps),['','Fàcil','Mitjana','Difícil'][r.dif||0]])+'</p></div>'+(feta(r)?nota(n,true):'<span class="tag" style="margin:0;flex:none">Per fer</span>')+'</div>'+
    (r.txt?'<p class="sub" style="margin:12px 0 0;white-space:pre-line">'+esc(r.txt)+'</p>':'')+
    (l?'<p class="sub" style="margin:12px 0 0">Inspirada en <button class="link" onclick="fitxa(\''+l.id+'\')">'+esc(l.nom)+'</button></p>':'')+
    (r.enllac?'<p class="sub" style="margin:12px 0 0"><a class="link" target="_blank" rel="noopener" href="'+esc(r.enllac)+'">Recepta original</a></p>':'')+
    '<div class="row" style="margin-top:16px">'+(ps.length?'<button class="btn pri" onclick="cuina()">Cuina-la</button>':'')+'<button class="btn" onclick="hoHeFet()">L\'he feta</button><button class="btn" onclick="editaRecepta(\''+r.id+'\')">Edita</button><button class="btn" onclick="envia(this,textRec(S.receptes[RX]))">Comparteix</button></div></div>'+
    (linies(r.ings).length?'<div class="card"><div class="cap" style="align-items:center"><h3 style="margin:0">Ingredients</h3>'+(RR?'<div class="rac"><button class="btn" aria-label="Menys racions" onclick="posaRac(-1)">−</button><span id="rac">'+pl(RR,'ració','racions')+'</span><button class="btn" aria-label="Més racions" onclick="posaRac(1)">+</button></div>':'')+'</div><ul class="ings" id="ings">'+llistaIngr(r)+'</ul><button class="btn ghost" style="margin:4px 0 -8px -16px" onclick="compra(this)">Envia la llista de la compra</button></div>':'')+
    (ps.length?'<div class="card"><h3>Passos</h3><ol class="passos">'+ps.map(p=>'<li>'+esc(p)+'</li>').join('')+'</ol></div>':'')+
    (r.cops.length?'<div class="card"><h3>Feta '+pl(r.cops.length,'cop','cops')+(r.cops.length>1?' · la nota és la mitjana':'')+'</h3>'+r.cops.map((c,i)=>[c,i]).sort((a,b)=>b[0].data.localeCompare(a[0].data)).map(([c,i])=>'<div class="vis"><div class="cap"><div><b>'+dataTxt(c.data)+'</b>'+(c.txt?'<p style="margin:4px 0 0;white-space:pre-line">'+esc(c.txt)+'</p>':'')+'</div>'+nota(c.nota)+'</div>'+(conf==='c'+i?'<div class="row" style="margin-top:8px"><button class="btn danger" onclick="S.receptes[RX].cops.splice('+i+',1);conf=null;save();render()">Esborra-ho</button><button class="btn" onclick="conf=null;render()">No</button></div>':'<button class="btn ghost" style="margin:2px 0 -10px -16px" onclick="const y=scrollY;conf=\'c'+i+'\';render();scrollTo(0,y)">Esborra</button>')+'</div>').join('')+'</div>':'')+
    (r.fotos.length>1?'<div class="card"><h3>Fotos</h3><div class="fotos">'+r.fotos.map(f=>'<button onclick="visor(\''+f+'\')" aria-label="Amplia la foto"><img data-f="'+f+'" alt=""></button>').join('')+'</div></div>':'');
}
const ingrTots=(r)=>linies(r.ings).map(l=>/:$/.test(l)?'\n'+l:'- '+ingrTxt(l,escala(r))).join('\n').trim();
const textRec=r=>r.nom+(RR?' ('+pl(RR,'ració','racions')+')':'')+'\n\nIngredients\n'+ingrTots(r)+'\n\nPassos\n'+passos(r).map((p,i)=>(i+1)+'. '+p).join('\n')+(r.enllac?'\n\n'+r.enllac:'');
function compra(b){ // només el que no has marcat com a «ja ho tinc»
  const li=[...document.querySelectorAll('#ings li')].filter(x=>!x.classList.contains('cap2')&&!x.querySelector('input').checked).map(x=>'- '+x.textContent.trim());
  if(li.length)envia(b,S.receptes[RX].nom+(RR?' ('+pl(RR,'ració','racions')+')':'')+'\n'+li.join('\n'));else b.textContent='Ja ho tens tot';
}
async function envia(b,t){
  if(navigator.share){try{await navigator.share({text:t});return;}catch(e){if(e.name==='AbortError')return;}}
  try{await navigator.clipboard.writeText(t);b.textContent='Copiat ✓';}catch(e){b.textContent='No s\'ha pogut copiar';}
}

/* ============ L'HE FETA ============ */
function hoHeFet(){CF={data:avui(),nota:null,txt:''};$('capa').innerHTML=
  '<div class="full" role="dialog" aria-label="L\'he feta"><div class="card"><h2>Com ha quedat?</h2><label class="camp"><span>Data</span><input type="date" value="'+CF.data+'" onchange="if(this.value)CF.data=this.value"></label>'+
  '<div class="asp"><div class="l"><label for="r-cop">Nota</label><span class="v" id="v-cop"><span class="muted">sense nota</span></span></div><input id="r-cop" class="buit" type="range" min="0" max="10" step="0.25" value="7" oninput="notaCop(this)" onclick="notaCop(this)"></div>'+
  '<label class="camp"><span>Què canviaries el pròxim cop</span><textarea rows="3" oninput="CF.txt=this.value"></textarea></label><div class="row"><button class="btn pri" onclick="desaCop()">Desa</button><button class="btn ghost" onclick="$(\'capa\').innerHTML=\'\'">Cancel·la</button></div></div></div>';}
let CF=null;
function notaCop(i){CF.nota=+i.value;i.classList.remove('buit');$('v-cop').textContent=fmt(CF.nota);}
function desaCop(){CF.txt=CF.txt.trim();S.receptes[RX].cops.push(CF);save();$('capa').innerHTML='';render();scrollTo(0,0);}

/* ============ MODE CUINA ============ */
function minuts(p){const o=[],re=/(\d+(?:[.,]\d+)?)(?:\s*(?:-|–|a|o)\s*(\d+(?:[.,]\d+)?))?\s*(minuts?|minutos?|mins?\b|min\.|'|hores|hora|horas|h\b)/gi;let m;while((m=re.exec(p))&&o.length<3){const v=parseFloat(m[1].replace(',','.'))*(/^h/i.test(m[3])?60:1);if(v>0&&v<=1440&&!o.includes(v))o.push(v);}return o;}
async function pantallaOn(){try{panyS=await navigator.wakeLock.request('screen');}catch(e){}}
function cuina(){CU=0;pantallaOn();document.body.style.overflow='hidden';pintaC();}
function tancaC(){CU=null;clearInterval(RT&&RT.i);RT=null;document.body.style.overflow='';$('capa').innerHTML='';if(panyS){panyS.release().catch(()=>{});panyS=null;}}
document.addEventListener('visibilitychange',()=>{if(CU!=null&&document.visibilityState==='visible'){pantallaOn();tic();}});
function pintaC(){
  const r=S.receptes[RX],ps=passos(r),fi=CU===ps.length-1;
  $('capa').innerHTML='<div class="full cuina" role="dialog" aria-label="Mode cuina"><div class="any"><b>Pas '+(CU+1)+' de '+ps.length+'</b><button class="btn ghost" onclick="tancaC()">Tanca</button></div><div class="prog"><i style="width:'+(CU+1)*100/ps.length+'%"></i></div>'+
    '<div class="pas">'+esc(ps[CU])+'</div><div class="row">'+minuts(ps[CU]).map(m=>'<button class="btn" onclick="timer('+m+')">Temporitzador '+temps(m)+'</button>').join('')+'</div><div id="tm"></div>'+
    '<details><summary>Ingredients</summary><p style="white-space:pre-line">'+esc(ingrTots(r))+'</p></details>'+
    '<div class="dos" style="margin-top:14px"><button class="btn big" '+(CU?'':'disabled style="opacity:.35"')+' onclick="CU--;pintaC()">Anterior</button><button class="btn pri big" onclick="'+(fi?'tancaC();hoHeFet()':'CU++;pintaC()')+'">'+(fi?'Acabat':'Següent')+'</button></div></div>';
  tic();
}
let AC=null;
function timer(m){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();AC.resume();}catch(e){}clearInterval(RT&&RT.i);RT={fi:Date.now()+m*6e4,s:false};RT.i=setInterval(tic,500);tic();}
function tic(){const e=$('tm');if(!e)return;if(!RT){e.innerHTML='';return;}const s=Math.ceil((RT.fi-Date.now())/1000);
  if(s>0){e.innerHTML='<div class="tm"><b>'+(s>=3600?Math.floor(s/3600)+':'+pad(Math.floor(s%3600/60)):Math.floor(s/60))+':'+pad(s%60)+'</b><button class="btn ghost" onclick="paraT()">Atura</button></div>';return;}
  if(!RT.s){RT.s=true;clearInterval(RT.i);xiula();e.innerHTML='<div class="tm fi"><b>Temps!</b><button class="btn ghost" onclick="paraT()">D\'acord</button></div>';}}
function paraT(){clearInterval(RT&&RT.i);RT=null;tic();}
function xiula(){if(!AC)return;[0,.35,.7,1.4,1.75,2.1].forEach(t=>{const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=880;g.gain.setValueAtTime(.35,AC.currentTime+t);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+t+.25);o.connect(g).connect(AC.destination);o.start(AC.currentTime+t);o.stop(AC.currentTime+t+.26);});}

/* ============ FORMULARI ============ */
function novaRecepta(){
  F={nou:true,id:nid('r'),nom:'',cat:'plat',temps:0,racions:2,dif:0,ings:'',passos:'',txt:'',enllac:'',lloc:'',feta:false,fotos:[],cops:[]};
  try{const d=JSON.parse(localStorage.getItem(KR));if(d&&d.cops&&(d.nom||d.ings||d.passos||d.fotos.length)){F=d;F.recup=true;}}catch(e){}
  fNoves=[];obre('frec');
}
function editaRecepta(id){F=JSON.parse(JSON.stringify(S.receptes[id]));fNoves=[];obre('frec');}
function vFRec(){
  const num=(k,n)=>'<label class="camp"><span>'+n+'</span><input type="text" inputmode="numeric" value="'+(F[k]||'')+'" oninput="set(\''+k+'\',Math.max(0,parseInt(this.value)||0))"></label>';
  const ar=(k,n,h,f)=>'<label class="camp"><span>'+n+'</span><textarea rows="'+f+'" placeholder="'+h+'" oninput="set(\''+k+'\',this.value)">'+esc(F[k])+'</textarea></label>';
  return '<div class="any" style="margin-top:4px"><button class="btn ghost" style="padding:0 6px" onclick="cancelaRec()">Cancel·la</button><b>'+(F.nou?'Nova recepta':'Edita la recepta')+'</b><button class="btn pri" style="padding:0 16px" onclick="desaRec()">Desa</button></div>'+
    '<div id="ferr">'+(F.recup?'<div class="confirm row"><span style="flex:1">He recuperat la recepta que tenies a mitges.</span><button class="btn" onclick="cancelaRec()">Descarta-la</button></div>':'')+'</div>'+
    '<div class="card">'+camp('nom','Nom','id="f-nom"')+'<label class="camp"><span>Tipus</span><select onchange="set(\'cat\',this.value)">'+Object.entries(RC).map(([k,n])=>'<option value="'+k+'" '+(F.cat===k?'selected':'')+'>'+n+'</option>').join('')+'</select></label><div class="dos">'+num('temps','Temps (minuts)')+num('racions','Racions')+'</div><span class="lab">Dificultat</span>'+seg('dif',[[1,'Fàcil'],[2,'Mitjana'],[3,'Difícil']])+
    (F.cops.length?'':'<label class="sw" style="margin:0">Ja l\'he feta alguna vegada<input type="checkbox" '+(F.feta?'checked':'')+' onchange="set(\'feta\',this.checked)"></label>')+'</div>'+
    '<div class="card">'+ar('ings','Ingredients, un per línia','200 g d\'arròs&#10;1/2 ceba&#10;Salsa:&#10;2 cullerades de soja',7)+ar('passos','Passos, un per línia','Bull l\'arròs 12 minuts.&#10;Sofregeix la ceba.',7)+'<p class="muted" style="margin:0">Posa la quantitat al davant i es recalcularà amb les racions. Si acabes una línia amb dos punts, fa de títol. Els temps dels passos surten com a temporitzador.</p></div>'+
    '<div class="card">'+ar('txt','Notes','Trucs, substitucions, amb què acompanyar-la…',3)+camp('enllac','Enllaç a l\'original','inputmode="url" placeholder="Instagram, TikTok, web…"')+'<label class="camp" style="margin:0"><span>Inspirada en un lloc</span><select onchange="set(\'lloc\',this.value)"><option value="">Cap</option>'+Object.values(S.llocs).sort((a,b)=>a.nom.localeCompare(b.nom,'ca')).map(l=>'<option value="'+l.id+'" '+(F.lloc===l.id?'selected':'')+'>'+esc(l.nom)+'</option>').join('')+'</select></label></div>'+
    blocFotos()+'<button class="btn pri big" onclick="desaRec()">Desa la recepta</button>'+
    (F.nou?'':'<div style="margin-top:12px;text-align:center">'+(conf==='r'?'<div class="confirm">Esborrar aquesta recepta i les seves fotos?<div class="row" style="justify-content:center;margin-top:10px"><button class="btn danger" onclick="esborraRec()">Sí, esborra-la</button><button class="btn" onclick="conf=null;set(\'x\',0,1)">No</button></div></div>':'<button class="btn ghost" onclick="conf=\'r\';set(\'x\',0,1)">Esborra la recepta</button>')+'</div>');
}
function cancelaRec(){fNoves.forEach(fotoTreu);if(F.nou){localStorage.removeItem(KR);F.fotos.forEach(fotoTreu);}F=null;enrere();}
function desaRec(){
  F.nom=F.nom.trim();const er=t=>{$('ferr').innerHTML='<div class="confirm">'+t+'</div>';scrollTo(0,0);};
  if(!F.nom){er('Falta el nom de la recepta.');$('f-nom').focus();return;}
  F.enllac=F.enllac.trim();const u=F.enllac&&(F.enllac.match(/https?:\/\/\S+/)||[/^[\w-]+(\.[\w-]+)+/.test(F.enllac)?'https://'+F.enllac:null])[0];
  if(F.enllac&&!u){er('L\'enllaç no sembla una adreça web.');return;}F.enllac=u||'';
  const nou=F.nou,id=F.id,ant=S.receptes[id];delete F.nou;delete F.recup;delete F.x;
  if(ant)ant.fotos.filter(f=>!F.fotos.includes(f)).forEach(fotoTreu);fNoves.filter(f=>!F.fotos.includes(f)).forEach(fotoTreu);
  S.receptes[id]=F;if(!save()){if(nou){F.nou=true;delete S.receptes[id];}return;}
  F=null;RX=id;RR=S.receptes[id].racions||0;
  if(nou){localStorage.removeItem(KR);pila.length=0;pila.push(['receptes',null,0]);route='recepta';conf=null;render();scrollTo(0,0);}else enrere();
}
function esborraRec(){const r=S.receptes[F.id];r.fotos.forEach(fotoTreu);delete S.receptes[F.id];save();F=null;enrere();}
