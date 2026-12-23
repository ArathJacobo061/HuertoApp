// El huerto sobre la foto: dibujo de camas, zoom, edición con el dedo o el ratón y cambio de foto.
// Se carga como script normal: comparte nombres con los demás archivos de js/app/ (ver index.html).

// ===== El huerto en foto: camas marcadas sobre la imagen real =====
// Cada cama es un documento en "camas" con x,y,w,h en fracciones de la foto (0 a 1), así sirve para cualquier foto.
const FOTO_DEF={url:'img/huerto-19.webp',ar:736/1318};
// Camas de la foto provisional (20 camas, se borró una: quedan 19, una por planta). Se cambian una sola vez.
const CAMAS_V=2,CAMAS19=[{"id":"cT","nombre":"Tinaco","tipo":"agua","capacidad":1100,"x":0.93,"y":0.955,"w":0.06,"h":0.035},{"id":"cA","nombre":"Cama A","cultivo":"limon","x":0.1114,"y":0.0721,"w":0.1671,"h":0.1578},{"id":"cB","nombre":"Cama B","cultivo":"lechuga","x":0.3261,"y":0.0721,"w":0.159,"h":0.1578},{"id":"cC","nombre":"Cama C","cultivo":"lechuga_bola","x":0.5367,"y":0.0721,"w":0.159,"h":0.1578},{"id":"cD","nombre":"Cama D","cultivo":"calabacita","x":0.7446,"y":0.0721,"w":0.163,"h":0.1578},{"id":"cE","nombre":"Cama E","cultivo":"chile","x":0.1114,"y":0.2504,"w":0.1671,"h":0.1495},{"id":"cF","nombre":"Cama F","cultivo":"fresa","x":0.3261,"y":0.2504,"w":0.159,"h":0.1495},{"id":"cG","nombre":"Cama G","cultivo":"mango","x":0.5367,"y":0.2504,"w":0.159,"h":0.1495},{"id":"cH","nombre":"Cama H","cultivo":"naranja","x":0.7446,"y":0.2504,"w":0.163,"h":0.1495},{"id":"cI","nombre":"Cama I","cultivo":"aguacate","x":0.1114,"y":0.4287,"w":0.1671,"h":0.1419},{"id":"cJ","nombre":"Cama J","cultivo":"tomate","x":0.3261,"y":0.4287,"w":0.159,"h":0.1419},{"id":"cK","nombre":"Cama K","cultivo":"rabano","x":0.5367,"y":0.4287,"w":0.159,"h":0.1419},{"id":"cL","nombre":"Cama L","cultivo":"espinaca","x":0.7446,"y":0.4287,"w":0.163,"h":0.1419},{"id":"cM","nombre":"Cama M","cultivo":"pepino","x":0.1114,"y":0.6032,"w":0.1671,"h":0.148},{"id":"cN","nombre":"Cama N","cultivo":"cebolla_cambray","x":0.3261,"y":0.6032,"w":0.159,"h":0.148},{"id":"cO","nombre":"Cama O","cultivo":"zanahoria","x":0.5367,"y":0.6032,"w":0.159,"h":0.148},{"id":"cP","nombre":"Cama P","cultivo":"cilantro","x":0.7446,"y":0.6032,"w":0.163,"h":0.148},{"id":"cQ","nombre":"Cama Q","cultivo":"cebolla","x":0.1114,"y":0.7754,"w":0.1671,"h":0.1517},{"id":"cR","nombre":"Cama R","cultivo":"cebolla_morada","x":0.3261,"y":0.7754,"w":0.159,"h":0.1517},{"id":"cS","nombre":"Cama S","cultivo":"papa","x":0.5367,"y":0.7754,"w":0.159,"h":0.1517}];
const foto=()=>{const F={...FOTO_DEF,...(S.ajustes.find(x=>x.id==='foto')||{})};if(/^img\/huerto-(19|ejemplo)\.jpg$/.test(F.url))F.url=FOTO_DEF.url;return F};
const SAL={sana:['Sana','#5fd07e'],estres:['Estrés','#f2b84b'],plaga:['Plaga','#ff7a5c'],enferma:['Enferma','#ff7a5c']};
const HOJA=/lechuga|cilantro|apio|zanahoria|r[aá]bano|papa|perejil|espinaca|cebolla/i;
const etapas=c=>c&&HOJA.test(c.nombre||'')?['Siembra','Crecimiento','Cosecha']:['Siembra','Crecimiento','Floración','Fruto','Cosecha'];
function etapaAuto(c){const E=etapas(c);if(!c)return 0;const k=cropState(c,false);if(c.tipo==='perenne')return enTemporada(c)?E.length-1:1;if(k.pct==null)return 0;if(k.pct>=100)return E.length-1;
 const p=k.pct/100;return E.length===3?(p<.12?0:1):(p<.12?0:p<.45?1:p<.65?2:3)}
