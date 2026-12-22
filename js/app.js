{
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
const ZCOL=['#5fd07e','#d29a5e','#7cc8ff','#c6a0ff','#ff9f7c','#e6d36b'];

// ===== Datos =====
// Cada colección es una lista de documentos: agregar zonas, cultivos o sensores es agregar documentos, no código.
const COLS=['cultivos','zonas','riegos','cosechas','bitacora','tareas','ajustes','camas','camaras','fotos','metas'];
const S={};COLS.forEach(c=>S[c]=[]);
let db=null,local=false;const LK='huerto-v1';
function saveLocal(){try{localStorage.setItem(LK,JSON.stringify(S))}catch(e){}}
async function put(col,id,obj){
 obj={...obj,id};const i=S[col].findIndex(x=>x.id===id);if(i>=0)S[col][i]=obj;else S[col].push(obj);render();
 if(db&&!local){try{const o={...obj};delete o.id;await db.collection(col).doc(id).set(o)}catch(e){flash('No se pudo guardar: '+e.message)}}else saveLocal();
}
async function del(col,id){
 S[col]=S[col].filter(x=>x.id!==id);render();
 if(db&&!local){try{await db.collection(col).doc(id).delete()}catch(e){flash('No se pudo borrar: '+e.message)}}else saveLocal();
}
function flash(t){const b=$('banner');b.textContent=t;b.style.display='block'}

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
function cosechaEst(c){const s=parse(c.siembra);if(!s||!c.dias)return null;return addD(s,Number(c.dias))}
function maxGap(z){if(!z.dias||!z.dias.length)return 99;const d=[...z.dias].sort();let g=0;d.forEach((x,i)=>{const n=i<d.length-1?d[i+1]:d[0]+7;g=Math.max(g,n-x)});return g}
const ultimoRiego=n=>S.riegos.filter(x=>x.zona==n).sort((a,b)=>b.fecha.localeCompare(a.fecha))[0]||null;
function enTemporada(c){const t=(c.temporada||'').toLowerCase();if(t.includes('todo'))return true;const m=t.match(/(\w{3}) a (\w{3})/);if(!m)return false;const a=MES.indexOf(m[1]),b=MES.indexOf(m[2]),k=new Date().getMonth();if(a<0||b<0)return false;return a<=b?k>=a&&k<=b:k>=a||k<=b}
const lastLectura=f=>[...S.bitacora].filter(b=>b[f]!=null&&b[f]!=='').sort((a,b)=>b.fecha.localeCompare(a.fecha)||(b.ts||0)-(a.ts||0))[0];
function cropState(c,atr){const t=today();let st='ok',info='',pct=null;
 if(c.tipo==='perenne'){if(enTemporada(c)){st='lime';info='En temporada'}else info=c.temporada||'Perenne'}
 else{const d=cosechaEst(c);if(!d){st='off';info='Falta fecha'}else{const s=parse(c.siembra);pct=Math.max(0,Math.min(100,(parse(t)-s)/(d-s)*100));if(pct>=100){st='lime';info='Lista'}else info='Cosecha '+fmtD(ymd(d))}}
 if(atr&&st==='ok')st='warn';return{st,info,pct}}
function zoneState(z){const ur=ultimoRiego(z.n);const hace=ur?daysBetween(ur.fecha,today()):null;return{ur,hace,atr:ur?hace>maxGap(z)+1:false}}

// ===== En vivo: clima y Home Assistant =====
let WX=null,wxErr='';const HA={ws:null,st:{},ok:false,msg:'Sin configurar',id:1,on:{}};
function haNum(id){const s=id&&HA.st[id];if(!s)return null;const v=parseFloat(s.state);return isFinite(v)?v:null}
const valveOn=z=>!!(HA.ok&&z.haV&&HA.st[z.haV]&&HA.st[z.haV].state==='on');
const WMO={0:'Despejado',1:'Casi despejado',2:'Parcialmente nublado',3:'Nublado',45:'Niebla',48:'Niebla',51:'Llovizna',53:'Llovizna',55:'Llovizna',61:'Lluvia ligera',63:'Lluvia',65:'Lluvia fuerte',80:'Chubascos',81:'Chubascos',82:'Chubascos fuertes',95:'Tormenta',96:'Tormenta',99:'Tormenta'};
async function clima(){
 try{const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude=23.2494&longitude=-106.4111&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,cloud_cover,uv_index,apparent_temperature&daily=precipitation_probability_max,precipitation_sum,et0_fao_evapotranspiration,temperature_2m_max,temperature_2m_min,uv_index_max,weather_code,sunshine_duration&timezone=auto&forecast_days=5');
  if(!r.ok)throw new Error(r.status);WX=await r.json();WX.at=new Date();wxErr=''}
 catch(e){wxErr=window.claude?'Dentro de Claude el navegador no deja leer el clima de internet. Se ve en vivo al abrir la app desde tu compu o desde Home Assistant.':'No pude leer el clima. Reintento en 10 minutos.'}
 render()}
function haSend(o){if(HA.ws&&HA.ws.readyState===1){o.id=HA.id++;HA.ws.send(JSON.stringify(o));return o.id}}
function haConnect(){
 let url='',tok='';try{url=localStorage.getItem('ha-url')||'';tok=localStorage.getItem('ha-tok')||''}catch(e){}
 $('haUrl').value=url;
 if(!url||!tok){HA.msg='Sin configurar';render();return}
 try{HA.ws&&HA.ws.close()}catch(e){}
 let ws;try{ws=new WebSocket(url.replace(/^http/,'ws').replace(/\/$/,'')+'/api/websocket')}catch(e){HA.msg='Dirección no válida';render();return}
 HA.ws=ws;HA.msg='Conectando…';render();let gid=0;
 ws.onmessage=ev=>{const m=JSON.parse(ev.data);
  if(m.type==='auth_required')ws.send(JSON.stringify({type:'auth',access_token:tok}));
  else if(m.type==='auth_invalid'){HA.msg='Token inválido';HA.ok=false;render()}
  else if(m.type==='auth_ok'){HA.ok=true;HA.msg='En vivo';gid=haSend({type:'get_states'});haSend({type:'subscribe_events',event_type:'state_changed'});render()}
  else if(m.type==='result'&&m.id===gid&&m.success){m.result.forEach(s=>HA.st[s.entity_id]=s);render()}
  else if(m.type==='event'&&m.event&&m.event.data){const d=m.event.data;if(!d.new_state)return;haTrack(d.entity_id,d.old_state,d.new_state);HA.st[d.entity_id]=d.new_state;render()}};
 ws.onerror=()=>{HA.msg=window.claude?'Bloqueado dentro de Claude':'No se pudo conectar'};
 ws.onclose=()=>{const was=HA.ok;HA.ok=false;HA.ws=null;if(was)HA.msg='Reconectando…';render();if(was)setTimeout(haConnect,10000)};
}
// Registra un riego solo cuando una válvula pasa de abierta a cerrada
function haTrack(id,o,n){const z=zonas().find(x=>x.haV===id);if(!z)return;const tid=sens().tot;
 if(n.state==='on')HA.on[z.n]={t:Date.now(),l:haNum(tid)};
 else if(o&&o.state==='on'&&n.state==='off'){const st=HA.on[z.n]||{t:Date.parse(o.last_changed)};const min=Math.max(1,Math.round((Date.now()-st.t)/60000));
  const tot=haNum(tid);const lit=st.l!=null&&tot!=null&&tot>=st.l?Math.round((tot-st.l)*10)/10:Math.round(min*(z.flujo||0)*10)/10;
  put('riegos',uid(),{zona:z.n,fecha:today(),minutos:min,litros:lit,nota:'Automático (Home Assistant)',ts:Date.now()});delete HA.on[z.n]}}
function valveBtn(z){const s=HA.ok&&z.haV&&HA.st[z.haV];if(!s)return '';const on=s.state==='on';return `<button class="${on?'':'go'}" data-valve="${z.n}" data-on="${on?1:0}">${on?'Cerrar':'Regar ahora'}</button>`}

// ===== El huerto en foto: camas marcadas sobre la imagen real =====
// Cada cama es un documento en "camas" con x,y,w,h en fracciones de la foto (0 a 1), así sirve para cualquier foto.
const FOTO_DEF={url:'img/huerto-19.jpg',ar:736/1318};
// Camas de la foto provisional (20 camas, se borró una: quedan 19, una por planta). Se cambian una sola vez.
const CAMAS_V=2,CAMAS19=[{"id":"cT","nombre":"Tinaco","tipo":"agua","capacidad":1100,"x":0.93,"y":0.955,"w":0.06,"h":0.035},{"id":"cA","nombre":"Cama A","cultivo":"limon","x":0.1114,"y":0.0721,"w":0.1671,"h":0.1578},{"id":"cB","nombre":"Cama B","cultivo":"lechuga","x":0.3261,"y":0.0721,"w":0.159,"h":0.1578},{"id":"cC","nombre":"Cama C","cultivo":"lechuga_romana","x":0.5367,"y":0.0721,"w":0.159,"h":0.1578},{"id":"cD","nombre":"Cama D","cultivo":"calabacita","x":0.7446,"y":0.0721,"w":0.163,"h":0.1578},{"id":"cE","nombre":"Cama E","cultivo":"chile","x":0.1114,"y":0.2504,"w":0.1671,"h":0.1495},{"id":"cF","nombre":"Cama F","cultivo":"fresa","x":0.3261,"y":0.2504,"w":0.159,"h":0.1495},{"id":"cG","nombre":"Cama G","cultivo":"mango","x":0.5367,"y":0.2504,"w":0.159,"h":0.1495},{"id":"cH","nombre":"Cama H","cultivo":"naranja","x":0.7446,"y":0.2504,"w":0.163,"h":0.1495},{"id":"cI","nombre":"Cama I","cultivo":"aguacate","x":0.1114,"y":0.4287,"w":0.1671,"h":0.1419},{"id":"cJ","nombre":"Cama J","cultivo":"tomate","x":0.3261,"y":0.4287,"w":0.159,"h":0.1419},{"id":"cK","nombre":"Cama K","cultivo":"rabano","x":0.5367,"y":0.4287,"w":0.159,"h":0.1419},{"id":"cL","nombre":"Cama L","cultivo":"espinaca","x":0.7446,"y":0.4287,"w":0.163,"h":0.1419},{"id":"cM","nombre":"Cama M","cultivo":"pepino","x":0.1114,"y":0.6032,"w":0.1671,"h":0.148},{"id":"cN","nombre":"Cama N","cultivo":"cebolla_cambray","x":0.3261,"y":0.6032,"w":0.159,"h":0.148},{"id":"cO","nombre":"Cama O","cultivo":"zanahoria","x":0.5367,"y":0.6032,"w":0.159,"h":0.148},{"id":"cP","nombre":"Cama P","cultivo":"cilantro","x":0.7446,"y":0.6032,"w":0.163,"h":0.148},{"id":"cQ","nombre":"Cama Q","cultivo":"cebolla","x":0.1114,"y":0.7754,"w":0.1671,"h":0.1517},{"id":"cR","nombre":"Cama R","cultivo":"cebolla_morada","x":0.3261,"y":0.7754,"w":0.159,"h":0.1517},{"id":"cS","nombre":"Cama S","cultivo":"papa","x":0.5367,"y":0.7754,"w":0.159,"h":0.1517}];
const foto=()=>({...FOTO_DEF,...(S.ajustes.find(x=>x.id==='foto')||{})});
const SAL={sana:['Sana','#5fd07e'],estres:['Estrés','#f2b84b'],plaga:['Plaga','#ff7a5c'],enferma:['Enferma','#ff7a5c']};
const HOJA=/lechuga|cilantro|apio|zanahoria|r[aá]bano|papa|perejil|espinaca|cebolla/i;
const etapas=c=>c&&HOJA.test(c.nombre||'')?['Siembra','Crecimiento','Cosecha']:['Siembra','Crecimiento','Floración','Fruto','Cosecha'];
function etapaAuto(c){const E=etapas(c);if(!c)return 0;const k=cropState(c,false);if(c.tipo==='perenne')return enTemporada(c)?E.length-1:1;if(k.pct==null)return 0;if(k.pct>=100)return E.length-1;
 const p=k.pct/100;return E.length===3?(p<.12?0:1):(p<.12?0:p<.45?1:p<.65?2:3)}
const cropOf=b=>S.cultivos.find(c=>c.id===b.cultivo);
const AREA={cultivo:'Cama de cultivo',agua:'Tinaco o tanque',casa:'Casa',bodega:'Bodega o composta',otro:'Otra área'};
const isArea=b=>b.tipo&&b.tipo!=='cultivo';
function bedInfo(b){if(isArea(b)){const lv=b.tipo==='agua'?haNum(sens().nivel):null;return{area:true,c:null,z:null,zs:{atr:false},k:{st:'area',info:AREA[b.tipo]||'Área',pct:null},col:b.tipo==='agua'?'#7cc8ff':'#e2cfa8',sal:null,E:[],ei:0,hv:null,on:b.tipo==='agua'&&zonas().some(valveOn),lv,extra:b.tipo==='agua'?(lv!=null?num(lv)+'%':b.capacidad?num(b.capacidad)+' L':''):''}}
 const c=cropOf(b);const z=c?zona(c.zona):null;const zs=z?zoneState(z):{atr:false};const k=c?cropState(c,zs.atr):{st:'off',info:'Sin cultivo',pct:null};
 const sal=b.salud&&b.salud!=='sana'?b.salud:null;const col=sal?SAL[sal][1]:{ok:'#5fd07e',lime:'#c6f36b',warn:'#f2b84b',off:'#d9e2d4'}[k.st];
 const E=etapas(c);const ei=b.etapa!=null&&b.etapa!==''?Math.min(Number(b.etapa),E.length-1):etapaAuto(c);
 const hv=z?haNum(z.haH):null;const on=z?valveOn(z):false;
 const extra=on?'regando':hv!=null?num(hv)+'%':sal?SAL[sal][0]:b.frutos?num(b.frutos)+' frutos':c?E[ei]:'';
 return{c,z,zs,k,col,sal,E,ei,hv,on,extra}}
let VIEW={s:1,x:0,y:0},SEL=null,EDIT=false,FOCUS=null,CHIP='all';
// modo de la vista principal: 'estado' (salud, riego, etapas) o 'produccion' (metas del mes y siembras). Misma foto, mismo panel.
let MODO=(()=>{try{const m=localStorage.getItem('huerto-modo');return ['estado','riego','clima','salud','produccion'].includes(m)?m:'estado'}catch(e){return 'estado'}})();
// tarjetas que cada modo muestra en el panel; se toman de #parking y regresan ahí
const PANEL={riego:[['Riego y humedad'],'cHum','riegoCard','cAgua'],clima:[['Clima'],'cWx','cTemp'],produccion:[null,'cKg']};
const CASA=new Map();
function mover(id,dest){const el=$(id);if(!el)return;if(!CASA.has(id))CASA.set(id,{p:el.parentNode,n:el.nextSibling});dest.appendChild(el)}
function park(){CASA.forEach((c,id)=>{const el=$(id);if(el&&el.parentNode!==c.p)c.p.insertBefore(el,c.n&&c.n.parentNode===c.p?c.n:null)})}
const PROD=()=>MODO==='produccion'&&!!window.METAS;
function applyView(anim){const st=$('stage');st.classList.toggle('anim',!!anim);st.style.transform=`translate(${VIEW.x*100}%,${VIEW.y*100}%) scale(${VIEW.s})`;$('viewer').style.setProperty('--inv',(1/VIEW.s).toFixed(3));$('viewer').classList.toggle('zoomed',VIEW.s>1.01)}
function clampView(){VIEW.s=Math.max(1,Math.min(5,VIEW.s));VIEW.x=Math.min(0,Math.max(1-VIEW.s,VIEW.x));VIEW.y=Math.min(0,Math.max(1-VIEW.s,VIEW.y))}
function bbox(bs){const x=Math.min(...bs.map(b=>b.x)),y=Math.min(...bs.map(b=>b.y));return{x,y,w:Math.max(...bs.map(b=>b.x+b.w))-x,h:Math.max(...bs.map(b=>b.y+b.h))-y}}
function zoomTo(b){const s=Math.max(1,Math.min(3.2,.62/Math.max(b.w,b.h)));const cx=b.x+b.w/2,cy=b.y+b.h/2;VIEW={s,x:.5-cx*s,y:.5-cy*s};clampView();applyView(true)}
function zoomBy(f,anim=true){const cx=(.5-VIEW.x)/VIEW.s,cy=(.5-VIEW.y)/VIEW.s;VIEW.s*=f;VIEW.x=.5-cx*VIEW.s;VIEW.y=.5-cy*VIEW.s;clampView();applyView(anim)}
function renderPhoto(){
 const F=foto();const v=$('viewer');v.style.setProperty('--ar',F.ar);
 if($('foto').getAttribute('src')!==F.url){$('foto').src=F.url;document.documentElement.style.setProperty('--foto',`url("${String(F.url).replace(/["\\]/g,'')}")`)}
 const h=new Date().getHours();$('light').style.background=h>=20||h<6?'rgba(50,70,150,.28)':h>=18?'rgba(255,170,90,.22)':h<8?'rgba(255,200,140,.18)':'transparent';
 v.classList.toggle('editing',EDIT);
 v.classList.toggle('modo-prod',MODO!=='estado');v.dataset.modo=MODO;document.body.dataset.modo=MODO;[...$('modo').children].forEach(x=>x.setAttribute('aria-pressed',x.dataset.m===MODO));
 const bad={produccion:window.METAS?window.METAS.resumen():0,salud:S.camas.filter(b=>b.salud&&b.salud!=='sana').length,riego:zonas().filter(z=>zoneState(z).atr).length};Object.keys(bad).forEach(k=>{const e=$('modoN-'+k);if(e){e.textContent=bad[k]||'';e.hidden=!bad[k]}});
 $('beds').innerHTML=S.camas.map(b=>{const I={...bedInfo(b)};if(PROD()&&!I.area){const P=I.c&&window.METAS.cama(I.c.id);I.col=P?P.col:'#8f9a8b';I.extra=P?P.extra:I.c?'sin meta':'';I.pb=P?P.pct:null;if(P)I.k={...I.k,info:P.info}}
  else if(MODO==='riego'&&!I.area){const hz=I.z&&humZona(I.z),h=hz?hz.v:null;I.col=h==null?(I.z?zcol(I.z.n):'#8f9a8b'):h<25?'#ff7a5c':h<40?'#f2b84b':'#7cc8ff';I.extra=I.on?'regando':h!=null?num(h)+'%':I.z?I.z.nombre.split('·')[0].trim():''}
  else if(MODO==='salud'&&!I.area){I.col=I.sal?SAL[I.sal][1]:'#5fd07e';I.extra=I.sal?SAL[I.sal][0]:'sana'}
  else if(MODO==='clima'&&!I.area){I.col='#d9e2d4';I.extra=''}const nm=I.area?b.nombre:I.c?I.c.nombre:'Sin cultivo';const dim=(SEL&&SEL!==b.id)||(!SEL&&FOCUS&&!FOCUS.includes(b.id));return `<div class="bed ${SEL===b.id||(!SEL&&FOCUS&&FOCUS.includes(b.id))?'sel':''} ${dim?'dim':''} ${I.on?'on':''} ${I.area?'area':''}" data-bed="${esc(b.id)}" tabindex="0" role="button" aria-label="${esc(nm)}: ${esc(I.k.info)}" style="left:${b.x*100}%;top:${b.y*100}%;width:${b.w*100}%;height:${b.h*100}%;--c:${I.col}"><div class="water"></div><div class="tint"></div><div class="tag"><i></i>${esc(nm)}${I.extra?` <em>${esc(I.extra)}</em>`:''}${I.pb!=null?`<b class="tbar"><u style="width:${I.pb}%"></u></b>`:''}</div><div class="hdl" data-hdl="1"></div></div>`}).join('');
 $('editBtn').setAttribute('aria-pressed',EDIT);$('editBtn').textContent=EDIT?'Listo':'Editar camas';
 const hint=$('vhint');hint.classList.toggle('on',EDIT||!S.camas.length);hint.textContent=EDIT?'Arrastra en un hueco para dibujar una cama · arrastra una cama para moverla':'Toca "Editar camas" para marcar tus camas';
 const ch=[['all','Vista general']].concat(zonas().map(z=>['z:'+z.n,z.nombre])).concat([...new Set(S.camas.filter(b=>!isArea(b)&&b.cultivo).map(b=>b.cultivo))].map(id=>['c:'+id,cname(id)]).sort((a,b)=>a[1].localeCompare(b[1]))).concat(S.camas.filter(isArea).map(b=>['b:'+b.id,b.nombre]));
 $('areas').innerHTML=ch.map(([k,n])=>`<button type="button" class="pill ${k===CHIP?'on':''}" data-area="${esc(k)}">${esc(n)}</button>`).join('');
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
// ===== Panel del modo Riego =====
const UMBRAL=35; // % de humedad del suelo abajo del cual conviene regar
function lluviaPronto(){if(!WX||!WX.daily)return null;const d=WX.daily;for(let i=0;i<2;i++){if((d.precipitation_sum[i]||0)>=5||(d.precipitation_probability_max[i]||0)>=60)return{i,mm:d.precipitation_sum[i]||0,p:d.precipitation_probability_max[i]||0}}return null}
function humZona(z){const h=haNum(z.haH);if(h!=null)return{v:h,vivo:true};const l=lastLectura('humedad');return l?{v:Number(l.humedad),vivo:false,f:l.fecha}:null}
function tinaco(){const cT=S.camas.find(x=>x.tipo==='agua');const cap=cT&&cT.capacidad||0;const lv=haNum(sens().nivel);
 const t=today();const dias=[...Array(7)].map((_,i)=>{const d=ymd(addD(parse(t),i-6));return{d,l:S.riegos.filter(r=>r.fecha===d).reduce((a,r)=>a+Number(r.litros||0),0)}});
 const tot=dias.reduce((a,x)=>a+x.l,0),prom=tot/7;return{cap,lv,dias,tot,prom,quedan:lv!=null&&cap&&prom>0?lv/100*cap/prom:null}}
function riegoPanel(){const ZS=zonas(),T=tinaco(),ll=lluviaPronto();
 const filas=ZS.map(z=>{const h=humZona(z),on=valveOn(z),zs=zoneState(z),u=Number(z.umbral)||UMBRAL;const seca=h&&h.v<u;const nx=proxRiegos(z,8)[0];
  return `<div class="zrow"><div class="zr-h"><span><span class="zdot" style="background:${zcol(z.n)}"></span><b>${esc(z.nombre.split('·').pop().trim())}</b></span><span class="chip ${on?'c-water':seca?'c-bad':zs.atr?'c-warn':'c-ok'}">${on?'Regando':seca?'Regar':zs.atr?'Atrasado':'Bien'}</span></div>
   <div class="pbar big hum"><i style="width:${h?h.v:0}%;background:${!h?'rgba(255,255,255,.2)':seca?'var(--coral)':h.v<u+10?'var(--amber)':'var(--water)'}"></i><s class="umbral" style="left:${u}%" title="Abajo de ${u}% hay que regar"></s><em>${h?num(h.v)+'%':'sin sensor'}</em></div>
   <div class="lines" title="${h?(h.vivo?'Humedad en vivo':'Última lectura a mano, '+fmtD(h.f)):'Sin sensor: anota una lectura con + Anotar › Nota › Humedad'} · la rayita marca ${u}%">${on?'Regando ahora':nx?'Próximo '+relDia(nx)+' '+esc(z.hora)+' · '+num(z.minutos)+' min':zs.ur?'Último riego '+(zs.hace===0?'hoy':zs.hace===1?'ayer':'hace '+zs.hace+' días'):'Sin programa'} · ${z.haV&&HA.ok?`<button type="button" class="link" data-valve="${z.n}" data-on="${on?1:0}">${on?'Detener':'Regar ahora'}</button>`:`<button type="button" class="link" data-zone="${z.n}">Programa</button>`}</div></div>`}).join('');
 const sinSensor=ZS.some(z=>!humZona(z));
 const mx=Math.max(1,...T.dias.map(x=>x.l));
 const lit=`<div class="lweek">${T.dias.map((x,i)=>{const d=parse(x.d);return `<div title="${fmtD(x.d)}: ${num(x.l)} L"><b>${x.l?num(x.l):''}</b><i style="height:${x.l/mx*100}%" class="${i===6?'hoy':''}"></i><small>${DIAS[d.getDay()].slice(0,2)}</small></div>`}).join('')}</div>`;
 const lv=T.lv;
 const tank=`<svg class="tank" viewBox="0 0 90 110" aria-label="Nivel del tinaco"><defs><clipPath id="tq"><rect x="8" y="10" width="74" height="92" rx="12"/></clipPath></defs>
  <rect x="8" y="10" width="74" height="92" rx="12" fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.35)" stroke-width="2"/><rect x="30" y="3" width="30" height="9" rx="3" fill="rgba(255,255,255,.3)"/>
  ${lv!=null?`<g clip-path="url(#tq)"><g class="agua" style="--y:${(102-92*lv/100).toFixed(1)}px"><path class="ola" d="M-80 0 Q-60 -6 -40 0 T0 0 T40 0 T80 0 T120 0 T160 0 V120 H-80Z" fill="rgba(124,200,255,.85)"/><path class="ola o2" d="M-80 3 Q-60 -3 -40 3 T0 3 T40 3 T80 3 T120 3 T160 3 V120 H-80Z" fill="rgba(124,200,255,.45)"/></g></g>`:''}
  <text x="45" y="62" text-anchor="middle" font-family="Manrope,sans-serif" font-weight="700" font-size="17" fill="#eef5e9">${lv!=null?num(lv)+'%':'?'}</text></svg>`;
 return `<h3>Humedad y agua <span class="chip ${HA.ok?'c-ok':''}">${HA.ok?'<span class="pulse on"></span>En vivo':'Llave programada'}</span></h3>
 ${ll?`<ul class="alertas"><li class="a-go"><b>No riegues ${ll.i?'mañana':'hoy'}: se espera lluvia</b><span>${ll.mm?num(ll.mm,1)+' mm':''}${ll.mm&&ll.p?' · ':''}${ll.p?ll.p+'% de probabilidad':''}. Si la llave está programada, puedes saltar ese riego.</span></li></ul>`:''}
 <div class="sec" style="margin-top:0">Humedad del suelo por zona${sinSensor?' · la rayita marca cuándo regar':''}</div><div class="zgrid">${filas}</div>
 <div class="rgrid"><div><div class="sec">Litros usados esta semana</div>${lit}<div class="lines">${num(T.tot)} L en 7 días · ${num(T.prom)} L por día en promedio</div></div>
  <div class="tnk">${tank}<div><b>Tinaco</b><div class="lines">${T.cap?num(T.cap)+' L':'Capacidad sin poner'}${lv!=null&&T.cap?' · quedan '+num(lv/100*T.cap)+' L':''}</div><div class="lines">${T.quedan!=null?`<b style="color:var(--ink)">${num(T.quedan)} días</b> de agua al ritmo actual`:lv==null?'Agrega el sensor de nivel para ver cuánto queda':'Anota riegos para calcular los días'}</div></div></div></div>`}

// ===== Arriba del modo General: saludo, 4 tarjetas y lo más urgente =====
function generalTop(){const h=new Date().getHours();const sal=h<12?'Buenos días':h<19?'Buenas tardes':'Buenas noches';
 const D=window.CLIMA?window.CLIMA.datos():null;const ZS=zonas();
 const hums=ZS.map(humZona).filter(Boolean);const hp=hums.length?hums.reduce((a,x)=>a+x.v,0)/hums.length:null;
 const cb=S.camas.filter(x=>!isArea(x)&&x.cultivo);const P={sana:100,estres:60,plaga:30,enferma:15};const si=cb.length?cb.reduce((a,x)=>a+(P[x.salud]??100),0)/cb.length:null;
 const MT=window.METAS?window.METAS.total():null;
 const ur=ZS.map(z=>zoneState(z).hace).filter(x=>x!=null);
 const cards=[['riego','Riego',hp!=null?num(hp)+'%':ur.length?(Math.min(...ur)===0?'hoy':'hace '+Math.min(...ur)+' d'):'—',hp!=null?'humedad del suelo':'último riego','var(--water)'],
  ['clima','Clima',D?num(D.now)+'°':'—',D?(D.vivo&&D.code!=null?(WMO[D.code]||'ahora'):'ahora · '+(D.vivo?'en vivo':'promedio')):'','#7cb8ff'],
  ['salud','Salud',si!=null?num(si):'—',si!=null?'de 100':'sin camas','var(--coral)'],
  ['produccion','Producción',MT&&MT.n?num(MT.gp)+'%':'—',MT&&MT.n?'de las metas del mes':'sin metas','var(--amber)']];
 // lo más urgente del día
 let u=null;const ll=lluviaPronto();
 const seca=ZS.map(z=>({z,h:humZona(z)})).find(x=>x.h&&x.h.v<(Number(x.z.umbral)||UMBRAL));
 const mal=cb.filter(x=>x.salud==='plaga'||x.salud==='enferma');
 const al=window.METAS?window.METAS.primera():null;
 const atr=ZS.find(z=>zoneState(z).atr);
 const venc=S.tareas.find(x=>!x.hecha&&x.vence&&x.vence<=today());
 if(seca)u={m:'riego',t:`Riega ${seca.z.nombre}: la humedad está en ${num(seca.h.v)}%`};
 else if(ll&&ll.i===0)u={m:'riego',t:'No riegues hoy: se espera lluvia'};
 else if(mal.length)u={bed:mal[0].id,t:`Revisa ${cname(mal[0].cultivo).toLowerCase()} en ${mal[0].nombre}: ${SAL[mal[0].salud][0].toLowerCase()}`};
 else if(al)u={m:'produccion',t:al};
 else if(atr)u={m:'riego',t:`Anota el riego de ${atr.nombre}: va atrasado`};
 else if(venc)u={t:venc.texto};
 const tarjetas=cards.map(([m,n,v,s,c])=>`<button type="button" class="mini" data-ir="${m}" style="--k:${c}"><small>${n}</small><b>${esc(v)}</b><span>${esc(s)}</span></button>`).join('');
 return `<div class="saludo"><b>${sal}</b>${D?` · ${num(D.now)}°${D.vivo&&D.code!=null?' y '+(WMO[D.code]||'').toLowerCase():''}`:''}</div>
 <div class="minis">${tarjetas}</div>
 <button type="button" class="urge ${u?'':'ok'}" ${u&&u.m?`data-ir="${u.m}"`:u&&u.bed?`data-bed="${esc(u.bed)}"`:''}><span>${u?'Lo más urgente hoy':'Hoy'}</span><b>${esc(u?u.t:'Todo en orden en el huerto 🌱')}</b>${u&&(u.m||u.bed)?'<em>›</em>':''}</button>`}

// Panel del modo Salud: gráficas y barras con la salud de las plantas
const PUNTOS={sana:100,estres:60,plaga:30,enferma:15};
function saludPanel(){const cb=S.camas.filter(x=>!isArea(x)&&x.cultivo);const sal=x=>x.salud&&PUNTOS[x.salud]!=null?x.salud:'sana';
 if(!cb.length)return '<h3>Salud de las plantas</h3><p class="sub">Marca tus camas en la foto para ver su salud.</p>';
 const cnt={sana:0,estres:0,plaga:0,enferma:0};cb.forEach(x=>cnt[sal(x)]++);
 const score=cb.reduce((a,x)=>a+PUNTOS[sal(x)],0)/cb.length;const col=score>=85?'#5fd07e':score>=65?'#f2b84b':'#ff7a5c';
 const est=score>=85?'Plantas sanas':score>=65?'Algunas necesitan atención':'Huerto con problemas';
 const orden=['sana','estres','plaga','enferma'];
 const stack=`<div class="hstack">${orden.filter(k=>cnt[k]).map(k=>`<i style="flex:${cnt[k]};background:${SAL[k][1]}${k==='enferma'?';background-image:repeating-linear-gradient(135deg,transparent 0 4px,rgba(0,0,0,.35) 4px 8px)':''}" title="${SAL[k][0]}: ${cnt[k]}"></i>`).join('')}</div>
  <div class="hleg">${orden.map(k=>`<span><i style="background:${SAL[k][1]}"></i>${SAL[k][0]} <b>${cnt[k]}</b></span>`).join('')}</div>`;
 // por cultivo
 const por={};cb.forEach(x=>{(por[x.cultivo]=por[x.cultivo]||[]).push(x)});
 const rows=Object.entries(por).map(([id,bs])=>({id,bs,p:bs.reduce((a,x)=>a+PUNTOS[sal(x)],0)/bs.length})).sort((a,b)=>a.p-b.p||cname(a.id).localeCompare(cname(b.id)));
 const pc=p=>p>=85?'var(--leaf)':p>=65?'var(--amber)':'var(--coral)';
 const filas=rows.map(r=>{const peor=r.bs.map(sal).sort((a,b)=>PUNTOS[a]-PUNTOS[b])[0];return `<button type="button" class="pb-row hrow" data-area="c:${esc(r.id)}"><span class="pb-n">${esc(cname(r.id))}</span><span class="pbar"><i style="width:${r.p}%;background:${pc(r.p)}"></i></span><span class="pb-v">${r.bs.length} ${r.bs.length===1?'cama':'camas'}</span><span class="chip ${peor==='sana'?'c-ok':peor==='estres'?'c-warn':'c-bad'}">${SAL[peor][0]}</span></button>`}).join('');
 // por zona
 const zr=zonas().map(z=>{const bs=cb.filter(x=>{const c=cropOf(x);return c&&c.zona==z.n});return bs.length?{z,p:bs.reduce((a,x)=>a+PUNTOS[sal(x)],0)/bs.length,n:bs.length}:null}).filter(Boolean);
 // problemas anotados por semana (bitácora: plaga, o notas con plaga/hongo/enferm)
 const hoy=parse(today()),L0=addD(hoy,-((hoy.getDay()+6)%7)),W=8;const sem=Array(W).fill(0);
 S.bitacora.forEach(x=>{const d=parse(x.fecha);if(!d)return;const t=(x.texto||'').toLowerCase();if(!(x.tipo==='plaga'||/plaga|pulg|hongo|enferm|mosca|gusano|ara[ñn]a/.test(t)))return;const w=Math.floor((L0-addD(d,-((d.getDay()+6)%7)))/6048e5);if(w>=0&&w<W)sem[W-1-w]++});
 const mx=Math.max(1,...sem);
 const graf=`<div class="hweeks">${sem.map((n,i)=>{const d=addD(L0,-(W-1-i)*7);return `<div title="Semana del ${d.getDate()} ${MES[d.getMonth()]}: ${n} problema${n===1?'':'s'}"><i style="height:${n/mx*100}%"></i><small>${d.getDate()}</small></div>`}).join('')}</div>`;
 const mal=cb.filter(x=>sal(x)!=='sana').sort((a,b)=>PUNTOS[sal(a)]-PUNTOS[sal(b)]);
 return `<h3>Salud de las plantas <span class="chip ${mal.length?'c-warn':'c-ok'}">${mal.length?mal.length+' por revisar':'todo sano'}</span></h3>
 <div class="hsum">${ring(score,col)}<div><b style="font:700 22px Manrope,sans-serif">${est}</b><div class="sub" style="margin:2px 0 0">${cnt.sana} de ${cb.length} camas sanas · índice de salud ${num(score)} de 100</div></div></div>
 ${stack}
 <div class="sec">Por cultivo</div><div class="pblist">${filas}</div>
 ${zr.length>1?`<div class="sec">Por zona</div>${zr.map(r=>`<div class="pb-row hrow" style="cursor:default"><span class="pb-n">${esc(r.z.nombre)}</span><span class="pbar"><i style="width:${r.p}%;background:${pc(r.p)}"></i></span><span class="pb-v">${num(r.p)} / 100</span><span></span></div>`).join('')}`:''}
 <div class="sec">Problemas anotados por semana</div>${graf}<p class="sub" style="margin:4px 0 0">${sem.some(Boolean)?'Cuenta las notas de plaga, hongos o enfermedad en tu registro.':'Sin problemas anotados en 8 semanas. Anota lo que veas con "+ Anotar" › Nota › Plaga.'}</p>
 ${mal.length?`<div class="sec">Por revisar</div><div class="blist">${mal.map(x=>`<button type="button" data-bed="${esc(x.id)}"><span><span class="zdot" style="background:${SAL[sal(x)][1]}"></span>${esc(cname(x.cultivo))} <span class="sub">${esc(x.nombre)}${x.nota?' · '+esc(x.nota):''}</span></span><span class="chip ${sal(x)==='estres'?'c-warn':'c-bad'}">${SAL[sal(x)][0]}</span></button>`).join('')}</div>`:''}
 <div class="opts" style="margin-top:12px"><a class="pill glass btnlink" href="#vista">Ver cámaras y fotos</a></div>`}
let LADO='';
function renderSide(){const sd=$('side');if(sd.contains(document.activeElement)&&document.activeElement.tagName==='INPUT')return;
 const lk=MODO+'|'+SEL+'|'+CHIP;sd.classList.toggle('quieto',lk===LADO);if(lk!==LADO){sd.classList.remove('entra');void sd.offsetWidth;sd.classList.add('entra')}LADO=lk;
 park();const b=S.camas.find(x=>x.id===SEL);
 if(!b&&!FOCUS&&MODO==='riego'){sd.innerHTML=riegoPanel();mover('riegoCard',sd);return}
 if(!b&&!FOCUS&&MODO==='clima'&&window.CLIMA){sd.innerHTML=window.CLIMA.panel();return}
 if(!b&&!FOCUS&&PANEL[MODO]&&MODO!=='produccion'){const [t,...ids]=PANEL[MODO];sd.innerHTML=`<h3>${esc(t[0])}</h3>`;ids.forEach(id=>mover(id,sd));return}
 if(!b&&!FOCUS&&MODO==='salud'){sd.innerHTML=saludPanel();return}
 if(PROD()&&!(b&&isArea(b))){const M=window.METAS;
  if(b){const I=bedInfo(b);sd.innerHTML=`<h3><span><span class="zdot" style="background:${I.col}"></span>${esc(b.nombre)}</span><button class="x" type="button" data-area="all">Cerrar</button></h3><h2 style="font-size:30px;line-height:1.05;margin-bottom:10px">${esc(I.c?I.c.nombre:'Sin cultivo')}</h2>`+(I.c?`<div class="metas-p">${M.panel([I.c.id])}</div>`:'<p class="sub">Asigna un cultivo a esta cama en modo Estado para ponerle meta.</p>');return}
  if(FOCUS){const ids=[...new Set(S.camas.filter(x=>FOCUS.includes(x.id)).map(x=>x.cultivo).filter(Boolean))];sd.innerHTML=`<div class="metas-p">${M.panel(ids)}</div><div class="opts"><button type="button" data-area="all">Ver todo el huerto</button></div>`;return}
  sd.innerHTML=`<div class="metas-p">${M.panel(null)}</div>`;mover('cKg',sd);return}
 if(!b&&FOCUS){const t=CHIP.slice(0,1),id=CHIP.slice(2);const bs=S.camas.filter(x=>FOCUS.includes(x.id));const z=t==='z'?zona(id):null;const c=t==='c'?S.cultivos.find(x=>x.id===id):null;
  const zs=z?zoneState(z):null;const hv=z?haNum(z.haH):null;const nx=z?proxRiegos(z,8)[0]:null;const k=c?cropState(c,false):null;
  sd.innerHTML=`<h3><span>${z?'Zona de riego':'Cultivo'} · ${bs.length} camas</span><button class="x" type="button" data-area="all">Cerrar</button></h3><h2 style="font-size:30px;line-height:1.05;margin-bottom:12px">${esc(z?z.nombre:c?c.nombre:'')}</h2>
  ${z?`<div class="kv"><div>Humedad<b>${hv!=null?num(hv)+'%':'—'}</b>${hv!=null?'en vivo':'sin sensor'}</div><div>Último riego<b>${zs.ur?(zs.hace===0?'Hoy':zs.hace===1?'Ayer':'Hace '+zs.hace+' d'):'—'}</b>${zs.atr?'le falta riego':'a tiempo'}</div><div>Próximo<b>${nx?esc(relDia(nx)):'—'}</b>${nx?esc(z.hora)+' · '+num(z.minutos)+' min':'sin programa'}</div><div>Por riego<b>${num(z.minutos*z.flujo)} L</b>${num(z.flujo,1)} L/min</div></div>`
   :`<div class="kv"><div>Estado<b>${esc(k.info)}</b>${k.pct!=null?num(k.pct)+'% del ciclo':'pon fecha de siembra'}</div><div>Zona<b>${esc(zona(c.zona).nombre.split('·').pop().trim())}</b>riego</div></div>${k.pct!=null?segBar(k.pct,'#c6f36b'):''}`}
  <div class="sec">Camas</div><div class="blist">${bs.map(x=>{const I=bedInfo(x);return `<button type="button" data-bed="${esc(x.id)}"><span><span class="zdot" style="background:${I.col}"></span>${esc(I.c?I.c.nombre:x.nombre)} <span class="lines">${esc(x.nombre)}</span></span><span class="chip">${esc(I.sal?SAL[I.sal][0]:I.extra||I.k.info)}</span></button>`}).join('')}</div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">${z?`${valveBtn(z)}<button type="button" data-zone="${z.n}">Programa de riego</button>`:`<button type="button" data-crop="${esc(c.id)}">Editar siembra y días</button>`}</div>`;return}
 if(b&&isArea(b)){const I=bedInfo(b);const F=foto();const hoy=S.riegos.filter(r=>r.fecha===today()).reduce((a,r)=>a+Number(r.litros||0),0);const sem=S.riegos.filter(r=>daysBetween(r.fecha,today())<7).reduce((a,r)=>a+Number(r.litros||0),0);
  sd.innerHTML=`<h3><span><span class="zdot" style="background:${I.col}"></span>${esc(AREA[b.tipo]||'Área')}</span><button class="x" type="button" id="selClose">Cerrar</button></h3><h2 style="font-size:30px;line-height:1.05;margin-bottom:12px">${esc(b.nombre)}</h2>
  ${b.tipo==='agua'?`<div style="display:flex;gap:14px;align-items:center;margin-bottom:12px">${ring(I.lv,'#7cc8ff')}<div><b>${I.lv!=null?'Nivel en vivo':'Sin sensor de nivel'}</b><div class="sub">${I.lv!=null?'del sensor de Home Assistant':'Agrega un sensor ultrasónico o de presión al ESP32'}</div></div></div>
   <div class="kv"><div>Guardado<b>${I.lv!=null&&b.capacidad?num(b.capacidad*I.lv/100)+' L':'—'}</b>de ${num(b.capacidad||0)} L</div><div>Usado hoy<b>${num(hoy)} L</b>en riegos</div><div>Últimos 7 días<b>${num(sem)} L</b>en riegos</div><div>Regando<b>${I.on?'Sí':'No'}</b>${I.on?'válvula abierta':'todo cerrado'}</div></div>
   <button class="go" type="button" id="goRiego" style="width:100%">Ir a riego</button>`:`<p class="sub">${esc(b.nota||'Sin notas.')}</p>`}
  <details style="margin-top:12px"><summary>Editar área</summary><div style="display:grid;gap:8px;margin-top:8px"><label>Nombre<input id="bNom" value="${esc(b.nombre)}"></label>
   <label>Tipo<select id="bTipo">${Object.entries(AREA).map(([k,v])=>`<option value="${k}" ${k===(b.tipo||'cultivo')?'selected':''}>${v}</option>`).join('')}</select></label>
   ${b.tipo==='agua'?`<label>Capacidad en litros<input type="number" id="bCap" min="0" value="${esc(b.capacidad||'')}"></label>`:`<label>Nota<input id="bNota" value="${esc(b.nota||'')}"></label>`}
   <button type="button" class="x" id="bDel">Quitar área</button></div></details>`;
  const upd=o=>put('camas',b.id,{...b,...o});
  $('bNom').onchange=e=>upd({nombre:e.target.value.trim()||b.nombre});$('bTipo').onchange=e=>upd({tipo:e.target.value});
  const cp=$('bCap');cp&&(cp.onchange=e=>upd({capacidad:Number(e.target.value)||0}));const bn=$('bNota');bn&&(bn.onchange=e=>upd({nota:e.target.value.trim()}));
  $('bDel').onclick=()=>{SEL=null;del('camas',b.id);VIEW={s:1,x:0,y:0};applyView(true)};$('selClose').onclick=()=>goArea('all');
  const gr=$('goRiego');gr&&(gr.onclick=()=>$('riegoCard').scrollIntoView({behavior:'smooth',block:'center'}));return}
 if(!b){const by={};S.camas.forEach(x=>{const I=bedInfo(x);const k=I.sal?'mal':I.k.st;(by[k]=by[k]||[]).push([x,I])});
  const att=S.camas.map(x=>[x,bedInfo(x)]).filter(([x,I])=>I.sal||I.k.st==='warn'||I.k.st==='lime'||I.on);
  const fuera=S.cultivos.filter(c=>!S.camas.some(x=>x.cultivo===c.id));
  const cb=S.camas.filter(x=>!isArea(x)&&x.cultivo);const sanas=cb.filter(x=>!x.salud||x.salud==='sana').length;const pS=cb.length?sanas/cb.length*100:100;
  sd.innerHTML=generalTop()+`<h3 style="margin-top:16px">Tu huerto ahora <span class="chip">${cb.length} camas</span></h3>
  <div style="display:flex;gap:14px;align-items:center;margin-bottom:12px">${ring(pS,pS>=85?'#5fd07e':pS>=60?'#f2b84b':'#ff7a5c')}<div><b style="font-size:18px">${pS>=85?'Huerto sano':pS>=60?'Algunas camas piden atención':'Varias camas con problemas'}</b><div class="sub">${sanas} de ${cb.length} camas sin plaga ni estrés</div></div></div>
  <div class="kv"><div>Creciendo bien<b>${(by.ok||[]).length}</b></div><div>Listas o en temporada<b>${(by.lime||[]).length}</b></div><div>Necesitan atención<b>${(by.mal||[]).length+(by.warn||[]).length}</b></div><div>Sin fecha de siembra<b>${(by.off||[]).length}</b></div></div>
  <div class="sec">Para revisar</div><div class="blist">${att.map(([x,I])=>`<button type="button" data-bed="${esc(x.id)}"><span><span class="zdot" style="background:${I.col}"></span>${esc(I.c?I.c.nombre:'Sin cultivo')} <span class="lines">${esc(x.nombre)}</span></span><span class="chip">${esc(I.on?'Regando':I.sal?SAL[I.sal][0]:I.k.info)}</span></button>`).join('')||'<p class="empty">Todo bien por ahora.</p>'}</div>
  ${fuera.length?`<div class="sec">Fuera de la foto</div><div class="blist">${fuera.map(c=>{const k=cropState(c,false);return `<button type="button" data-crop="${esc(c.id)}"><span>${esc(c.nombre)}</span><span class="chip">${esc(k.info)}</span></button>`}).join('')}</div>`:''}
  <p class="sub">Toca una cama en la foto para ver sus plantas, frutos, humedad y riego. Acerca con + y −, y arrastra para moverte.</p>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" data-newcrop="1">+ Cultivo</button><button type="button" data-newzone="1">+ Zona</button></div>`;return}
 const I=bedInfo(b),c=I.c,z=I.z,F=foto();
 const bx=b.w>=1?0:b.x/(1-b.w)*100,byy=b.h>=1?0:b.y/(1-b.h)*100;
 const nx=z?proxRiegos(z,8)[0]:null;const ur=z?I.zs.ur:null;
 const ks=c?S.cosechas.filter(k=>k.cultivo===c.id):[];const kg=ks.reduce((a,k)=>a+Number(k.kg||0),0);
 const lh=lastLectura('humedad');
 sd.innerHTML=`<h3><span><span class="zdot" style="background:${I.col}"></span>${esc(b.nombre)}${z?` · ${esc(z.nombre)}`:''}</span><button class="x" type="button" id="selClose">Cerrar</button></h3>
  <h2 style="font-size:30px;line-height:1.05">${esc(c?c.nombre:'Sin cultivo')}</h2>
  <div class="thumb" style="width:min(100%,calc(200px * ${(b.w*F.ar/b.h).toFixed(3)}));aspect-ratio:${(b.w*F.ar/b.h).toFixed(3)};background-image:url('${String(F.url).replace(/['\\]/g,'')}');background-size:${100/b.w}% ${100/b.h}%;background-position:${bx}% ${byy}%"></div>
  <div class="kv"><div>Humedad del suelo<b>${I.hv!=null?num(I.hv)+'%':lh?num(lh.humedad)+'%':'—'}</b>${I.hv!=null?'en vivo':lh?'a mano, '+fmtD(lh.fecha):'sin sensor'}</div>
   <div>Riego<b>${I.on?'Regando':ur?(I.zs.hace===0?'Hoy':I.zs.hace===1?'Ayer':'Hace '+I.zs.hace+' d'):'—'}</b>${nx?'próximo '+relDia(nx)+' '+esc(z.hora):'sin programa'}</div>
   <div>Cosecha<b>${c?esc(I.k.info.replace('Cosecha ','')):'—'}</b>${I.k.pct!=null?num(I.k.pct)+'% del ciclo':c&&c.tipo==='perenne'?'temporada':'pon fecha de siembra'}</div>
   <div>Cosechado<b>${num(kg,1)} kg</b>${ks.length} veces</div></div>
  ${I.k.pct!=null?segBar(I.k.pct,I.col):''}
  <div class="sec">Etapa de las plantas</div><div class="steps">${I.E.map((e,i)=>`<button type="button" data-etapa="${i}" class="${i<I.ei?'done':i===I.ei?'now':''}">${e}</button>`).join('')}</div>
  <div class="sec">Salud</div><div class="opts">${Object.entries(SAL).map(([k,v])=>`<button type="button" data-salud="${k}" aria-pressed="${(b.salud||'sana')===k}">${v[0]}</button>`).join('')}</div>
  <div class="sec">Frutos o piezas a la vista</div><div class="stepper"><button type="button" data-fr="-1" aria-label="Menos">−</button><b>${num(b.frutos||0)}</b><button type="button" data-fr="1" aria-label="Más">+</button><button type="button" class="x" data-fr="0">Poner en cero</button></div>
  <div class="sec">Nota</div><input id="bNota" value="${esc(b.nota||'')}" placeholder="Ej. hojas amarillas en la orilla" style="width:100%">
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">${z?valveBtn(z):''}${c?`<label style="flex-direction:row;align-items:center;gap:6px"><input type="number" id="bKg" min="0" step="0.05" placeholder="kg"><button type="button" id="bCos">Anotar cosecha</button></label>`:''}</div>
  <details style="margin-top:10px"><summary>Cambiar cultivo o quitar cama</summary><div style="display:grid;gap:8px;margin-top:8px">
   <label>Nombre de la cama<input id="bNom" value="${esc(b.nombre)}"></label>
   <label>Tipo<select id="bTipo">${Object.entries(AREA).map(([k,v])=>`<option value="${k}" ${k===(b.tipo||'cultivo')?'selected':''}>${v}</option>`).join('')}</select></label>
   <label>Cultivo<select id="bCul"><option value="">Sin cultivo</option>${[...S.cultivos].sort((a,b)=>a.nombre.localeCompare(b.nombre)).map(x=>`<option value="${esc(x.id)}" ${x.id===b.cultivo?'selected':''}>${esc(x.nombre)}</option>`).join('')}</select></label>
   <div style="display:flex;gap:8px;flex-wrap:wrap">${c?`<button type="button" data-crop="${esc(c.id)}">Editar siembra y días</button>`:''}<button type="button" class="x" id="bDel">Quitar cama</button></div></div></details>`;
 const upd=o=>put('camas',b.id,{...b,...o});
 sd.querySelectorAll('[data-etapa]').forEach(x=>x.onclick=()=>upd({etapa:Number(x.dataset.etapa)===etapaAuto(c)?'':Number(x.dataset.etapa)}));
 sd.querySelectorAll('[data-salud]').forEach(x=>x.onclick=()=>upd({salud:x.dataset.salud}));
 sd.querySelectorAll('[data-fr]').forEach(x=>x.onclick=()=>{const d=Number(x.dataset.fr);upd({frutos:d===0?0:Math.max(0,(b.frutos||0)+d)})});
 $('bNota').onchange=e=>upd({nota:e.target.value.trim()});
 $('bNom').onchange=e=>upd({nombre:e.target.value.trim()||b.nombre});
 $('bCul').onchange=e=>upd({cultivo:e.target.value,etapa:''});
 $('bTipo').onchange=e=>upd({tipo:e.target.value});
 $('bDel').onclick=()=>{SEL=null;del('camas',b.id);VIEW={s:1,x:0,y:0};applyView(true)};
 $('selClose').onclick=()=>goArea('all');
 const bc=$('bCos');bc&&(bc.onclick=()=>{const v=Number($('bKg').value);if(!v)return;put('cosechas',uid(),{cultivo:c.id,fecha:today(),kg:v,nota:b.nombre,ts:Date.now()})});
}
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
 v.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey&&VIEW.s===1&&e.deltaY>0)return;e.preventDefault();zoomBy(e.deltaY<0?1.15:1/1.15)},{passive:false});
 v.addEventListener('keydown',e=>{const el=e.target.closest('[data-bed]');if(el&&(e.key==='Enter'||e.key===' ')){e.preventDefault();selectBed(el.dataset.bed)}if(e.key==='Escape'&&SEL)selectBed(null)});
 $('zIn').onclick=()=>zoomBy(1.4);$('zOut').onclick=()=>zoomBy(1/1.4);$('zAll').onclick=()=>goArea('all');
 $('editBtn').onclick=()=>{EDIT=!EDIT;renderPhoto()};
 const regAbre=on=>{const d=$('regDlg');if(on){mover('cReg',$('regIn'));d.classList.add('on');document.body.classList.add('fullmode');const i=$('fReg').querySelector('select,input');i&&i.focus()}else{d.classList.remove('on');document.body.classList.remove('fullmode');const el=$('cReg'),c=CASA.get('cReg');c&&c.p.appendChild(el)}};
 const cfgAbre=on=>{const d=$('cfgDlg'),el=$('cConn');if(on){mover('cConn',$('cfgIn'));el.hidden=false;d.classList.add('on');document.body.classList.add('fullmode');window.FX&&window.FX.play('abrir')}else{d.classList.remove('on');document.body.classList.remove('fullmode');el.hidden=true;const c=CASA.get('cConn');c&&c.p.appendChild(el)}};
 $('cfgBtn').onclick=()=>cfgAbre(true);$('cfgX').onclick=()=>cfgAbre(false);$('cfgDlg').addEventListener('click',e=>{if(e.target.id==='cfgDlg')cfgAbre(false)});
 $('fab').onclick=()=>regAbre(true);$('regX').onclick=()=>regAbre(false);$('regDlg').addEventListener('click',e=>{if(e.target.id==='regDlg')regAbre(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('regDlg').classList.contains('on'))regAbre(false)});
 $('side').addEventListener('click',e=>{const b=e.target.closest('[data-ir]');if(b){const t=$('modo').querySelector(`[data-m="${b.dataset.ir}"]`);t&&t.click()}});
 $('modo').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;if(b.dataset.m===MODO)return;MODO=b.dataset.m;try{localStorage.setItem('huerto-modo',MODO)}catch(x){}const vw=$('viewer');vw.classList.remove('cambio');void vw.offsetWidth;vw.classList.add('cambio');clearTimeout(vw._t);vw._t=setTimeout(()=>vw.classList.remove('cambio'),900);window.FX&&window.FX.modo(MODO,Number(($('modoN-'+MODO)||{}).textContent)||0);SEL=null;FOCUS=null;CHIP='all';VIEW={s:1,x:0,y:0};applyView(true);renderPhoto();b.scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'})});
 $('side').addEventListener('click',e=>{const el=e.target.closest('[data-bed]');if(el)selectBed(el.dataset.bed);const ar=e.target.closest('[data-area]');if(ar)goArea(ar.dataset.area)});
 $('areas').addEventListener('click',e=>{const el=e.target.closest('[data-area]');if(el){goArea(el.dataset.area);el.scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'})}});
 $('zFull').onclick=()=>{const on=!v.classList.contains('full');v.classList.toggle('full',on);document.body.classList.toggle('fullmode',on);$('zFull').textContent=on?'Salir':'Pantalla completa'};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&v.classList.contains('full'))$('zFull').click()});
}
// subir la foto real del huerto
let assets=null;
$('fotoIn').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 const ar=await new Promise(r=>{const im=new Image();im.onload=()=>r(im.naturalWidth/im.naturalHeight);im.onerror=()=>r(foto().ar);im.src=URL.createObjectURL(f)});
 if(assets){try{$('fotoBtn').firstChild.textContent='Subiendo…';const a=await assets.upload(f);put('ajustes','foto',{url:a.url,id:a.id,ar:+ar.toFixed(4)})}catch(x){flash('No se pudo subir la foto: '+(x.message||x))}}
 else{try{const rd=new FileReader();rd.onload=()=>{S.ajustes=S.ajustes.filter(x=>x.id!=='foto');S.ajustes.push({id:'foto',url:rd.result,ar});try{localStorage.setItem('huerto-foto',JSON.stringify({url:rd.result,ar}))}catch(x){}render()};rd.readAsDataURL(f)}catch(x){}}
 $('fotoBtn').firstChild.textContent='Cambiar foto';EDIT=true;SEL=null;VIEW={s:1,x:0,y:0};applyView(true);render()});

