// ① Sembrar: "Me faltan" y "Ya tengo", con todas las plantas y árboles. Cada una dice cuántas tienes, cuántas quieres y cuántas sembrar ahora.
// Al tocar una se cambia cuántas quieres o se anota lo que sembraste; se va sola a Mis plantas.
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

// hasta qué mes se puede seguir sembrando (contando desde hoy) y en qué mes vuelve su época
const epoca=(id,mes)=>{const ep=EPOCA[id];if(!ep)return{en:true,quedan:12};if(ep.includes(mes)){let k=0;while(k<11&&ep.includes((mes+k+1)%12))k++;return{en:true,quedan:k,fin:(mes+k)%12}}
 return{en:false,quedan:0,vuelve:(mes+ep.map(x=>(x-mes+12)%12).sort((a,b)=>a-b)[0])%12}};
const diaSiembra=d=>{const wd=window.METAS?METAS.diaHuerto():6;const x=new Date(d);x.setDate(x.getDate()+(wd-x.getDay()+7)%7);return x};

// La única cuenta de la app: cuántas quieres tener, cuántas tienes, cuántas faltan y cuántas sembrar ahora.
// k: ya (toca esta semana) · luego (falta, pero la siguiente tanda es después) · fuera (falta, no es su época) · ok (completa) · no (no la quieres)
function plan(c){const {S}=H();const M=window.METAS;const h=hoy0();const arbol=c.tipo==='perenne';
 const fijo=c.quiero!=null&&c.quiero!=='';
 if(arbol){const tiene=Number(c.arboles)||0,need=fijo?Number(c.quiero):Math.max(1,tiene),falta=Math.max(0,need-tiene);
  return{k:need===0&&!tiene?'no':falta?'ya':'ok',arbol,need,sug:1,tiene,falta,n:falta,d:h,donde:'cama',quedan:12}}
 const tiene=S.lotes.filter(l=>l.cultivo===c.id&&!l.fallo).reduce((a,l)=>a+Number(l.n||0),0);const donde=como(c.id)[0];
 const meta=S.metas.find(x=>x.cultivo===c.id&&Number(x.meta)>0);const m=meta||(M?{...M.perfil(c),cultivo:c.id}:null);
 const r=m&&M?M.calc(m):{};const sug=r.enHuerto||(donde==='cama'?12:6);const need=fijo?Number(c.quiero):sug;const falta=Math.max(0,need-tiene);
 const ep=epoca(c.id,h.getMonth());const o={need,sug,meta:meta||null,tiene,falta,donde,fijo,quedan:ep.quedan,fin:ep.fin,n:0};
 if(need===0)return{...o,k:'no'};
 // lo que se cosecha de una vez o pronto se siembra en tandas; chiles y fresas, todo junto
 const cada=Math.max(7,Math.round((Number(m&&m.cada)||14)/7)*7),tandas=cada<56;
 const tanda=Math.max(1,Math.ceil((r.porSiembra||sug)*need/sug));
 if(!falta){ // completa: solo avisa cuándo va la siguiente tanda para que no se te acaben
  const p=meta&&!fijo&&r.pr&&r.pr.plan[0];if(p&&ep.en){const d=parse(p.fecha)<h?h:parse(p.fecha);return{...o,k:'ok',sig:{n:p.n,d}}}
  return{...o,k:'ok'}}
 if(!ep.en)return{...o,k:'fuera',vuelve:ep.vuelve};
 const ult=S.lotes.filter(l=>l.cultivo===c.id&&!l.fallo&&l.fecha).map(l=>l.fecha).sort().pop();
 let d=h;if(tandas&&ult){const x=parse(ult);x.setDate(x.getDate()+cada);if(x>h)d=x}
 d=diaSiembra(d);const n=tandas?Math.min(tanda,falta):falta;const dias=Math.round((d-h)/864e5);
 const mes=epoca(c.id,d.getMonth());if(!mes.en)return{...o,k:'fuera',vuelve:mes.vuelve};
 return{...o,k:dias<=7?'ya':'luego',n,d}}