const cropOf=b=>S.cultivos.find(c=>c.id===b.cultivo);
const AREA={cultivo:'Cama de cultivo',agua:'Tinaco o tanque',casa:'Casa',bodega:'Bodega o composta',otro:'Otra área'};
const isArea=b=>b.tipo&&b.tipo!=='cultivo';
function bedInfo(b){if(isArea(b)){const N=b.tipo==='agua'?nivelTinaco():null;const lv=N?N.v:null;return{area:true,c:null,z:null,zs:{atr:false},k:{st:'area',info:AREA[b.tipo]||'Área',pct:null},col:b.tipo==='agua'?'#7cc8ff':'#e2cfa8',sal:null,E:[],ei:0,hv:null,on:b.tipo==='agua'&&zonas().some(valveOn),lv,extra:b.tipo==='agua'?(lv!=null?num(lv)+'%':b.capacidad?num(b.capacidad)+' L':''):''}}
 const c=cropOf(b);const z=c?zona(c.zona):null;const zs=z?zoneState(z):{atr:false};const k=c?cropState(c,zs.atr):{st:'off',info:'Sin cultivo',pct:null};
 const sal=b.salud&&b.salud!=='sana'?b.salud:null;const col=sal?SAL[sal][1]:{ok:'#5fd07e',lime:'#c6f36b',warn:'#f2b84b',off:'#d9e2d4'}[k.st];
 const E=etapas(c);const ei=b.etapa!=null&&b.etapa!==''?Math.min(Number(b.etapa),E.length-1):etapaAuto(c);
 const hv=z?haNum(z.haH):null;const on=z?valveOn(z):false;
 const extra=on?'regando':hv!=null?num(hv)+'%':sal?SAL[sal][0]:b.frutos?num(b.frutos)+' frutos':c?(k.pct==null&&c.tipo!=='perenne'?k.info:E[ei]):'';
 return{c,z,zs,k,col,sal,E,ei,hv,on,extra}}
let VIEW={s:1,x:0,y:0},SEL=null,EDIT=false,FOCUS=null,CHIP='all';
// modo de la vista principal: 'estado' (se ve como "General": salud, riego, etapas) o 'produccion' (metas del mes y siembras). Misma foto, mismo panel.
let MODO=(()=>{try{const m=localStorage.getItem('huerto-modo');return ['estado','riego','clima','salud','produccion'].includes(m)?m:'estado'}catch(e){return 'estado'}})();
// tarjetas que cada modo muestra en el panel; se toman de #parking y regresan ahí
const PANEL={riego:[['Riego y humedad'],'cHum','riegoCard','cAgua'],clima:[['Clima'],'cWx','cTemp'],produccion:[null,'cKg']};
const CASA=new Map();
function mover(id,dest){const el=$(id);if(!el)return;if(!CASA.has(id))CASA.set(id,{p:el.parentNode,n:el.nextSibling});dest.appendChild(el)}
// (lo que está en un diálogo abierto se queda: si no, + Anotar se vaciaba al guardar o al minuto)
function park(){CASA.forEach((c,id)=>{const el=$(id);if(el&&el.parentNode!==c.p&&!el.closest('.dlg.on'))c.p.insertBefore(el,c.n&&c.n.parentNode===c.p?c.n:null)})}
const PROD=()=>MODO==='produccion'&&!!window.METAS;
function applyView(anim){const st=$('stage');st.classList.toggle('anim',!!anim);st.style.transform=`translate(${VIEW.x*100}%,${VIEW.y*100}%) scale(${VIEW.s})`;$('viewer').style.setProperty('--inv',(1/VIEW.s).toFixed(3));$('viewer').classList.toggle('zoomed',VIEW.s>1.01)}
function clampView(){VIEW.s=Math.max(1,Math.min(5,VIEW.s));VIEW.x=Math.min(0,Math.max(1-VIEW.s,VIEW.x));VIEW.y=Math.min(0,Math.max(1-VIEW.s,VIEW.y))}
function bbox(bs){const x=Math.min(...bs.map(b=>b.x)),y=Math.min(...bs.map(b=>b.y));return{x,y,w:Math.max(...bs.map(b=>b.x+b.w))-x,h:Math.max(...bs.map(b=>b.y+b.h))-y}}
function zoomTo(b){
 // con el huerto en grande no se acerca: la página baja hasta esa parte del huerto
 if(document.body.classList.contains('grande')){VIEW={s:1,x:0,y:0};applyView(true);const r=$('viewer').getBoundingClientRect();scrollBy({top:r.top+(b.y+b.h/2)*r.height-innerHeight/2,behavior:'smooth'});return}
 const s=Math.max(1,Math.min(3.2,.62/Math.max(b.w,b.h)));const cx=b.x+b.w/2,cy=b.y+b.h/2;VIEW={s,x:.5-cx*s,y:.5-cy*s};clampView();applyView(true)}