// ===== Render del tablero =====
let regTipo='riego',verTodo=false;
const TN={nota:'Nota',abono:'Abono',plaga:'Plaga',lectura:'Lectura',poda:'Poda'};
const cname=id=>(S.cultivos.find(c=>c.id===id)||{nombre:'—'}).nombre;
function relDia(d){const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());const n=Math.round((x-parse(today()))/864e5);return n===0?'hoy':n===1?'mañana':DIAS[d.getDay()]+' '+d.getDate()}
function render(){
 const t=today(),now=new Date(),SN=sens(),ZS=zonas();
 renderPhoto();
 $('fecha').textContent=DIASL[now.getDay()]+' '+now.getDate()+' de '+MESL[now.getMonth()];
 const h=now.getHours();$('saludo').textContent=h<12?'Buenos días':h<19?'Buenas tardes':'Buenas noches';
 const liveChip='<span class="chip c-ok"><span class="pulse on"></span>En vivo</span>';
 // métricas
 const hs=ZS.map(z=>({z,v:haNum(z.haH)})).filter(x=>x.v!=null);const lh=lastLectura('humedad');
 const humTag=v=>v<30?'<span class="chip c-bad">Seco</span>':v>65?'<span class="chip c-water">Muy húmedo</span>':'<span class="chip c-ok">Bien</span>';
 if(hs.length){const v=Math.min(...hs.map(x=>x.v));$('hum').innerHTML=esc(num(v))+'<small>%</small>';$('humSub').textContent=hs.map(x=>x.z.nombre.split('·').pop().trim()+' '+num(x.v)+'%').join(' · ');$('humChip').innerHTML=liveChip}
 else if(lh){const v=Number(lh.humedad);$('hum').innerHTML=esc(num(v))+'<small>%</small>';$('humSub').textContent='A mano el '+fmtD(lh.fecha);$('humChip').innerHTML=humTag(v)}
 else{$('hum').textContent='—';$('humSub').textContent='Anota una lectura en el registro';$('humChip').innerHTML=''}
 const ta=haNum(SN.t),lt=lastLectura('temp');
 if(ta!=null){$('temp').innerHTML=esc(num(ta,1))+'<small>°C</small>';$('tempSub').textContent='Sensor del huerto';$('tempChip').innerHTML=liveChip}
 else if(WX){$('temp').innerHTML=esc(num(WX.current.temperature_2m,1))+'<small>°C</small>';$('tempSub').textContent='Mazatlán ahora';$('tempChip').innerHTML=liveChip}
 else if(lt){$('temp').innerHTML=esc(num(lt.temp,1))+'<small>°C</small>';$('tempSub').textContent='A mano el '+fmtD(lt.fecha);$('tempChip').innerHTML=''}
 else{$('temp').textContent='—';$('tempSub').textContent='Sin lecturas todavía';$('tempChip').innerHTML=''}
 const dias=[...Array(14)].map((_,i)=>ymd(addD(parse(t),i-13)));
 const lit=dias.map(d=>S.riegos.filter(x=>x.fecha===d).reduce((a,x)=>a+Number(x.litros||0),0));const mx=Math.max(1,...lit);
 $('spark').innerHTML=lit.map((v,i)=>`<i class="${i===13?'t':''}" style="height:${v/mx*100}%" title="${fmtD(dias[i])}: ${num(v)} L"></i>`).join('');
 $('agua').innerHTML=esc(num(lit.slice(7).reduce((a,b)=>a+b,0)))+'<small>L</small>';
 const yr=String(now.getFullYear());$('anio').textContent=yr;
 const cosY=S.cosechas.filter(x=>(x.fecha||'').startsWith(yr));const tot={};cosY.forEach(k=>tot[k.cultivo]=(tot[k.cultivo]||0)+Number(k.kg||0));
 const top=Object.entries(tot).sort((a,b)=>b[1]-a[1])[0];
 $('kg').innerHTML=esc(num(cosY.reduce((a,x)=>a+Number(x.kg||0),0),1))+'<small>kg</small>';
 $('kgSub').textContent=top?'Lo que más da: '+cname(top[0])+' ('+num(top[1],1)+' kg)':'Aún sin cosechas este año';

 // clima
 if(WX){const c=WX.current,d=WX.daily;$('wxT').innerHTML=esc(num(c.temperature_2m,1))+'<small>°C</small>';$('wxD').textContent=WMO[c.weather_code]||'—';$('wxS').textContent='Máxima '+num(d.temperature_2m_max[0])+'°';
  $('wxH').textContent=num(c.relative_humidity_2m)+'%';$('wxW').textContent=num(c.wind_speed_10m)+' km/h';$('wxE').textContent=num(d.et0_fao_evapotranspiration[0],1)+' mm';
  $('wxWeek').innerHTML=d.time.map((f,i)=>`<div>${i===0?'Hoy':DIAS[parse(f).getDay()]}<b>${num(d.temperature_2m_max[i])}°</b>${num(d.precipitation_probability_max[i])}%</div>`).join('');
  const p=d.precipitation_sum[0]+d.precipitation_sum[1];
  $('wxTip').textContent=p>=5?'Se esperan '+num(p,1)+' mm entre hoy y mañana: puedes saltarte el próximo riego.':d.et0_fao_evapotranspiration[0]>=5?'Mucha evaporación hoy: revisa que el riego alcance, sobre todo lechugas y fresas.':'Sin lluvia importante: el programa de riego normal está bien.';
  $('wxChip').innerHTML='<span class="pulse on"></span>En vivo · '+pad(WX.at.getHours())+':'+pad(WX.at.getMinutes())}
 else{$('wxChip').innerHTML='<span class="pulse '+(wxErr?'bad':'wait')+'"></span>'+(wxErr?'Sin conexión':'Cargando');if(wxErr)$('wxTip').textContent=wxErr}

 // riego
 $('haChip2').innerHTML=HA.ok?'<span class="pulse on"></span>Válvulas en vivo':'<span class="pulse"></span>Llave programada';
 const f=haNum(SN.f);
 const hoyR=[];ZS.forEach(z=>{if(!(z.dias||[]).includes(now.getDay()))return;const[hh,mm]=(z.hora||'07:00').split(':').map(Number);const at=new Date();at.setHours(hh,mm,0,0);const hecho=S.riegos.some(r=>r.zona==z.n&&r.fecha===t);hoyR.push({z,at,hecho,paso:at<now})});
 hoyR.sort((a,b)=>a.at-b.at);
 $('hoyR').innerHTML=hoyR.length?`<div class="sec" style="margin-top:0">Riegos de hoy · ${hoyR.filter(x=>x.hecho).length} de ${hoyR.length} anotados</div><div class="tl">${hoyR.map(x=>`<div class="${x.hecho?'ok':x.paso?'late':''}"><i></i><b>${esc(x.z.hora)}</b><span>${esc(x.z.nombre.split('·').pop().trim())}</span><span>${x.hecho?'Hecho':x.paso?'Sin anotar':'Pendiente'}</span></div>`).join('')}</div>`:'<div class="sec" style="margin-top:0">Hoy no toca regar</div>';
 $('valves').innerHTML=ZS.map(z=>{const on=valveOn(z);const nx=proxRiegos(z,8)[0];
  return `<div class="valve"><div><b><span class="zdot" style="background:${zcol(z.n)}"></span>${esc(z.nombre)}</b><div class="sub" style="margin:2px 0 0">${on?'Regando ahora'+(f!=null?' · '+num(f,1)+' L/min':''):nx?'Próximo: '+relDia(nx)+' '+esc(z.hora)+' · '+num(z.minutos)+' min':'Sin programa'}</div></div>${valveBtn(z)||`<button class="x" data-zone="${z.n}">Programa</button>`}</div>`}).join('')||'<p class="empty">Agrega una zona desde el huerto.</p>';
 const pil=S.tareas.find(x=>/pila/i.test(x.texto||'')&&!x.hecha);
 $('battSub').textContent=pil?(pil.vence?'Revisar pilas el '+fmtD(pil.vence):'Revisar pilas pronto'):'Agrega una tarea para revisar las pilas';
 $('battFill').setAttribute('fill',pil&&pil.vence&&pil.vence<=t?'#f2b84b':'#5fd07e');

 // plan
 const items=[];const fin=ymd(addD(parse(t),6));
 ZS.forEach(z=>proxRiegos(z,7).forEach(d=>items.push({d:ymd(d),k:'Riego',c:'c-water',txt:z.nombre,s:z.hora+' · '+num(z.minutos)+' min · unos '+num(z.minutos*z.flujo)+' L'})));
 S.tareas.filter(x=>!x.hecha&&(!x.vence||x.vence<=fin)).forEach(x=>items.push({d:!x.vence||x.vence<t?t:x.vence,k:x.vence&&x.vence<t?'Atrasada':'Tarea',c:x.vence&&x.vence<t?'c-bad':'c-warn',txt:x.texto,s:x.vence&&x.vence<t?'Era para el '+fmtD(x.vence):'',tar:x.id}));
 S.cultivos.forEach(c=>{const d=cosechaEst(c);if(d){const fd=ymd(d);if(fd<=fin)items.push({d:fd<t?t:fd,k:'Cosecha',c:'c-lime',txt:c.nombre,s:fd<t?'Ya está lista':'',crop:c.id})}});
 if(window.METAS)window.METAS.proximas(6).forEach(x=>items.push({d:x.fecha<t?t:x.fecha,k:'Siembra',c:'c-ok',txt:'Sembrar '+x.n+' '+x.nombre.toLowerCase(),s:'Para tu meta del mes'}));
 if(WX){const d=WX.daily;d.time.forEach((fd,i)=>{if(d.precipitation_sum[i]>=5)items.push({d:fd,k:'Lluvia',c:'c-water',txt:'Lluvia de '+num(d.precipitation_sum[i],1)+' mm',s:'Considera saltar el riego'})})}
 items.sort((a,b)=>a.d.localeCompare(b.d)||(a.tar?-1:1));
 $('plan').innerHTML=items.slice(0,9).map(x=>{const d=parse(x.d);return `<li><div class="day"><small>${DIAS[d.getDay()]}</small><b>${d.getDate()}</b></div>${x.tar?`<input type="checkbox" data-tar="${esc(x.tar)}" aria-label="Marcar hecha" style="width:22px;min-height:22px;flex:none">`:''}<div class="grow">${x.crop?`<button class="link" style="padding:0;color:var(--ink);font-size:15px" data-crop="${esc(x.crop)}">${esc(x.txt)}</button>`:`<div>${esc(x.txt)}</div>`}${x.s?`<div class="lines">${esc(x.s)}</div>`:''}</div><span class="chip ${x.c}">${x.k}</span></li>`}).join('')||'<li class="empty">Nada programado esta semana.</li>';
 const hechas=S.tareas.filter(x=>x.hecha);
 if(hechas.length)$('plan').innerHTML+=`<li><span class="lines grow">${hechas.length} tareas hechas</span><button class="link" id="limpiaHechas">Quitar hechas</button></li>`;

 // conexiones
 const espOk=HA.ok&&ZS.some(z=>HA.st[z.haH]||HA.st[z.haV]);
 const ic={sun:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/></svg>',home:'<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7v9H3z"/><path d="M10 20v-5h4v5"/></svg>',chip:'<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/></svg>',cloud:'<svg viewBox="0 0 24 24"><path d="M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.5 3.5 0 0 0 7 18z"/></svg>'};
 const row=(i,n,s,st)=>`<div class="conn"><div class="ico">${i}</div><div class="grow"><b style="font-size:14px">${n}</b><div class="lines">${s}</div></div><span class="pulse ${st}"></span></div>`;
 $('conns').innerHTML=row(ic.cloud,'Nube de Claude',local?'Solo en este navegador':db?'Sincroniza tus dispositivos':'Conectando…',db&&!local?'on':'wait')
  +row(ic.sun,'Clima',WX?'Mazatlán, cada 10 min':wxErr?'Solo fuera de Claude':'Conectando…',WX?'on':wxErr?'bad':'wait')
  +row(ic.home,'Home Assistant',esc(HA.msg),HA.ok?'on':HA.ws?'wait':'')
  +row(ic.chip,'ESP32 y sensores',espOk?'Enviando lecturas':'Pendiente de instalar',espOk?'on':'');
 if(!$('fSens').contains(document.activeElement))$('fSens').innerHTML=Object.keys(SENS_L).map(k=>`<label>${SENS_L[k]}<input name="${k}" value="${esc(SN[k])}" autocomplete="off"></label>`).join('')+'<button class="go">Guardar sensores</button>';

 // registro
 renderReg();
 const feed=[...S.riegos.map(x=>({...x,col:'riegos',k:'Riego',c:'c-water',txt:zona(x.zona).nombre+' · '+num(x.minutos)+' min · '+num(x.litros)+' L'})),
  ...S.cosechas.map(x=>({...x,col:'cosechas',k:'Cosecha',c:'c-lime',txt:cname(x.cultivo)+' · '+(x.unidad&&x.unidad!=='kg'?num(x.cant)+' '+(x.unidad==='pieza'?'piezas':'manojos'):num(x.kg,2)+' kg')})),
  ...S.bitacora.map(x=>({...x,col:'bitacora',k:TN[x.tipo]||'Nota',c:x.tipo==='plaga'?'c-bad':'',txt:x.texto+(x.humedad!==''&&x.humedad!=null?' · humedad '+x.humedad+'%':'')+(x.temp!==''&&x.temp!=null?' · '+x.temp+' °C':'')}))]
  .sort((a,b)=>b.fecha.localeCompare(a.fecha)||(b.ts||0)-(a.ts||0));
 $('feed').innerHTML=feed.slice(0,verTodo?60:6).map(x=>`<li><div class="day"><small>${MES[parse(x.fecha).getMonth()]}</small><b>${parse(x.fecha).getDate()}</b></div><div class="grow">${esc(x.txt)}${x.nota?`<div class="lines">${esc(x.nota)}</div>`:''}</div>${x.ejemplo?'<span class="chip c-bad">ejemplo</span>':''}<span class="chip ${x.c}">${esc(x.k)}</span><button class="x" data-del="${x.col}/${esc(x.id)}" aria-label="Borrar">✕</button></li>`).join('')||'<li class="empty">Aún no hay registros.</li>';
 $('verTodo').textContent=verTodo?'Ver menos':'Ver todo ('+feed.length+')';

 const ej=S.riegos.concat(S.cosechas,S.bitacora,S.tareas).some(x=>x.ejemplo);
 $('estTxt').textContent=local?'Guardando solo en este navegador':db?'Guardado en la nube':'Cargando datos…';
 if(ej&&!$('limpiar')){const b=document.createElement('button');b.id='limpiar';b.className='glass pill';b.textContent='Borrar datos de ejemplo';b.onclick=()=>{['riegos','cosechas','bitacora','tareas'].forEach(c=>S[c].filter(x=>x.ejemplo).forEach(x=>del(c,x.id)));b.remove()};$('estado').append(b)}
 window.V3D&&window.V3D.refresh();
}

function renderReg(){const f=$('fReg');if(f.contains(document.activeElement)&&f.dataset.t===regTipo)return;f.dataset.t=regTipo;const t=today();
 const zo=zonas().map(z=>`<option value="${z.n}">${esc(z.nombre)}</option>`).join('');
 const co=[...S.cultivos].sort((a,b)=>a.nombre.localeCompare(b.nombre)).map(c=>`<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join('');
 f.innerHTML=regTipo==='riego'?`<label>Zona<select name="zona">${zo}</select></label><label>Fecha<input type="date" name="fecha" value="${t}" required></label><label>Minutos<input type="number" name="minutos" min="1" value="20" required></label><label class="g">Nota<input name="nota" placeholder="Opcional"></label><button class="go">Guardar riego</button>`
 :regTipo==='cosecha'?`<label>Cultivo<select name="cultivo">${co}</select></label><label>Fecha<input type="date" name="fecha" value="${t}" required></label><label>Cantidad<input type="number" name="cant" min="0" step="any" required></label><label>Unidad<select name="unidad"><option value="kg">kg</option><option value="pieza">piezas</option><option value="manojo">manojos</option></select></label><label class="g">Nota<input name="nota" placeholder="Calidad, plagas…"></label><button class="go">Guardar cosecha</button>`
 :`<label>Tipo<select name="tipo"><option value="nota">Nota</option><option value="lectura">Lectura</option><option value="abono">Abono</option><option value="plaga">Plaga</option><option value="poda">Poda</option></select></label><label>Fecha<input type="date" name="fecha" value="${t}" required></label><label>Humedad %<input type="number" name="humedad" min="0" max="100"></label><label>Temp °C<input type="number" name="temp" step="0.1"></label><label class="g" style="flex-basis:100%">Qué pasó<input name="texto" required placeholder="Ej. pulgón en las lechugas, apliqué jabón potásico"></label><button class="go">Guardar nota</button>`}

// ===== Hoja de detalles (zonas y cultivos) =====
let lastFocus=null;
function openSheet(html){lastFocus=document.activeElement;$('sheetIn').innerHTML=html;$('sheet').classList.add('on');const i=$('sheetIn').querySelector('input,select,button');i&&i.focus()}
function closeSheet(){$('sheet').classList.remove('on');lastFocus&&lastFocus.focus&&lastFocus.focus()}
$('sheet').addEventListener('click',e=>{if(e.target.id==='sheet'||e.target.closest('[data-close]'))closeSheet()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('sheet').classList.contains('on'))closeSheet()});
function zoneSheet(n,nueva){const z=nueva?{n,nombre:'Zona '+n,dias:[],hora:'07:00',minutos:20,flujo:4,haH:'',haV:''}:zona(n);const{ur,hace}=zoneState(z);
 const rs=S.riegos.filter(x=>x.zona==n).sort((a,b)=>b.fecha.localeCompare(a.fecha)).slice(0,5);const hv=haNum(z.haH);
 openSheet(`<form id="fZona"><h2>${esc(z.nombre)}</h2><p class="sub" style="margin:0 0 14px">${hv!=null?'Humedad en vivo '+num(hv)+'% · ':''}${ur?'Último riego '+(hace===0?'hoy':'hace '+hace+' días'):'Sin riegos anotados'} · ${S.cultivos.filter(c=>c.zona==n).length} cultivos</p>
  <div style="display:grid;gap:10px">
  <label>Nombre<input name="nombre" value="${esc(z.nombre)}" required></label>
  <div><div class="sub" style="margin:0 0 6px">Días de riego</div><div class="days7">${DIAS.map((d,i)=>`<label><input type="checkbox" name="d${i}" ${z.dias&&z.dias.includes(i)?'checked':''}>${d}</label>`).join('')}</div></div>
  <div style="display:flex;flex-wrap:wrap;gap:10px"><label>Hora<input type="time" name="hora" value="${esc(z.hora||'07:00')}"></label><label>Minutos<input type="number" name="minutos" min="0" value="${esc(z.minutos)}"></label><label>Litros por minuto<input type="number" name="flujo" min="0" step="0.1" value="${esc(z.flujo)}"></label><label>Regar abajo de (% humedad)<input type="number" name="umbral" min="5" max="90" value="${esc(z.umbral||UMBRAL)}"></label></div>
  <p class="sub" style="margin:0">Cada riego usa unos ${num(z.minutos*z.flujo)} L. Litros por minuto = goteros × litros por hora de cada uno ÷ 60.</p>
  <details ${z.haH||z.haV?'':'open'}><summary>Sensores de esta zona en Home Assistant</summary><div style="display:grid;gap:8px;margin-top:8px"><label>Humedad del suelo<input name="haH" value="${esc(z.haH||'')}" placeholder="sensor.…" autocomplete="off"></label><label>Válvula<input name="haV" value="${esc(z.haV||'')}" placeholder="switch.…" autocomplete="off"></label></div></details>
  ${rs.length?`<div><div class="sub" style="margin:0 0 4px">Últimos riegos</div>${rs.map(r=>`<div class="lines">${fmtD(r.fecha)} · ${num(r.minutos)} min · ${num(r.litros)} L</div>`).join('')}</div>`:''}
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px"><button class="go">Guardar</button>${valveBtn(z)}<button type="button" data-close>Cancelar</button>${nueva?'':`<button type="button" class="x" id="delZona" style="margin-left:auto">Quitar zona</button>`}</div></div></form>`);
 $('fZona').addEventListener('submit',e=>{e.preventDefault();const f=e.target;put('zonas','z'+n,{nombre:f.nombre.value.trim(),hora:f.hora.value,minutos:Number(f.minutos.value),flujo:Number(f.flujo.value),dias:DIAS.map((_,i)=>i).filter(i=>f['d'+i].checked),umbral:Number(f.umbral.value)||UMBRAL,haH:f.haH.value.trim(),haV:f.haV.value.trim()});closeSheet()});
 const dz=$('delZona');dz&&dz.addEventListener('click',()=>{if(S.cultivos.some(c=>c.zona==n)){dz.textContent='Primero mueve sus cultivos';return}del('zonas','z'+n);closeSheet()})}
function cropSheet(id,zn){const nuevo=!id;const c=nuevo?{nombre:'',zona:zn||(zonas()[0]||{}).n||1,tipo:'anual',dias:90,siembra:''}:S.cultivos.find(x=>x.id===id);if(!c)return;
 const ks=S.cosechas.filter(k=>k.cultivo===id);const kg=ks.reduce((a,k)=>a+Number(k.kg||0),0);const st=cropState(c,false);
 openSheet(`<form id="fCrop"><h2>${nuevo?'Nuevo cultivo':esc(c.nombre)}</h2>${nuevo?'':`<p class="sub" style="margin:0 0 14px">${esc(st.info)}${st.pct!=null?' · '+num(st.pct)+'% del ciclo':''} · ${ks.length?num(kg,1)+' kg cosechados en '+ks.length+' veces':'sin cosechas'}</p>`}
  <div style="display:grid;gap:10px">
  <label>Nombre<input name="nombre" value="${esc(c.nombre)}" required></label>
  <div style="display:flex;flex-wrap:wrap;gap:10px"><label>Zona<select name="zona">${zonas().map(z=>`<option value="${z.n}" ${c.zona==z.n?'selected':''}>${esc(z.nombre)}</option>`).join('')}</select></label>
  <label>Tipo<select name="tipo"><option value="anual" ${c.tipo!=='perenne'?'selected':''}>De temporada</option><option value="perenne" ${c.tipo==='perenne'?'selected':''}>Árbol o perenne</option></select></label></div>
  <div style="display:flex;flex-wrap:wrap;gap:10px"><label>Siembra o trasplante<input type="date" name="siembra" value="${esc(c.siembra||'')}"></label><label>Días a cosecha<input type="number" name="dias" min="1" value="${esc(c.dias||'')}"></label></div>
  <label>Temporada de cosecha (árboles)<input name="temporada" value="${esc(c.temporada||'')}" placeholder="Ej. May a ago"></label>
  ${nuevo?'':`<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:end;padding-top:10px;border-top:1px solid var(--edge)"><label>Cosechar hoy (kg)<input type="number" id="kgHoy" min="0" step="0.05"></label><button type="button" id="cosHoy">Anotar cosecha</button></div>`}
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px"><button class="go">Guardar</button><button type="button" data-close>Cancelar</button>${nuevo?'':`<button type="button" class="x" id="delCrop" style="margin-left:auto">Quitar cultivo</button>`}</div></div></form>`);
 $('fCrop').addEventListener('submit',e=>{e.preventDefault();const f=e.target;put('cultivos',id||uid(),{...c,nombre:f.nombre.value.trim(),zona:Number(f.zona.value),tipo:f.tipo.value,siembra:f.siembra.value,dias:Number(f.dias.value)||null,temporada:f.temporada.value.trim()});closeSheet()});
 const ch=$('cosHoy');ch&&ch.addEventListener('click',()=>{const v=Number($('kgHoy').value);if(!v)return;put('cosechas',uid(),{cultivo:id,fecha:today(),kg:v,nota:'',ts:Date.now()});closeSheet()});
 const dc=$('delCrop');dc&&dc.addEventListener('click',()=>{del('cultivos',id);closeSheet()})}

// ===== Eventos =====
function act(el){
 if(el.dataset.del){const[c,id]=el.dataset.del.split('/');del(c,id)}
 else if(el.dataset.crop)cropSheet(el.dataset.crop);
 else if(el.dataset.zone)zoneSheet(Number(el.dataset.zone));
 else if(el.dataset.newzone)zoneSheet(Math.max(0,...zonas().map(z=>z.n))+1,true);
 else if(el.dataset.newcrop)cropSheet(null,Number(el.dataset.newcrop));
 else if(el.dataset.valve){const z=zona(el.dataset.valve);haSend({type:'call_service',domain:'switch',service:el.dataset.on==='1'?'turn_off':'turn_on',target:{entity_id:z.haV}});el.disabled=true;el.textContent='Enviando…'}
 else if(el.id==='limpiaHechas')S.tareas.filter(x=>x.hecha).forEach(x=>del('tareas',x.id));
}
document.addEventListener('click',e=>{if($('sheet').contains(e.target)&&!e.target.closest('[data-valve]'))return;const el=e.target.closest('[data-crop],[data-zone],[data-del],[data-newcrop],[data-newzone],[data-valve],#limpiaHechas');if(el)act(el)});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.tar){const x=S.tareas.find(y=>y.id===t.dataset.tar);if(x)put('tareas',x.id,{...x,hecha:t.checked})}});
$('fReg').addEventListener('change',e=>{if(e.target.name==='cultivo'){const m=S.metas.find(x=>x.cultivo===e.target.value);e.target.form.unidad.value=m&&m.u||'kg'}});
$('seg').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;regTipo=b.dataset.f;[...$('seg').children].forEach(x=>x.setAttribute('aria-pressed',x===b));renderReg()});
$('verTodo').addEventListener('click',()=>{verTodo=!verTodo;render()});
$('fReg').addEventListener('submit',e=>{e.preventDefault();const f=e.target,ts=Date.now();
 if(regTipo==='riego'){const z=Number(f.zona.value),m=Number(f.minutos.value);put('riegos',uid(),{zona:z,fecha:f.fecha.value,minutos:m,litros:Math.round(m*(zona(z).flujo||0)*10)/10,nota:f.nota.value.trim(),ts})}
 else if(regTipo==='cosecha'){const u=f.unidad.value,v=Number(f.cant.value);put('cosechas',uid(),u==='kg'?{cultivo:f.cultivo.value,fecha:f.fecha.value,kg:v,nota:f.nota.value.trim(),ts}:{cultivo:f.cultivo.value,fecha:f.fecha.value,cant:v,unidad:u,kg:0,nota:f.nota.value.trim(),ts})}
 else put('bitacora',uid(),{tipo:f.tipo.value,fecha:f.fecha.value,texto:f.texto.value.trim(),humedad:f.humedad.value,temp:f.temp.value,ts});
 document.activeElement.blur();f.dataset.t='';renderReg()});
