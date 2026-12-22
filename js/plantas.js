// Mis plantas: lo que está sembrado ahora (en esponja, en mezcla, en la torre o en la cama),
// si ya brotó y cuándo se cosecha. La torre hidropónica se dibuja con sus 18 hoyos.
// Cada siembra es un documento de "lotes": {cultivo, n, fecha, donde, torre, brote}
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
const lotes=()=>H().S.lotes.filter(l=>!l.fallo).sort((a,b)=>(a.fecha||'').localeCompare(b.fecha||''));
const ciclo=id=>{const c=H().S.cultivos.find(x=>x.id===id);return Number(c&&c.dias)||60};
const enTorre=t=>lotes().filter(l=>l.donde==='torre'&&(l.torre||'t1')===t.id);

// estado de un lote: esperando que brote, ya debía brotar, no brotó, o creciendo
function estado(l){const d=dias(l.fecha),[a,b]=brota(l.cultivo);
 if(l.brote||l.donde==='torre'||l.donde==='cama'){const ini=parse(l.fecha),cos=addD(ini,ciclo(l.cultivo));const pct=Math.max(2,Math.min(100,d/ciclo(l.cultivo)*100));
  return{k:'crece',pct,cos,txt:pct>=100?'Lista para cosechar':'Cosecha cerca del '+fcorta(cos)}}
 if(d<a)return{k:'espera',txt:'Brota en '+(a-d===1?'1 día':(a-d)+' a '+(b-d)+' días')};
 if(d<=b)return{k:'ya',txt:'Ya debería estar brotando ('+a+' a '+b+' días)'};
 return{k:'tarde',txt:'Lleva '+d+' días y no brota. Normal es '+a+' a '+b+'.'}}

function torreHTML(t){const {esc,cname}=H();const hs=[];enTorre(t).forEach(l=>{for(let i=0;i<l.n&&hs.length<t.hoyos;i++)hs.push(l.cultivo)});
 const libres=t.hoyos-hs.length;const cnt={};hs.forEach(id=>cnt[id]=(cnt[id]||0)+1);
 const celdas=[...Array(t.hoyos)].map((_,i)=>hs[i]?`<span class="hoyo" title="${esc(cname(hs[i]))}" style="--i:${i}">${DIB(hs[i])}</span>`:`<span class="hoyo vacio" style="--i:${i}"></span>`).join('');
 return `<div class="tcard"><div class="torre" aria-hidden="true"><i class="t-tapa"></i><div class="t-cuerpo">${celdas}</div><i class="t-base"></i></div>
  <div class="tinfo"><button type="button" class="tnom" data-pl-torre="${esc(t.id)}" aria-label="Editar ${esc(t.nombre)}">${esc(t.nombre)} <small>✎</small></button><span class="sub">${hs.length} de ${t.hoyos} hoyos con planta</span>
  <ul>${Object.entries(cnt).map(([id,n])=>`<li><span class="ti">${DIB(id)}</span><b>${n}</b> ${esc(cname(id))}</li>`).join('')}${libres?`<li class="libre"><span class="ti"></span><b>${libres}</b> ${libres===1?'hoyo libre':'hoyos libres'}</li>`:''}</ul>
  ${libres?`<button type="button" class="go" data-pl-nuevo="torre" data-torre="${esc(t.id)}">+ Poner en la torre</button>`:''}</div></div>`}

function fila(l,i){const {esc,cname}=H();const e=estado(l);const d=dias(l.fecha);
 const btn=e.k==='crece'?(['esponja','mezcla'].includes(l.donde)?`<button type="button" data-pl-tras="${esc(l.id)}">Trasplantar</button>`:''):`<button type="button" class="${e.k==='espera'?'':'go'}" data-pl-brote="${esc(l.id)}">Ya brotó</button>${e.k==='tarde'?`<button type="button" class="x" data-pl-fallo="${esc(l.id)}">No salió</button>`:''}`;
 return `<div class="lrow st-${e.k}" style="--i:${i}"><button type="button" class="lmain" data-pl-edit="${esc(l.id)}" aria-label="Editar ${esc(cname(l.cultivo))}">
  <span class="pico">${DIB(l.cultivo)}<b class="pbadge">${l.n}</b></span>
  <span class="pnom">${esc(cname(l.cultivo))}<small>${l.donde==='torre'?'En '+esc((torres().find(t=>t.id===(l.torre||'t1'))||{nombre:'la torre'}).nombre):DONDE[l.donde]||''} · sembrada el ${fcorta(parse(l.fecha))} (${d===0?'hoy':d===1?'ayer':'hace '+d+' días'})</small>
  <small class="lmsg">${e.txt}</small>${e.k==='crece'?`<span class="pbar"><i style="width:${e.pct}%"></i></span>`:''}</span></button>${btn?`<div class="lacc">${btn}</div>`:''}</div>`}