function zoomBy(f,anim=true){const cx=(.5-VIEW.x)/VIEW.s,cy=(.5-VIEW.y)/VIEW.s;VIEW.s*=f;VIEW.x=.5-cx*VIEW.s;VIEW.y=.5-cy*VIEW.s;clampView();applyView(anim)}
// Dibuja las camas sobre la foto (y en modo Clima, las sombras, la luz y la brújula). El control de hora del
// modo Clima la llama solo a ella para que las sombras se muevan sin redibujar toda la app.
// el tinaco se dibuja como un tanque con su nivel de agua, para que se reconozca de un vistazo
function tanqueHTML(b,I){const lv=I.lv!=null?Math.max(0,Math.min(100,I.lv)):null;const y=(46-34*(lv!=null?lv:70)/100).toFixed(1);
 return `<div class="tq${lv!=null&&lv<25?' bajo':''}"><svg viewBox="0 0 44 54" aria-hidden="true"><defs><clipPath id="tqc${esc(b.id)}"><rect x="5" y="10" width="34" height="38" rx="6"/></clipPath></defs>
  <rect x="5" y="10" width="34" height="38" rx="6" fill="#1d3b52" stroke="#cfe9ff" stroke-width="2"/>
  <g clip-path="url(#tqc${esc(b.id)})"><path class="tq-ola" d="M-30 ${y} q7 -3 14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t14 0 V60 H-30Z" fill="${lv!=null?'#5bb8ff':'rgba(91,184,255,.55)'}"/></g>
  <rect x="12" y="4" width="20" height="7" rx="2.5" fill="#cfe9ff"/><path d="M9 20h26M9 34h26" stroke="rgba(207,233,255,.35)" stroke-width="1.5"/></svg>
  <span class="tqt"><b>Tinaco</b><small>${lv!=null?num(lv)+'% · ':''}${b.capacidad?num(b.capacidad)+' L':'agua'}</small></span></div>`}
// Torres hidropónicas en la foto (en el hueco de abajo a la derecha): cada hoyo verde es una planta
function torresHTML(){const P=window.PLANTAS;if(!P)return'';const T=P.torres();if(!T.length)return'';
 const L=S.lotes.filter(l=>viva(l)&&l.donde==='torre');
 return T.map((t,k)=>{const n=Math.min(t.hoyos,L.filter(l=>(l.torre||'t1')===t.id).reduce((a,l)=>a+Number(l.n||0),0));const cols=Math.max(3,Math.ceil(t.hoyos/6)),rows=Math.ceil(t.hoyos/cols);
  const W=12+cols*10,H=16+rows*10;let hs='';for(let i=0;i<t.hoyos;i++){const cx=6+5+(i%cols)*10,cy=10+5+Math.floor(i/cols)*10;hs+=`<circle cx="${cx}" cy="${cy}" r="3.6" fill="${i<n?'#7ed957':'#25302a'}" ${i<n?'class="tf-h"':''} style="--i:${i}"/>`}
  return `<button type="button" class="tfoto${n>=t.hoyos?' llena':''}" data-torre-foto="${esc(t.id)}" style="--k:${k}" aria-label="${esc(t.nombre)}: ${n} de ${t.hoyos} hoyos con planta"><svg viewBox="0 0 ${W} ${H}" aria-hidden="true">
   <rect x="2" y="4" width="${W-4}" height="${H-6}" rx="5" fill="url(#tfg)" stroke="#e8eef3" stroke-width="1.2"/><rect x="5" y="1" width="${W-10}" height="5" rx="2" fill="#9aa4ae"/>${hs}</svg>
   <b>${esc(t.nombre.replace(/^Torre\s*/i,'T'))}</b><small>${n}/${t.hoyos}</small></button>`}).join('')}
