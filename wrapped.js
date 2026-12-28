"use strict";
/* Wrapped: es genera sol amb les dades de l'any. Cada pantalla surt només si hi ha prou dades. */
const WC=[['#4a5c35','#f6efdd'],['#c67f4e','#2a1a0e'],['#efe0bf','#3b2a1a'],['#7a4a2b','#fdf3e2'],['#94a873','#1f2616']];
let W=null;
const llistaTxt=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' i '+a[a.length-1];
const empat=D=>D.top.slice(5).filter(x=>x.n===D.top[4].n);
function pantalles(D){
  const P=[],nm=x=>esc(x.l.nom),h=(...x)=>P.push(x.join('')),p=t=>'<p class="p">'+t+'</p>',t=x=>'<div class="t">'+x+'</div>',g=x=>'<div class="g">'+x+'</div>';
  const li=(x,i)=>'<li>'+(x.f?'<img data-f="'+x.f+'" alt="">':'')+'<span>'+nm(x)+'<small>'+junta([x.l.ciutat,x.l.tipus])+'</small></span><b>'+fmt(x.n)+'</b></li>';
  h(p('Paula, aquest és'),t('El teu '+D.y+' a taula'),p('Toca per continuar.'));
  h(p('Has apuntat'),g(D.vs.length),p((D.vs.length===1?'àpat':'àpats')+', en '+pl(D.ids.length,'lloc diferent','llocs diferents')+(D.ciutats.length>1?' de '+D.ciutats.length+' ciutats.':'.')+(D.emp?' '+D.emp+(D.emp===1?' va ser':' van ser')+' per emportar.':'')));
  const mx=Math.max(...D.mes),mm=MESOS.filter((_,i)=>D.mes[i]===mx);
  if(D.vs.length>3)h(p(mm.length>1?'Els teus mesos més intensos':'El teu mes més intens'),t(llistaTxt(mm).replace(/^./,c=>c.toUpperCase())),p(pl(mx,'visita','visites')+(mm.length>1?' cadascun':'')+'.'),columnes(D.mes,true));
  if(D.tipus.length){const [k,n]=D.tipus[0],q=D.vs.filter(v=>S.llocs[v.lloc].tipus===k).map(notaVisita).filter(x=>x!=null);
    h(p('El que més has menjat'),t(esc(k)),p(pl(n,'vegada','vegades')+(q.length?', amb una mitjana de '+fmt(Math.round(mitjana(q)*10)/10)+'.':'.')),barres(D.tipus,5));}
  if(D.ciutats.length>1)h(p('La teva taula principal'),t(esc(D.ciutats[0][0])),p('Però també has menjat a '+esc(llistaTxt(D.ciutats.slice(1).map(c=>c[0])))+'.'),barres(D.ciutats,5));
  if(D.ns.length>2){const alt=D.ns.filter(n=>n>=9).length,b=D.top[D.top.length-1];
    h(p('La teva nota mitjana'),g(fmt(Math.round(D.mitj*10)/10)),p(alt+' de '+D.ns.length+' visites van arribar al 9. '+(b.n<7?'La nota més baixa, un '+fmt(b.n)+', és per a '+nm(b)+'.':'')));}
  if(D.mt.length>1){const m=D.mt[0].n,bs=D.mt.filter(x=>x.n===m),b=D.mt[D.mt.length-1];
    h(p('El teu matcha '+(bs.length>1?'perfecte':'preferit')),t(llistaTxt(bs.map(nm))),p((bs.length>1?'Empat a ':'Amb un ')+fmt(m)+', d\'entre '+D.mt.length+' matchas puntuats.'+(b.n<5?' '+nm(b)+' es queda amb un '+fmt(b.n)+'.':'')));}
  if(D.qui.length)h(p('Has compartit taula sobretot amb'),t(esc(D.qui[0][0])),p(pl(D.qui[0][1],'vegada','vegades')+'.'),D.qui.length>1?barres(D.qui,5):'');
  if(D.cuina.length){const c=D.cuina.reduce((a,x)=>a+x.n,0);h(p('I a casa'),t(esc(D.cuina[0].r.nom)),p((D.cuina.length>1?'És la recepta que més has fet. ':'')+'T\'has posat a cuinar '+pl(c,'vegada','vegades')+', amb '+pl(D.cuina.length,'recepta diferent','receptes diferents')+'.'),D.cuina.length>1?barres(D.cuina.map(x=>[x.r.nom,x.n]),5):'');}
  if(D.fotos.length>2)h(p('L\'any en fotos'),'<div class="fotos" style="margin-top:14px">'+D.fotos.slice(0,9).map(f=>'<div><img data-f="'+f+'" alt=""></div>').join('')+'</div>');
  if(D.top.length>2)h(p('Els millors de l\'any'),t('El teu top 5'),'<ol>'+D.top.slice(0,5).map(li).join('')+'</ol>',(e=>e.length?'<p class="p" style="font-size:15px;margin-top:12px">També amb un '+fmt(D.top[4].n)+': '+llistaTxt(e.map(nm))+'.</p>':'')(empat(D)));
  P.push('FINAL');return P;
}
function obreWrapped(y){W={D:dadesAny(y),i:0};W.P=pantalles(W.D);document.body.style.overflow='hidden';pintaW();}
function tancaW(){W=null;document.body.style.overflow='';$('capa').innerHTML='';}
function mouW(d){if(!W)return;W.i=Math.max(0,Math.min(W.P.length-1,W.i+d));pintaW();}
function pintaW(){
  const c=WC[W.i%WC.length],fi=W.P[W.i]==='FINAL';
  $('capa').innerHTML='<div class="wr" role="dialog" aria-label="Wrapped '+W.D.y+'" style="--wb:'+c[0]+';--wi:'+c[1]+'"><div class="pb">'+W.P.map((_,i)=>'<i class="'+(i<=W.i?'f':'')+'"></i>').join('')+'</div><button class="tanca" onclick="tancaW()" aria-label="Tanca">✕</button><button class="zona" aria-label="Anterior" onclick="mouW(-1)"></button>'+(fi?'':'<button class="zona d" aria-label="Següent" onclick="mouW(1)"></button>')+
    '<div class="cos">'+(fi?'<canvas id="wcv" width="1080" height="1620" aria-label="Resum del '+W.D.y+'"></canvas><div class="act" style="justify-content:center"><button class="btn pri" onclick="comparteixW()">Comparteix la imatge</button><button class="btn" style="color:var(--ink)" onclick="W.i=0;pintaW()">Torna a començar</button></div>':W.P[W.i])+'</div></div>';
  if(fi)dibuixaW($('wcv'),W.D);else pintaFotos($('capa'));
}
function dibuixaW(cv,D){
  const c=cv.getContext('2d'),se='ui-serif,"New York",Georgia,serif',sa='-apple-system,system-ui,"Segoe UI",sans-serif',w=1080,m=84;
  const tx=(t,x,y,f,col,al,mw)=>{c.font=f;c.fillStyle=col;c.textAlign=al||'left';if(mw)while(c.measureText(t).width>mw&&t.length>3)t=t.replace(/…$/,'').slice(0,-1).trimEnd()+'…';c.fillText(t,x,y);};
  c.fillStyle='#f3ecdf';c.fillRect(0,0,w,cv.height);c.fillStyle='#4a5c35';c.fillRect(0,0,w,440);
  tx('A taula',m,130,'600 40px '+sa,'#d9e0c4');tx(D.y,m,350,'700 250px '+se,'#f6efdd');
  const cel=[[D.vs.length,D.vs.length===1?'visita':'visites'],[D.ciutats.length,D.ciutats.length===1?'ciutat':'ciutats'],[fmt(D.mitj==null?null:Math.round(D.mitj*10)/10),'nota mitjana']];
  cel.forEach(([n,l],i)=>{const x=m+i*320;tx(String(n),x,585,'700 104px '+se,'#2e281f');tx(l,x,636,'500 34px '+sa,'#5c5142');});
  c.fillStyle='#e0d3bb';c.fillRect(m,690,w-2*m,3);
  tx('Els millors',m,770,'600 38px '+sa,'#9c4f33');
  D.top.slice(0,5).forEach((x,i)=>{const y=850+i*82;tx(x.l.nom,m,y,'700 52px '+se,'#2e281f','left',760);tx(fmt(x.n),w-m,y,'700 52px '+se,'#4a5c35','right');});
  if(empat(D).length)tx('i '+empat(D).length+' més amb un '+fmt(D.top[4].n),m,1216,'500 30px '+sa,'#5c5142');
  c.fillStyle='#e0d3bb';c.fillRect(m,1244,w-2*m,3);
  const f=[D.tipus[0]&&['El que més',D.tipus[0][0]],D.ciutats[0]&&['On més',D.ciutats[0][0]],D.mt[0]&&['Matcha',D.mt.filter(x=>x.n===D.mt[0].n).map(x=>x.l.nom).join(', ')]].filter(Boolean);
  f.forEach(([a,b],i)=>{const y=1320+i*84;tx(a,m,y,'500 36px '+sa,'#5c5142');tx(b,m+260,y,'700 44px '+se,'#2e281f','left',w-2*m-260);});
}
function comparteixW(){
  const nom='wrapped-'+W.D.y+'.png';
  $('wcv').toBlob(async b=>{const f=new File([b],nom,{type:'image/png'});
    if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f]});}catch(e){}return;}baixa(b,nom);},'image/png');
}
document.addEventListener('keydown',e=>{if(!W)return;if(e.key==='Escape')tancaW();else if(e.key==='ArrowRight')mouW(1);else if(e.key==='ArrowLeft')mouW(-1);});