$('fTar').addEventListener('submit',e=>{e.preventDefault();put('tareas',uid(),{texto:$('tTxt').value.trim(),vence:$('tVence').value,hecha:false,ts:Date.now()});$('tTxt').value='';$('tVence').value=''});
$('autoR').addEventListener('click',()=>{const t=today();let n=0;
 zonas().forEach(zo=>{if(!zo.dias||!zo.dias.length)return;const[h,m]=(zo.hora||'07:00').split(':').map(Number);
  for(let i=13;i>=0;i--){const d=addD(parse(t),-i);const f=ymd(d);if(!zo.dias.includes(d.getDay()))continue;const at=new Date(d);at.setHours(h,m);if(at>new Date())continue;
   if(S.riegos.some(r=>r.zona==zo.n&&r.fecha===f))continue;
   put('riegos',uid(),{zona:zo.n,fecha:f,minutos:zo.minutos,litros:Math.round(zo.minutos*(zo.flujo||0)*10)/10,nota:'Llave programada',ts:Date.now()});n++}});
 $('autoR').textContent=n?'Anotados '+n+' riegos':'Ya estaba al día'});
$('fHA').addEventListener('submit',e=>{e.preventDefault();try{localStorage.setItem('ha-url',$('haUrl').value.trim());localStorage.setItem('ha-tok',$('haTok').value.trim())}catch(x){}$('haTok').value='';haConnect()});
$('haOff').addEventListener('click',()=>{try{localStorage.removeItem('ha-tok')}catch(x){}HA.msg='Sin configurar';HA.ok=false;const w=HA.ws;HA.ws=null;try{w&&w.close()}catch(x){}render()});
$('fSens').addEventListener('submit',e=>{e.preventDefault();const f=e.target,o={};Object.keys(SENS_L).forEach(k=>o[k]=f[k].value.trim());document.activeElement.blur();put('ajustes','sensores',o)});