// Qué le pasa a cada cama, en una palabra y un color vivo (lo más urgente gana)
const AVISO={plaga:{col:'#ff4d5e',ico:'🐛',t:'Revisar'},agua:{col:'#38b6ff',ico:'💧',t:'Pide agua'},cosecha:{col:'#d4ff3a',ico:'🧺',t:'Cosechar'},sembrar:{col:'#ff9a3c',ico:'🌱',t:'Sembrar'},crece:{col:'#2fe08a',ico:'',t:'Creciendo'},arbol:{col:'#2fe08a',ico:'',t:''},vacia:{col:'#e8e2d0',ico:'',t:'Vacía'}};
function avisoCama(b,I){I=I||bedInfo(b);const c=I.c;if(!c)return{...AVISO.vacia,k:'vacia'};
 if(I.sal&&I.sal!=='estres')return{...AVISO.plaga,k:'plaga',t:SAL[I.sal][0]};
 if(I.on)return{...AVISO.agua,k:'agua',t:'Regando'};
 if(I.zs&&I.zs.atr||I.hv!=null&&I.hv<25)return{...AVISO.agua,k:'agua'};
 if(I.k.st==='lime')return{...AVISO.cosecha,k:'cosecha',t:c.tipo==='perenne'?(I.k.info==='Fruta lista'?'Cosechar':'Temporada'):'Cosechar'};
 if(I.sal==='estres')return{...AVISO.plaga,k:'plaga',col:'#ffc23d',ico:'⚠️',t:'Estrés'};
 if(c.tipo==='perenne')return{...AVISO.arbol,k:'arbol',t:I.k.info};
 const P=window.SEMBRAR&&SEMBRAR.plan(c);
 if(I.k.pct!=null)return{...AVISO.crece,k:'crece',t:Math.round(I.k.pct)+'%',pct:I.k.pct};
 if(P&&P.k==='ya')return{...AVISO.sembrar,k:'sembrar',t:'Sembrar '+P.n};
 if(I.k.fuera)return{...AVISO.crece,k:'crece',t:I.k.info};
 return{...AVISO.vacia,k:'vacia',t:'Sin sembrar'}}
function leyendaHTML(){const n={};S.camas.filter(b=>!isArea(b)).forEach(b=>{const k=avisoCama(b).k;n[k]=(n[k]||0)+1});
 return [['plaga','Revisar'],['agua','Pide agua'],['cosecha','Cosechar'],['sembrar','Sembrar'],['crece','Creciendo'],['arbol','Árboles'],['vacia','Vacía']].filter(([k])=>n[k]).map(([k,t])=>`<span style="--c:${AVISO[k].col}" title="${t}"><i></i>${AVISO[k].ico?AVISO[k].ico:''}<em>${t}</em><b>${n[k]}</b></span>`).join('')}