// ---- Árboles frutales: cuántos, si son injerto, edad y cómo va la fruta ----
const FRUTA={'':'Sin fruta',flor:'En flor',verde:'Fruta verde',madura:'Fruta lista'};
const EDAD={'':'Edad sin anotar',joven:'Árbol joven',adulto:'Árbol adulto'};
function arboles(){const {S,esc}=H();const as=S.cultivos.filter(c=>c.tipo==='perenne').sort((a,b)=>(Number(b.arboles)||0)-(Number(a.arboles)||0)||a.nombre.localeCompare(b.nombre));if(!as.length)return'';
 return `<div class="sec">Árboles frutales</div><div class="llist">${as.map((c,i)=>{const n=Number(c.arboles)||0;const f=c.fruta||'';
  const linea=[n?n+(n===1?' árbol':' árboles'):'',c.injerto?'injerto':'',c.edad?c.edad:''].filter(Boolean).join(' · ')||'Sin datos todavía';
  const msg=f==='verde'?'Tiene fruta verde · suele madurar de '+(c.temporada||'—').toLowerCase():f==='madura'?'¡Ya se puede cosechar!':f==='flor'?'En flor · luego viene la fruta':'Temporada: '+(c.temporada||'—');
  return `<div class="lrow st-${f==='madura'?'ya':'crece'}" style="--i:${i}"><button type="button" class="lmain" data-pl-arbol="${esc(c.id)}" aria-label="Editar ${esc(c.nombre)}"><span class="pico">${DIB(c.id)}${n?`<b class="pbadge">${n}</b>`:''}</span><span class="pnom">${esc(c.nombre)}<small>${esc(linea)}</small><small class="lmsg">${esc(msg)}</small></span>${f?`<span class="chip ${f==='madura'?'c-ok':f==='verde'?'c-water':''}">${FRUTA[f]}</span>`:''}</button></div>`}).join('')}</div>`}
function hojaArbol(id){const {S,esc,openSheet,closeSheet,put,flash}=H();const c=S.cultivos.find(x=>x.id===id);if(!c)return;
 const op=(o,v)=>Object.entries(o).map(([k,t])=>`<option value="${k}" ${k===(v||'')?'selected':''}>${t}</option>`).join('');
 openSheet(`<form id="fArbol"><h2>${esc(c.nombre)}</h2>
  <div class="row"><label>¿Cuántos árboles?<input name="arboles" type="number" min="0" max="50" inputmode="numeric" value="${esc(c.arboles||'')}"></label><label>Edad<select name="edad">${op(EDAD,c.edad)}</select></label></div>
  <label>¿Cómo va la fruta?<select name="fruta">${op(FRUTA,c.fruta)}</select></label>
  <label class="chk"><input type="checkbox" name="injerto" ${c.injerto?'checked':''}> Es injerto</label>
  <label>Nota<input name="nota" value="${esc(c.nota||'')}" placeholder="Ej. comprados juntos"></label>
  <div class="row" style="margin-top:12px"><button type="button" data-close>Cancelar</button><button class="go">Guardar</button></div></form>`);
 const f=document.getElementById('fArbol');f.addEventListener('submit',e=>{e.preventDefault();const fr=f.fruta.value;
  put('cultivos',c.id,{...c,arboles:Number(f.arboles.value)||0,edad:f.edad.value,fruta:fr,frutaDesde:fr!==(c.fruta||'')?ymd(hoy0()):(c.frutaDesde||''),injerto:f.injerto.checked,nota:f.nota.value.trim()});closeSheet();flash('Guardado: '+c.nombre)})}

function resumen(L){const {S}=H();const sum=f=>L.filter(f).reduce((a,l)=>a+Number(l.n||0),0);
 const sem=sum(l=>['esponja','mezcla'].includes(l.donde)),tor=sum(l=>l.donde==='torre'),hue=sum(l=>l.donde==='cama'),arb=S.cultivos.filter(c=>c.tipo==='perenne').reduce((a,c)=>a+(Number(c.arboles)||0),0);
 const it=[[sem+tor+hue,'plantas','tot'],[sem,'en semillero','sem'],[tor,'en torres','tor'],[hue,'en el huerto','hue'],[arb,arb===1?'árbol':'árboles','arb']].filter(x=>x[0]);
 return it.length?`<div class="presum">${it.map(([n,t,k])=>`<span class="pr-${k}"><b data-cuenta="${n}">${n}</b>${t}</span>`).join('')}</div>`:''}