// ===== Chat =====
const conv=[];let sample=null,busy=false;
function addMsg(role,text){const d=document.createElement('div');d.className='msg '+(role==='user'?'u':'a');d.textContent=text;$('msgs').append(d);$('msgs').scrollTop=1e6;return d}
addMsg('assistant','Hola. Conozco tus zonas, cultivos, riegos, el clima y tus tareas. Pregúntame lo que quieras.');
function contexto(){const t=today(),SN=sens();
 const z=zonas().map(o=>`${o.nombre}: ${(o.dias||[]).map(d=>DIAS[d]).join(', ')||'sin días'} a las ${o.hora}, ${o.minutos} min, ${o.flujo} L/min${haNum(o.haH)!=null?', humedad en vivo '+haNum(o.haH)+'%':''}${HA.st[o.haV]?', válvula '+HA.st[o.haV].state:''}. Cultivos: ${S.cultivos.filter(c=>c.zona==o.n).map(c=>c.nombre+(c.siembra?` (sembrado ${c.siembra}, ${c.dias} días)`:c.tipo==='perenne'?` (perenne, temporada ${c.temporada||'?'})`:' (sin fecha)')).join('; ')}`).join('\n');
 const r=[...S.riegos].sort((a,b)=>b.fecha.localeCompare(a.fecha)).slice(0,12).map(x=>`${x.fecha} zona ${x.zona} ${x.minutos} min ${x.litros} L`).join('\n');
 const b=[...S.bitacora].sort((a,b)=>b.fecha.localeCompare(a.fecha)).slice(0,10).map(x=>`${x.fecha} ${x.tipo}: ${x.texto}${x.humedad?' humedad '+x.humedad+'%':''}${x.temp?' '+x.temp+'°C':''}`).join('\n');
 const k=S.tareas.filter(x=>!x.hecha).map(x=>`${x.texto}${x.vence?' para '+x.vence:''}`).join('\n');
 const c=[...S.cosechas].sort((a,b)=>b.fecha.localeCompare(a.fecha)).slice(0,10).map(x=>`${x.fecha} ${cname(x.cultivo)} ${x.unidad&&x.unidad!=='kg'?x.cant+' '+x.unidad+'s':x.kg+' kg'}`).join('\n');
 const mt=window.METAS?window.METAS.contexto():'';
 const w=WX?`Ahora ${WX.current.temperature_2m}°C, humedad ${WX.current.relative_humidity_2m}%. Próximos días: `+WX.daily.time.map((f,i)=>`${f} máx ${WX.daily.temperature_2m_max[i]}°, lluvia ${WX.daily.precipitation_sum[i]} mm (${WX.daily.precipitation_probability_max[i]}%), evaporación ${WX.daily.et0_fao_evapotranspiration[i]} mm`).join('; '):'sin datos de clima en vivo';
 const air=haNum(SN.t)!=null?`Sensor del huerto: ${haNum(SN.t)}°C, humedad aire ${haNum(SN.ha)}%.`:'';
 return `Eres el asistente de un huerto casero en Mazatlán, Sinaloa. Responde en español, breve y práctico (máximo 6 frases o una lista corta), sin markdown pesado. Usa solo estos datos; si falta algo, dilo y sugiere cómo medirlo. El riego es por goteo con una llave programable de pilas; los sensores ESP32 pueden no estar instalados aún.\nHoy es ${DIASL[new Date().getDay()]} ${t}.\nCLIMA: ${w}\n${air}\nZONAS:\n${z}\nRIEGOS RECIENTES:\n${r||'ninguno'}\nBITÁCORA:\n${b||'vacía'}\nMETAS DE PRODUCCIÓN DEL MES:\n${mt||'sin metas'}\nTAREAS PENDIENTES:\n${k||'ninguna'}\nCOSECHAS:\n${c||'ninguna'}`}