function pintaCamas(){{const lg=$('leyenda');if(lg){lg.hidden=MODO!=='estado';if(MODO==='estado')lg.innerHTML=leyendaHTML()}}{const tf=$('torresFoto');if(tf)tf.innerHTML=`<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="tfg" x1="0" x2="1"><stop offset="0" stop-color="#b9c3cc"/><stop offset=".45" stop-color="#f3f6f8"/><stop offset="1" stop-color="#a9b3bc"/></linearGradient></defs></svg>`+torresHTML()}const C=MODO==='clima'&&window.CLIMA;
 $('sombras').innerHTML=C?C.sombrasSVG():'';const ro=$('solRosa');ro.hidden=!C;if(C){ro.innerHTML=C.rosa();$('light').style.background=C.luz()}
 const prim=new Map();S.camas.forEach(x=>{const c=!isArea(x)&&cropOf(x);if(c){const w=c.nombre.split(' ')[0];prim.set(w,(prim.get(w)||0)+1)}});
 // nombre corto para la etiqueta: "Lechuga orejona" → "Orejona" si hay otra lechuga; si no, la primera palabra
 const corto=(nm,b)=>{if(isArea(b))return nm;if(!cropOf(b))return 'Libre';const p=nm.split(' ');if(p.length<2)return nm;return prim.get(p[0])>1?p[p.length-1].replace(/^./,m=>m.toUpperCase()):p[0]};
 $('beds').innerHTML=S.camas.map(b=>{const I={...bedInfo(b)};if(PROD()&&!I.area){const P=I.c&&window.METAS.cama(I.c.id);I.col=P?P.col:'#8f9a8b';I.extra=P?P.extra:'';I.pb=P?P.pct:null;if(P)I.k={...I.k,info:P.info}}
  else if(MODO==='riego'&&!I.area){const hz=I.z&&humZona(I.z),h=hz?hz.v:null;I.col=h==null?(I.z?zcol(I.z.n):'#8f9a8b'):h<25?'#ff7a5c':h<40?'#f2b84b':'#7cc8ff';I.extra=I.on?'regando':h!=null?num(h)+'%':'';I.zn=I.z?I.z.n:null}
  else if(MODO==='salud'&&!I.area){I.col=I.sal?SAL[I.sal][1]:'#5fd07e';I.extra=I.sal?SAL[I.sal][0]:''}
  else if(MODO==='clima'&&window.CLIMA){const K=window.CLIMA.camaSol(b);I.col=K.col;I.extra=K.extra}
  else if(MODO==='estado'&&!I.area){const A=avisoCama(b,I);I.col=A.col;I.extra='';I.ico=A.ico;I.pb=A.pct!=null?A.pct:null;I.av=A.k}const nm=I.area?b.nombre:I.c?I.c.nombre:'Sin cultivo';const dim=(SEL&&SEL!==b.id)||(!SEL&&FOCUS&&!FOCUS.includes(b.id));return `<div class="bed ${SEL===b.id||(!SEL&&FOCUS&&FOCUS.includes(b.id))?'sel':''} ${dim?'dim':''} ${I.on?'on':''} ${I.area?'area':''} ${b.mitad?'mitad-'+b.mitad:''} ${b.tipo==='agua'?'agua':''} ${I.av?'av-'+I.av:''}" data-bed="${esc(b.id)}" tabindex="0" role="button" aria-label="${esc(nm)}: ${esc(I.k.info)}" style="left:${b.x*100}%;top:${b.y*100}%;width:${b.w*100}%;height:${b.h*100}%;--c:${I.col}"><div class="water"></div><div class="tint"></div>${b.tipo==='agua'?tanqueHTML(b,I):''}<div class="tag">${I.zn?`<i class="zn">${I.zn}</i>`:MODO==='estado'&&I.c&&window.DIBUJO?`<span class="tdib">${DIBUJO(I.c.id)}</span>`:'<i></i>'}${esc(corto(nm,b))}${I.ico?`<u class="tav">${I.ico}</u>`:''}${I.extra?` <em>${esc(I.extra)}</em>`:''}${I.pb!=null?`<b class="tbar"><u style="width:${I.pb}%"></u></b>`:''}</div><div class="hdl" data-hdl="1"></div></div>`}).join('');}
function renderPhoto(){
 const F=foto();const v=$('viewer');v.style.setProperty('--ar',F.ar);
 if($('foto').getAttribute('src')!==F.url){$('foto').src=F.url;document.documentElement.style.setProperty('--foto',`url("${String(F.url).replace(/["\\]/g,'')}")`)}
 const h=new Date().getHours();$('light').style.background=h>=20||h<6?'rgba(50,70,150,.28)':h>=18?'rgba(255,170,90,.22)':h<8?'rgba(255,200,140,.18)':'transparent';
 {const r=$('relleno');r.hidden=F.url!==FOTO_DEF.url;if(!r.hidden&&!r.style.backgroundImage)r.style.backgroundImage=`url("${FOTO_DEF.url}")`;const tf=$('torresFoto');if(tf)tf.hidden=r.hidden}v.classList.toggle('editing',EDIT);document.body.classList.toggle('consel',!!(SEL||FOCUS));
 v.classList.toggle('modo-prod',MODO!=='estado');v.dataset.modo=MODO;document.body.dataset.modo=MODO;[...$('modo').children].forEach(x=>x.setAttribute('aria-pressed',x.dataset.m===MODO));
 const bad={produccion:window.METAS?window.METAS.resumen():0,salud:S.camas.filter(b=>b.salud&&b.salud!=='sana').length,riego:zonas().filter(z=>zoneState(z).atr).length};Object.keys(bad).forEach(k=>{const e=$('modoN-'+k);if(e){e.textContent=bad[k]||'';e.hidden=!bad[k]}});
 pintaCamas();
 $('editBtn').setAttribute('aria-pressed',EDIT);$('editBtn').textContent=EDIT?'Listo':'Editar camas';
 const hint=$('vhint');hint.classList.toggle('on',EDIT||!S.camas.length);hint.textContent=EDIT?'Arrastra en un hueco para dibujar una cama · arrastra una cama para moverla':'Toca "Editar camas" para marcar tus camas';
 // (ya no hay barra de áreas: "Ver todo" está en la imagen y las zonas se tocan en el panel de Riego)
 renderSide()}
