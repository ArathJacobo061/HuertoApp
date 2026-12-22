// ① Sembrar: todas tus plantas en cuadritos. Cada una dice CUÁNDO sembrar, CUÁNTAS y DÓNDE (esponja o tierra).
// Al tocar una se abre una hoja sencilla para anotar lo que sembraste; se va sola a Mis plantas.
{
const H=()=>window.HUERTO;
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>{if(!s)return null;const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const hoy0=()=>parse(ymd(new Date()));
const DIB=id=>window.DIBUJO?DIBUJO(id):'';
const MES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DSEM=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
// meses buenos para sembrar en Culiacán (0 = enero). El calor de mayo a agosto quema casi todo lo de hoja.
const EPOCA={lechuga:[9,10,11,0,1],lechuga_romana:[9,10,11,0,1],lechuga_bola:[9,10,11,0,1],espinaca:[9,10,11,0],cilantro:[9,10,11,0,1,2],
 brocoli:[8,9,10,11],apio:[8,9,10,11,0],zanahoria:[9,10,11,0,1],rabano:[9,10,11,0,1,2],cebolla:[9,10,11],cebolla_morada:[9,10,11],cebolla_cambray:[9,10,11,0,1],
 papa:[9,10,11],tomate:[8,9,10,11,0,1],chile:[7,8,9,10,11,0,1,2],chile_serrano:[7,8,9,10,11,0,1,2],calabacita:[8,9,10,11,0,1,2],pepino:[8,9,10,11,0,1,2],fresa:[8,9,10,11]};
const CONSEJO={esponja:'Una semilla por esponja. Mantenlas húmedas y en sombra hasta que broten.',cama:'Siembra a 1 cm de hondo, tapa con poca tierra y riega suave.'};
const como=id=>window.PLANTAS?PLANTAS.como(id):['esponja','cama',30];
const brota=id=>window.PLANTAS&&PLANTAS.brota?PLANTAS.brota(id):[5,15];
const cuando=d=>{const n=Math.round((d-hoy0())/864e5);return n<=0?'hoy':n===1?'mañana':n<7?'el '+DSEM[d.getDay()]:'el '+d.getDate()+' de '+MES[d.getMonth()]};

// qué toca con cada planta
function plan(c){const {S}=H();const m=S.metas.find(x=>x.cultivo===c.id&&Number(x.meta)>0);const M=window.METAS;const mes=new Date().getMonth();
 const ep=EPOCA[c.id];const enEpoca=!ep||ep.includes(mes);const tiene=S.lotes.filter(l=>l.cultivo===c.id&&!l.fallo).reduce((a,l)=>a+Number(l.n||0),0);
 const donde=como(c.id)[0];
 if(m&&M){const pr=M.pronostico(m);const p=pr&&pr.plan[0];
  if(p){const d=parse(p.fecha)<hoy0()?hoy0():parse(p.fecha);const dias=Math.round((d-hoy0())/864e5);
   return dias<=7?{k:'ya',n:p.n,d,donde,tiene,txt:'Siembra '+cuando(d)}:{k:'luego',n:p.n,d,donde,tiene,txt:'Siguiente '+cuando(d)}}
  if(pr)return{k:'ok',n:0,donde,tiene,txt:'Ya tienes suficientes'}}
 if(enEpoca)return{k:'epoca',n:donde==='cama'?12:6,donde,tiene,txt:'Buena época ahora'};
 const sig=ep.map(x=>(x-mes+12)%12).sort((a,b)=>a-b)[0];return{k:'fuera',n:0,donde,tiene,txt:'Mejor en '+MES[(mes+sig)%12]}}

const GRUPOS=[['ya','Siembra esta semana','Estas te hacen falta para tus metas'],['epoca','Buena época para sembrar','Sin meta: siembra las que quieras'],
 ['luego','Más adelante','Ya tienes para unas semanas'],['ok','Ya tienes suficientes',''],['fuera','No es su época','Con el calor de Culiacán no se dan bien ahora']];
function panel(){const {S,esc}=H();const cs=S.cultivos.filter(c=>c.tipo!=='perenne');if(!cs.length)return'<p class="sub">No hay plantas en tu lista.</p>';
 const P=cs.map(c=>({c,p:plan(c)}));const ya=P.filter(x=>x.p.k==='ya');const tot=ya.reduce((a,x)=>a+x.p.n,0);
 const d0=ya.length?ya.map(x=>x.p.d).sort((a,b)=>a-b)[0]:null;
 const top=ya.length?`<div class="shero"><div><span>${d0&&Math.round((d0-hoy0())/864e5)<=0?'Hoy toca sembrar':'Esta semana toca sembrar'}</span><b>${tot} ${tot===1?'planta':'plantas'} de ${ya.length} ${ya.length===1?'tipo':'tipos'}</b><small>Toca cada una para anotarla cuando la siembres.</small></div><div class="shero-d">${ya.slice(0,4).map((x,i)=>`<i style="--i:${i}">${DIB(x.c.id)}</i>`).join('')}</div></div>`
  :`<div class="shero calma"><div><span>Esta semana</span><b>No hace falta sembrar</b><small>Si quieres, abajo están las que están en buena época.</small></div><div class="shero-d"><i>${DIB('brote')}</i></div></div>`;
 const tile=({c,p},i)=>`<button type="button" class="stile k-${p.k}" data-sembrar="${esc(c.id)}" style="--i:${i}">
  <span class="st-d">${DIB(c.id)}${p.n?`<b class="pbadge">${p.n}</b>`:''}</span>
  <span class="st-n">${esc(c.nombre)}</span>
  <span class="st-c">${esc(p.txt)}</span>
  <span class="st-w ${p.donde}">${p.donde==='cama'?'🟫 En tierra':'🧽 En esponja'}</span>
  ${p.tiene?`<span class="st-t">Tienes ${p.tiene}</span>`:''}</button>`;
 let i=0;const grupos=GRUPOS.map(([k,t,s])=>{const xs=P.filter(x=>x.p.k===k).sort((a,b)=>(a.p.d||0)-(b.p.d||0)||b.p.n-a.p.n||a.c.nombre.localeCompare(b.c.nombre));if(!xs.length)return'';
  return `<div class="sgr k-${k}"><div class="sgr-t">${t}${s?`<small>${s}</small>`:''}</div><div class="stiles">${xs.map(x=>tile(x,i++)).join('')}</div></div>`}).join('');
 return `<div class="sembrar">${top}<div class="sleyenda"><span>🧽 <b>Esponja</b> = germinan primero y luego van a la torre o al huerto</span><span>🟫 <b>Tierra</b> = directo en su cama</span></div>${grupos}</div>`}

// hoja para anotar una siembra: cuántas, dónde y cuándo, con botones grandes
function hoja(id){const {S,esc,cname,openSheet,closeSheet,put,uid,flash}=H();const c=S.cultivos.find(x=>x.id===id);if(!c)return;const p=plan(c);
 const n0=p.n||6;const b=brota(id);
 openSheet(`<form id="fSem2" class="fsem"><div class="fs-cab"><span class="fs-d">${DIB(id)}</span><div><small>${esc(p.txt)}</small><h2>Sembrar ${esc(cname(id).toLowerCase())}</h2></div></div>
  <label>¿Cuántas sembraste?</label><div class="fc-cant"><button type="button" data-d="-1" aria-label="Menos">−</button><input name="n" type="number" min="1" max="500" inputmode="numeric" required value="${n0}"><button type="button" data-d="1" aria-label="Más">+</button></div>
  <label>¿Dónde?</label><div class="rmin fs-donde"><label><input type="radio" name="donde" value="esponja" ${p.donde!=='cama'?'checked':''}><span><b>🧽</b>En esponja</span></label><label><input type="radio" name="donde" value="cama" ${p.donde==='cama'?'checked':''}><span><b>🟫</b>En tierra</span></label></div>
  <p class="sub fs-tip" id="fsTip"></p>
  <details class="fs-fecha"><summary>¿Fue otro día?</summary><input type="date" name="fecha" value="${ymd(new Date())}" max="${ymd(new Date())}"></details>
  <div class="row" style="margin-top:12px"><button type="button" data-close>Cancelar</button><button class="go fs-go">Sembré</button></div></form>`);
 const f=document.getElementById('fSem2');const tip=()=>{const d=f.donde.value;document.getElementById('fsTip').textContent=CONSEJO[d]+' Brota en '+b[0]+' a '+b[1]+' días.';f.querySelector('.fs-go').textContent='Sembré '+(f.n.value||'')};tip();
 f.addEventListener('change',tip);f.n.addEventListener('input',tip);
 f.querySelectorAll('[data-d]').forEach(x=>x.addEventListener('click',()=>{f.n.value=Math.max(1,(Number(f.n.value)||0)+Number(x.dataset.d));tip();window.FX&&FX.play('tic')}));
 f.addEventListener('submit',e=>{e.preventDefault();const n=Number(f.n.value);if(!(n>0))return;const fe=f.fecha.value||ymd(new Date());const dn=f.donde.value;
  put('lotes',uid(),{cultivo:id,n,fecha:fe,donde:dn,torre:'',brote:'',ts:Date.now()});
  const m=S.metas.find(x=>x.cultivo===id);if(m){const ss=[...(Array.isArray(m.siembras)?m.siembras:[]),{fecha:fe,n}].sort((a,b)=>a.fecha.localeCompare(b.fecha)).slice(-40);put('metas',m.id,{...m,siembras:ss,ultima:fe,plantas:(Number(m.plantas)||0)+n})}
  if(!c.siembra)put('cultivos',c.id,{...c,siembra:fe});
  closeSheet();window.FX&&FX.play('sembrar');setTimeout(()=>window.CELEBRA&&CELEBRA(document.getElementById('side'),18),80);
  flash('¡Sembraste '+n+' '+cname(id).toLowerCase()+'! Ya están en Mis plantas',4500)})}

document.addEventListener('click',e=>{const b=e.target.closest('[data-sembrar]');if(!b)return;window.FX&&FX.play('pop');hoja(b.dataset.sembrar)});
window.SEMBRAR={panel,plan,hoja};
}