async function preguntar(q){q=q.trim();if(!q||busy)return;
 if(!sample){addMsg('assistant','El chat solo funciona en la versión de la app dentro de Claude.');return}
 busy=true;$('qBtn').disabled=true;addMsg('user',q);conv.push({role:'user',content:q});
 const out=addMsg('assistant','Pensando…');
 const msgs=conv.slice(-10).map((m,i,a)=>i===a.length-1?{role:'user',content:contexto()+'\n\nPREGUNTA: '+m.content}:m);
 try{const r=await sample(msgs,{cache:false,onText:({text})=>{out.textContent=text;$('msgs').scrollTop=1e6}});out.textContent=r.text;conv.push({role:'assistant',content:r.text})}
 catch(e){conv.pop();out.textContent=e&&e.code==='rate_limited'?'Demasiadas preguntas seguidas, espera un momento.':e&&e.code==='not_granted'?'No diste permiso para usar el chat. Puedes intentarlo de nuevo.':'No pude responder: '+(e&&e.message||'error')}
 busy=false;$('qBtn').disabled=false}
$('fAsk').addEventListener('submit',e=>{e.preventDefault();const q=$('q').value;$('q').value='';preguntar(q)});
$('quick').addEventListener('click',e=>{const b=e.target.closest('button');if(b)preguntar(b.textContent)});