function goArea(k){CHIP=k;FOCUS=null;SEL=null;
 if(k==='all'){VIEW={s:1,x:0,y:0};applyView(true);renderPhoto();return}
 const[t,id]=[k.slice(0,1),k.slice(2)];let bs=[];
 if(t==='b'){selectBed(id);return}
 if(t==='z')bs=S.camas.filter(b=>{const c=cropOf(b);return c&&c.zona==id});
 if(t==='c')bs=S.camas.filter(b=>b.cultivo===id);
 if(t==='c'&&bs.length===1){selectBed(bs[0].id);return}
 FOCUS=bs.map(b=>b.id);if(bs.length)zoomTo(bbox(bs));renderPhoto()}
function ring(p,col){const r=34,c=2*Math.PI*r;const none=p==null;p=none?0:Math.max(0,Math.min(100,p));return `<svg viewBox="0 0 80 80" width="80" height="80" style="flex:none"><circle cx="40" cy="40" r="${r}" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="8"/><circle cx="40" cy="40" r="${r}" fill="none" stroke="${col}" stroke-width="8" stroke-linecap="round" class="arco" style="--c:${(none?0:c*p/100).toFixed(1)}" stroke-dasharray="${none?0:c*p/100} ${c}" ${none?'stroke-opacity="0"':''} transform="rotate(-90 40 40)"/><text x="40" y="46" text-anchor="middle" font-family="Manrope,sans-serif" font-weight="700" font-size="18" fill="#eef5e9">${none?'—':Math.round(p)+'%'}</text></svg>`}
function segBar(p,col){return `<div style="display:grid;grid-template-columns:repeat(10,1fr);gap:3px;margin:4px 0 12px">${[...Array(10)].map((_,i)=>`<i style="height:8px;border-radius:3px;background:${i<Math.round(p/10)?col:'rgba(255,255,255,.12)'}"></i>`).join('')}</div>`}
function selectBed(id){SEL=id;FOCUS=null;if(!id)CHIP='all';else{const bb=S.camas.find(x=>x.id===id);CHIP=bb&&isArea(bb)?'b:'+id:'';}const b=S.camas.find(x=>x.id===id);if(b)zoomTo(b);else{VIEW={s:1,x:0,y:0};applyView(true)}renderPhoto();
 if(b&&window.innerWidth<900)$('side').scrollIntoView({behavior:'smooth',block:'start'})}
