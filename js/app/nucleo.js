// Núcleo: utilidades, datos y guardado, sensores, clima en vivo y Home Assistant.
// Se carga como script normal: comparte nombres con los demás archivos de js/app/ (ver index.html).

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>{if(!s)return null;const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const today=()=>ymd(new Date());
const addD=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const DIAS=['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
const DIASL=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const MESL=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const fmtD=s=>{const d=parse(s);return d?d.getDate()+' '+MES[d.getMonth()]:''};
const num=(x,d=0)=>Number(x||0).toLocaleString('es-MX',{maximumFractionDigits:d});
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const daysBetween=(a,b)=>Math.round((parse(b)-parse(a))/864e5);
// Dónde está el huerto: lo usan el clima en vivo, el sol y la vista 3D. Cámbialo aquí si te mudas.
const LUGAR={nombre:'Culiacán',estado:'Sinaloa',lat:24.8091,lon:-107.394,tz:'America/Mazatlan'}; // Sinaloa usa la zona America/Mazatlan (UTC-7)
document.querySelectorAll('.lugar').forEach(e=>e.textContent=LUGAR.nombre);
// colores de las zonas: vivos y fáciles de distinguir (1 hojas, 2 raíces, 3 frutos, 4 frutales…)
const ZCOL=['#3ee07a','#ff8a4c','#38bdf8','#c084fc','#ff6b8a','#facc15'];

// ===== Datos =====
// Cada colección es una lista de documentos: agregar zonas, cultivos o sensores es agregar documentos, no código.
const COLS=['cultivos','zonas','riegos','cosechas','bitacora','tareas','ajustes','camas','camaras','fotos','metas','lotes'];
const S={};COLS.forEach(c=>S[c]=[]);
let db=null,local=false;const LK='huerto-v1';
// La foto del huerto se guarda aparte ("huerto-foto"), no dos veces dentro de los datos.
let lleno=false;
function saveLocal(){clearTimeout(saveLocal.t);saveLocal.t=0;
 try{localStorage.setItem(LK,JSON.stringify({...S,ajustes:S.ajustes.filter(x=>!(x.id==='foto'&&String(x.url).startsWith('data:')))}));lleno=false}
 catch(e){if(!lleno){lleno=true;flash('El navegador se quedó sin espacio y los últimos cambios no se guardaron. Exporta un respaldo en Conexiones y borra fotos viejas.')}}}
// Muchos cambios seguidos se dibujan y se guardan una sola vez.
const guardarPronto=()=>{clearTimeout(saveLocal.t);saveLocal.t=setTimeout(saveLocal,300)};
window.addEventListener('pagehide',()=>{if(saveLocal.t)saveLocal()});
let rq=0;const pedirRender=()=>{if(!rq)rq=requestAnimationFrame(()=>{rq=0;render()})};
async function put(col,id,obj){
 obj={...obj,id};const i=S[col].findIndex(x=>x.id===id);if(i<0&&DESHACE[col])setTimeout(()=>deshacer(col,id),150);if(i>=0)S[col][i]=obj;else S[col].push(obj);pedirRender();
 if(db&&!local){try{const o={...obj};delete o.id;await db.collection(col).doc(id).set(o)}catch(e){flash('No se pudo guardar: '+e.message)}}else guardarPronto();
}
async function del(col,id){
 S[col]=S[col].filter(x=>x.id!==id);pedirRender();
 if(db&&!local){try{await db.collection(col).doc(id).delete()}catch(e){flash('No se pudo borrar: '+e.message)}}else guardarPronto();
}
// Lo nuevo que se anota por error se puede quitar al momento: el aviso trae "Deshacer" unos segundos
const DESHACE={cosechas:'Cosecha anotada'};let DESHACE_EXTRA=null; // lo que hay que regresar además (p. ej. la planta a su hoyo)
window.deshacerTambien=f=>{DESHACE_EXTRA=f};
function deshacer(col,id){const b=$('banner');const extra=DESHACE_EXTRA;DESHACE_EXTRA=null;if(!S[col].some(x=>x.id===id))return;
 const t=b.style.display==='block'&&b.textContent&&!b.classList.contains('undo')?b.textContent:DESHACE[col];
 b.textContent='';b.classList.add('undo');const s=document.createElement('span');s.textContent=t;const x=document.createElement('button');x.type='button';x.textContent='Deshacer';
 x.onclick=()=>{del(col,id);if(extra)extra();b.classList.remove('undo');window.FX&&FX.play('cerrar');flash('Listo, lo quité',2500)};b.append(s,x);b.style.display='flex';
 clearTimeout(flash.t);flash.t=setTimeout(()=>{b.style.display='none';b.classList.remove('undo')},8000)}
function flash(t,ms=9000){const b=$('banner');b.classList.remove('undo');b.textContent=t;b.style.display='block';clearTimeout(flash.t);flash.t=setTimeout(()=>b.style.display='none',ms)}
$('banner').addEventListener('click',()=>$('banner').style.display='none');
// Achica una foto (máx. `max` px por lado, JPEG): una foto de celular no cabe en el navegador.
function achicarFoto(f,max=1600){return new Promise((ok,no)=>{const u=URL.createObjectURL(f),im=new Image();
 im.onload=()=>{URL.revokeObjectURL(u);const w=im.naturalWidth,h=im.naturalHeight,k=Math.min(1,max/Math.max(w,h)),cv=document.createElement('canvas');cv.width=Math.round(w*k);cv.height=Math.round(h*k);cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);
  ok({ar:w/h,url:()=>cv.toDataURL('image/jpeg',.82),blob:()=>new Promise(r=>cv.toBlob(b=>r(new File([b],'foto.jpg',{type:'image/jpeg'})),'image/jpeg',.82))})};
 im.onerror=()=>{URL.revokeObjectURL(u);no(new Error('el archivo no es una imagen'))};im.src=u})}

// Sensores de Home Assistant por defecto (los del YAML de ESPHome). Se cambian desde la app.
const DEF_Z={1:{haH:'sensor.riego_huerto_humedad_suelo_hojas',haV:'switch.riego_huerto_riego_hojas'},2:{haH:'sensor.riego_huerto_humedad_suelo_raices',haV:'switch.riego_huerto_riego_raices'},3:{haH:'sensor.riego_huerto_humedad_suelo_frutos',haV:'switch.riego_huerto_riego_frutos'},4:{haH:'sensor.riego_huerto_humedad_suelo_frutales',haV:'switch.riego_huerto_riego_frutales'}};
const DEF_S={t:'sensor.riego_huerto_temperatura_aire_huerto',ha:'sensor.riego_huerto_humedad_aire_huerto',f:'sensor.riego_huerto_flujo_de_agua',tot:'sensor.riego_huerto_agua_usada_total',nivel:'sensor.riego_huerto_nivel_tinaco',luz:'sensor.riego_huerto_luz'};
const SENS_L={t:'Temperatura del aire',ha:'Humedad del aire',f:'Flujo de agua',tot:'Agua usada total',nivel:'Nivel del tinaco (%)',luz:'Luz (lx)'};
const sens=()=>({...DEF_S,...(S.ajustes.find(x=>x.id==='sensores')||{})});
const zonas=()=>S.zonas.map(z=>({...DEF_Z[Number(z.id.slice(1))],...z,n:Number(z.id.slice(1))})).filter(z=>z.n>0).sort((a,b)=>a.n-b.n);
const zona=n=>zonas().find(z=>z.n==n)||{n:Number(n),nombre:'Zona '+n,flujo:0,dias:[],hora:'07:00',minutos:0};
const zcol=n=>ZCOL[(n-1)%ZCOL.length];
function proxRiegos(z,dias){const out=[];if(!z.dias||!z.dias.length)return out;const now=new Date();const[h,m]=(z.hora||'07:00').split(':').map(Number);
 for(let i=0;i<dias;i++){const d=addD(now,i);d.setHours(h,m,0,0);if(z.dias.includes(d.getDay())&&d>now)out.push(d)}return out}
// ----- Siembras: la única fuente de qué hay plantado son los "lotes" -----
// viva: ni fallida ni terminada (`fin` = día en que se sacaron las plantas)
const viva=l=>!l.fallo&&!l.fin;
const vivasDe=id=>S.lotes.filter(l=>l.cultivo===id&&viva(l));
const yaTermino=l=>!!(window.PLANTAS&&PLANTAS.estado(l).k==='fin');
// fecha de la siembra más vieja que sigue dando o creciendo (primero la de la cama). `siembra` del cultivo solo cuenta si nunca hubo lotes.
function siembraDe(c){const V=vivasDe(c.id).filter(l=>!yaTermino(l)),en=V.filter(l=>l.donde==='cama');
 const f=(en.length?en:V).map(l=>l.fecha).filter(Boolean).sort()[0];return f||(S.lotes.some(l=>l.cultivo===c.id)?'':c.siembra||'')}
function cosechaEst(c){const s=parse(siembraDe(c));if(!s||!c.dias)return null;return addD(s,Number(c.dias))}
// cómo va la fruta de un árbol; lo anotado caduca, para no decir "fruta verde" todo el año
function frutaDe(c){const f=c.fruta||'';if(!f||!c.frutaDesde)return f;const d=daysBetween(c.frutaDesde,today());
 if(f==='madura'){if(d>30&&!enTemporada(c))return'';const u=S.cosechas.filter(k=>k.cultivo===c.id).map(k=>k.fecha).sort().pop();return Math.min(d,u?daysBetween(u,today()):999)>30?'':f}
 return d>(f==='flor'?120:150)?'':f}
function maxGap(z){if(!z.dias||!z.dias.length)return 99;const d=[...z.dias].sort();let g=0;d.forEach((x,i)=>{const n=i<d.length-1?d[i+1]:d[0]+7;g=Math.max(g,n-x)});return g}
const ultimoRiego=n=>S.riegos.filter(x=>x.zona==n).sort((a,b)=>b.fecha.localeCompare(a.fecha))[0]||null;
function enTemporada(c){const t=(c.temporada||'').toLowerCase();if(t.includes('todo'))return true;const m=t.match(/(\w{3}) a (\w{3})/);if(!m)return false;const a=MES.indexOf(m[1]),b=MES.indexOf(m[2]),k=new Date().getMonth();if(a<0||b<0)return false;return a<=b?k>=a&&k<=b:k>=a||k<=b}
const lastLectura=f=>[...S.bitacora].filter(b=>!b.ejemplo&&b[f]!=null&&b[f]!=='').sort((a,b)=>b.fecha.localeCompare(a.fecha)||(b.ts||0)-(a.ts||0))[0];
function cropState(c,atr){const t=today();let st='ok',info='',pct=null;
 if(c.tipo==='perenne'){const fr=frutaDe(c);if(!Number(c.arboles)){st='off';info='Sin plantar'}else if(fr==='madura'){st='lime';info='Fruta lista'}else if(fr==='verde')info='Fruta verde';else if(fr==='flor')info='En flor';else if(enTemporada(c)){st='lime';info='En temporada'}else info=c.temporada||'Perenne'}
 else{const V=vivasDe(c.id),en=V.filter(l=>l.donde==='cama');
  // sembrada, pero no en su cama: está en la torre o germinando
  if(V.length&&!en.length)return{st:'off',info:V.some(l=>l.donde==='torre')?'En la torre':'En semillero',pct:null,fuera:true};
  if(en.length&&en.every(yaTermino))return{st:'warn',info:'Ya terminó',pct:100};
  const d=cosechaEst(c);if(!d){st='off';info='Sin sembrar'}else{const s=parse(siembraDe(c));pct=Math.max(0,Math.min(100,(parse(t)-s)/(d-s)*100));if(pct>=100){st='lime';info='Lista'}else info='Cosecha '+fmtD(ymd(d))}}
 if(atr&&st==='ok')st='warn';return{st,info,pct}}
function zoneState(z){const ur=ultimoRiego(z.n);const hace=ur?daysBetween(ur.fecha,today()):null;return{ur,hace,atr:ur?hace>maxGap(z)+1:false}}

// ===== En vivo: clima y Home Assistant =====
let WX=null,wxErr='';const HA={ws:null,st:{},ok:false,msg:'Sin configurar',id:1,on:{},intentos:0,t:0,espera:{}};
function haNum(id){const s=id&&HA.st[id];if(!s)return null;const v=parseFloat(s.state);return isFinite(v)?v:null}
// sirve para switch.* (on/off) y para valve.* (open/closed)
const abierta=s=>s==='on'||s==='open'||s==='opening';
// riego en curso lanzado desde la app (regar.js); sobrevive a recargar la página
let VIVO=null;try{VIVO=JSON.parse(localStorage.getItem('huerto-regando'))}catch(e){}
const valveOn=z=>!!((VIVO&&VIVO.n==z.n)||HA.ok&&z.haV&&HA.st[z.haV]&&abierta(HA.st[z.haV].state));
const WMO={0:'Despejado',1:'Casi despejado',2:'Parcialmente nublado',3:'Nublado',45:'Niebla',48:'Niebla',51:'Llovizna',53:'Llovizna',55:'Llovizna',61:'Lluvia ligera',63:'Lluvia',65:'Lluvia fuerte',80:'Chubascos',81:'Chubascos',82:'Chubascos fuertes',95:'Tormenta',96:'Tormenta',99:'Tormenta'};
async function clima(){
 try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${LUGAR.lat}&longitude=${LUGAR.lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,cloud_cover,uv_index,apparent_temperature&daily=precipitation_probability_max,precipitation_sum,et0_fao_evapotranspiration,temperature_2m_max,temperature_2m_min,uv_index_max,weather_code,sunshine_duration&timezone=auto&forecast_days=5`);
  if(!r.ok)throw new Error(r.status);WX=await r.json();WX.at=new Date();wxErr=''}
 catch(e){wxErr=window.claude?'Dentro de Claude el navegador no deja leer el clima de internet. Se ve en vivo al abrir la app desde tu compu o desde Home Assistant.':'No pude leer el clima. Reintento en 10 minutos.'}
 render()}
function haSend(o){if(HA.ws&&HA.ws.readyState===1){o.id=HA.id++;HA.ws.send(JSON.stringify(o));return o.id}}
function haConnect(){
 let url='',tok='';try{url=localStorage.getItem('ha-url')||'';tok=localStorage.getItem('ha-tok')||''}catch(e){}
 $('haUrl').value=url;clearTimeout(HA.t);HA.t=0;
 if(!url||!tok){HA.msg='Sin configurar';pedirRender();return}
 const viejo=HA.ws;HA.ws=null;try{viejo&&viejo.close()}catch(e){}
 let ws;try{ws=new WebSocket(url.replace(/^http/,'ws').replace(/\/$/,'')+'/api/websocket')}catch(e){HA.msg='Dirección no válida';pedirRender();return}
 HA.ws=ws;HA.msg='Conectando…';pedirRender();let gid=0;
 ws.onmessage=ev=>{let m;try{m=JSON.parse(ev.data)}catch(e){return}
  if(m.type==='auth_required')ws.send(JSON.stringify({type:'auth',access_token:tok}));
  else if(m.type==='auth_invalid'){HA.msg='Token inválido';HA.ok=false;HA.malToken=true;pedirRender()}
  else if(m.type==='auth_ok'){HA.ok=true;HA.malToken=false;HA.intentos=0;HA.msg='En vivo';gid=haSend({type:'get_states'});haSend({type:'subscribe_events',event_type:'state_changed'});pedirRender()}
  else if(m.type==='result'&&m.id===gid&&m.success){m.result.forEach(s=>HA.st[s.entity_id]=s);pedirRender()}
  else if(m.type==='result'&&HA.espera[m.id]){const n=HA.espera[m.id];delete HA.espera[m.id];if(!m.success)flash(n+': Home Assistant no abrió/cerró la válvula ('+(m.error&&m.error.message||'error')+').');pedirRender()}
  else if(m.type==='event'&&m.event&&m.event.data){const d=m.event.data;if(!d.new_state)return;haTrack(d.entity_id,d.old_state,d.new_state);HA.st[d.entity_id]=d.new_state;pedirRender()}};
 // Si se cae o no conecta, reintenta cada vez más espaciado (10 s, 20 s… hasta 5 min). No reintenta con token inválido ni al desconectar a mano.
 ws.onclose=()=>{if(HA.ws!==ws)return;HA.ok=false;HA.ws=null;
  if(HA.malToken){pedirRender();return}
  const s=Math.min(300,10*2**Math.min(HA.intentos++,5));
  HA.msg=(window.claude?'Bloqueado dentro de Claude':'Sin conexión')+' · reintento en '+(s<60?s+' s':Math.round(s/60)+' min');
  pedirRender();HA.t=setTimeout(haConnect,s*1000)};
}
// al volver a la app, reconecta de inmediato en vez de esperar el reintento
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&HA.t&&!HA.ws)haConnect()});
// Abre o cierra la válvula de una zona; avisa si Home Assistant no responde en 10 s
function valvula(z,abrir,btn){const dom=String(z.haV).split('.')[0];
 const id=haSend({type:'call_service',domain:dom,service:dom==='valve'?(abrir?'open_valve':'close_valve'):(abrir?'turn_on':'turn_off'),target:{entity_id:z.haV}});
 if(!id){flash('Home Assistant no está conectado.');return}
 HA.espera[id]=z.nombre;if(btn){btn.disabled=true;btn.textContent='Enviando…'}
 setTimeout(()=>{if(HA.espera[id]){delete HA.espera[id];flash(z.nombre+': la válvula no respondió. Revisa que el ESP32 esté encendido.');render()}},10000)}
// Registra un riego solo cuando una válvula pasa de abierta a cerrada
function haTrack(id,o,n){const z=zonas().find(x=>x.haV===id);if(!z)return;const tid=sens().tot;
 if(abierta(n.state))HA.on[z.n]={t:Date.now(),l:haNum(tid)};
 else if(o&&abierta(o.state)&&/^(off|closed|closing)$/.test(n.state)){const st=HA.on[z.n]||{t:Date.parse(o.last_changed)};const min=Math.max(1,Math.round((Date.now()-st.t)/60000));
  const tot=haNum(tid);const lit=st.l!=null&&tot!=null&&tot>=st.l?Math.round((tot-st.l)*10)/10:Math.round(min*(z.flujo||0)*10)/10;
  put('riegos',uid(),{zona:z.n,fecha:today(),minutos:min,litros:lit,nota:'Automático (Home Assistant)',ts:Date.now()});delete HA.on[z.n]}}
function valveBtn(z){const s=HA.ok&&z.haV&&HA.st[z.haV];if(!s)return '';const on=abierta(s.state);return `<button class="${on?'':'go'}" data-valve="${z.n}" data-on="${on?1:0}">${on?'Cerrar':'Regar ahora'}</button>`}