// ===== Puente para la pestaña 3D y navegación por pestañas =====
window.HUERTO={render:()=>render(),humZona,cosechaEst,SAL,today,parse,zcol,zoneState,valveOn,zonas,sens,lastLectura,WMO,S,put,del,uid,esc,num,fmtD,openSheet,closeSheet,enTemporada,foto,zona,bedInfo,cname,haNum,HA,selectBed,WX:()=>WX,sample:()=>sample,assets:()=>assets,haUrl:()=>{try{return localStorage.getItem('ha-url')||''}catch(e){return ''}}};
function tab(){const v=location.hash==='#vista'?'vista':'tablero';$('t-tablero').classList.toggle('on',v==='tablero');$('t-vista').classList.toggle('on',v==='vista');document.querySelectorAll('.tabs a').forEach(a=>a.toggleAttribute('aria-current',a.getAttribute('href')==='#'+v));if(v==='vista'&&window.V3D)window.V3D.abrir()}
window.addEventListener('hashchange',tab);setTimeout(tab,0);

// ===== Arranque =====
render();
clima();setInterval(clima,600000);haConnect();setInterval(render,60000);
// ===== Lista definitiva de plantas (19) =====
// [id, nombre, zona, días a cosecha]  ·  frutales: [id, nombre, temporada]
const CATALOGO_V=19;
const ANUALES=[['tomate','Tomate',80],['chile','Chile',85],['calabacita','Calabacita',50],['pepino','Pepino',55],['fresa','Fresas',90],['zanahoria','Zanahoria',75],['rabano','Rábano',28],['papa','Papa',100],['cebolla','Cebolla',120],['cebolla_cambray','Cebolla cambray',70],['cebolla_morada','Cebolla morada',120],['lechuga','Lechuga orejona',55],['lechuga_romana','Lechuga romana',65],['espinaca','Espinaca',45],['cilantro','Cilantro',45]];
const FRUTALES=[['limon','Limón','Todo el año, más en verano'],['mango','Mango','May a ago'],['naranja','Naranja','Nov a mar'],['aguacate','Aguacate','Jul a oct']];
// 4 zonas de riego según el agua que toma cada planta
const ZONAS4=[{id:'z1',nombre:'Zona 1 · Hojas',flujo:4,dias:[0,1,2,3,4,5,6],hora:'07:00',minutos:10,umbral:50},
 {id:'z2',nombre:'Zona 2 · Raíces y bulbos',flujo:4,dias:[0,1,2,3,4,5,6],hora:'07:20',minutos:15,umbral:40},
 {id:'z3',nombre:'Zona 3 · Frutos',flujo:4,dias:[1,3,5],hora:'07:45',minutos:25,umbral:40},
 {id:'z4',nombre:'Zona 4 · Frutales',flujo:6,dias:[1,4],hora:'06:00',minutos:60,umbral:30}];