// arrastrar: mover la vista, o en modo edición dibujar, mover y cambiar tamaño de camas
{const v=$('viewer');let drag=null,pinch=null;const dedos=new Map();const dist=()=>{const[a,b]=[...dedos.values()];return Math.hypot(a.x-b.x,a.y-b.y)||1};
 const pt=e=>{const r=$('stage').getBoundingClientRect();return{x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height}};
 v.addEventListener('pointerdown',e=>{if(e.target.closest('.vtools'))return;dedos.set(e.pointerId,{x:e.clientX,y:e.clientY});if(dedos.size===2&&!EDIT){drag=null;pinch={d:dist(),s:VIEW.s};return}if(dedos.size>2)return;const p=pt(e);const bed=e.target.closest('[data-bed]');
  if(EDIT){if(e.target.dataset.hdl&&bed){const b=S.camas.find(x=>x.id===bed.dataset.bed);drag={t:'size',b,el:bed}}
   else if(bed){const b=S.camas.find(x=>x.id===bed.dataset.bed);drag={t:'move',b,el:bed,dx:p.x-b.x,dy:p.y-b.y}}
   else drag={t:'new',x0:p.x,y0:p.y}}
  else drag={t:'pan',cx:e.clientX,cy:e.clientY,vx:VIEW.x,vy:VIEW.y,moved:false,bed:bed&&bed.dataset.bed};
  v.setPointerCapture(e.pointerId)});
 v.addEventListener('pointermove',e=>{if(dedos.has(e.pointerId))dedos.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pinch&&dedos.size===2){zoomBy(pinch.s*dist()/pinch.d/VIEW.s,false);return}if(!drag)return;const p=pt(e);const r=v.getBoundingClientRect();
  if(drag.t==='pan'){const dx=(e.clientX-drag.cx)/r.width,dy=(e.clientY-drag.cy)/r.height;if(Math.abs(dx)+Math.abs(dy)>.01)drag.moved=true;if(VIEW.s>1){VIEW.x=drag.vx+dx;VIEW.y=drag.vy+dy;clampView();applyView(false)}}
  else if(drag.t==='new'){const x=Math.min(p.x,drag.x0),y=Math.min(p.y,drag.y0),w=Math.abs(p.x-drag.x0),h=Math.abs(p.y-drag.y0);drag.r={x,y,w,h};$('draft').innerHTML=`<div style="left:${x*100}%;top:${y*100}%;width:${w*100}%;height:${h*100}%"></div>`}
  else if(drag.t==='move'){drag.n={x:Math.max(0,Math.min(1-drag.b.w,p.x-drag.dx)),y:Math.max(0,Math.min(1-drag.b.h,p.y-drag.dy))};drag.el.style.left=drag.n.x*100+'%';drag.el.style.top=drag.n.y*100+'%'}
  else if(drag.t==='size'){drag.n={w:Math.max(.03,Math.min(1-drag.b.x,p.x-drag.b.x)),h:Math.max(.02,Math.min(1-drag.b.y,p.y-drag.b.y))};drag.el.style.width=drag.n.w*100+'%';drag.el.style.height=drag.n.h*100+'%'}});
 const end=()=>{if(!drag)return;const d=drag;drag=null;
  if(d.t==='pan'&&!d.moved){if(d.bed)selectBed(d.bed===SEL?null:d.bed);else if(SEL||FOCUS)goArea('all')}
  else if(d.t==='new'){$('draft').innerHTML='';if(d.r&&d.r.w>.02&&d.r.h>.015){const n='c'+uid();const L=String.fromCharCode(65+S.camas.length%26);const r=d.r;put('camas',n,{nombre:'Cama '+L+(S.camas.length>=26?Math.floor(S.camas.length/26):''),cultivo:'',x:+r.x.toFixed(4),y:+r.y.toFixed(4),w:+r.w.toFixed(4),h:+r.h.toFixed(4)});SEL=n;renderPhoto()}}
  else if(d.t==='move'&&d.n)put('camas',d.b.id,{...d.b,x:+d.n.x.toFixed(4),y:+d.n.y.toFixed(4)});
  else if(d.t==='size'&&d.n)put('camas',d.b.id,{...d.b,w:+d.n.w.toFixed(4),h:+d.n.h.toFixed(4)});
  else if((d.t==='move'||d.t==='size')&&!d.n)selectBed(d.b.id)};
 const suelta=e=>{dedos.delete(e.pointerId);if(dedos.size<2)pinch=null};v.addEventListener('pointerup',e=>{suelta(e);end()});v.addEventListener('pointercancel',e=>{suelta(e);drag=null;$('draft').innerHTML=''});
 v.addEventListener('wheel',e=>{if(document.body.classList.contains('grande')&&!e.ctrlKey&&!e.metaKey)return; // en grande la rueda baja la página
  if(!e.ctrlKey&&!e.metaKey&&VIEW.s===1&&e.deltaY>0)return;e.preventDefault();zoomBy(e.deltaY<0?1.15:1/1.15)},{passive:false});
 v.addEventListener('keydown',e=>{const el=e.target.closest('[data-bed]');if(el&&(e.key==='Enter'||e.key===' ')){e.preventDefault();selectBed(el.dataset.bed)}if(e.key==='Escape'&&SEL){e.stopPropagation();selectBed(null)}});
 $('zIn').onclick=()=>zoomBy(1.4);$('zOut').onclick=()=>zoomBy(1/1.4);$('zAll').onclick=()=>goArea('all');
 $('editBtn').onclick=()=>{EDIT=!EDIT;renderPhoto()};
 let antes=null;const regreso=()=>{antes&&antes.focus&&antes.focus();antes=null};
 const regAbre=on=>{const d=$('regDlg');if(on){antes=document.activeElement;mover('cReg',$('regIn'));d.classList.add('on');document.body.classList.add('fullmode');const i=$('fReg').querySelector('select,input');i&&i.focus()}else{d.classList.remove('on');document.body.classList.remove('fullmode');const el=$('cReg'),c=CASA.get('cReg');c&&c.p.appendChild(el);regreso()}};
 const cfgAbre=on=>{const d=$('cfgDlg'),el=$('cConn');if(on){antes=document.activeElement;mover('cConn',$('cfgIn'));el.hidden=false;d.classList.add('on');document.body.classList.add('fullmode');$('cfgX').focus();window.FX&&window.FX.play('abrir')}else{d.classList.remove('on');document.body.classList.remove('fullmode');el.hidden=true;const c=CASA.get('cConn');c&&c.p.appendChild(el);regreso()}};
 $('cfgBtn').onclick=()=>cfgAbre(true);$('cfgX').onclick=()=>cfgAbre(false);$('cfgDlg').addEventListener('click',e=>{if(e.target.id==='cfgDlg')cfgAbre(false)});
 $('fab').onclick=()=>regAbre(true);$('regX').onclick=()=>regAbre(false);$('regDlg').addEventListener('click',e=>{if(e.target.id==='regDlg')regAbre(false)});
 document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if($('regDlg').classList.contains('on'))regAbre(false);else if($('cfgDlg').classList.contains('on'))cfgAbre(false)});
 $('leyenda')&&$('leyenda').addEventListener('click',e=>{e.stopPropagation();$('leyenda').classList.toggle('abierta');window.FX&&FX.play('tic')});