// pasar plantas que ya brotaron a una torre o al huerto (todas o unas cuantas)
function trasplantar(id){const {S,esc,cname,openSheet,closeSheet,put,del,uid,flash}=H();const l=S.lotes.find(x=>x.id===id);if(!l)return;
 const T=torres().map(t=>({...t,libres:t.hoyos-enTorre(t).reduce((a,x)=>a+Number(x.n||0),0)}));const t0=T.find(t=>t.libres>0);
 openSheet(`<form id="fTras"><div class="fc-cab"><span class="pico">${DIB(l.cultivo)}</span><h2>Trasplantar ${esc(cname(l.cultivo)).toLowerCase()}</h2></div>
  <p class="sub">Tienes ${l.n} ${DONDE[l.donde].toLowerCase()}.</p>
  <div class="row"><label>¿Cuántas?<input name="n" type="number" min="1" max="${l.n}" inputmode="numeric" required value="${Math.min(l.n,t0?t0.libres:l.n)}"></label>
  <label>¿A dónde?<select name="a">${T.map(t=>`<option value="torre:${esc(t.id)}" ${t.libres?'':'disabled'}>${esc(t.nombre)} · ${t.libres} libres</option>`).join('')}<option value="cama" ${t0?'':'selected'}>Al huerto (cama)</option></select></label></div>
  <div class="row" style="margin-top:12px"><button type="button" data-close>Cancelar</button><button class="go">Trasplantar</button></div></form>`);
 const f=document.getElementById('fTras');
 f.addEventListener('submit',e=>{e.preventDefault();const n=Math.min(l.n,Number(f.n.value)||0);if(!n)return;const[dn,tid]=f.a.value.split(':');
  if(dn==='torre'){const t=T.find(x=>x.id===tid);if(n>t.libres){flash('En '+t.nombre+' solo caben '+t.libres+'.');return}}
  const hoy=ymd(hoy0());put('lotes',uid(),{cultivo:l.cultivo,n,fecha:l.fecha,donde:dn,torre:dn==='torre'?tid:'',brote:l.brote||hoy,trasplante:hoy,ts:Date.now()});
  if(n>=l.n)del('lotes',l.id);else put('lotes',l.id,{...l,n:l.n-n});
  closeSheet();flash(n+' '+cname(l.cultivo).toLowerCase()+' '+(dn==='torre'?'a '+T.find(x=>x.id===tid).nombre:'al huerto'));window.FX&&FX.play('ok')})}