const ZONA_DE={lechuga:1,lechuga_romana:1,espinaca:1,cilantro:1,fresa:1,rabano:2,zanahoria:2,papa:2,cebolla:2,cebolla_cambray:2,cebolla_morada:2,tomate:3,chile:3,calabacita:3,pepino:3,limon:4,mango:4,naranja:4,aguacate:4};
const catalogo=()=>ANUALES.map(([id,nombre,dias])=>({id,nombre,zona:ZONA_DE[id],dias,siembra:'',tipo:'anual'})).concat(FRUTALES.map(([id,nombre,temporada])=>({id,nombre,zona:4,tipo:'perenne',temporada})));
// Pasa de 2 zonas (hortalizas/frutales) a 4 una sola vez: crea las zonas, acomoda los cultivos y mueve el historial de frutales a la zona 4.
function migrarZonas(){const aj=S.ajustes.find(x=>x.id==='zonas');if(aj&&Number(aj.v)>=4)return;
 const viejo2=S.zonas.some(z=>z.id==='z2'&&/frutal/i.test(z.nombre||''));
 ZONAS4.forEach(z=>put('zonas',z.id,z));
 S.cultivos.forEach(c=>{const n=ZONA_DE[c.id];if(n&&c.zona!=n)put('cultivos',c.id,{...c,zona:n})});
 if(viejo2)S.riegos.filter(r=>r.zona==2).forEach(r=>put('riegos',r.id,{...r,zona:4}));
 put('ajustes','zonas',{v:4})}
