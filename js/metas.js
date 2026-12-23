// Metas de producción por mes: cuánto quieres cosechar de cada cultivo, cuánto llevas,
// cuántas plantas necesitas produciendo y cuántas sembrar, y cada cuándo, para no quedarte corto.
{
const H=()=>window.HUERTO;
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>{if(!s)return null;const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const MESL=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const UN={kg:['kg','kg'],pieza:['pieza','piezas'],manojo:['manojo','manojos']};
const un=(u,n)=>(UN[u]||UN.kg)[n===1?0:1];
const PERDIDA=1.1; // 10 % extra por plantas que no se logran

// Valores de partida para una familia de 4 en clima cálido. Todos se ajustan en la app.
// t: unica = una cosecha por planta; continua = la planta da por varias semanas; arbol = frutal
// rend: por planta (unica) o por planta por semana (continua); sem: semanas que produce; ciclo: días a la primera cosecha; cada: días entre siembras
const PERFIL={
 lechuga:{u:'pieza',t:'continua',rend:.25,sem:8,ciclo:45,cada:14,meta:16,nota:'orejona, cosechando hojas'},
 rabano:{u:'pieza',t:'unica',rend:1,ciclo:28,cada:7,meta:40},
 zanahoria:{u:'kg',t:'unica',rend:.1,ciclo:75,cada:14,meta:3},
 cilantro:{u:'manojo',t:'continua',rend:.1,sem:4,ciclo:40,cada:14,meta:8},
 lechuga_romana:{u:'pieza',t:'unica',rend:1,ciclo:65,cada:14,meta:8},
 espinaca:{u:'manojo',t:'continua',rend:.15,sem:6,ciclo:45,cada:21,meta:8},
 calabacita:{u:'kg',t:'continua',rend:.6,sem:8,ciclo:50,cada:28,meta:6},
 pepino:{u:'kg',t:'continua',rend:.5,sem:6,ciclo:55,cada:28,meta:5},
 cebolla:{u:'kg',t:'unica',rend:.15,ciclo:120,cada:30,meta:3},
 cebolla_cambray:{u:'manojo',t:'unica',rend:.12,ciclo:70,cada:21,meta:6},
 cebolla_morada:{u:'kg',t:'unica',rend:.15,ciclo:120,cada:30,meta:2},
 papa:{u:'kg',t:'unica',rend:.7,ciclo:100,cada:28,meta:6},
 tomate:{u:'kg',t:'continua',rend:.4,sem:10,ciclo:75,cada:28,meta:10},
 lechuga_bola:{u:'pieza',t:'unica',rend:1,ciclo:75,cada:14,meta:8},
 brocoli:{u:'pieza',t:'unica',rend:1,ciclo:80,cada:21,meta:6},
 apio:{u:'pieza',t:'unica',rend:1,ciclo:100,cada:30,meta:4},
 chile_serrano:{u:'kg',t:'continua',rend:.05,sem:16,ciclo:85,cada:56,meta:1},
 chile:{u:'kg',t:'continua',rend:.06,sem:16,ciclo:85,cada:56,meta:1},
 fresa:{u:'kg',t:'continua',rend:.05,sem:16,ciclo:90,cada:90,meta:2},
 limon:{u:'kg',t:'arbol',meta:4},naranja:{u:'kg',t:'arbol',meta:8},mango:{u:'kg',t:'arbol',meta:10},aguacate:{u:'kg',t:'arbol',meta:6}};
const perfil=c=>PERFIL[c.id]||(c.tipo==='perenne'?{u:'kg',t:'arbol',meta:0}:{u:'kg',t:'unica',rend:.2,ciclo:Number(c.dias)||60,cada:14,meta:0});

// Los días a cosecha viven en el cultivo: así Metas, Mis plantas y el calendario dicen la misma fecha
const norm=(m,c)=>({...m,cultivo:c.id,ciclo:Number(c.dias)||Number(m.ciclo)||60});
const perfilDe=c=>{const m=H().S.metas.find(x=>x.cultivo===c.id&&Number(x.meta)>0);return norm(m||perfil(c),c)};
const activas=()=>{const S=H().S;return S.metas.filter(m=>Number(m.meta)>0).map(m=>{const c=S.cultivos.find(x=>x.id===m.cultivo);return c&&norm(m,c)}).filter(Boolean)};
const epocaDe=(id,d)=>window.SEMBRAR?SEMBRAR.epoca(id,(d||new Date()).getMonth()):{en:true};
const planDe=id=>{const c=H().S.cultivos.find(x=>x.id===id);return window.SEMBRAR&&c&&c.tipo!=='perenne'?SEMBRAR.plan(c):null};
// el cálculo de una meta más lo que dice Sembrar: solo se avisa "falta producción" si sembrar ahora lo arregla
function calcPlan(m){const r=calc(m);if(r.hueco){const p=planDe(m.cultivo);if(p&&p.k!=='ya'){r.huecoSin=p.k==='fuera'?r.hueco:null;r.hueco=null}}return r}

// El cálculo
function calc(m){
 const t=new Date(),dm=new Date(t.getFullYear(),t.getMonth()+1,0).getDate(),dia=t.getDate(),mes=ymd(t).slice(0,7);
 const cos=H().S.cosechas.filter(k=>k.cultivo===m.cultivo&&(k.fecha||'').startsWith(mes))
  .reduce((a,k)=>a+(k.unidad&&k.unidad!=='kg'?(k.unidad===m.u?Number(k.cant||0):0):(m.u==='kg'?Number(k.kg||0):0)),0);
 const meta=Number(m.meta)||0,esper=meta*dia/dm,falta=Math.max(0,meta-cos),semRest=Math.max(1,(dm-dia+1)/7);
 const r={cos,meta,esper,falta,porSem:falta/semRest,pct:meta?Math.min(100,cos/meta*100):0,ritmo:meta?dia/dm*100:0};
 r.st=!meta?'off':cos>=meta?'lime':cos>=esper*.85||dia<=7?'ok':'warn'; // la primera semana del mes todavía no hay atraso
 if(m.t==='arbol'){const c=H().S.cultivos.find(x=>x.id===m.cultivo);r.arbol=true;r.temp=!!c&&Number(c.arboles)>0&&H().enTemporada(c);if(!r.temp&&['warn','ok'].includes(r.st)&&!cos)r.st='off';return r}
 const rend=Number(m.rend)||0,sem=Number(m.sem)||1,cada=Number(m.cada)||14,ciclo=Number(m.ciclo)||60;
 const total=m.t==='continua'?rend*sem:rend; // lo que da cada planta en toda su vida
 if(!total)return r;
 r.sembrarMes=meta/total*PERDIDA;
 r.porSiembra=Math.max(1,Math.ceil(r.sembrarMes*cada/30.4));
 r.produciendo=Math.ceil(m.t==='continua'?meta/(rend*4.35):meta/rend);
 r.enHuerto=Math.ceil(r.sembrarMes*(ciclo+(m.t==='continua'?sem*7:7))/30.4);
 r.cada=cada;
 const hoy=parse(ymd(t)),pr=pronostico(m);r.pr=pr;
 const s0=pr&&pr.plan[0];if(s0){r.prox=parse(s0.fecha);r.proxN=s0.n;r.toca=r.prox<=addD(hoy,1)}else{r.toca=false}
 r.hueco=pr&&pr.huecos.length&&siembras(m).length?pr.huecos:null;
 // fuera de época y sin nada que coseche en este mes: no es atraso, es que no toca
 r.fuera=!epocaDe(m.cultivo).en&&!(pr&&pr.sem.slice(0,4).some(w=>w.hay>0));if(r.fuera&&!cos)r.st='off';
 // si siembras hoy, la primera cosecha llega en…
 const lleg=new Date(hoy);lleg.setDate(lleg.getDate()+ciclo);r.llega=lleg;
 return r}

// ===== Pronóstico semana a semana y plan de siembra =====
const DIA=864e5;
// Calendario de pocos días: todo se siembra el mismo día de la semana ("día de huerto") y se cosecha ese día;
// lo que crece rápido (calabacita, pepino, tomate, fresa) se cosecha además a media semana para que no se pase.
const DSEM=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const FREQ=['calabacita','pepino','tomate','fresa'];
const diaHuerto=()=>{const a=H().S.ajustes.find(x=>x.id==='calendario');return a&&a.dia!=null?Number(a.dia):6};
const diaMedio=()=>(diaHuerto()+4)%7;
const proxDia=(d,wd)=>addD(d,(wd-d.getDay()+7)%7); // ese día de la semana, hoy o después
const cadaSem=m=>Math.max(7,Math.round((Number(m.cada)||14)/7)*7);
const hoy0=()=>parse(ymd(new Date()));
const addD=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const lunes=d=>addD(d,-((d.getDay()+6)%7));
// lo que está plantado hoy (sin lo que ya terminó); la única lista son los lotes de Mis plantas
function siembras(m){return (H().S.lotes||[]).filter(l=>l.cultivo===m.cultivo&&H().viva(l)&&!(window.PLANTAS&&PLANTAS.estado(l).k==='fin')).map(l=>({fecha:l.fecha,n:Number(l.n)||0}))}
// todo lo que se sembró, con lo ya cosechado: para saber cuánto rinden de verdad
const sembrado=m=>(H().S.lotes||[]).filter(l=>l.cultivo===m.cultivo&&!l.fallo).map(l=>({fecha:l.fecha,n:Number(l.n0||l.n)||0}));
const cosechoAlgunaVez=id=>H().S.cosechas.some(k=>k.cultivo===id);
// lo que da una planta sembrada en sd, por día, entre a y b (fechas); ya descuenta las que no se logran
function porPlanta(m,sd,a,b){const rend=Number(m.rend)||0,ciclo=Number(m.ciclo)||60;
 const ini=addD(sd,ciclo),dur=m.t==='continua'?(Number(m.sem)||1)*7:Math.max(14,Number(m.cada)||14),tot=m.t==='continua'?rend*(Number(m.sem)||1):rend;
 const fin=addD(ini,dur),x=Math.max(ini,a),y=Math.min(fin,b);
 return y>x?tot/PERDIDA*((y-x)/DIA)/dur:0}
// cuánto rinden de verdad tus plantas comparado con lo esperado (últimas 6 semanas, con 3 cosechas o más)
function ajuste(m){const S=H().S,h=hoy0(),a=addD(h,-42);let esp=0;sembrado(m).forEach(x=>esp+=x.n*porPlanta(m,parse(x.fecha),a,h));
 const ks=S.cosechas.filter(k=>k.cultivo===m.cultivo&&k.fecha>=ymd(a)&&k.fecha<ymd(h));
 const real=ks.reduce((t,k)=>t+(k.unidad&&k.unidad!=='kg'?(k.unidad===m.u?Number(k.cant||0):0):(m.u==='kg'?Number(k.kg||0):0)),0);
 if(ks.length<3||esp<=0)return{k:1,n:ks.length};return{k:Math.max(.5,Math.min(1.5,real/esp)),n:ks.length}}
function pronostico(m){if(m.t==='arbol'||!(Number(m.rend)>0)||!(Number(m.meta)>0))return null;
 const h=hoy0(),ciclo=Number(m.ciclo)||60,cada=cadaSem(m),aj=ajuste(m),k=aj.k;
 const W=Math.ceil(ciclo/7)+10,L0=lunes(h),wk=i=>addD(L0,i*7);
 const need=Number(m.meta)/4.35;
 const sem=Array.from({length:W},(_,i)=>({ini:wk(i),hay:0,plan:0}));
 const suma=(sd,n,campo)=>sem.forEach(w=>w[campo]+=n*k*porPlanta(m,sd,Math.max(w.ini,h),addD(w.ini,7)));
 const prev=siembras(m);
 // lo que se cosecha de una vez y ya está listo sigue en la tierra: cuenta desde hoy
 prev.forEach(x=>{let f=parse(x.fecha);if(m.t!=='continua'&&addD(f,ciclo)<h)f=addD(h,-ciclo);suma(f,Number(x.n)||0,'hay')});
 // huecos que ya no se alcanzan a tapar: antes de que una siembra de hoy dé cosecha
 const llega=addD(h,ciclo);
 const huecos=sem.filter(w=>addD(w.ini,7)<=llega&&w.ini>=L0&&w.hay<need*.8);
 // siembras sugeridas, respetando "sembrar cada"
 const ult=prev.length?prev.map(x=>parse(x.fecha)).sort((a,b)=>b-a)[0]:null;
 let d=proxDia(ult&&addD(ult,cada)>h?addD(ult,cada):h,diaHuerto());const plan=[];
 while(addD(d,ciclo)<addD(wk(W-1),7)&&plan.length<8){
  if(!epocaDe(m.cultivo,d).en){d=addD(d,7);continue} // no es su época: no se sugiere
  const a=addD(d,ciclo),b=addD(a,cada);let n=0;
  sem.forEach(w=>{const e=addD(w.ini,7);if(e<=a||w.ini>=b)return;const x=Math.max(w.ini,h),f=(Math.min(e,b)-Math.max(x,a))/(e-x);
   const falta=need*f-(w.hay+w.plan)*f;const pp=k*porPlanta(m,d,Math.max(x,a),Math.min(e,b));if(falta>0&&pp>0)n=Math.max(n,Math.ceil(falta/pp-1e-9))});
  if(n>0){plan.push({fecha:ymd(d),n,cosecha:ymd(a)});suma(d,n,'plan')}
  d=addD(d,cada)}
 return{sem,need,plan,huecos,k,aj,llega}}

const fmt=(x,u)=>H().num(x,u==='kg'?1:0);
const fdia=d=>{const h=parse(ymd(new Date()));const n=Math.round((d-h)/864e5);return n<=0?'hoy':n===1?'mañana':'el '+d.getDate()+' de '+MESL[d.getMonth()]};
const ST={lime:['Meta cumplida','c-lime'],ok:['Vas al ritmo','c-ok'],warn:['Vas atrasado','c-warn'],off:['Sin meta','']};

// Panel del modo Producción (va en el panel lateral de la foto). ids: limitar a esos cultivos
// Dos vistas, una pregunta cada una: "Esta semana" (¿qué hago?) y "Mis cultivos" (¿cómo voy?).
// El detalle de cada cultivo se abre aparte, para que el panel no se amontone.
let VISTA=(()=>{try{return localStorage.getItem('huerto-pvista')||'semana'}catch(e){return 'semana'}})();
const COLST={lime:'var(--lime)',ok:'var(--leaf)',warn:'var(--amber)',off:'rgba(255,255,255,.35)',grow:'var(--leaf)'};
// estado amable: no regañar a lo que apenas empieza o está creciendo
function estado(m,r){const hay=siembras(m).length;
 if(!r.arbol&&!r.cos&&!hay){if(r.fuera){const v=epocaDe(m.cultivo).vuelve;return['Se siembra en '+MESL[v],'','off']}return cosechoAlgunaVez(m.cultivo)?['Toca sembrar','c-warn','warn']:['Por empezar','','off']}
 if(r.arbol&&!r.cos&&!r.temp)return['Fuera de temporada','','off'];
 if(!r.arbol&&(!r.cos||r.st==='warn')&&siembras(m).length){const ciclo=Number(m.ciclo)||60,h=hoy0();if(siembras(m).every(x=>addD(parse(x.fecha),ciclo)>h)){const pr=siembras(m).map(x=>addD(parse(x.fecha),ciclo)).sort((a,b)=>a-b)[0];return['Creciendo · cosecha '+fdia(pr),'c-ok','grow']}}
 return[...ST[r.st],r.st]}
const DIB=id=>window.DIBUJO?window.DIBUJO(id):'';
const uCorta=u=>u==='kg'?'kg':u==='pieza'?'pzas':'manojos';
function lista(ids){const {cname}=H();
 return activas().filter(m=>!ids||ids.includes(m.cultivo))
  .map(m=>({m,r:calcPlan(m)})).sort((a,b)=>({warn:0,ok:1,lime:2,off:3}[a.r.st]-{warn:0,ok:1,lime:2,off:3}[b.r.st])||cname(a.m.cultivo).localeCompare(cname(b.m.cultivo)))}
// todo lo de un cultivo: va en la ficha de la cama o en la hoja de detalle
function detalle(m,r,uno){const {esc,cname,num}=H();const [stT,stC]=estado(m,r);const u=m.u||'kg';const nom=cname(m.cultivo).toLowerCase();
 const uM=n=>u==='kg'?'kg':un(u,n);
 const cab=`<div class="mh"><b>${uno?'Meta del mes':`<span class="mh-i">${DIB(m.cultivo)}</span>`+esc(cname(m.cultivo))}</b><span class="chip ${stC}">${stT}</span></div>
  <div class="mfrase">Quieres <b>${fmt(r.meta,u)} ${uM(r.meta)}</b> de ${esc(nom)} al mes</div>
  <div class="mnum">Llevas <b>${fmt(r.cos,u)} ${uM(r.cos)}</b> este mes${r.falta>0&&r.cos>0?` · te faltan ${fmt(r.falta,u)}`:''}</div>
  <div class="pbar big" title="La rayita marca dónde deberías ir hoy"><i style="width:${r.pct}%;background:${COLST[r.st]}"></i><s style="left:${r.ritmo}%"></s><em>${num(r.pct)}%</em></div>`;
 const botones=`<div class="opts" style="margin:12px 0 0"><button type="button" data-cos="${esc(m.id)}">+ Cosecha</button><button type="button" data-edit="${esc(m.id)}">Cambiar meta</button></div>`;
 if(r.arbol||!r.porSiembra)return `<div class="meta-it" data-meta="${esc(m.id)}">${cab}${r.arbol?`<p class="mtxt">${r.temp?'Tu árbol está en temporada: anota lo que cortes.':'Fuera de temporada: la meta cuenta cuando haya fruta.'}</p>`:''}${botones}</div>`;
 // tus plantas contra las que hacen falta, en dibujitos
 const SP=plantar(m),tienes=SP?SP.tiene:siembras(m).reduce((a,x)=>a+(Number(x.n)||0),0),need=SP?SP.need:r.enHuerto;const g=Math.max(1,Math.ceil(Math.max(need,tienes)/24));
 const nd=Math.ceil(need/g),td=Math.min(nd,Math.round(tienes/g)),extra=Math.max(0,Math.round(tienes/g)-nd);
 const dibs=[...Array(nd+extra)].map((_,i)=>`<span class="${i<td||i>=nd?'':'falta'}" style="--i:${i}">${DIB(m.cultivo)}</span>`).join('');
 const p0=SP?SP.p0:r.pr&&r.pr.plan[0];
 const frP=tienes>=need?`Para eso necesitas unas <b>${need}</b> plantas y tienes <b>${tienes}</b>. ¡Te alcanzan!`:`Para eso necesitas unas <b>${need}</b> plantas. Tienes <b>${tienes}</b>, te faltan <b>${need-tienes}</b>.`;
 // cosecha esperada por mes (lo sembrado + lo que te sugiero sembrar)
 const pr=r.pr,hoy=new Date();const ms=[...Array(5)].map((_,i)=>{const d=new Date(hoy.getFullYear(),hoy.getMonth()+i,1);return{k:d.getFullYear()*12+d.getMonth(),m:d.getMonth(),hay:i===0?r.cos:0,plan:0}});
 if(pr)pr.sem.forEach(w=>{const x=ms.find(y=>y.k===w.ini.getFullYear()*12+w.ini.getMonth());if(x){x.hay+=w.hay;x.plan+=w.plan}});
 const meta=Number(m.meta)||1;const barras=ms.map((x,i)=>{const h=Math.min(1,x.hay/meta)*100,hp=Math.min(1-Math.min(1,x.hay/meta),x.plan/meta)*100;const ok=x.hay>=meta*.8;
  return `<div class="${ok?'ok':''}" style="--i:${i}"><b>${x.hay>=.05||u!=='kg'?fmt(x.hay,u):'0'}</b><span class="mb"><i style="height:${h}%"></i>${hp>1?`<u style="height:${hp}%;bottom:${h}%"></u>`:''}</span><small>${MESL[x.m].slice(0,3)}</small></div>`}).join('');
 const w1=pr&&pr.sem.find(w=>w.hay>0);
 const frC=w1?`Empiezas a cosechar ${fdia(w1.ini)==='hoy'?'ya':'cerca del '+w1.ini.getDate()+' de '+MESL[w1.ini.getMonth()]}.`:'Con lo sembrado todavía no hay cosecha a la vista.';
 const accion=p0?`<div class="maccion"><span class="pico">${DIB(m.cultivo)}<b class="pbadge">${p0.n}</b></span><div><b>${SP&&SP.k==='ok'?'Opcional: siembra '+p0.n+' más':'Siembra '+p0.n} ${fdia(parse(p0.fecha))}</b><small>${SP&&SP.k==='ok'?'Ya la tienes completa; es para que no se te acabe. Tendrás':'Así tendrás'} ${esc(nom)} desde ${fdia(parse(p0.cosecha)).replace(/^el /,'el ')}.</small></div><button type="button" class="go" data-sembre="${esc(m.id)}">Ya sembré</button></div>`
  :`<div class="maccion ok"><span class="pico">${DIB(m.cultivo)}</span><div><b>${SP&&SP.k==='fuera'?'Ahora no es su época':'No hace falta sembrar por ahora'}</b><small>${SP&&SP.k==='fuera'?'Se vuelve a sembrar en '+MESL[SP.vuelve]+'.':'Con lo que tienes alcanza.'}</small></div></div>`;
 return `<div class="meta-it" data-meta="${esc(m.id)}">${cab}
  <div class="msec">Tus plantas</div><div class="mplantas">${dibs}</div>${g>1?`<small class="sub">Cada dibujo son ${g} plantas.</small>`:''}<p class="mtxt">${frP}</p>
  <div class="msec">Cosecha que viene, por mes</div><div class="mmeses" role="img" aria-label="Cosecha esperada por mes">${barras}</div>
  <div class="mleg"><span><i></i>Con lo que tienes</span><span><i class="p"></i>Si siembras lo sugerido</span><span><i class="t"></i>Tu meta</span></div>
  <p class="mtxt">${frC}</p>${accion}${botones}</div>`}
// lo que dice "Sembrar" de este cultivo, para que las dos pantallas cuenten lo mismo
function plantar(m){const c=window.SEMBRAR&&H().S.cultivos.find(x=>x.id===m.cultivo);if(!c)return null;const p=SEMBRAR.plan(c);const s=p.k==='ya'||p.k==='luego'?p:p.sig;
 return{...p,p0:s?{n:s.n,fecha:ymd(s.d),cosecha:ymd(addD(s.d,Number(m.ciclo)||60))}:null}}
function verDetalle(id){const {openSheet}=H();const m=activas().find(x=>x.id===id);if(!m)return;
 openSheet(`<div class="metas-p mdet">${detalle(m,calcPlan(m),false)}<div class="opts" style="margin-top:14px"><button type="button" data-cerrar>Cerrar</button></div></div>`)}

function panel(ids){if(!H())return'';const {S,esc,cname}=H();
 const t=new Date();const uno=ids&&ids.length===1;
 const head=r=>uno?'':`<h3><span>Producción de ${MESL[t.getMonth()]}${r?` <span class="chip">${r}</span>`:''}</span></h3>`;
 const ms=lista(ids);
 // el ciclo: 1 sembrar → 2 mis plantas → 3 cosechar; Metas guía todo (botón aparte)
 const SEG=v=>{const P=window.PLANTAS;
  const L=(S.lotes||[]).filter(l=>!l.fallo),pl=L.reduce((a,l)=>a+Number(l.n||0),0);const {listo,viene}=porCosechar();const v0=viene.find(x=>x.fecha);
  const dsem=d=>{const n=Math.round((d-hoy0())/DIA);return n<=1?(n<=0?'hoy':'mañana'):n<7?'el '+DSEM[d.getDay()]:n<45?'en '+Math.round(n/7)+' sem':'en '+Math.round(n/30.4)+' meses'};
  const arb=S.cultivos.reduce((a,c)=>a+(c.tipo==='perenne'?Number(c.arboles)||0:0),0);const fal=window.SEMBRAR?S.cultivos.map(c=>SEMBRAR.plan(c)).filter(p=>['ya','luego','fuera'].includes(p.k)).length:0;
  const st=[['semana','🌱','Sembrar',fal?'te faltan '+fal+(fal===1?' tipo':' tipos'):'todo completo'],['plantas','🪴','Mis plantas',pl+arb?pl+arb+' en total':'anota tus siembras'],['cosechar','🧺','Cosecha',listo.length?listo.length+' listas':v0?'próxima '+dsem(v0.fecha):'y metas']];
  return `<nav class="pflujo" role="tablist">${st.map(([k,ic,t,sub],i)=>`<button type="button" role="tab" data-pv="${k}" aria-selected="${v===k||(k==='cosechar'&&v==='cultivos')}" class="${k==='cosechar'&&listo.length?'hay':''}"><i>${ic}</i><span><b><em>${i+1}</em> ${t}</b><small>${sub}</small></span></button>`).join('')}</nav>`};
 const META=v=>`<button type="button" class="pmeta ${v==='cultivos'?'on':''}" data-pv="cultivos" aria-pressed="${v==='cultivos'}">🎯 Metas</button>`;
 const sig=(k,t)=>`<button type="button" class="psig" data-pv="${k}">${t} <span aria-hidden="true">→</span></button>`;
 if(!ids&&VISTA==='plantas'&&window.PLANTAS)return head('')+SEG('plantas')+window.PLANTAS.panel();
 if(!ids&&(VISTA==='cosechar'||VISTA==='cultivos'))return head('')+SEG('cosechar')+cosechaPanel(ms)+sig('semana','Para seguir cosechando, mira qué sembrar');
 if(!ids&&VISTA==='semana')return head('')+SEG('semana')+(window.SEMBRAR?SEMBRAR.panel():sembrarPanel(ms));
 if(!ms.length){if(uno)return `<p class="sub" style="margin:0 0 12px">${esc(cname(ids[0]))} todavía no tiene meta de producción.</p><div class="opts"><button class="go" type="button" data-nueva="${esc(ids[0])}">Poner meta</button></div>`;if(ids)return head('')+'<p class="sub">Ningún cultivo de aquí tiene meta todavía.</p><div class="opts"><button type="button" data-nueva>+ Meta</button></div>';
  return head('')+SEG('cultivos')+`<div class="pvacio"><div class="dibs">${['tomate','zanahoria','lechuga','fresa','mango'].map((k,i)=>`<span style="--i:${i}">${DIB(k)}</span>`).join('')}</div><b>¿Cuánto quieres cosechar al mes?</b><p class="sub">Elige una meta y la app te dice qué sembrar y cuándo, cada semana.</p><div class="opts"><button class="go" type="button" data-sug>Usar metas para una familia de 4</button><button type="button" data-nueva>Elegir yo</button></div></div>`}
 if(uno){const {m,r}=ms[0];return detalle(m,r,true)}
 const al=ms.filter(x=>x.r.st==='ok'||x.r.st==='lime').length,act=ms.filter(x=>x.r.st!=='off').length;
 const al_=alertas(ms);if(!ids)avisar(al_);
 const v=ids?'cultivos':VISTA;
 const seg=ids?'':SEG(v);
 const empezados=ms.filter(({m,r})=>!['off','grow'].includes(estado(m,r)[2])).length;
 return head(empezados?al+' de '+act+' al ritmo':'')+seg+(ids?'':`<p class="pmintro">Tus metas deciden cuánto sembrar en el paso 1. Toca una para ver el detalle.</p>`)+cultivos(ms)+(ids?'':sig('semana','Ver qué sembrar para cumplirlas'))}

// ---- "Esta semana": el próximo día de huerto, con botones de un toque ----
const ESCENA=`<svg class="brota" viewBox="0 0 90 64" aria-hidden="true"><g class="sol"><circle cx="72" cy="16" r="8" fill="#ffd25a"/><path d="M72 2v5M72 25v5M58 16h5M81 16h5M62 6l3 3M79 23l3 3M62 26l3-3M79 9l3-3" stroke="#ffd25a" stroke-width="2" stroke-linecap="round"/></g><path d="M6 56h62" stroke="#7a5a2a" stroke-width="5" stroke-linecap="round"/><path class="st" d="M36 54V30" stroke="#3fae4a" stroke-width="3" stroke-linecap="round"/><path class="h1" d="M36 36c0-8-6-12-13-12 0 8 6 12 13 12Z" fill="#5fd07e"/><path class="h2" d="M36 32c0-7 5-11 12-11 0 7-5 11-12 11Z" fill="#c6f36b"/></svg>`;
function semana(ms,al_){const {esc,cname}=H();const hoy=ymd(new Date());
 const sinSem=ms.filter(({m,r})=>!r.arbol&&r.pr&&!siembras(m).length);
 const empieza=sinSem.length?`<div class="pempieza"><div><b>Primero: dime qué ya tienes sembrado</b><span class="sub">${sinSem.length} ${sinSem.length===1?'cultivo':'cultivos'} sin anotar. Con eso sé qué viene en camino.</span></div><button type="button" class="go" data-yasembrado>Anotar</button></div>`:'';
 const malas=al_.filter(a=>a.c==='a-bad').slice(0,2);
 const avisos=malas.length?`<ul class="alertas suave">${malas.map(a=>`<li class="${a.c}"><b>${a.t}</b><span>${a.s}</span></li>`).join('')}</ul>`:'';
 const cal=calendario(ms,4);
 if(!cal.length)return empieza+avisos+`<div class="pdia"><p class="sub" style="margin:0">Esta semana no hace falta sembrar ni cosechar. ¡Tu huerto va bien!</p></div>`+ajustes();
 const x=cal[0],d=x.d;const nom=x.f===hoy?'Hoy':fdia(d)==='mañana'?'Mañana':DSEM[d.getDay()]+' '+d.getDate();
 const met=id=>ms.find(y=>y.m.cultivo===id);
 const sRows=x.s.sort((a,b)=>cname(a.id).localeCompare(cname(b.id))).map((y,i)=>{const mm=met(y.id);return `<div class="prow" style="--i:${i}"><span class="pico">${DIB(y.id)}<b class="pbadge">${y.n}</b></span><span class="pnom">${esc(cname(y.id))}<small>sembrar ${y.n} ${y.n===1?'planta':'plantas'}</small></span>${mm?`<button type="button" class="pok" data-quick="${esc(mm.m.id)}" data-n="${y.n}" aria-label="Ya sembré ${y.n} ${esc(cname(y.id))}">✓ Listo</button>`:''}</div>`}).join('');
 const cRows=x.c.map((y,i)=>{const mm=met(y.id);return `<div class="prow" style="--i:${i+x.s.length}"><span class="pico">${DIB(y.id)}${y.q!=null?`<b class="pbadge cos">${fmt(y.q,y.u)}</b>`:''}</span><span class="pnom">${esc(cname(y.id))}<small>${y.q!=null?'unos '+fmt(y.q,y.u)+' '+(y.u==='kg'?'kg':un(y.u,2)):'en temporada'}</small></span>${mm?`<button type="button" class="pcos" data-cos="${esc(mm.m.id)}">+ Cosecha</button>`:''}</div>`}).join('');
 const luego=cal.slice(1).map(z=>{const nn=fdia(z.d)==='mañana'?'Mañana':DSEM[z.d.getDay()].slice(0,3)+' '+z.d.getDate();
  return `<li><b>${nn}</b>${z.s.length?' · sembrar '+z.s.map(y=>y.n+' '+cname(y.id).toLowerCase()).join(', '):''}${z.c.length?' · cosechar '+z.c.map(y=>cname(y.id).toLowerCase()).join(', '):''}</li>`}).join('');
 return empieza+avisos+`<div class="pdia"><div class="pdia-top"><div class="pdia-h"><span>Próximo día de huerto</span><b>${nom}</b></div>${ESCENA}</div>
  ${x.s.length?`<div class="pgrupo"><em>🌱 Sembrar</em>${sRows}</div>`:''}
  ${x.c.length?`<div class="pgrupo"><em class="cos">🧺 Cosechar</em>${cRows}</div>`:''}</div>
  ${luego?`<details class="pluego"><summary>Después</summary><ul>${luego}</ul></details>`:''}`+ajustes()}
// ---- "Cosechar": lo que está listo, lo que viene y lo que ya cosechaste ----
const UNI={kg:'kg',pieza:'piezas',manojo:'manojos'};
function porCosechar(){const {S,cosechaEst,enTemporada}=H();const P=window.PLANTAS?PLANTAS.porCosechar():[];const con=new Set(P.map(x=>x.id));
 S.cultivos.filter(c=>c.tipo!=='perenne'&&!con.has(c.id)&&!(window.PLANTAS&&PLANTAS.tiene(c.id))&&c.siembra&&S.camas.some(b=>b.cultivo===c.id)).forEach(c=>{const d=cosechaEst(c);if(d)P.push({id:c.id,n:0,donde:'en el huerto',fecha:d})});
 S.cultivos.map(c=>({c,fr:c.tipo==='perenne'&&Number(c.arboles)?H().frutaDe(c):''})).filter(x=>x.fr).forEach(({c,fr})=>P.push({id:c.id,n:Number(c.arboles)||0,arbol:true,fruta:fr,donde:fr==='madura'?'fruta lista':fr==='verde'?'fruta verde · suele madurar de '+(c.temporada||'').toLowerCase():'en flor',fecha:fr==='madura'?hoy0():null}));
 const h=hoy0(),lim=addD(h,3);
 // lo que da por semanas (y los árboles) se corta y vuelve a estar listo en el siguiente día de cosecha, no el mismo día
 const Q=P.map(x=>{const c=S.cultivos.find(y=>y.id===x.id);if(!x.fecha||!c||!(x.arbol||perfilDe(c).t==='continua'))return{...x,ok:!!x.fecha&&x.fecha<=lim};
  const u=S.cosechas.filter(k=>k.cultivo===x.id).map(k=>k.fecha).sort().pop();const nx=u&&(FREQ.includes(x.id)?new Date(Math.min(proxDia(addD(parse(u),2),diaHuerto()),proxDia(addD(parse(u),2),diaMedio()))):proxDia(addD(parse(u),3),diaHuerto()));
  return nx&&nx>h&&x.fecha<=nx?{...x,fecha:nx,otra:true,ok:false}:{...x,ok:x.fecha<=lim}});
 // una línea por planta: varias siembras listas se suman
 const G=new Map();Q.filter(x=>x.ok).sort((a,b)=>a.fecha-b.fecha).forEach(x=>{const o=G.get(x.id);if(o){o.n+=x.n;if(o.donde!==x.donde)o.donde='en total'}else G.set(x.id,{...x})});
 return{listo:[...G.values()],viene:Q.filter(x=>!x.ok).sort((a,b)=>(a.fecha||9e15)-(b.fecha||9e15)),todo:P}}
// lo que toca cosechar hoy según tus días (el día de huerto todo; a media semana, lo que crece rápido) y lo que puede esperar
function cosechaHoy(){const {listo}=porCosechar(),wd=new Date().getDay(),dh=diaHuerto(),dm=diaMedio();
 const va=x=>wd===dh||(wd===dm&&FREQ.includes(x.id));const luego=listo.filter(x=>!va(x));
 const rap=wd!==dm&&luego.some(x=>FREQ.includes(x.id))&&(dm-wd+7)%7<(dh-wd+7)%7;
 return{hoy:listo.filter(va),luego,dia:DSEM[rap?dm:dh]}}
function cosecharPanel(){const {S,esc,cname,num}=H();const {listo,viene}=porCosechar();const mes=ymd(new Date()).slice(0,7);
 const cm=S.cosechas.filter(k=>(k.fecha||'').startsWith(mes));const kg=cm.reduce((a,k)=>a+(!k.unidad||k.unidad==='kg'?Number(k.kg||0):Number(k.kg||0)),0);
 const otras={};cm.filter(k=>k.unidad&&k.unidad!=='kg').forEach(k=>otras[k.unidad]=(otras[k.unidad]||0)+Number(k.cant||0));
 const extra=Object.entries(otras).map(([u,n])=>num(n)+' '+(n===1?u:UNI[u]||u)).join(' · ');
 const nom=x=>(x.n?x.n+' ':'')+(x.arbol&&x.n===1?cname(x.id).toLowerCase()+(x.id==='limon'?'ero':'o'):cname(x.id).toLowerCase());
 const sem=d=>{const n=Math.round((d-hoy0())/DIA);return n<=7?'en '+n+' días':n<45?'en '+Math.round(n/7)+' semanas':'en '+Math.round(n/30.4)+' meses'};
 const rows=listo.map((x,i)=>`<div class="prow" style="--i:${i}"><span class="pico">${DIB(x.id)}</span><span class="pnom">${esc(cname(x.id))}<small>${esc((x.n?x.n+' ':'')+x.donde)}</small></span><button type="button" class="pcos" data-cosechar="${esc(x.id)}">+ Cosecha</button></div>`).join('');
 const prox=viene.slice(0,8).map((x,i)=>`<li style="--i:${i}"><span class="pico">${DIB(x.id)}</span><span class="pnom">${esc(cname(x.id))}<small>${esc((x.n&&!x.arbol?x.n+' ':'')+x.donde)}</small></span><span class="cuando">${x.fecha?`<b>${sem(x.fecha)}</b><small>${x.fecha.getDate()} ${MESL[x.fecha.getMonth()].slice(0,3)}</small>`:x.fruta==='verde'?'<b>pronto</b><small>temporada</small>':'<b>después</b>'}</span></li>`).join('');
 const ult=[...S.cosechas].sort((a,b)=>(b.fecha||'').localeCompare(a.fecha||'')||(b.ts||0)-(a.ts||0)).slice(0,5);
 return `<div class="ccab"><div><span>Cosechado en ${MESL[new Date().getMonth()]}</span><b><em data-cuenta="${Math.round(kg*10)/10}">${num(kg,1)}</em> kg</b>${extra?`<small>y ${esc(extra)}</small>`:''}</div><button type="button" class="go" data-cosechar="">+ Anotar cosecha</button></div>
  <div class="sec">Listo para cosechar ${listo.length?`<span class="chip c-ok">${listo.length}</span>`:''}</div>
  ${listo.length?`<div class="pdia"><div class="pgrupo">${rows}</div></div>`:`<div class="pdia cnada">${ESCENA}<div><b>Todavía nada listo</b><span class="sub">${viene[0]&&viene[0].fecha?'Lo primero: '+esc(cname(viene[0].id).toLowerCase())+' '+sem(viene[0].fecha)+'.':'Anota lo que siembras en Mis plantas y aquí verás cuándo cosechar.'}</span></div></div>`}
  ${prox?`<div class="sec">Lo que viene</div><ul class="cprox">${prox}</ul>`:''}
  ${ult.length?`<div class="sec">Lo último que cosechaste</div><ul class="cult">${ult.map(k=>`<li><span class="pico">${DIB(k.cultivo)}</span>${esc(cname(k.cultivo))}<b>${k.unidad&&k.unidad!=='kg'?num(k.cant)+' '+(UNI[k.unidad]||k.unidad):num(k.kg,1)+' kg'}</b><small>${parse(k.fecha).getDate()} ${MESL[parse(k.fecha).getMonth()].slice(0,3)}</small></li>`).join('')}</ul>`:''}`}
// ---- ③ Cosecha y metas: lo listo, un calendario de lo que viene por mes y tus metas con sus barras ----
let MESSEL=null;
const MESN={ene:0,feb:1,mar:2,abr:3,may:4,jun:5,jul:6,ago:7,sep:8,oct:9,nov:10,dic:11};
function calCosecha(){const {S}=H();const {todo}=porCosechar();const h=hoy0();const k0=h.getFullYear()*12+h.getMonth();
 const M=[...Array(6)].map((_,i)=>{const d=new Date(h.getFullYear(),h.getMonth()+i,1);return{i,m:d.getMonth(),k:k0+i,it:new Map()}});
 const add=(k,x,desde)=>{const mm=M.find(y=>y.k===k);if(!mm)return;const o=mm.it.get(x.id)||{id:x.id,n:0,desde,arbol:x.arbol};o.n+=x.n||0;if(desde&&(!o.desde||desde<o.desde))o.desde=desde;mm.it.set(x.id,o)};
 todo.forEach(x=>{const c=S.cultivos.find(y=>y.id===x.id);if(!c)return;
  if(x.arbol){const t=(c.temporada||'').toLowerCase().match(/(\w{3}) a (\w{3})/);const a=t?MESN[t[1]]:null,b=t?MESN[t[2]]:null;
   M.forEach(mm=>{const todo=/todo/.test((c.temporada||'').toLowerCase());const ok=x.fruta==='madura'?mm.i===0:todo?mm.i<3:a!=null&&(a<=b?mm.m>=a&&mm.m<=b:mm.m>=a||mm.m<=b);if(ok)add(mm.k,{...x,n:0},null)});return}
  if(!x.fecha)return;const p=perfilDe(c),ini=p.t!=='continua'&&x.fecha<h?h:x.fecha;const fin=p.t==='continua'?addD(ini,(Number(p.sem)||6)*7):addD(ini,14);
  for(let d=new Date(ini.getFullYear(),ini.getMonth(),1);d<=fin;d=new Date(d.getFullYear(),d.getMonth()+1,1))add(d.getFullYear()*12+d.getMonth(),x,x.fecha<h?h:x.fecha)});
 return M}
function cosechaPanel(ms){const {S,esc,cname,num}=H();const {listo}=porCosechar();const mes=ymd(new Date()).slice(0,7);
 const cm=S.cosechas.filter(k=>(k.fecha||'').startsWith(mes));const kg=cm.reduce((a,k)=>a+Number(k.kg||0),0);const de=u=>cm.filter(k=>k.unidad===u).reduce((a,k)=>a+Number(k.cant||0),0);const uds=[['pieza',de('pieza')],['manojo',de('manojo')]].filter(x=>x[1]);
 const M=calCosecha();if(MESSEL==null||!M[MESSEL])MESSEL=(M.find(m=>m.it.size)||M[0]).i;const sel=M[MESSEL];
 const cab=`<div class="ccab"><div><span>Cosechado en ${MESL[new Date().getMonth()]}</span><b>${kg?`<em data-cuenta="${Math.round(kg*10)/10}">${num(kg,1)}</em> kg`:''}${uds.map(([u,n],i)=>`${kg||i?' · ':''}<em data-cuenta="${n}">${num(n)}</em> ${un(u,n)}`).join('')}${!kg&&!uds.length?'Nada aún':''}</b></div><span class="cc-acc"><button type="button" class="go" data-cosechar="">+ Anotar cosecha</button>${S.cosechas.length?'<button type="button" class="x" data-registros="cosechas">Ver y corregir</button>':''}</span></div>`;
 const lst=listo.length?`<div class="clisto"><div class="cl-t">✨ Listo para cosechar</div><div class="cl-row">${listo.map((x,i)=>`<button type="button" data-cosechar="${esc(x.id)}" style="--i:${i}"><i>${DIB(x.id)}</i><span>${esc(cname(x.id))}<small>${esc((x.n?x.n+' ':'')+x.donde)}</small></span><b>+</b></button>`).join('')}</div></div>`:'';
 const cal=`<div class="sec">Tu calendario de cosechas</div><div class="ccal" role="tablist">${M.map(m=>{const ids=[...m.it.keys()];return `<button type="button" role="tab" data-cmes="${m.i}" aria-selected="${m.i===MESSEL}" class="${ids.length?'':'vacio'}" style="--i:${m.i}"><b>${MESL[m.m].slice(0,3)}</b><span class="cc-ic">${ids.slice(0,4).map((id,j)=>`<i style="--j:${j}">${DIB(id)}</i>`).join('')}${ids.length>4?`<em>+${ids.length-4}</em>`:''}</span>${ids.length?'':'<small>nada</small>'}</button>`}).join('')}</div>
  <div class="cdet">${sel.it.size?[...sel.it.values()].sort((a,b)=>(a.desde||0)-(b.desde||0)).map((o,i)=>{const u=(S.metas.find(m=>m.cultivo===o.id)||{}).u;return `<div class="cd-row" style="--i:${i}"><span class="pico">${DIB(o.id)}</span><span class="pnom">${esc(cname(o.id))}<small>${o.arbol?'temporada de fruta':o.n?o.n+(o.n===1?' planta':' plantas')+' dando cosecha':''}</small></span><span class="cuando">${o.desde&&o.desde>hoy0()&&o.desde.getFullYear()*12+o.desde.getMonth()===sel.k?`<b>desde el ${o.desde.getDate()}</b><small>${MESL[o.desde.getMonth()].slice(0,3)}</small>`:'<b>todo el mes</b>'}</span></div>`}).join(''):`<p class="sub" style="margin:6px 2px">En ${MESL[sel.m]} no hay cosecha a la vista. Siembra en el paso ① para llenar este mes.</p>`}</div>`;
 const metas=ms.length?`<div class="sec">Tus metas del mes <button type="button" class="x" data-nueva style="margin-left:auto">+ Meta</button></div>${cultivos(ms)}`
  :`<div class="sec">Tus metas</div><div class="pvacio"><div class="dibs">${['tomate','lechuga','fresa'].map((k,i)=>`<span style="--i:${i}">${DIB(k)}</span>`).join('')}</div><b>¿Cuánto quieres cosechar al mes?</b><p class="sub">Con una meta te digo cuánto sembrar y ves tu avance con barras.</p><div class="opts"><button class="go" type="button" data-sug>Usar metas para una familia de 4</button><button type="button" data-nueva>Elegir yo</button></div></div>`;
 return cab+lst+cal+metas}

const unidad=cid=>{const c=H().S.cultivos.find(x=>x.id===cid);return c?perfilDe(c).u||'kg':'kg'};
// cuántas plantas se sacan con una cosecha: enteras en lo que se corta una vez (rábano, papa…); ninguna en lo que sigue dando
function saca(cid,cant,u){const c=H().S.cultivos.find(x=>x.id===cid);if(!c||c.tipo==='perenne'||!window.PLANTAS)return null;
 const hay=PLANTAS.sacables(cid).reduce((a,l)=>a+Number(l.n||0),0);if(!hay)return null;const p=perfilDe(c);
 return{hay,continua:p.t==='continua',n:p.t==='continua'?0:Math.min(hay,u==='pieza'&&p.u!=='pieza'?Math.round(cant):u===p.u?Math.round(cant/(Number(p.rend)||1)):0)}}
// hoja de cosecha para cualquier cultivo (sin necesitar meta)
function cosechar(id){const {S,esc,cname,put,uid,openSheet,closeSheet,flash}=H();const cs=S.cultivos.slice().sort((a,b)=>a.nombre.localeCompare(b.nombre));
 const uDe=unidad;
 const u0=id?uDe(id):'kg';
 openSheet(`<form id="fCos" class="fcos"><div class="fc-cab"><span class="pico" id="fcI">${id?DIB(id):DIB('brote')}</span><h2>${id?'Cosecha de '+esc(cname(id)).toLowerCase():'Anotar cosecha'}</h2></div>
  ${id?`<input type="hidden" name="cultivo" value="${esc(id)}">`:`<label>¿Qué cosechaste?<select name="cultivo" required><option value="">Elige…</option>${cs.map(c=>`<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join('')}</select></label>`}
  <label>¿Cuánto?</label><div class="fc-cant"><button type="button" data-d="-1" aria-label="Menos">−</button><input name="cant" type="number" min="0" step="any" inputmode="decimal" required value="1"><button type="button" data-d="1" aria-label="Más">+</button></div>
  <div class="rmin fc-u">${Object.entries(UNI).map(([k,t])=>`<label><input type="radio" name="unidad" value="${k}" ${k===u0?'checked':''}><span><b>${k==='kg'?'kg':t}</b></span></label>`).join('')}</div>
  <div class="row"><label id="fcP" hidden><span></span><input type="number" name="plantas" min="0" inputmode="numeric" value="0"></label><label id="fcK" hidden>Peso en kg<input type="number" name="peso" min="0" step="any" inputmode="decimal" placeholder="Opcional"></label><label>Fecha<input type="date" name="fecha" value="${ymd(new Date())}" max="${ymd(new Date())}" required></label></div>
  <div class="row" style="margin-top:12px"><button type="button" data-close>Cancelar</button><button class="go">Guardar</button></div></form>`);
 const f=$('fCos');let toco=false;
 // propone cuántas plantas salieron de la tierra, hasta que tú pongas otro número
 const plantas=()=>{const u=f.unidad.value,d=saca(f.cultivo.value,Number(f.cant.value)||0,u),l=$('fcP');$('fcK').hidden=u==='kg';l.hidden=!d;if(!d)return;l.firstElementChild.textContent=(d.continua?'¿Quitaste plantas?':'Plantas que sacaste')+' (hay '+d.hay+')';f.plantas.max=d.hay;if(!toco)f.plantas.value=d.n};
 f.plantas.addEventListener('input',()=>toco=true);f.addEventListener('input',e=>{if(e.target!==f.plantas)plantas()});f.addEventListener('change',e=>{if(e.target.name==='cultivo')toco=false;if(e.target!==f.plantas)plantas()});
 f.querySelectorAll('[data-d]').forEach(b=>b.addEventListener('click',()=>{const kg=f.unidad.value==='kg';const v=Math.max(0,(Number(f.cant.value)||0)+Number(b.dataset.d)*(kg?.5:1));f.cant.value=kg?Math.round(v*10)/10:Math.round(v);plantas()}));
 if(f.cultivo.tagName==='SELECT')f.cultivo.addEventListener('change',()=>{const v=f.cultivo.value;$('fcI').innerHTML=DIB(v||'brote');if(v){const u=uDe(v);f.querySelector(`[name=unidad][value="${u}"]`).checked=true}});
 plantas();
 f.addEventListener('submit',e=>{e.preventDefault();const v=Number(f.cant.value);if(!(v>0))return;const u=f.unidad.value,c=f.cultivo.value;
  put('cosechas',uid(),u==='kg'?{cultivo:c,fecha:f.fecha.value,kg:v,nota:'',ts:Date.now()}:{cultivo:c,fecha:f.fecha.value,cant:v,unidad:u,kg:Number(f.peso.value)||0,nota:'',ts:Date.now()});
  const q=$('fcP').hidden?0:Number(f.plantas.value)||0;if(q)PLANTAS.sacar(c,q,f.fecha.value);
  closeSheet();flash('Anotado: '+H().num(v,u==='kg'?1:0)+' '+(u==='kg'?'kg':un(u,v))+' de '+cname(c).toLowerCase()+(q?' · salieron '+q+' de Mis plantas':''));window.FX&&FX.play('ok');setTimeout(()=>window.CELEBRA&&CELEBRA(document.getElementById('side'),22),80)})}

// ---- "Sembrar": qué sembrar, cuántas, cuándo y dónde; y qué pasar a la torre o al huerto ----
function sembrarPanel(ms){const {S,esc,cname}=H();const P=window.PLANTAS;
 if(!ms.length)return `<div class="pvacio"><div class="dibs">${['lechuga','tomate','fresa','cilantro','brocoli'].map((k,i)=>`<span style="--i:${i}">${DIB(k)}</span>`).join('')}</div><b>¿Qué quieres cosechar cada mes?</b><p class="sub">Pon tus metas y aquí te digo qué sembrar, cuántas, cuándo y dónde.</p><div class="opts"><button class="go" type="button" data-sug>Usar metas para una familia de 4</button><button type="button" data-pv="cultivos">Elegir yo</button></div></div>`;
 const al_=alertas(ms);const hoy=ymd(new Date());const cal=calendario(ms,8).filter(x=>x.s.length);
 const libres=P?P.libresTorres():0;const cama=id=>{const b=S.camas.find(x=>x.cultivo===id);return b?b.nombre:'su cama'};
 const dia=d=>{const f=ymd(d);return f===hoy?'Hoy':fdia(d)==='mañana'?'Mañana':DSEM[d.getDay()].replace(/^./,c=>c.toUpperCase())+' '+d.getDate()+' '+MESL[d.getMonth()].slice(0,3)};
 const como=id=>P?P.como(id):['esponja','cama',30];
 const x=cal[0];
 const fila=(y,i)=>{const mm=ms.find(z=>z.m.cultivo===y.id);const c=como(y.id);const sem=c[2]?Math.max(1,Math.round(c[2]/7)):0;
  const sub=c[0]==='cama'?'En su cama del huerto':`${sem} ${sem===1?'semana':'semanas'} en esponja, luego ${c[1]==='torre'?'a la torre':'al huerto'}`;
  return `<div class="srow" style="--i:${i}"><span class="pico">${DIB(y.id)}</span><span class="pnom"><span><b>${y.n}</b> ${esc(cname(y.id).toLowerCase())}</span><small>${sub}</small></span>${mm?`<button type="button" class="pok sok" data-quick="${esc(mm.m.id)}" data-n="${y.n}" aria-label="Ya sembré ${y.n} ${esc(cname(y.id))}" title="Ya sembré">✓</button>`:''}</div>`};
 const grupo=(k,t,s2)=>{const ys=x?x.s.filter(y=>como(y.id)[0]===k).sort((a,b)=>b.n-a.n):[];return ys.length?`<div class="sgrupo"><div class="sg-t">${t}<small>${s2}</small></div>${ys.map(fila).join('')}</div>`:''};
 const enTorre=x?x.s.filter(y=>como(y.id)[1]==='torre').reduce((a,y)=>a+y.n,0):0;
 const hero=x?`<div class="pdia"><div class="pdia-top"><div class="pdia-h"><span>${x.f===hoy?'Hoy toca sembrar':'Tu próximo día de siembra'}</span><b>${dia(x.d)}</b></div>${ESCENA}</div>
  ${grupo('esponja','🧽 En esponjas','Una semilla por esponja, siempre húmedas')}${grupo('cama','🌱 Directo en la tierra','Semillas a 1 cm de hondo y riega suave')}
  ${enTorre?`<p class="snota">${enTorre<=libres?`Cuando crezcan caben en tus torres: tienes ${libres} hoyos libres.`:`Tus torres tienen ${libres} hoyos libres: lo demás va al huerto.`}</p>`:''}
  <p class="sayuda">Toca ✓ cuando ya lo sembraste.</p></div>`
  :`<div class="pdia cnada">${ESCENA}<div><b>No toca sembrar estas semanas</b><span class="sub">Con lo que tienes alcanzas tus metas. Te aviso cuando haya que sembrar.</span></div></div>`;
 const tr=P?P.pendTras():[];
 const tras=tr.length?`<div class="sec">Pasa a su lugar</div><div class="pdia"><div class="pgrupo">${tr.map(({l,a},i)=>`<div class="srow" style="--i:${i}"><span class="pico">${DIB(l.cultivo)}<b class="pbadge">${l.n}</b></span><span class="pnom"><span>Pasa ${l.n} ${esc(cname(l.cultivo).toLowerCase())} ${a==='torre'?'a la torre':'al huerto'}</span><small>Ya tienen raíz y hojitas · ${a==='torre'?'una por hoyo':esc(cama(l.cultivo))}</small></span><button type="button" class="pok" data-pl-tras="${esc(l.id)}">Trasplantar</button></div>`).join('')}</div></div>`:'';
 const malas=al_.filter(a=>a.c==='a-bad').slice(0,2);
 const avisos=malas.length?`<ul class="alertas">${malas.map(a=>`<li class="${a.c}"><b>${a.t}</b><span>${a.s}</span></li>`).join('')}</ul>`:'';
 const luego=cal.slice(1,6).map(z=>`<li><b>${dia(z.d)}</b><span>${z.s.map(y=>`<i>${DIB(y.id)}</i>${y.n} ${esc(cname(y.id).toLowerCase())}`).join(' · ')}</span></li>`).join('');
 const {listo}=porCosechar();
 const cos=listo.length?`<div class="scos"><span>También puedes cosechar:</span> ${listo.map(y=>`<button type="button" data-cosechar="${esc(y.id)}"><i>${DIB(y.id)}</i>${esc(cname(y.id))}</button>`).join('')}</div>`:'';
 return hero+tras+(luego?`<div class="sec">Lo que sigue</div><ul class="sluego">${luego}</ul>`:'')+cos+(avisos?`<div class="sec">Para no quedarte sin cosecha</div>${avisos}`:'')+ajustes()}

// ---- En Metas: qué sembrar para cumplirlas (antes estaba en "Esta semana") ----
function sembrar(ms,al_){const {esc,cname}=H();
 const sinSem=ms.filter(({m,r})=>!r.arbol&&r.pr&&!siembras(m).length);
 const empieza=sinSem.length?`<div class="pempieza"><div><b>Primero: dime qué ya tienes sembrado</b><span class="sub">${sinSem.length} ${sinSem.length===1?'cultivo':'cultivos'} sin anotar. Con eso sé qué viene en camino.</span></div><button type="button" class="go" data-yasembrado>Anotar</button></div>`:'';
 const malas=al_.filter(a=>a.c==='a-bad').slice(0,2);
 const avisos=malas.length?`<ul class="alertas">${malas.map(a=>`<li class="${a.c}"><b>${a.t}</b><span>${a.s}</span></li>`).join('')}</ul>`:'';
 const cal=calendario(ms,6).filter(x=>x.s.length);const x=cal[0];if(!x)return empieza+avisos;
 const d=x.d,hoy=ymd(new Date());const nom=x.f===hoy?'Hoy':fdia(d)==='mañana'?'Mañana':DSEM[d.getDay()]+' '+d.getDate();const met=id=>ms.find(y=>y.m.cultivo===id);
 const sRows=x.s.map((y,i)=>{const mm=met(y.id);return `<div class="prow" style="--i:${i}"><span class="pico">${DIB(y.id)}<b class="pbadge">${y.n}</b></span><span class="pnom">${esc(cname(y.id))}<small>sembrar ${y.n} ${y.n===1?'planta':'plantas'}</small></span>${mm?`<button type="button" class="pok" data-quick="${esc(mm.m.id)}" data-n="${y.n}" aria-label="Ya sembré ${y.n} ${esc(cname(y.id))}">✓ Listo</button>`:''}</div>`}).join('');
 const luego=cal.slice(1).map(z=>`<li><b>${fdia(z.d)==='mañana'?'Mañana':DSEM[z.d.getDay()].slice(0,3)+' '+z.d.getDate()}</b> · sembrar ${z.s.map(y=>y.n+' '+cname(y.id).toLowerCase()).join(', ')}</li>`).join('');
 return empieza+avisos+`<div class="pdia"><div class="pdia-top"><div class="pdia-h"><span>Para cumplir tus metas, siembra</span><b>${nom}</b></div></div><div class="pgrupo">${sRows}</div>${luego?`<details class="pluego"><summary>Después</summary><ul>${luego}</ul></details>`:''}</div>`}
function ajustes(){const dh=diaHuerto();const pl=n=>/s$/.test(n)?n:n+'s';
 const sel=`<select data-diahuerto aria-label="Día de huerto">${DSEM.map((n,i)=>`<option value="${i}" ${i===dh?'selected':''}>${n}</option>`).join('')}</select>`;
 return `<details class="pajustes"><summary>Ajustes</summary><label class="pdh">Mi día de huerto ${sel}</label><p class="sub">Siembras y cosechas los ${pl(DSEM[dh])}; calabacita, pepino, tomate y fresa también se cosechan los ${pl(DSEM[diaMedio()])}.</p><div class="opts">${avisosBtn()}<button type="button" data-nueva>+ Meta</button></div></details>`}

// ---- "Mis cultivos": cuadritos con su avance; al tocar se abre el detalle ----
// recién puesto (sin siembras ni cosechas): no tiene caso decirle "atrasado"
const nuevo=(m,r)=>!r.cos&&!siembras(m).length&&!H().S.cosechas.some(k=>k.cultivo===m.cultivo);
function cultivos(ms){const {esc,cname}=H();if(!ms.length)return'';
 const tot=ms.filter(x=>x.r.meta>0&&x.r.st!=='off');const gp=tot.length?tot.reduce((a,x)=>a+Math.min(100,x.r.pct),0)/tot.length:0;const rit=ms[0]?ms[0].r.ritmo:0;
 return `<div class="ptot"><div><b data-cuenta="${Math.round(gp)}" data-suf="%">${H().num(gp)}%</b> de tus metas del mes</div><div class="pbar big"><i style="width:${gp}%"></i><s style="left:${rit}%" title="Dónde deberías ir hoy"></s></div><span class="sub">La rayita es dónde deberías ir hoy (${H().num(rit)}%).</span></div>
 <div class="ptiles">${ms.map(({m,r},i)=>{const u=m.u||'kg';return `<button type="button" class="ptile st-${estado(m,r)[2]}" data-mdet="${esc(m.id)}" style="--i:${i}"><span class="pt-i">${DIB(m.cultivo)}</span><span class="pt-n">${esc(cname(m.cultivo))}${r.hueco?' <i title="Se viene falta de producción">!</i>':''}</span><span class="pt-v"><b>${fmt(r.cos,u)}</b> de ${fmt(r.meta,u)} ${uCorta(u)}</span><span class="pbar"><i style="width:${r.pct}%;background:${COLST[estado(m,r)[2]]||COLST[r.st]}"></i></span><span class="pt-s">${estado(m,r)[0]}</span></button>`}).join('')}
 <button type="button" class="ptile pnueva" data-nueva style="--i:${ms.length}">+ Meta</button></div>`}

// ---- Para empezar: todo lo que ya está sembrado, en un solo formulario ----
function yaSembrado(){const {S,esc,cname,put,uid,openSheet,closeSheet,flash}=H();
 const ms=lista(null).filter(({m,r})=>!r.arbol&&r.pr&&!siembras(m).length);if(!ms.length)return;
 const hace=ymd(addD(new Date(),-30));
 openSheet(`<form id="fYa"><h2>¿Qué ya tienes sembrado?</h2><p class="sub" style="margin:0 0 12px">Pon cuántas plantas hay de cada uno. Si no tienes, déjalo vacío.</p>
 <div class="yalista">${ms.map(({m})=>`<label class="yarow"><span>${esc(cname(m.cultivo))}</span><input type="number" inputmode="numeric" min="0" name="n_${esc(m.id)}" placeholder="0"></label>`).join('')}</div>
 <label style="margin-top:12px">Más o menos las sembraste el<input type="date" name="fecha" value="${hace}" required></label>
 <div class="opts" style="margin-top:14px"><button class="go">Guardar</button><button type="button" id="yaX">Cancelar</button></div></form>`);
 const f=$('fYa');$('yaX').onclick=closeSheet;
 f.onsubmit=e=>{e.preventDefault();const fe=f.fecha.value;let k=0;
  ms.forEach(({m})=>{const n=Number(f['n_'+m.id].value);if(!(n>0))return;k++;anotaLote(m.cultivo,n,fe,true)});
  if(k)put('bitacora',uid(),{tipo:'nota',fecha:ymd(new Date()),texto:`Anoté lo que ya estaba sembrado (${k} cultivos)`,ts:Date.now()});
  closeSheet();flash(k?`Listo: ${k} ${k===1?'cultivo anotado':'cultivos anotados'}`:'No anotaste ninguno',4000)}}
// un toque: "ya sembré n" con la fecha de hoy
const anotaLote=(c,n,fe,ya)=>{const d=ya?'cama':window.PLANTAS?PLANTAS.como(c)[0]:'esponja';H().put('lotes',H().uid(),{cultivo:c,n,fecha:fe,donde:d,torre:'',brote:ya?fe:'',ts:Date.now()})};
function rapido(id,n){const {S,put,uid,cname,flash}=H();const m=S.metas.find(x=>x.id===id);if(!m||!(n>0))return;const fe=ymd(new Date());anotaLote(m.cultivo,n,fe);
 put('bitacora',uid(),{tipo:'nota',fecha:fe,texto:`Siembra: ${n} ${cname(m.cultivo).toLowerCase()}`,ts:Date.now()});
 flash(`Anotado: sembraste ${n} ${cname(m.cultivo).toLowerCase()} · ya está en Mis plantas`,4000)}

// color y texto de una cama en modo Producción
function cama(cid){const m=activas().find(x=>x.cultivo===cid);if(!m)return null;const r=calcPlan(m);const u=m.u||'kg';
 return{pct:r.pct,col:r.hueco?'#ff7a5c':{lime:'#c6f36b',ok:'#5fd07e',warn:'#f2b84b',off:'#d9e2d4'}[r.st],extra:fmt(r.cos,u)+'/'+fmt(r.meta,u)+' '+(u==='kg'?'kg':u==='pieza'?'pzas':'manojos'),toca:r.toca,info:estado(m,r)[0]}}
// resumen para el chip del modo
function resumen(){const ms=lista(null);const al=alertas(ms);avisar(al);return al.filter(a=>a.c!=='a-warn').length}

function sugeridas(){const {S,put}=H();S.cultivos.forEach(c=>{if(S.metas.some(m=>m.cultivo===c.id))return;const p=perfil(c);if(!p.meta)return;
 const {nota,...q}=p;put('metas','m-'+c.id,{cultivo:c.id,...q,ciclo:q.ciclo||Number(c.dias)||null,ultima:'',plantas:''})})}

function hoja(id,cultivo){const {S,esc,put,del,openSheet,closeSheet,cname}=H();
 let m=S.metas.find(x=>x.id===id);const nuevo=!m;
 if(!m){const c=S.cultivos.find(x=>x.id===cultivo)||S.cultivos.find(c=>!S.metas.some(x=>x.cultivo===c.id))||S.cultivos[0];if(!c)return;const {nota,...p}=perfil(c);m={cultivo:c.id,...p,ciclo:p.ciclo||Number(c.dias)||60}}
 {const c=S.cultivos.find(x=>x.id===m.cultivo);if(c)m=norm(m,c)}
 const libres=S.cultivos.filter(c=>c.id===m.cultivo||!S.metas.some(x=>x.cultivo===c.id));
 const o=(v,l,cur)=>`<option value="${v}"${String(cur)===String(v)?' selected':''}>${l}</option>`;
 openSheet(`<form id="fMeta"><h2>${nuevo?'Nueva meta':'Meta de '+esc(cname(m.cultivo))}</h2>
 <p class="sub" style="margin:0 0 14px">Cuánto quieres cosechar al mes. Los datos de la planta vienen con valores de partida; ajústalos con lo que veas en tu huerto.</p>
 <div class="row" style="display:flex;flex-wrap:wrap;gap:10px">
 ${nuevo?`<label class="g">Cultivo<select name="cultivo">${libres.map(c=>o(c.id,esc(c.nombre),m.cultivo)).join('')}</select></label>`:''}
 <label>Meta al mes<input type="number" name="meta" min="0" step="any" value="${m.meta??''}" required></label>
 <label>Unidad<select name="u">${o('kg','kg',m.u)}${o('pieza','piezas',m.u)}${o('manojo','manojos',m.u)}</select></label>
 <label class="g">Cómo se cosecha<select name="t">${o('unica','Una vez por planta (rábano, zanahoria, papa)',m.t)}${o('continua','Varias semanas (tomate, chile, lechuga por hojas)',m.t)}${o('arbol','Árbol frutal',m.t)}</select></label>
 <label data-no-arbol>Da cada planta<span class="sub" style="margin:0" id="rendLbl"></span><input type="number" name="rend" min="0" step="any" value="${m.rend??''}"></label>
 <label data-cont>Semanas produciendo<input type="number" name="sem" min="1" value="${m.sem??''}"></label>
 <label data-no-arbol>Días a 1ª cosecha<input type="number" name="ciclo" min="1" value="${m.ciclo??''}"></label>
 <label data-no-arbol>Sembrar cada<select name="cada">${[7,14,21,28,56,90].map(d=>o(d,d===7?'semana':d%7===0&&d<90?(d/7)+' semanas':d+' días',m.cada||14)).join('')}</select></label>
 </div><p class="tip" id="metaPrev"></p>
 <div class="opts" style="margin-top:14px"><button class="go">Guardar</button><button type="button" id="metaX">Cancelar</button>${nuevo?'':'<button type="button" id="metaDel">Quitar meta</button>'}</div></form>`);
 const f=$('fMeta');
 const leer=()=>({...m,cultivo:f.cultivo?f.cultivo.value:m.cultivo,meta:Number(f.meta.value)||0,u:f.u.value,t:f.t.value,rend:Number(f.rend.value)||0,sem:Number(f.sem.value)||null,ciclo:Number(f.ciclo.value)||null,cada:Number(f.cada.value)});
 const prev=()=>{const x=leer();f.querySelectorAll('[data-no-arbol]').forEach(e=>e.hidden=x.t==='arbol');f.querySelectorAll('[data-cont]').forEach(e=>e.hidden=x.t!=='continua');
  $('rendLbl').textContent=`(${un(x.u,2)}${x.t==='continua'?' por semana':' en total'})`;
  const r=calc(x);$('metaPrev').textContent=x.t==='arbol'?'Los frutales no se siembran por meta: aquí solo llevas la cuenta de lo cosechado.':r.porSiembra?`Para ${fmt(x.meta,x.u)} ${un(x.u,x.meta)} al mes necesitas unas ${r.produciendo} plantas produciendo a la vez y sembrar ${r.porSiembra} cada ${x.cada} días (unas ${r.enHuerto} en el huerto contando las que van creciendo).`:'Pon cuánto da cada planta para calcular la siembra.'};
 f.addEventListener('input',prev);prev();
 if(f.cultivo)f.cultivo.onchange=()=>{const c=S.cultivos.find(x=>x.id===f.cultivo.value);const {nota,...p}=perfil(c);Object.assign(m,p,{cultivo:c.id,ciclo:p.ciclo||Number(c.dias)||60});closeSheet();hoja(null,c.id)};
 f.onsubmit=e=>{e.preventDefault();const x=leer();delete x.id;put('metas',id||'m-'+x.cultivo,x);const c=S.cultivos.find(y=>y.id===x.cultivo);if(c&&x.t!=='arbol'&&x.ciclo&&x.ciclo!==Number(c.dias))put('cultivos',c.id,{...c,dias:x.ciclo});closeSheet()};
 $('metaX').onclick=closeSheet;const d=$('metaDel');d&&(d.onclick=()=>{del('metas',id);closeSheet()})}

// con meta o sin meta, la misma hoja de cosecha
function cosecha(id){const m=H().S.metas.find(x=>x.id===id);if(m)cosechar(m.cultivo)}

function sembre(id,ya){const {S,put,uid,cname,openSheet,closeSheet,esc}=H();const m=activas().find(x=>x.id===id);if(!m)return;const r=calc(m);
 openSheet(`<form id="fSem"><h2>Siembra de ${esc(cname(m.cultivo))}</h2><p class="sub" style="margin:0 0 14px">${ya?'Cuántas plantas tienes ahora y más o menos cuándo las sembraste. Si sembraste en tandas, guarda una y luego agrega las demás con "Sembré".':'Anótala para que el pronóstico sepa qué viene en camino.'}</p><div style="display:flex;flex-wrap:wrap;gap:10px;align-items:end">
 <label>Plantas<input type="number" name="n" min="1" value="${ya?(m.plantas||''):((plantar(m)||{}).p0||{}).n||r.porSiembra||1}" required></label><label>${ya?'Sembradas el':'Fecha'}<input type="date" name="fecha" value="${ymd(new Date())}" required></label></div>
 <div class="opts" style="margin-top:14px"><button class="go">Guardar</button><button type="button" id="semX">Cancelar</button></div></form>`);
 const f=$('fSem');$('semX').onclick=closeSheet;
 f.onsubmit=e=>{e.preventDefault();const n=Number(f.n.value),fe=f.fecha.value;if(!n)return;anotaLote(m.cultivo,n,fe,ya);
  put('bitacora',uid(),{tipo:'nota',fecha:fe,texto:`${ya?'Ya sembrado':'Siembra'}: ${n} ${cname(m.cultivo).toLowerCase()}`,ts:Date.now()});closeSheet()}}

// ===== Alertas =====
function alertas(ms){const {cname}=H();const out=[];const h=hoy0();
 ms.forEach(({m,r})=>{const nom=cname(m.cultivo),u=m.u||'kg';if(!r.arbol&&r.pr&&!siembras(m).length)return;
  if(r.hueco){const a=r.hueco[0].ini,b=addD(r.hueco[r.hueco.length-1].ini,6);const f=r.hueco.reduce((t,w)=>t+Math.max(0,r.pr.need-w.hay),0);
   out.push({c:'a-bad',p:1,t:`Falta producción de ${nom.toLowerCase()}: ${fdia(a<h?h:a)} al ${b.getDate()} de ${MESL[b.getMonth()]}`,s:`Te faltarán unos ${fmt(f,u)} ${un(u,f)}; lo que siembres hoy llega hasta ${fdia(r.llega)}. Siembra ya y cubre ese hueco comprando o con otro cultivo.`})}
  else if(r.huecoSin)out.push({c:'a-warn',p:3,t:`${nom}: ahora no es su época`,s:`Se vuelve a sembrar en ${MESL[epocaDe(m.cultivo).vuelve]}.`})
  else if(r.st==='warn'&&!r.arbol)out.push({c:'a-warn',p:2,t:`${nom}: vas atrasado este mes`,s:`Llevas ${fmt(r.cos,u)} de ${fmt(r.meta,u)} ${un(u,r.meta)}; necesitas unos ${fmt(r.porSem,u)} por semana. ¿Ya anotaste tus cosechas?`})});

 const lista=(xs,f)=>xs.map(f).join(', ');
 calendario(ms,3).filter(x=>x.d<=addD(h,1)).forEach(x=>{const cu=fdia(x.d);
  if(x.s.length)out.push({c:'a-go',p:0,t:`${cu==='hoy'?'Hoy':'Mañana'} es día de siembra`,s:'Siembra '+lista(x.s.slice(0,4),y=>y.n+' '+cname(y.id).toLowerCase())+(x.s.length>4?' y '+(x.s.length-4)+' más':'')+'.'});
  if(x.c.length)out.push({c:'a-go',p:0,t:`${cu==='hoy'?'Hoy':'Mañana'} es día de cosecha`,s:'Cosecha '+lista(x.c,y=>cname(y.id).toLowerCase()+(y.q!=null?' (unos '+fmt(y.q,y.u)+' '+un(y.u,y.q)+')':''))+(x.c.some(y=>FREQ.includes(y.id))?'. Calabacita y pepino: corta todo lo que pase de 15 cm aunque se vea chico, así no se pasan para el siguiente corte.':'.')})});
 return out.sort((a,b)=>a.p-b.p)}
// qué cosechar en el día d (hasta el siguiente día de cosecha de ese cultivo)
function aCosechar(ms,d){const wd=d.getDay(),dh=diaHuerto(),dm=diaMedio();if(wd!==dh&&wd!==dm)return[];const out=[];const ya=ymd(d)===ymd(hoy0())?new Set(H().S.cosechas.filter(k=>k.fecha===ymd(d)).map(k=>k.cultivo)):new Set();
 ms.forEach(({m,r})=>{if(ya.has(m.cultivo))return;const fr=FREQ.includes(m.cultivo);if(wd===dm&&!fr)return;
  if(r.arbol){if(wd===dh&&r.temp)out.push({id:m.cultivo,txt:'en temporada'});return}
  const nx=fr?proxDia(addD(d,1),wd===dh?dm:dh):addD(d,7);let q=0;
  siembras(m).forEach(x=>q+=(Number(x.n)||0)*porPlanta(m,parse(x.fecha),d,nx));
  const k=r.pr?r.pr.k:1;q*=k;if(q>=(m.u==='kg'?.05:.5))out.push({id:m.cultivo,q,u:m.u||'kg'})});
 return out}
// los próximos días de huerto: siembra y cosecha juntas
function calendario(ms,cuantos){const hoy=hoy0(),out=[];const sie={};
 if(window.SEMBRAR)SEMBRAR.siembras().forEach(x=>{const f=ymd(x.d);(sie[f]=sie[f]||[]).push({id:x.id,n:x.n})});
 for(let i=0;i<21&&out.length<cuantos;i++){const d=addD(hoy,i),f=ymd(d);const s=sie[f]||[],c=aCosechar(ms,d);
  if(s.length||c.length)out.push({d,f,s,c})}
 return out}
// próximas siembras para el plan de la semana
function proximas(dias){const {S,cname}=H();const lim=ymd(addD(hoy0(),dias||6));const out=[];
 if(window.SEMBRAR)SEMBRAR.siembras().filter(x=>ymd(x.d)<=lim).forEach(x=>out.push({fecha:ymd(x.d),n:x.n,cultivo:x.id,nombre:cname(x.id)}));return out}

// gráfica de barras: producción esperada por semana contra lo que necesitas
function grafica(pr,u){if(!pr)return'';const sem=pr.sem.slice(0,12);const mx=Math.max(pr.need*1.3,...sem.map(w=>w.hay+w.plan))||1;
 return `<div class="prono" role="img" aria-label="Producción esperada por semana">${sem.map(w=>{const ok=w.hay>=pr.need*.8,okp=w.hay+w.plan>=pr.need*.8;
  return `<div title="Semana del ${w.ini.getDate()} ${MESL[w.ini.getMonth()].slice(0,3)}: ${fmt(w.hay,u)} con lo sembrado${w.plan?' + '+fmt(w.plan,u)+' con el plan':''}"><i class="h ${ok?'':'bad'}" style="height:${w.hay/mx*100}%"></i><i class="p" style="height:${w.plan/mx*100}%"></i></div>`}).join('')}<s style="bottom:${pr.need/mx*100}%"></s></div>
 <div class="prono-l"><span><i class="h"></i>Sembrado</span><span><i class="p"></i>Con el plan</span><span><i class="n"></i>Lo que necesitas (${fmt(pr.need,u)}/sem)</span></div>`}

// Avisos del navegador: una vez al día por alerta, si das permiso en este dispositivo
const NOTIF='Notification' in window;
function avisosBtn(){if(!NOTIF)return'';return Notification.permission==='granted'?'<span class="chip c-ok">Avisos activos en este dispositivo</span>':Notification.permission==='denied'?'':'<button type="button" data-avisos>Activar avisos en este dispositivo</button>'}
function avisar(al){if(!NOTIF||Notification.permission!=='granted')return;const k='huerto-avisos-'+ymd(new Date());let ya=[];try{ya=JSON.parse(localStorage.getItem(k)||'[]')}catch(e){}
 al.filter(a=>a.c!=='a-warn'&&!ya.includes(a.t)).forEach(a=>{try{new Notification('Mi huerto',{body:a.t+'. '+a.s})}catch(e){}ya.push(a.t)});try{localStorage.setItem(k,JSON.stringify(ya));Object.keys(localStorage).filter(x=>x.startsWith('huerto-avisos-')&&x!==k).forEach(x=>localStorage.removeItem(x))}catch(e){}}

document.addEventListener('change',e=>{const s=e.target.closest('[data-diahuerto]');if(!s)return;const a=H().S.ajustes.find(x=>x.id==='calendario')||{};H().put('ajustes','calendario',{...a,dia:Number(s.value)})});
document.addEventListener('click',e=>{const b=e.target.closest('.metas-p button');if(!b)return;
 if(b.dataset.pv){try{LADO=''}catch(x){}VISTA=b.dataset.pv;try{localStorage.setItem('huerto-pvista',VISTA)}catch(x){}H().render();return}
 if(b.dataset.mdet){verDetalle(b.dataset.mdet);return}
 if(b.hasAttribute('data-cerrar')){H().closeSheet();return}
 if(b.hasAttribute('data-yasembrado')){yaSembrado();return}
 if(b.hasAttribute('data-cosechar')){cosechar(b.dataset.cosechar||null);return}
 if(b.dataset.cmes!=null){MESSEL=Number(b.dataset.cmes);window.FX&&FX.play('tic');H().render();return}
 if(b.dataset.quick){b.disabled=true;b.textContent=b.classList.contains('sok')?'✓':'✓ Anotado';const fr=b.closest('.srow');if(fr)fr.classList.add('hecho');window.CELEBRA&&CELEBRA(b);window.FX&&FX.play('ok');setTimeout(()=>rapido(b.dataset.quick,Number(b.dataset.n)),450);return}
 if(b.hasAttribute('data-sug'))sugeridas();else if(b.hasAttribute('data-nueva'))hoja(null,b.dataset.nueva||null);
 else if(b.dataset.edit)hoja(b.dataset.edit);else if(b.dataset.cos)cosecha(b.dataset.cos);else if(b.dataset.sembre)sembre(b.dataset.sembre,!!b.dataset.ya);
 else if(b.hasAttribute('data-avisos'))Notification.requestPermission().then(()=>render(),()=>{})});

// Resumen para "Pregúntale a tu huerto"
function contexto(){const {cname}=H();return activas().map(m=>{const r=calcPlan(m);const u=m.u||'kg';
 return `${cname(m.cultivo)}: meta ${m.meta} ${un(u,2)}/mes, llevo ${fmt(r.cos,u)}${r.porSiembra?`, necesito ${r.produciendo} plantas produciendo${siembras(m).length?', última siembra '+siembras(m).map(x=>x.fecha).sort().pop():''}${r.pr&&r.pr.plan.length?', plan de siembra: '+r.pr.plan.slice(0,3).map(p=>p.n+' el '+p.fecha).join(', '):''}${r.hueco?', faltará producción desde '+ymd(r.hueco[0].ini):''}`:''}`}).join('\n')}

function total(){const ms=activas().map(m=>calc(m)).filter(r=>r.st!=='off');
 return{n:ms.length,gp:ms.length?ms.reduce((a,r)=>a+Math.min(100,r.pct),0)/ms.length:0}}
// sinCosecha: General ya pone lo que toca cosechar en su propio renglón
function primera(sinCosecha){const ms=lista(null);const a=alertas(ms).find(x=>x.c!=='a-warn'&&!(sinCosecha&&/día de cosecha$/.test(x.t)));return a?a.t:null}
const vista=v=>{VISTA=v;try{localStorage.setItem('huerto-pvista',v)}catch(x){}};
window.METAS={perfilDe,unidad,saca,cosechar,cosechaHoy,porCosechar,vista,total,primera,panel,cama,resumen,calc,contexto,perfil,pronostico,proximas,diaHuerto,diaMedio};
}