function panel(){const L=lotes();const ger=L.filter(l=>estado(l).k!=='crece'),cre=L.filter(l=>estado(l).k==='crece');
 const tarde=ger.filter(l=>estado(l).k==='tarde').length;
 return `<div class="plantas">${resumen(L)}${torres().map(torreHTML).join('')}
  ${ger.length?`<div class="sec">Esperando que broten${tarde?` <span class="chip c-warn">${tarde} con retraso</span>`:''}</div><div class="llist">${ger.map(fila).join('')}</div>`:''}
  ${cre.length?`<div class="sec">Creciendo</div><div class="llist">${cre.map((l,i)=>fila(l,i+ger.length)).join('')}</div>`:''}
  ${arboles()}
  ${L.length?'':'<p class="sub">Anota lo que sembraste: en esponja, en mezcla, en la torre o en el huerto.</p>'}
  <div class="opts"><button type="button" class="go" data-pl-nuevo="esponja">+ Anotar siembra</button><button type="button" data-pl-torre="nueva">+ Otra torre</button></div>
  <p class="sub nota">Cuenta desde el día que sembraste. Cuando veas el brote toca "Ya brotó": así sé si algo no germinó y te aviso.</p></div>`}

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
 const b=f.querySelector('[data-pl-borra]');if(b)b.addEventListener('click',()=>{if(confirm('¿Borrar esta siembra?')){del('lotes',l.id);closeSheet()}});
 f.addEventListener('submit',e=>{e.preventDefault();const[dn,tid]=f.donde.value.split(':');const n=Number(f.n.value);
  if(dn==='torre'){const t=T.find(x=>x.id===tid);if(t&&n>libres(t)){flash('En '+t.nombre+' solo quedan '+libres(t)+' hoyos libres.');return}}
  const o={...(l||{}),cultivo:f.cultivo.value,n,fecha:f.fecha.value,donde:dn,torre:dn==='torre'?tid:'',brote:f.brote.checked?(v.brote||ymd(hoy0())):'',ts:(l&&l.ts)||Date.now()};delete o.id;
  put('lotes',l?l.id:uid(),o);
  // la meta de producción y la fecha de siembra del cultivo usan estas siembras
  if(!l){const m=S.metas.find(x=>x.cultivo===o.cultivo);if(m){const ss=[...(Array.isArray(m.siembras)?m.siembras:[]),{fecha:o.fecha,n}].sort((a,b)=>a.fecha.localeCompare(b.fecha)).slice(-40);put('metas',m.id,{...m,siembras:ss,ultima:ss[ss.length-1].fecha,plantas:(Number(m.plantas)||0)+n})}
   const c=S.cultivos.find(x=>x.id===o.cultivo);if(c&&!c.siembra)put('cultivos',c.id,{...c,siembra:o.fecha})}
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
function avisos(){const {cname}=H();return lotes().filter(l=>estado(l).k==='tarde').map(l=>({t:cname(l.cultivo)+' no ha brotado',s:l.n+' '+(DONDE[l.donde]||'').toLowerCase()+' · lleva '+dias(l.fecha)+' días'}))}

document.addEventListener('click',e=>{const b=e.target.closest('[data-pl-nuevo],[data-pl-edit],[data-pl-brote],[data-pl-fallo],[data-pl-torre],[data-pl-arbol],[data-pl-tras]');if(!b)return;const {S,put}=H();
 if(b.dataset.plTras){trasplantar(b.dataset.plTras);return}
 if(b.dataset.plArbol){hojaArbol(b.dataset.plArbol);return}
 if(b.dataset.plTorre){hojaTorre(b.dataset.plTorre==='nueva'?null:b.dataset.plTorre);return}
 if(b.dataset.plNuevo){hoja(null,b.dataset.plNuevo,b.dataset.torre);return}
 if(b.dataset.plEdit){hoja(b.dataset.plEdit);return}
 const l=S.lotes.find(x=>x.id===(b.dataset.plBrote||b.dataset.plFallo));if(!l)return;
 if(b.dataset.plBrote){b.disabled=true;window.CELEBRA&&CELEBRA(b);window.FX&&FX.play('ok');setTimeout(()=>put('lotes',l.id,{...l,brote:ymd(hoy0())}),400)}
 else if(confirm('¿Quitar estas '+l.n+' semillas? Puedes volver a sembrar y anotarlo.'))put('lotes',l.id,{...l,fallo:ymd(hoy0())})});

// para la pestaña Cosechar: cada lote que ya brotó, con su fecha de cosecha
function porCosechar(){return lotes().filter(l=>estado(l).k!=='tarde').map(l=>({id:l.cultivo,n:Number(l.n)||0,donde:estado(l).k!=='crece'?'germinando '+(l.donde==='mezcla'?'en mezcla':'en esponja'):l.donde==='torre'?'en '+((torres().find(t=>t.id===(l.torre||'t1'))||{nombre:'la torre'}).nombre):(DONDE[l.donde]||'').toLowerCase(),fecha:addD(parse(l.fecha),ciclo(l.cultivo)),pct:estado(l).pct}))}
const tiene=id=>H().S.lotes.some(l=>l.cultivo===id);
// cómo se siembra cada planta: [dónde empieza, a dónde va, días hasta trasplantar]
const COMO={lechuga:['esponja','torre',21],lechuga_romana:['esponja','torre',21],lechuga_bola:['esponja','torre',21],espinaca:['esponja','torre',21],cilantro:['esponja','torre',21],
 fresa:['esponja','torre',45],apio:['esponja','torre',50],brocoli:['esponja','torre',28],tomate:['esponja','cama',35],chile:['esponja','cama',45],chile_serrano:['esponja','cama',45],
 zanahoria:['cama'],rabano:['cama'],papa:['cama'],cebolla:['cama'],cebolla_morada:['cama'],cebolla_cambray:['cama'],calabacita:['cama'],pepino:['cama']};
const como=id=>COMO[id]||['esponja','cama',30];
const libresTorres=()=>torres().reduce((a,t)=>a+Math.max(0,t.hoyos-enTorre(t).reduce((s,x)=>s+Number(x.n||0),0)),0);
// lo que ya está listo para pasar de la esponja a la torre o al huerto
function pendTras(){return lotes().filter(l=>['esponja','mezcla'].includes(l.donde)&&l.brote&&como(l.cultivo)[2]&&dias(l.fecha)>=como(l.cultivo)[2]).map(l=>({l,a:como(l.cultivo)[1]==='torre'&&libresTorres()?'torre':'cama'}))}
window.PLANTAS={panel,avisos,torres,porCosechar,tiene,como,pendTras,libresTorres};
}