// lo que toca sembrar, para el calendario y los avisos (sin árboles: esos se compran)
function siembras(){return H().S.cultivos.filter(c=>c.tipo!=='perenne').map(c=>({id:c.id,p:plan(c)})).filter(x=>x.p.k==='ya'||x.p.k==='luego').map(x=>({id:x.id,n:x.p.n,d:x.p.d}))}

const corta=d=>d.getDate()+' '+MES[d.getMonth()].slice(0,3);
function tile({c,p},i){const {esc}=H();const pct=p.need?Math.min(100,p.tiene/p.need*100):0;
 const der=p.k==='ya'?`<span class="sf-n"><small>${p.arbol?'Falta':'Siembra'}</small><b>${p.n}</b></span>`:p.k==='luego'?`<span class="sf-n luego"><small>${corta(p.d)}</small><b>${p.n}</b></span>`:p.k==='fuera'?`<span class="sf-n luego"><small>Espera a</small><b class="mes">${MES[p.vuelve].slice(0,3)}</b></span>`:'';
 const nota=p.k==='ya'&&!p.arbol&&p.quedan===0?'<em class="sf-ult">⏳ Último mes</em>':'';
 return `<button type="button" class="sf k-${p.k}" data-sembrar="${esc(c.id)}" style="--i:${i}"><span class="sf-d">${DIB(c.id)}</span>
  <span class="sf-t"><b>${esc(c.nombre)}</b><small>${p.falta?`Tienes <strong>${p.tiene}</strong> de ${p.need}`:''}</small>${nota||`<span class="sf-b"><i style="width:${pct}%"></i></span>`}</span>${der}</button>`}
// las completas van en chiquito: dibujo, cuántas y nombre
const mini=({c,p},i)=>`<button type="button" class="sm" data-sembrar="${H().esc(c.id)}" style="--i:${i}"><span>${DIB(c.id)}<b>${p.tiene}</b></span><small>${H().esc(c.nombre)}</small></button>`;
function panel(){const {S}=H();const cs=S.cultivos;if(!cs.length)return'<p class="sub">No hay plantas en tu lista.</p>';
 const P=cs.map(c=>({c,p:plan(c)}));const por=(...k)=>P.filter(x=>k.includes(x.p.k));const nom=(a,b)=>a.c.nombre.localeCompare(b.c.nombre);
 const orden={ya:0,luego:1,fuera:2};
 const faltan=por('ya','luego','fuera').sort((a,b)=>orden[a.p.k]-orden[b.p.k]||(a.p.k==='luego'?a.p.d-b.p.d:a.p.quedan-b.p.quedan)||(b.p.tiene>0)-(a.p.tiene>0)||nom(a,b));
 const ok=por('ok').sort(nom),no=por('no').sort(nom);const ya=por('ya').filter(x=>!x.p.arbol);const tot=ya.reduce((a,x)=>a+x.p.n,0);
 const sin=faltan.filter(x=>!x.p.tiene).length,parte=faltan.length-sin;const total=P.length-no.length;
 const cu=ya.length?cuando(ya[0].p.d):'';
 const cab=`<div class="scab"><div class="sc-n"><b data-cuenta="${ok.length}">${ok.length}</b><span>ya las tienes<br>completas</span></div><div class="sc-n parte"><b data-cuenta="${parte}">${parte}</b><span>las tienes,<br>faltan algunas</span></div><div class="sc-n falta"><b data-cuenta="${sin}">${sin}</b><span>todavía<br>no tienes</span></div>
  <div class="sc-b" role="img" aria-label="${ok.length} completas, ${parte} a medias y ${sin} sin sembrar"><i style="flex:${ok.length}"></i><i class="parte" style="flex:${parte}"></i><i class="falta" style="flex:${sin}"></i></div></div>`;
 let i=0;const g=(t,s,xs,k,f=tile)=>xs.length?`<div class="sgr k-${k}"><div class="sgr-t">${t?`<span>${t} <em>${xs.length}</em></span>`:''}${s?`<small>${s}</small>`:''}</div><div class="${f===mini?'sms':'sfs'}">${xs.map(x=>f(x,i++)).join('')}</div></div>`:'';
 return `<div class="sembrar">${total?cab:''}
  ${g('Ya tengo','Completas, no hace falta sembrar más por ahora',ok,'ok',mini)}
  ${g('Me faltan',ya.length?`En naranja, cuántas sembrar ${cu}. Toca la planta para anotarla`:'Nada que sembrar esta semana. Abajo de cada una dice cuándo sigue.',faltan,'falta')}
  ${no.length?`<details class="sfuera"><summary>Fuera de tu lista (${no.length})</summary>${g('','Lo que ya tienes plantado sigue en Mis plantas',no,'no',mini)}</details>`:''}</div>`}