// Pasa a la foto de 19 camas una sola vez: quita las camas viejas, pone las nuevas y conserva notas/salud por planta.
function migrarCamas(){const aj=S.ajustes.find(x=>x.id==='camas');if(aj&&Number(aj.v)>=CAMAS_V)return;
 const viejas=S.camas.slice(),ids=new Set(CAMAS19.map(c=>c.id));
 viejas.filter(b=>!ids.has(b.id)).forEach(b=>del('camas',b.id));
 CAMAS19.forEach(c=>{const v=viejas.find(b=>b.cultivo&&b.cultivo===c.cultivo)||{};const ex={};['salud','nota','frutos'].forEach(k=>{if(v[k]!=null)ex[k]=v[k]});put('camas',c.id,{...c,...ex})});
 S.camaras.forEach(k=>{const v=viejas.find(b=>b.id===k.cama);const n=v&&CAMAS19.find(c=>c.cultivo===v.cultivo);if(n&&n.id!==k.cama)put('camaras',k.id,{...k,cama:n.id})});
 if(S.ajustes.some(x=>x.id==='foto'))del('ajustes','foto');try{localStorage.removeItem('huerto-foto')}catch(e){}
 put('ajustes','camas',{v:CAMAS_V})}
let sincronizado=false;
// Deja exactamente las 19 plantas: agrega las que faltan, pone los nombres de la lista y quita las que no están (una sola vez).
function sincronizarCatalogo(){if(sincronizado)return;sincronizado=true;migrarZonas();migrarCamas();const aj=S.ajustes.find(x=>x.id==='catalogo');if(aj&&Number(aj.v)>=CATALOGO_V)return;
 const C=catalogo(),ids=new Set(C.map(c=>c.id));
 C.forEach(c=>{const ya=S.cultivos.find(x=>x.id===c.id);if(!ya)put('cultivos',c.id,c);else if(ya.nombre!==c.nombre)put('cultivos',c.id,{...ya,nombre:c.nombre})});
 S.cultivos.filter(x=>!ids.has(x.id)).forEach(x=>{S.camas.filter(b=>b.cultivo===x.id).forEach(b=>put('camas',b.id,{...b,cultivo:''}));S.metas.filter(m=>m.cultivo===x.id).forEach(m=>del('metas',m.id));del('cultivos',x.id)});
 put('ajustes','catalogo',{v:CATALOGO_V})}
function useLocal(){local=true;try{const d=JSON.parse(localStorage.getItem(LK)||'null');if(d)COLS.forEach(c=>S[c]=d[c]||[])}catch(e){}
 if(!S.zonas.length){S.zonas=ZONAS4.map(z=>({...z}));
  S.cultivos=catalogo();S.ajustes.push({id:'catalogo',v:CATALOGO_V},{id:'zonas',v:4});saveLocal()}
 if(!S.camas.length){S.camas=CAMAS19.map(c=>({...c}));S.ajustes.push({id:'camas',v:CAMAS_V});saveLocal()}
 if(!S.camaras.length){S.camaras=[{id:'k1',nombre:'Cámara tomates',cama:'cN',fuente:'sim',entidad:''},{id:'k2',nombre:'Cámara lechugas',cama:'cP',fuente:'fotos',entidad:''}];saveLocal()}
 try{const lf=JSON.parse(localStorage.getItem('huerto-foto')||'null');if(lf&&!S.ajustes.some(x=>x.id==='foto'))S.ajustes.push({id:'foto',...lf})}catch(e){}
 sincronizarCatalogo();render()}
const timer=setTimeout(()=>{if(!db)useLocal()},12000);
(async()=>{try{assets=window.claude?await window.claude.use('assets'):null}catch(e){assets=null}})();
(async()=>{try{sample=window.claude?await window.claude.use('sample'):null}catch(e){sample=null}})();
(async()=>{
 try{db=window.claude?await window.claude.use('db'):null}catch(e){db=null}
 clearTimeout(timer);
 if(!db){useLocal();return}
 const pend=new Set(COLS);
 const t2=setTimeout(()=>{if(pend.size)$('estTxt').textContent='Conexión lenta, reintentando…'},10000);
 COLS.forEach(c=>db.collection(c).onSnapshot(snap=>{S[c]=snap.docs.map(d=>({...d.data(),id:d.id}));pend.delete(c);if(!pend.size){clearTimeout(t2);sincronizarCatalogo()}render()},err=>{$('estTxt').textContent='Error al cargar: '+(err&&err.message||err)}));
})();
}