$('torresFoto')&&$('torresFoto').addEventListener('click',e=>{if(!e.target.closest('[data-torre-foto]'))return;window.FX&&FX.play('pop');window.METAS&&METAS.vista('plantas');LADO='';if(MODO==='produccion'){render();return}const t=$('modo').querySelector('[data-m="produccion"]');t&&t.click()});
$('side').addEventListener('click',e=>{const b=e.target.closest('[data-ir]');if(b){let ir=b.dataset.ir;if(['plantas','cosechar','semana'].includes(ir)){window.METAS&&METAS.vista(ir);ir='produccion';LADO='';if(MODO==='produccion'){render();return}}const t=$('modo').querySelector(`[data-m="${ir}"]`);t&&t.click()}});
 $('modo').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;if(b.dataset.m===MODO)return;MODO=b.dataset.m;try{localStorage.setItem('huerto-modo',MODO)}catch(x){}const vw=$('viewer');vw.classList.remove('cambio');void vw.offsetWidth;vw.classList.add('cambio');clearTimeout(vw._t);vw._t=setTimeout(()=>vw.classList.remove('cambio'),900);window.FX&&window.FX.modo(MODO,Number(($('modoN-'+MODO)||{}).textContent)||0);SEL=null;FOCUS=null;CHIP='all';VIEW={s:1,x:0,y:0};applyView(true);renderPhoto();b.scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'})});
 $('side').addEventListener('click',e=>{const el=e.target.closest('[data-bed]');if(el)selectBed(el.dataset.bed);const ar=e.target.closest('[data-area]');if(ar)goArea(ar.dataset.area)});
 // Huerto en grande: el recuadro crece dentro de la página a todo lo ancho y empuja lo demás hacia abajo
 // (la página se puede bajar con la rueda). Se anima su tamaño real, así nada se estira. Esc o el mismo botón lo regresa.
 const sinMov=matchMedia('(prefers-reduced-motion: reduce)');
 const icono=on=>{const zf=$('zFull');zf.innerHTML=on?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';zf.title=on?'Regresar a su tamaño':'Ver el huerto en grande';zf.setAttribute('aria-label',zf.title);zf.setAttribute('aria-pressed',on)};
 const grande=on=>{const B=document.body;if(on===B.classList.contains('grande'))return;const a=v.getBoundingClientRect();
  v.getAnimations().forEach(x=>x.cancel());B.classList.toggle('grande',on);icono(on);VIEW={s:1,x:0,y:0};applyView(false);
  if(!on)scrollTo({top:0});
  const b=v.getBoundingClientRect();window.FX&&window.FX.play&&window.FX.play('abrir');
  if(sinMov.matches||!v.animate)return;
  v.animate([{width:a.width+'px',height:a.height+'px'},{width:b.width+'px',height:b.height+'px'}],{duration:on?650:480,easing:'cubic-bezier(.22,.9,.24,1)'})};
 $('zFull').onclick=()=>grande(!document.body.classList.contains('grande'));
 document.addEventListener('keydown',e=>{if(e.key!=='Escape'||!document.body.classList.contains('grande')||document.querySelector('.dlg.on,#sheet.on'))return;if(SEL||FOCUS)goArea('all');else grande(false)});
}
// subir la foto real del huerto
let assets=null;
$('fotoIn').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const btn=$('fotoBtn').firstChild;
 let F;try{F=await achicarFoto(f,1800)}catch(x){flash('No se pudo abrir la foto: '+x.message);return}
 const ar=+F.ar.toFixed(4);
 if(assets){try{btn.textContent='Subiendo…';const a=await assets.upload(await F.blob());put('ajustes','foto',{url:a.url,id:a.id,ar})}catch(x){flash('No se pudo subir la foto: '+(x.message||x))}}
 else{const url=F.url();S.ajustes=S.ajustes.filter(x=>x.id!=='foto');S.ajustes.push({id:'foto',url,ar});
  try{localStorage.setItem('huerto-foto',JSON.stringify({url,ar}))}catch(x){flash('La foto se ve, pero no cupo en el navegador y se perderá al recargar. Exporta un respaldo y borra fotos viejas de las cámaras.')}}
 btn.textContent='Cambiar foto';EDIT=true;SEL=null;VIEW={s:1,x:0,y:0};applyView(true);render()});