// hoja de una planta: tienes / quieres / faltan, y abajo anotar lo que sembraste
function hoja(id){const {S,esc,cname,openSheet,closeSheet,put,uid,flash}=H();const c0=S.cultivos.find(x=>x.id===id);if(!c0)return;
 const c=()=>S.cultivos.find(x=>x.id===id)||c0;let p=plan(c0);const arbol=p.arbol;const n0=p.n||(p.sig&&p.sig.n)||1;const b=brota(id);const nom=esc(cname(id).toLowerCase());
 const razon=()=>p.fijo?`Lo elegiste tú. Lo sugerido son ${p.sug}.`:arbol?'':p.meta?`Calculado para tu meta de ${H().num(p.meta.meta)} ${p.meta.u==='kg'?'kg':p.meta.u==='pieza'?'piezas':'manojos'} al mes.`:'Sugerido para una familia de 4. Cámbialo si quieres más o menos.';
 const estado=()=>p.k==='no'?'Fuera de tu lista. Sube "Quieres tener" para regresarla.':p.k==='ok'?(p.sig?`Completa. La siguiente tanda son ${p.sig.n}, ${cuando(p.sig.d)}.`:'Ya la tienes completa.'):arbol?'Todavía te falta plantarla.':p.k==='fuera'?`Ahora no es su época en Culiacán. Siémbrala en ${MES[p.vuelve]}.`:`Siembra ${p.n} ${cuando(p.d)}.${p.quedan===0?` Es su último mes de siembra.${p.falta>p.n?` Las otras ${p.falta-p.n}, siémbralas de una vez o espera a ${MES[epoca(id,(p.fin+1)%12).vuelve]}.`:''}`:p.falta>p.n?` Las otras ${p.falta-p.n} van después, por tandas, para cosechar poco a poco.`:''}`;
 const paso=(q,v,t)=>`<div class="fc-cant"><button type="button" data-${q}="-1" aria-label="Menos">−</button>${v}<button type="button" data-${q}="1" aria-label="Más">+</button></div>`;
 openSheet(`<form id="fSem2" class="fsem"><div class="fs-cab"><span class="fs-d">${DIB(id)}</span><div><h2>${esc(cname(id))}</h2><small id="fsEst"></small></div></div>
  <div class="fs-3"><div><small>Tienes</small><b>${p.tiene}</b></div><div class="q"><small>Quieres tener</small><div><button type="button" data-q="-1" aria-label="Querer menos">−</button><input id="fsQ" type="number" min="0" max="999" inputmode="numeric" aria-label="Cuántas quieres tener" value="${p.need}"><button type="button" data-q="1" aria-label="Querer más">+</button></div></div><div class="f"><small>Te faltan</small><b id="fsF"></b></div></div>
  <p class="sub fs-raz" id="fsR"></p>
  <label>${arbol?'¿Cuántos árboles plantaste?':'¿Cuántas sembraste?'}</label>${paso('d',`<input name="n" type="number" min="1" max="500" inputmode="numeric" required value="${n0}">`)}
  ${arbol?'':`<label>¿Dónde?</label><div class="rmin fs-donde"><label><input type="radio" name="donde" value="esponja" ${p.donde!=='cama'?'checked':''}><span><b>🧽</b>En esponja</span></label><label><input type="radio" name="donde" value="cama" ${p.donde==='cama'?'checked':''}><span><b>🟫</b>En tierra</span></label></div>
  <p class="sub fs-tip" id="fsTip"></p>
  <details class="fs-fecha"><summary>¿Fue otro día?</summary><input type="date" name="fecha" value="${ymd(new Date())}" max="${ymd(new Date())}"></details>`}
  <div class="row" style="margin-top:12px"><button type="button" data-close>Cerrar</button><button class="go fs-go"></button></div></form>`);
 const f=document.getElementById('fSem2'),$q=document.getElementById('fsQ');const pon=(k,t)=>{const e=document.getElementById(k);if(e)e.textContent=t};
 const tip=()=>{if(!arbol)pon('fsTip',CONSEJO[f.donde.value]+' Brota en '+b[0]+' a '+b[1]+' días.');f.querySelector('.fs-go').textContent=(arbol?'Planté ':'Sembré ')+(f.n.value||'')};
 const pinta=()=>{pon('fsF',p.falta);pon('fsR',razon());pon('fsEst',estado());f.querySelector('.fs-3').classList.toggle('listo',!p.falta)};
 // "Quieres tener" se guarda al momento; si vuelves al número sugerido, sigue siendo automático
 const quiere=v=>{v=Math.max(0,Math.min(999,Math.round(Number(v)||0)));$q.value=v;const x={...c()};if(v===p.sug&&!arbol)delete x.quiero;else x.quiero=v;put('cultivos',id,x);p=plan(c());if(p.n)f.n.value=p.n;pinta();tip()};
 pinta();tip();
 f.addEventListener('change',e=>{if(e.target===$q){if($q.value!=='')quiere($q.value);else $q.value=p.need}else tip()});f.n.addEventListener('input',tip);
 f.querySelectorAll('[data-q]').forEach(x=>x.addEventListener('click',()=>{quiere((Number($q.value)||0)+Number(x.dataset.q));window.FX&&FX.play('tic')}));
 f.querySelectorAll('[data-d]').forEach(x=>x.addEventListener('click',()=>{f.n.value=Math.max(1,(Number(f.n.value)||0)+Number(x.dataset.d));tip();window.FX&&FX.play('tic')}));
 f.addEventListener('submit',e=>{e.preventDefault();if(document.activeElement===$q&&Number($q.value)!==p.need){quiere($q.value);return}const n=Number(f.n.value);if(!(n>0))return;
  if(arbol)put('cultivos',id,{...c(),arboles:(Number(c().arboles)||0)+n});
  else{const fe=f.fecha.value||ymd(new Date());
   put('lotes',uid(),{cultivo:id,n,fecha:fe,donde:f.donde.value,torre:'',brote:'',ts:Date.now()});
   const m=S.metas.find(x=>x.cultivo===id);if(m){const ss=[...(Array.isArray(m.siembras)?m.siembras:[]),{fecha:fe,n}].sort((a,b)=>a.fecha.localeCompare(b.fecha)).slice(-40);put('metas',m.id,{...m,siembras:ss,ultima:fe,plantas:(Number(m.plantas)||0)+n})}
   if(!c().siembra)put('cultivos',id,{...c(),siembra:fe})}
  closeSheet();window.FX&&FX.play('sembrar');setTimeout(()=>window.CELEBRA&&CELEBRA(document.getElementById('side'),18),80);
  const q=plan(c());flash((arbol?'¡Plantaste ':'¡Sembraste ')+n+' '+nom+'! '+(q.falta?'Tienes '+q.tiene+', te faltan '+q.falta+'.':'Ya la tienes completa.'),4500)})}

document.addEventListener('click',e=>{const b=e.target.closest('[data-sembrar]');if(!b)return;window.FX&&FX.play('pop');hoja(b.dataset.sembrar)});
window.SEMBRAR={panel,plan,hoja,siembras};
}
