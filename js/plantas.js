// Mis plantas: el inventario de todo lo que tienes (plantas y árboles juntos, una casilla por planta),
// dónde está, si ya brotó y cuándo se cosecha. La torre hidropónica se dibuja con sus 18 hoyos.
// Cada siembra es un documento de "lotes": {cultivo, n, fecha, donde, torre, brote}. Al sacar plantas baja n (n0 guarda cuántas eran);
// cuando no queda ninguna se le pone `fin` y sale del inventario, pero sigue sirviendo para calcular cuánto rinde.
{
const H=()=>window.HUERTO;
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>{if(!s)return null;const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const addD=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const fcorta=d=>d.getDate()+' '+MES[d.getMonth()];
const hoy0=()=>{const t=new Date();return new Date(t.getFullYear(),t.getMonth(),t.getDate())};
const dias=s=>Math.round((hoy0()-parse(s))/864e5);
const DIB=id=>window.DIBUJO?DIBUJO(id):'';
// días que tarda en brotar la semilla [desde, hasta]
const BROTA={lechuga:[2,8],lechuga_romana:[2,8],lechuga_bola:[2,8],espinaca:[5,14],cilantro:[7,21],tomate:[5,12],chile:[7,21],chile_serrano:[7,21],
 fresa:[14,40],fresas:[14,40],brocoli:[4,10],apio:[14,25],calabacita:[5,10],pepino:[3,10],zanahoria:[10,21],rabano:[3,7],cebolla:[7,14],cebolla_morada:[7,14],cebolla_cambray:[7,14],papa:[14,28]};
const brota=id=>BROTA[id]||[5,15];
const DONDE={esponja:'En esponja',mezcla:'En mezcla',torre:'En la torre',cama:'En el huerto'};
function torres(){const a=H().S.ajustes.find(x=>x.id==='torres');return a&&Array.isArray(a.lista)&&a.lista.length?a.lista:[{id:'t1',nombre:'Torre 1',hoyos:18}]}
const lotes=()=>H().S.lotes.filter(H().viva).sort((a,b)=>(a.fecha||'').localeCompare(b.fecha||''));
const ciclo=id=>{const c=H().S.cultivos.find(x=>x.id===id);return Number(c&&c.dias)||60};
const enTorre=t=>lotes().filter(l=>l.donde==='torre'&&(l.torre||'t1')===t.id);

// cómo da cada planta (su meta o los valores de partida): una sola vez, o por varias semanas
const perf=id=>{const c=H().S.cultivos.find(x=>x.id===id);return window.METAS&&c?METAS.perfilDe(c):{t:'unica'}};
const continua=id=>perf(id).t==='continua';
// hasta cuándo sirve un lote: las que dan por semanas, su temporada y 2 semanas más; las de una sola cosecha, 5 semanas ya listas
function finDe(l){const p=perf(l.cultivo);return addD(addD(parse(l.fecha),ciclo(l.cultivo)),p.t==='continua'?(Number(p.sem)||6)*7+14:35)}
// estado de un lote: esperando que brote, ya debía brotar, no brotó, o creciendo
function estado(l){const d=dias(l.fecha),[a,b]=brota(l.cultivo);
 if(l.brote||l.donde==='torre'||l.donde==='cama'){const ini=parse(l.fecha),cos=addD(ini,ciclo(l.cultivo));if(hoy0()>finDe(l))return{k:'fin',pct:100,cos,txt:continua(l.cultivo)?'Ya dio toda su cosecha. Saca las plantas para volver a sembrar.':'Lleva '+(d-ciclo(l.cultivo))+' días lista y ya se pasó. Sácala para volver a sembrar.'};const pct=Math.max(2,Math.min(100,d/ciclo(l.cultivo)*100));
  return{k:'crece',pct,cos,txt:pct>=100?(continua(l.cultivo)?'Dando cosecha hasta cerca del '+fcorta(addD(finDe(l),-14)):'Lista para cosechar'):'Cosecha cerca del '+fcorta(cos)}}
 if(d<a)return{k:'espera',txt:'Brota en '+(a-d===1?'1 día':(a-d)+' a '+(b-d)+' días')};
 if(hoy0()>finDe(l))return{k:'fin',pct:100,cos:addD(parse(l.fecha),ciclo(l.cultivo)),txt:'Pasó toda su temporada y nunca se anotó si brotó. Quítala para volver a sembrar.'};
 if(d<=b)return{k:'ya',txt:'Ya debería estar brotando ('+a+' a '+b+' días)'};
 return{k:'tarde',txt:'Lleva '+d+' días y no brota. Normal es '+a+' a '+b+'.'}}

// ---- Árboles frutales: cuántos, si son injerto, edad y cómo va la fruta ----
const FRUTA={'':'Sin fruta',flor:'En flor',verde:'Fruta verde',madura:'Fruta lista'};
const EDAD={'':'Edad sin anotar',joven:'Árbol joven',adulto:'Árbol adulto'};
function hojaArbol(id){const {S,esc,openSheet,closeSheet,put,flash}=H();const c=S.cultivos.find(x=>x.id===id);if(!c)return;
 const op=(o,v)=>Object.entries(o).map(([k,t])=>`<option value="${k}" ${k===(v||'')?'selected':''}>${t}</option>`).join('');
 openSheet(`<form id="fArbol"><h2>${esc(c.nombre)}</h2>
  <div class="row"><label>¿Cuántos árboles?<input name="arboles" type="number" min="0" max="50" inputmode="numeric" value="${esc(c.arboles||'')}"></label><label>Edad<select name="edad">${op(EDAD,c.edad)}</select></label></div>
  <label>¿Cómo va la fruta?<select name="fruta">${op(FRUTA,H().frutaDe(c))}</select></label>
  <label class="chk"><input type="checkbox" name="injerto" ${c.injerto?'checked':''}> Es injerto</label>
  <label>Nota<input name="nota" value="${esc(c.nota||'')}" placeholder="Ej. comprados juntos"></label>
  <div class="row" style="margin-top:12px"><button type="button" data-close>Cancelar</button><button class="go">Guardar</button></div></form>`);
 const f=document.getElementById('fArbol');f.addEventListener('submit',e=>{e.preventDefault();const fr=f.fruta.value;
  put('cultivos',c.id,{...c,arboles:Number(f.arboles.value)||0,edad:f.edad.value,fruta:fr,frutaDesde:fr?ymd(hoy0()):'',injerto:f.injerto.checked,nota:f.nota.value.trim()});closeSheet();flash('Guardado: '+c.nombre)})}

// ---- El inventario: una casilla por planta (árboles incluidos), con el total, dónde están y qué sigue ----
let FIL='todo'; // qué parte del inventario se ve
const LUG={sem:['🧽','en semillero',l=>['esponja','mezcla'].includes(l.donde)],tor:['🗼','en torres',l=>l.donde==='torre'],hue:['🟫','en el huerto',l=>l.donde==='cama']};
const cuantas=ls=>ls.reduce((a,l)=>a+(Number(l.n)||0),0);
const pocos=d=>{const n=Math.round((d-hoy0())/864e5);return n<=0?'hoy':n===1?'mañana':n<14?'en '+n+' días':n<60?'en '+Math.round(n/7)+' sem':'en '+Math.round(n/30.4)+' meses'};
// lo más importante de un grupo de siembras de la misma planta
function sigue(ls){const E=ls.map(l=>({l,e:estado(l)}));const pt=new Set(pendTras().map(x=>x.l.id));const de=f=>E.filter(f);
 const lista=de(x=>x.e.k==='crece'&&x.e.pct>=100),fin=de(x=>x.e.k==='fin'),tarde=de(x=>x.e.k==='tarde'),mueve=de(x=>pt.has(x.l.id)),ya=de(x=>x.e.k==='ya');
 const pr=E.map(x=>x.e.cos).filter(Boolean).sort((a,b)=>a-b)[0],cre=de(x=>x.e.k==='crece').sort((a,b)=>b.e.pct-a.e.pct)[0];
 if(lista.length)return{p:0,k:'lista',t:continua(ls[0].cultivo)?'Dando cosecha':'¡Lista para cosechar!',pct:100};
 if(fin.length)return{p:1,k:'fin',t:cuantas(fin.map(x=>x.l))+' ya terminaron',pct:100};
 if(tarde.length)return{p:1,k:'tarde',t:cuantas(tarde.map(x=>x.l))+' sin brotar'};
 if(mueve.length)return{p:2,k:'mueve',t:'Lista para trasplantar',pct:cre&&cre.e.pct};
 if(pr)return{p:3,k:'crece',t:'Cosecha '+pocos(pr),d:pr,pct:cre.e.pct};
 if(ya.length)return{p:4,k:'ya',t:'Está por brotar'};
 const a=E.map(x=>addD(parse(x.l.fecha),brota(x.l.cultivo)[0])).sort((a,b)=>a-b)[0];return{p:5,k:'espera',t:'Brota '+pocos(a)}}
function inventario(){const {S}=H();const L=lotes();const it=[];
 S.cultivos.forEach(c=>{if(c.tipo==='perenne'){const n=Number(c.arboles)||0;if(!n)return;const f=H().frutaDe(c);
   it.push({c,n,arbol:true,lug:[],s:{p:f==='madura'?0:6,k:f==='madura'?'lista':'arbol',t:f?FRUTA[f]:/todo/i.test(c.temporada||'')?'Da todo el año':'Da de '+(c.temporada||'—').toLowerCase()}});return}
  const ls=L.filter(l=>l.cultivo===c.id);if(ls.length)it.push({c,ls})});return it}
function casilla(x,i){const {esc}=H();const k=x.s.k;
 return `<button type="button" class="iv st-${k} ${x.ls&&x.ls.some(l=>l.id===ELEG)?'elegido':''}" ${x.arbol?`data-pl-arbol="${esc(x.c.id)}"`:`data-inv="${esc(x.c.id)}"`} style="--i:${i}" aria-label="${esc(x.c.nombre)}, ${x.n}. ${esc(x.s.t)}">
  <b class="iv-n">${x.n}</b><span class="iv-l" aria-hidden="true">${x.arbol?'🌳':x.lug.map(([g,n])=>`<i>${g}${x.lug.length>1?n:''}</i>`).join('')}</span><span class="iv-d">${DIB(x.c.id)}</span>
  <span class="iv-c">${esc(x.c.nombre)}</span><span class="iv-s">${esc(x.s.t)}</span><span class="iv-b">${x.s.pct!=null?`<u style="width:${x.s.pct}%"></u>`:''}</span></button>`}
// las siembras de una planta, una por renglón; si solo hay una se abre directo
function verPlanta(cid){const {esc,cname,openSheet}=H();const f=LUG[FIL];const ls=lotes().filter(l=>l.cultivo===cid&&(!f||f[2](l)));if(!ls.length)return;
 if(ls.length===1){examinar(ls[0].id);return}
 openSheet(`<div class="iexam"><div class="ix-luz"><span class="ix-d">${DIB(cid)}</span><b class="ix-n">×${cuantas(ls)}</b></div><h2>${esc(cname(cid))}</h2><p class="ix-donde">${ls.length} siembras · toca una para ver qué puedes hacer</p>
  <div class="ivl">${ls.map(l=>{const e=estado(l);return `<button type="button" data-slot="${esc(l.id)}" class="st-${e.k}"><b>${l.n}</b><span>${l.donde==='torre'?esc((torres().find(t=>t.id===(l.torre||'t1'))||{nombre:'En la torre'}).nombre):DONDE[l.donde]||''} · del ${fcorta(parse(l.fecha))}<small>${esc(e.txt)}</small></span><i aria-hidden="true">›</i></button>`}).join('')}</div>
  <button type="button" class="ix-x" data-close>Cerrar</button></div>`);window.FX&&FX.play('sel')}
// pasar plantas que ya brotaron a una torre o al huerto (todas o unas cuantas)
function trasplantar(id){const {S,esc,cname,openSheet,closeSheet,put,del,uid,flash}=H();const l=S.lotes.find(x=>x.id===id);if(!l)return;
 const T=(SIN_TORRE.has(l.cultivo)?[]:torres()).map(t=>({...t,libres:t.hoyos-enTorre(t).reduce((a,x)=>a+Number(x.n||0),0)}));const t0=como(l.cultivo)[1]==='torre'?T.find(t=>t.libres>0):null;
 openSheet(`<form id="fTras"><div class="fc-cab"><span class="pico">${DIB(l.cultivo)}</span><h2>Trasplantar ${esc(cname(l.cultivo)).toLowerCase()}</h2></div>
  <p class="sub">Tienes ${l.n} ${DONDE[l.donde].toLowerCase()}.</p>
  <div class="row"><label>¿Cuántas?<input name="n" type="number" min="1" max="${l.n}" inputmode="numeric" required value="${Math.min(l.n,t0?t0.libres:l.n)}"></label>
  <label>¿A dónde?<select name="a">${T.map(t=>`<option value="torre:${esc(t.id)}" ${t.libres?t0&&t0.id===t.id?'selected':'':'disabled'}>${esc(t.nombre)} · ${t.libres} libres</option>`).join('')}<option value="cama" ${t0?'':'selected'}>Al huerto (cama)</option></select></label></div>
  <div class="row" style="margin-top:12px"><button type="button" data-close>Cancelar</button><button class="go">Trasplantar</button></div></form>`);
 const f=document.getElementById('fTras');
 f.addEventListener('submit',e=>{e.preventDefault();const n=Math.min(l.n,Number(f.n.value)||0);if(!n)return;const[dn,tid]=f.a.value.split(':');
  if(dn==='torre'){const t=T.find(x=>x.id===tid);if(n>t.libres){flash('En '+t.nombre+' solo caben '+t.libres+'.');return}}
  const hoy=ymd(hoy0());put('lotes',uid(),{cultivo:l.cultivo,n,n0:n,fecha:l.fecha,donde:dn,torre:dn==='torre'?tid:'',brote:l.brote||hoy,trasplante:hoy,ts:Date.now()});
  if(n>=l.n)del('lotes',l.id);else put('lotes',l.id,{...l,n:l.n-n,n0:(l.n0||l.n)-n});
  closeSheet();flash(n+' '+cname(l.cultivo).toLowerCase()+' '+(dn==='torre'?'a '+T.find(x=>x.id===tid).nombre:'al huerto'));window.FX&&FX.play('ok')})}

// ===== Inventario: casillas como de videojuego, examinar y colocar en la torre hoyo por hoyo =====
let ELEG=null; // casilla elegida para colocar en la torre (id del lote)
// qué lote ocupa cada hoyo: primero los que tienen hoyo fijo (pos), luego los demás en orden
function mapaTorre(t){const M=Array(t.hoyos).fill(null);const ls=enTorre(t);
 ls.forEach(l=>(Array.isArray(l.pos)?l.pos:[]).forEach(i=>{if(i<t.hoyos&&!M[i])M[i]=l}));
 ls.forEach(l=>{let falta=Number(l.n||0)-(Array.isArray(l.pos)?l.pos.filter(i=>i<t.hoyos).length:0);for(let i=0;i<t.hoyos&&falta>0;i++)if(!M[i]){M[i]=l;falta--}});return M}
function torreHTML(t){const {esc,cname}=H();const M=mapaTorre(t);const libres=M.filter(x=>!x).length;const cnt={};M.forEach(l=>{if(l)cnt[l.cultivo]=(cnt[l.cultivo]||0)+1});
 const el=ELEG&&H().S.lotes.find(x=>x.id===ELEG);
 const celdas=M.map((l,i)=>l?`<button type="button" class="hoyo" data-hoyo="${esc(t.id)}:${i}" aria-label="${esc(cname(l.cultivo))}, hoyo ${i+1}" style="--i:${i}">${DIB(l.cultivo)}</button>`
  :`<button type="button" class="hoyo vacio ${el?'meta':''}" data-hoyo="${esc(t.id)}:${i}" aria-label="Hoyo ${i+1} libre" style="--i:${i}"></button>`).join('');
 return `<div class="tcard ${el&&libres?'colocando':''}"><div class="torre" style="--cols:${Math.max(3,Math.ceil(t.hoyos/6))}"><i class="t-tapa"></i><div class="t-cuerpo">${celdas}</div><i class="t-base"></i></div>
  <div class="tinfo"><button type="button" class="tnom" data-pl-torre="${esc(t.id)}" aria-label="Editar ${esc(t.nombre)}">${esc(t.nombre)} <small>✎</small></button>
  <span class="sub"><b>${t.hoyos-libres}</b> de ${t.hoyos} hoyos ocupados</span><div class="tmeter"><i style="width:${(t.hoyos-libres)/t.hoyos*100}%"></i></div>
  <ul>${Object.entries(cnt).map(([id,n])=>`<li><span class="ti">${DIB(id)}</span><b>${n}</b> ${esc(cname(id))}</li>`).join('')}${libres?`<li class="libre"><span class="ti"></span><b>${libres}</b> ${libres===1?'hoyo libre':'hoyos libres'}</li>`:''}</ul>
  ${el&&libres?`<button type="button" class="go" data-llenar="${esc(t.id)}">Llenar los ${Math.min(libres,el.n)} libres</button>`:''}</div></div>`}
function panel(){const {S,esc,cname}=H();const L=lotes();const T=inventario();
 const el=ELEG&&S.lotes.find(x=>x.id===ELEG);if(ELEG&&!el)ELEG=null;
 const arb=T.filter(x=>x.arbol).reduce((a,x)=>a+x.n,0);const N={todo:cuantas(L)+arb,sem:cuantas(L.filter(LUG.sem[2])),tor:cuantas(L.filter(LUG.tor[2])),hue:cuantas(L.filter(LUG.hue[2])),arb};
 if(!N[FIL]&&FIL!=='tor')FIL='todo';
 const banner=el?`<div class="ibanner"><span class="pico">${DIB(el.cultivo)}</span><div><b>Llevas ${el.n} ${esc(cname(el.cultivo).toLowerCase())}</b><small>Toca un hoyo libre de la torre para ponerla ahí</small></div><button type="button" class="x" data-soltar>Listo</button></div>`:'';
 const fil=[['todo','','En total'],['sem','🧽','Semillero'],['tor','🗼','Torres'],['hue','🟫','Huerto'],['arb','🌳',arb===1?'Árbol':'Árboles']].filter(([k])=>N[k]||k==='todo'||k==='tor')
  .map(([k,g,t])=>`<button type="button" data-fil="${k}" aria-pressed="${FIL===k}"><b>${N[k]}</b><span>${g} ${t}</span></button>`).join('');
 const xs=T.map(x=>{if(x.arbol)return FIL==='todo'||FIL==='arb'?x:null;const ls=LUG[FIL]?x.ls.filter(LUG[FIL][2]):FIL==='todo'?x.ls:[];if(!ls.length)return null;
   return{...x,ls,n:cuantas(ls),s:sigue(ls),lug:Object.values(LUG).map(([g,,f])=>[g,cuantas(ls.filter(f))]).filter(y=>y[1])}}).filter(Boolean)
  .sort((a,b)=>a.s.p-b.s.p||(a.s.d||0)-(b.s.d||0)||a.c.nombre.localeCompare(b.c.nombre));
 const tor=`<div class="itorres">${torres().map(torreHTML).join('')}</div>${FIL==='tor'?'<div class="opts"><button type="button" data-pl-torre="nueva">+ Otra torre</button></div>':''}`;
 return `<div class="plantas inv">${T.length?`<div class="ifil" role="group" aria-label="Qué parte del inventario ver">${fil}</div>`:''}${banner}
  <div class="ivg">${xs.map(casilla).join('')}<button type="button" class="iv mas" data-pl-nuevo="esponja" style="--i:${xs.length}"><span class="iv-d">+</span><span class="iv-c">Agregar</span><span class="iv-s">algo que ya tienes</span></button></div>
  ${FIL==='todo'||FIL==='tor'||el?tor:''}</div>`}

// examinar una casilla: grande, con todo lo que hay que saber y lo que puedes hacer
function examinar(id,hoyo){const {S,esc,cname,openSheet}=H();const l=S.lotes.find(x=>x.id===id);if(!l)return;const e=estado(l);const d=dias(l.fecha);const [a,b]=brota(l.cultivo);
 const donde=l.donde==='torre'?'En '+esc((torres().find(t=>t.id===(l.torre||'t1'))||{nombre:'la torre'}).nombre)+(hoyo!=null?' · hoyo '+(hoyo+1):''):DONDE[l.donde]||'';
 const acc=[];
 if(!['crece','fin'].includes(e.k))acc.push(`<button type="button" class="go" data-ex="brote" data-id="${esc(l.id)}">🌱 Ya brotó</button>`);
 if(e.k==='tarde')acc.push(`<button type="button" class="x" data-ex="fallo" data-id="${esc(l.id)}">No salió</button>`);
 if(['esponja','mezcla'].includes(l.donde)&&l.brote){const t=como(l.cultivo)[1]==='torre',m=[`<button type="button" class="${t?'go':''}" data-ex="mover" data-id="${esc(l.id)}">🗼 Mover a la torre</button>`,`<button type="button" class="${t?'':'go'}" data-ex="huerto" data-id="${esc(l.id)}">Pasar al huerto</button>`];acc.push(...(SIN_TORRE.has(l.cultivo)?m.slice(1):t?m:m.reverse()))}
 const sola=l.donde==='torre'&&hoyo!=null&&!continua(l.cultivo)&&perf(l.cultivo).u!=='kg';
 if(e.k==='crece'&&e.pct>=60)acc.push(`<button type="button" class="go" data-ex="${sola?'cosechar':'cosecha'}" data-id="${esc(l.id)}" ${sola?`data-h="${hoyo}"`:''}>🧺 ${sola?'Cosechar esta':'Anotar cosecha'}</button>`);
 if(['torre','cama'].includes(l.donde)||e.k==='fin')acc.push(`<button type="button" class="${e.k==='fin'?'go':''}" data-ex="sacar" data-id="${esc(l.id)}" ${hoyo!=null?`data-h="${hoyo}"`:''}>${hoyo!=null?'Sacar esta planta':l.n===1?'Ya la saqué':'Ya saqué las '+l.n}</button>`);
 acc.push(`<button type="button" data-ex="editar" data-id="${esc(l.id)}">Editar</button>`);
 openSheet(`<div class="iexam st-${e.k}"><div class="ix-luz"><span class="ix-d">${DIB(l.cultivo)}</span><b class="ix-n">×${hoyo!=null?1:l.n}</b></div>
  <h2>${esc(cname(l.cultivo))}</h2><p class="ix-donde">${donde}</p>
  <div class="ix-datos"><div><small>Sembrada</small><b>${fcorta(parse(l.fecha))}</b><span>${d===0?'hoy':d===1?'ayer':'hace '+d+' días'}</span></div>
   <div><small>${e.cos?'Cosecha':'Brota en'}</small><b>${e.cos?fcorta(e.cos):a+'–'+b+' días'}</b><span>${e.cos?(e.k==='fin'?'ya pasó':e.pct>=100?'¡ya!':Math.max(0,Math.round((e.cos-hoy0())/864e5))+' días'):l.brote?'ya brotó':'aún no'}</span></div></div>
  ${e.k==='crece'?`<div class="pbar big ix-bar"><i style="width:${e.pct}%"></i><em>${Math.round(e.pct)}%</em></div>`:''}
  <p class="ix-msg">${e.txt}</p>
  <div class="ix-acc">${acc.join('')}</div><button type="button" class="ix-x" data-close>Cerrar</button></div>`);window.FX&&FX.play('sel')}

// poner UNA planta del lote elegido en un hoyo de la torre
function colocar(srcId,tid,i){const {S,put,del,uid,cname}=H();const src=S.lotes.find(x=>x.id===srcId);const t=torres().find(x=>x.id===tid);if(!src||!t)return false;
 if(mapaTorre(t)[i])return false;const hoy=ymd(hoy0());
 const dst=enTorre(t).find(l=>l.cultivo===src.cultivo&&l.fecha===src.fecha&&Array.isArray(l.pos));
 if(dst)put('lotes',dst.id,{...dst,n:Number(dst.n)+1,n0:(dst.n0||Number(dst.n))+1,pos:[...dst.pos,i]});
 else put('lotes',uid(),{cultivo:src.cultivo,n:1,n0:1,fecha:src.fecha,donde:'torre',torre:tid,brote:src.brote||hoy,trasplante:hoy,pos:[i],ts:Date.now()});
 if(Number(src.n)<=1){del('lotes',src.id);ELEG=null}else put('lotes',src.id,{...src,n:Number(src.n)-1,n0:(src.n0||Number(src.n))-1});return true}

// ---- Sacar plantas: lo que se cosecha entero o ya terminó deja libre su lugar, y Sembrar lo vuelve a pedir ----
function baja(l,k,fecha,hoyo){const {S,put}=H();const n=Math.max(0,Number(l.n)-k),o={...l,n,n0:l.n0||Number(l.n)};
 if(Array.isArray(l.pos))o.pos=hoyo!=null?l.pos.filter(p=>p!==hoyo):l.pos.slice(0,n);
 if(!n)o.fin=fecha||ymd(hoy0());put('lotes',l.id,o);
 // cama vacía: la salud, la etapa y los frutos eran de las plantas que ya no están
 if(!n&&l.donde==='cama'&&!lotes().some(x=>x.cultivo===l.cultivo&&x.donde==='cama'))S.camas.filter(b=>b.cultivo===l.cultivo&&(b.frutos||b.etapa||b.salud&&b.salud!=='sana')).forEach(b=>put('camas',b.id,{...b,frutos:0,etapa:'',salud:'sana'}))}
const sacables=id=>{const L=lotes().filter(l=>l.cultivo===id&&['crece','fin'].includes(estado(l).k)),R=L.filter(l=>estado(l).pct>=95);return R.length?R:L};
// saca n plantas empezando por las más viejas
function sacar(id,n,fecha){let q=n;for(const l of sacables(id)){if(q<=0)break;const k=Math.min(q,Number(l.n)||0);baja(l,k,fecha);q-=k}return n-q}

function hoja(id,donde,torre){const {S,esc,cname,openSheet,closeSheet,put,del,uid,flash}=H();const l=id?S.lotes.find(x=>x.id===id):null;
 const cs=S.cultivos.filter(c=>c.tipo!=='perenne').sort((a,b)=>a.nombre.localeCompare(b.nombre));const T=torres();const v=l||{cultivo:'',n:'',fecha:ymd(hoy0()),donde:donde||'esponja',torre:torre||'t1',brote:''};
 const libres=t=>t.hoyos-enTorre(t).filter(x=>!l||x.id!==l.id).reduce((a,x)=>a+Number(x.n||0),0);
 openSheet(`<form id="fLote"><h2>${l?esc(cname(l.cultivo)):'Anotar siembra'}</h2>
  <label>¿Qué sembraste?<select name="cultivo" required><option value="">Elige…</option>${cs.map(c=>`<option value="${esc(c.id)}" ${c.id===v.cultivo?'selected':''}>${esc(c.nombre)}</option>`).join('')}</select></label>
  <div class="row"><label>¿Cuántas?<input name="n" type="number" min="1" max="500" inputmode="numeric" required value="${esc(v.n)}"></label><label>¿Cuándo?<input name="fecha" type="date" required value="${esc(v.fecha)}"></label></div>
  <label>¿Dónde?<select name="donde"><option value="esponja">En esponja (germinando)</option><option value="mezcla">En mezcla o maceta</option>${T.map(t=>`<option value="torre:${esc(t.id)}">${esc(t.nombre)} · ${libres(t)} hoyos libres</option>`).join('')}<option value="cama">En el huerto (cama)</option></select></label>
  <label class="chk"><input type="checkbox" name="brote" ${v.brote?'checked':''}> Ya brotó</label>
  <div class="row" style="margin-top:12px">${l?'<button type="button" class="x" data-pl-borra>Borrar</button>':''}<button type="button" data-close>Cancelar</button><button class="go">Guardar</button></div></form>`);
 const f=document.getElementById('fLote');f.donde.value=v.donde==='torre'?'torre:'+(v.torre||'t1'):v.donde;
 // las que no van en torre no la ofrecen, salvo que esta siembra ya esté en una
 const sinTorre=()=>{const no=SIN_TORRE.has(f.cultivo.value)&&!(l&&l.donde==='torre'&&l.cultivo===f.cultivo.value);
  f.donde.querySelectorAll('[value^="torre:"]').forEach(o=>{o.hidden=o.disabled=no});if(no&&f.donde.value.startsWith('torre:')||!f.donde.value)f.donde.value='cama'};
 sinTorre();f.cultivo.addEventListener('change',sinTorre);
 const b=f.querySelector('[data-pl-borra]');if(b)b.addEventListener('click',()=>{if(confirm('¿Borrar esta siembra?')){del('lotes',l.id);closeSheet()}});
 f.addEventListener('submit',e=>{e.preventDefault();const[dn,tid]=f.donde.value.split(':');const n=Number(f.n.value);
  if(dn==='torre'){const t=T.find(x=>x.id===tid);if(t&&n>libres(t)){flash('En '+t.nombre+' solo quedan '+libres(t)+' hoyos libres.');return}}
  const o={...(l||{}),cultivo:f.cultivo.value,n,n0:n,fecha:f.fecha.value,donde:dn,torre:dn==='torre'?tid:'',brote:f.brote.checked?(v.brote||ymd(hoy0())):'',ts:(l&&l.ts)||Date.now()};delete o.id;if(Array.isArray(o.pos)){if(dn==='torre'&&tid===(l.torre||'t1'))o.pos=o.pos.slice(0,n);else delete o.pos}
  put('lotes',l?l.id:uid(),o);
  closeSheet();flash('Anotado: '+n+' '+cname(o.cultivo).toLowerCase())})}

// agregar o cambiar una torre (nombre y número de hoyos)
function hojaTorre(id){const {S,esc,openSheet,closeSheet,put,flash}=H();const T=torres();const t=T.find(x=>x.id===id);
 const nueva=!t;const v=t||{id:'t'+(Math.max(0,...T.map(x=>Number(String(x.id).slice(1))||0))+1),nombre:'Torre '+(T.length+1),hoyos:18};
 const usados=enTorre(v).reduce((a,l)=>a+Number(l.n||0),0);
 openSheet(`<form id="fTorre"><h2>${nueva?'Otra torre':esc(v.nombre)}</h2>
  <div class="row"><label>Nombre<input name="nombre" required value="${esc(v.nombre)}"></label><label>Hoyos<input name="hoyos" type="number" min="${Math.max(3,usados)}" max="120" inputmode="numeric" required value="${v.hoyos}"></label></div>
  ${usados?`<p class="sub">Tiene ${usados} plantas: no puede tener menos hoyos.</p>`:''}
  <div class="row" style="margin-top:12px">${!nueva&&!usados&&T.length>1?'<button type="button" class="x" data-quita>Quitar torre</button>':''}<button type="button" data-close>Cancelar</button><button class="go">Guardar</button></div></form>`);
 const f=document.getElementById('fTorre');const guarda=lista=>{const a=S.ajustes.find(x=>x.id==='torres')||{};put('ajustes','torres',{...a,lista})};
 const q=f.querySelector('[data-quita]');if(q)q.addEventListener('click',()=>{guarda(T.filter(x=>x.id!==v.id));closeSheet()});
 f.addEventListener('submit',e=>{e.preventDefault();const o={id:v.id,nombre:f.nombre.value.trim()||v.nombre,hoyos:Math.max(usados,Number(f.hoyos.value)||18)};
  guarda(nueva?[...T,o]:T.map(x=>x.id===o.id?o:x));closeSheet();flash(o.nombre+': '+o.hoyos+' hoyos')})}


// para la lista "Hoy" del modo General
// (una línea por planta: lo que no brotó, lo que ya se trasplanta y lo que ya terminó)
function avisos(){const {cname,esc}=H();const L=lotes(),out=[];
 const junta=(ls,f,muchas,chip)=>{const ids=[...new Set(ls.map(l=>l.cultivo))];
  // más de 3 a la vez: un solo renglón, para que la lista de Hoy no se vuelva interminable
  if(ids.length>3){out.push({id:ids[0],a:'data-ir="plantas"',t:muchas(ids.length),s:ids.map(i=>cname(i).toLowerCase()).join(', '),chip});return}
  ids.forEach(id=>{const xs=ls.filter(l=>l.cultivo===id);out.push({id,a:`data-inv="${esc(id)}"`,...f(cname(id).toLowerCase(),xs,cuantas(xs))})})};
 junta(L.filter(l=>estado(l).k==='tarde'),(nom,xs,n)=>({t:nom.replace(/^./,m=>m.toUpperCase())+' no ha brotado',s:n+' sin brotar · lleva '+dias(xs[0].fecha)+' días',chip:'Revisa'}),n=>'Dime si ya brotaron '+n+' cultivos','Revisa');
 junta(pendTras().map(x=>x.l),(nom,xs,n)=>({t:'Trasplanta '+n+(n===1?' planta de ':' plantas de ')+nom,s:como(xs[0].cultivo)[1]==='torre'&&libresTorres()?'A la torre':H().S.camas.some(b=>b.cultivo===xs[0].cultivo)?'A su cama del huerto':'Al huerto: las torres están llenas',chip:'Trasplante'}),n=>n+' cultivos listos para trasplantar','Trasplante');
 junta(L.filter(l=>estado(l).k==='fin'),(nom,xs,n)=>({t:n===1?'Saca la planta de '+nom:'Saca las '+n+' plantas de '+nom,s:!xs[0].brote?'Nunca se anotó si brotaron':continua(xs[0].cultivo)?'Ya dieron toda su cosecha':'Ya se pasaron de su fecha',chip:'Terminó'}),n=>'Saca las plantas de '+n+' cultivos','Terminó');
 return out}

document.addEventListener('click',e=>{const b=e.target.closest('[data-pl-nuevo],[data-pl-edit],[data-pl-torre],[data-pl-arbol],[data-pl-tras]');if(!b)return;
 if(b.dataset.plTras){trasplantar(b.dataset.plTras);return}
 if(b.dataset.plArbol){hojaArbol(b.dataset.plArbol);return}
 if(b.dataset.plTorre){hojaTorre(b.dataset.plTorre==='nueva'?null:b.dataset.plTorre);return}
 if(b.dataset.plNuevo){hoja(null,b.dataset.plNuevo,b.dataset.torre);return}
 if(b.dataset.plEdit){hoja(b.dataset.plEdit);return}});

// para la pestaña Cosechar: cada lote que ya brotó, con su fecha de cosecha
function porCosechar(){return lotes().filter(l=>!['tarde','fin'].includes(estado(l).k)).map(l=>({id:l.cultivo,n:Number(l.n)||0,donde:estado(l).k!=='crece'?'germinando '+(l.donde==='mezcla'?'en mezcla':'en esponja'):l.donde==='torre'?'en '+((torres().find(t=>t.id===(l.torre||'t1'))||{nombre:'la torre'}).nombre):(DONDE[l.donde]||'').toLowerCase(),fecha:addD(parse(l.fecha),ciclo(l.cultivo)),pct:estado(l).pct}))}
const tiene=id=>H().S.lotes.some(l=>l.cultivo===id);
// cómo se siembra cada planta: [dónde empieza, a dónde va, días hasta trasplantar]
const COMO={lechuga:['esponja','torre',21],lechuga_romana:['esponja','torre',21],lechuga_bola:['esponja','torre',21],espinaca:['esponja','torre',21],cilantro:['esponja','torre',21],
 fresa:['esponja','torre',45],apio:['esponja','torre',50],brocoli:['esponja','cama',28],tomate:['esponja','cama',35],chile:['esponja','cama',45],chile_serrano:['esponja','cama',45],
 zanahoria:['cama'],rabano:['cama'],papa:['cama'],cebolla:['cama'],cebolla_morada:['cama'],
 // pepino y calabacita resienten que les muevan las raíces: pasan jóvenes y con todo y esponja
 cebolla_cambray:['esponja','cama',42],calabacita:['esponja','cama',21],pepino:['esponja','cama',21]};
// se pueden dar en torre pero ahí rinden poco: van a tierra y la app no les ofrece torre (lo que ya esté en una torre se queda ahí)
const SIN_TORRE=new Set(['chile','chile_serrano','tomate','pepino','calabacita','brocoli','cebolla_cambray']);
// si la planta tiene su cama en la foto, del semillero va a su cama; las que no (las lechugas) van a la torre
const como=id=>{const k=COMO[id]||['esponja','cama',30];return k[1]==='torre'&&H().S.camas.some(b=>b.cultivo===id)?[k[0],'cama',k[2]]:k};
const libresTorres=()=>torres().reduce((a,t)=>a+Math.max(0,t.hoyos-enTorre(t).reduce((s,x)=>s+Number(x.n||0),0)),0);
// lo que ya está listo para pasar de la esponja a la torre o al huerto
function pendTras(){return lotes().filter(l=>['esponja','mezcla'].includes(l.donde)&&l.brote&&como(l.cultivo)[2]&&dias(l.fecha)>=como(l.cultivo)[2]).map(l=>({l,a:como(l.cultivo)[1]==='torre'&&libresTorres()?'torre':'cama'}))}
document.addEventListener('click',e=>{const {S,put,uid,cname,closeSheet,flash,render}=H();
 const fi=e.target.closest('[data-fil]');if(fi){FIL=fi.dataset.fil;window.FX&&FX.play('tic');render();return}
 const iv=e.target.closest('[data-inv]');if(iv){ELEG=null;verPlanta(iv.dataset.inv);return}
 const sl=e.target.closest('[data-slot]');if(sl){if(ELEG&&ELEG!==sl.dataset.slot){ELEG=null}examinar(sl.dataset.slot);return}
 const ho=e.target.closest('[data-hoyo]');if(ho){const[tid,i]=ho.dataset.hoyo.split(':');const t=torres().find(x=>x.id===tid);const l=t&&mapaTorre(t)[Number(i)];
  if(l){examinar(l.id,Number(i));return}
  if(!ELEG){window.FX&&FX.play('nope');ho.classList.remove('nope');void ho.offsetWidth;ho.classList.add('nope');flash('Hoyo libre. Para llenarlo, toca una planta que ya brotó y elige "Mover a la torre".',4500);return}
  if(colocar(ELEG,tid,Number(i))){window.FX&&FX.play('colocar');setTimeout(()=>{const n=document.querySelector(`[data-hoyo="${tid}:${i}"]`);if(n){n.classList.add('recien');window.CELEBRA&&CELEBRA(n,6)}},60)}return}
 const ll=e.target.closest('[data-llenar]');if(ll&&ELEG){const t=torres().find(x=>x.id===ll.dataset.llenar);let k=0;const M=mapaTorre(t);M.forEach((x,i)=>{if(!x&&ELEG&&colocar(ELEG,t.id,i))k++});window.FX&&FX.play('colocar');flash(k+' plantas a '+t.nombre);return}
 if(e.target.closest('[data-soltar]')){ELEG=null;window.FX&&FX.play('cerrar');render();return}
 const x=e.target.closest('[data-ex]');if(!x)return;const l=S.lotes.find(y=>y.id===x.dataset.id);if(!l)return;const k=x.dataset.ex;
 if(k==='brote'){put('lotes',l.id,{...l,brote:ymd(hoy0())});closeSheet();window.FX&&FX.play('ok');flash('¡'+cname(l.cultivo)+' brotó!')}
 else if(k==='fallo'){if(confirm('¿Quitar estas '+l.n+' semillas?')){put('lotes',l.id,{...l,fallo:ymd(hoy0())});closeSheet()}}
 else if(k==='mover'){if(!libresTorres()){window.FX&&FX.play('nope');flash('Tus torres están llenas. Agrega otra torre o pásalas al huerto.');return}ELEG=l.id;closeSheet();window.FX&&FX.play('sel');render();setTimeout(()=>{const t=document.querySelector('.tcard.colocando');t&&t.scrollIntoView({behavior:'smooth',block:'center'})},120)}
 else if(k==='huerto'){closeSheet();trasplantar(l.id)}
 else if(k==='cosecha'){closeSheet();METAS.cosechar(l.cultivo)}
 else if(k==='sacar'){const h=x.dataset.h!=null?Number(x.dataset.h):null,n=h!=null?1:Number(l.n);if(estado(l).k!=='fin'&&!confirm(n===1?'¿Sacar esta planta?':'¿Sacar las '+n+' plantas?'))return;
  baja(l,n,null,h);closeSheet();window.FX&&FX.play('ok');flash((n===1?'Sacaste 1 planta de ':'Sacaste '+n+' plantas de ')+cname(l.cultivo).toLowerCase()+'. Ya hay lugar para sembrar.',5000)}
 else if(k==='editar'){closeSheet();hoja(l.id)}
 else if(k==='cosechar'){const i=Number(x.dataset.h);const u=perf(l.cultivo).u||'pieza';
  const antes={...l};window.deshacerTambien&&deshacerTambien(()=>put('lotes',antes.id,antes)); // Deshacer regresa la planta a su hoyo
  put('cosechas',uid(),{cultivo:l.cultivo,fecha:ymd(hoy0()),cant:1,unidad:u,kg:0,nota:'De la torre',ts:Date.now()});
  baja(l,1,null,i);
  closeSheet();window.FX&&FX.play('cosecha');setTimeout(()=>window.CELEBRA&&CELEBRA(document.getElementById('side'),16),80);flash('¡Cosechaste 1 '+cname(l.cultivo).toLowerCase()+'! El hoyo quedó libre.')}});
// cuántas plantas cuentan como tuyas: vivas y que todavía den
const cuenta=id=>cuantas(lotes().filter(l=>l.cultivo===id&&estado(l).k!=='fin'));
window.PLANTAS={estado,cuenta,sacar,sacables,panel,avisos,torres,porCosechar,tiene,como,pendTras,libresTorres,brota};
}
