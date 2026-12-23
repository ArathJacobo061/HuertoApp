// Tablero: tarjetas, registro, hojas de zona y cultivo, eventos, respaldo y diálogos.
// Se carga como script normal: comparte nombres con los demás archivos de js/app/ (ver index.html).

// ===== Render del tablero =====
let regTipo='riego',verTodo=false,feedN=60;
// la lista de + Anotar enseña lo mismo que la pestaña elegida: los riegos diarios ya no tapan las cosechas
const FCOL={riego:'riegos',cosecha:'cosechas',nota:'bitacora'};
const TN={nota:'Nota',abono:'Abono',plaga:'Plaga',lectura:'Lectura',poda:'Poda'};
const cname=id=>(S.cultivos.find(c=>c.id===id)||{nombre:'—'}).nombre;
function relDia(d){const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());const n=Math.round((x-parse(today()))/864e5);return n===0?'hoy':n===1?'mañana':DIAS[d.getDay()]+' '+d.getDate()}
function render(){
 const t=today(),now=new Date(),SN=sens(),ZS=zonas();
 renderPhoto();
 $('fecha').textContent=DIASL[now.getDay()]+' '+now.getDate()+' de '+MESL[now.getMonth()];
 {const D=window.CLIMA&&window.CLIMA.datos();$('logoSub').innerHTML=esc(LUGAR.nombre)+(D?' · '+num(D.now)+'°':'')+'<span class="dia"> · '+DIASL[now.getDay()].toLowerCase()+' '+now.getDate()+'</span>'}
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
 else if(WX){$('temp').innerHTML=esc(num(WX.current.temperature_2m,1))+'<small>°C</small>';$('tempSub').textContent=LUGAR.nombre+' ahora';$('tempChip').innerHTML=liveChip}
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
 $('battSub').innerHTML=esc(pil?(pil.vence?(pil.vence<t?'Tocaba revisar las pilas el ':'Revisar pilas el ')+fmtD(pil.vence):'Revisar pilas pronto'):'Sin fecha para revisar las pilas')+' · <button type="button" class="link" data-pilas>Las cambié hoy</button>';
 $('battFill').setAttribute('fill',pil&&pil.vence&&pil.vence<=t?'#f2b84b':'#5fd07e');

 // plan (oculto por ahora: solo se calcula si su tarjeta se ve)
 if(!$('plan').closest('.card').hidden){const items=[];const fin=ymd(addD(parse(t),6));
 ZS.forEach(z=>proxRiegos(z,7).forEach(d=>items.push({d:ymd(d),k:'Riego',c:'c-water',txt:z.nombre,s:z.hora+' · '+num(z.minutos)+' min · unos '+num(z.minutos*z.flujo)+' L'})));
 S.tareas.filter(x=>!x.hecha&&(!x.vence||x.vence<=fin)).forEach(x=>items.push({d:!x.vence||x.vence<t?t:x.vence,k:x.vence&&x.vence<t?'Atrasada':'Tarea',c:x.vence&&x.vence<t?'c-bad':'c-warn',txt:x.texto,s:x.vence&&x.vence<t?'Era para el '+fmtD(x.vence):'',tar:x.id}));
 S.cultivos.forEach(c=>{const d=cosechaEst(c);if(d){const fd=ymd(d);if(fd<=fin)items.push({d:fd<t?t:fd,k:'Cosecha',c:'c-lime',txt:c.nombre,s:fd<t?'Ya está lista':'',crop:c.id})}});
 if(window.METAS)window.METAS.proximas(6).forEach(x=>items.push({d:x.fecha<t?t:x.fecha,k:'Siembra',c:'c-ok',txt:'Sembrar '+x.n+' '+x.nombre.toLowerCase(),s:'Para tu meta del mes'}));
 if(WX){const d=WX.daily;d.time.forEach((fd,i)=>{if(d.precipitation_sum[i]>=5)items.push({d:fd,k:'Lluvia',c:'c-water',txt:'Lluvia de '+num(d.precipitation_sum[i],1)+' mm',s:'Considera saltar el riego'})})}
 items.sort((a,b)=>a.d.localeCompare(b.d)||(a.tar?-1:1));
 $('plan').innerHTML=items.slice(0,9).map(x=>{const d=parse(x.d);return `<li><div class="day"><small>${DIAS[d.getDay()]}</small><b>${d.getDate()}</b></div>${x.tar?`<input type="checkbox" data-tar="${esc(x.tar)}" aria-label="Marcar hecha" style="width:22px;min-height:22px;flex:none">`:''}<div class="grow">${x.crop?`<button class="link" style="padding:0;color:var(--ink);font-size:15px" data-crop="${esc(x.crop)}">${esc(x.txt)}</button>`:`<div>${esc(x.txt)}</div>`}${x.s?`<div class="lines">${esc(x.s)}</div>`:''}</div><span class="chip ${x.c}">${x.k}</span></li>`}).join('')||'<li class="empty">Nada programado esta semana.</li>';
 const hechas=S.tareas.filter(x=>x.hecha);
 if(hechas.length)$('plan').innerHTML+=`<li><span class="lines grow">${hechas.length} tareas hechas</span><button class="link" id="limpiaHechas">Quitar hechas</button></li>`;}

 // conexiones
 const espOk=HA.ok&&ZS.some(z=>HA.st[z.haH]||HA.st[z.haV]);
 const ic={sun:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/></svg>',home:'<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7v9H3z"/><path d="M10 20v-5h4v5"/></svg>',chip:'<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/></svg>',cloud:'<svg viewBox="0 0 24 24"><path d="M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.5 3.5 0 0 0 7 18z"/></svg>'};
 const row=(i,n,s,st)=>`<div class="conn"><div class="ico">${i}</div><div class="grow"><b style="font-size:14px">${n}</b><div class="lines">${s}</div></div><span class="pulse ${st}"></span></div>`;
 $('conns').innerHTML=row(ic.cloud,'Nube de Claude',local?'Solo en este navegador':db?'Sincroniza tus dispositivos':'Conectando…',db&&!local?'on':'wait')
  +row(ic.sun,'Clima',WX?LUGAR.nombre+', cada 10 min':wxErr?'Solo fuera de Claude':'Conectando…',WX?'on':wxErr?'bad':'wait')
  +row(ic.home,'Home Assistant',esc(HA.msg),HA.ok?'on':HA.ws?'wait':'')
  +row(ic.chip,'ESP32 y sensores',espOk?'Enviando lecturas':'Pendiente de instalar',espOk?'on':'');
 if(!$('fSens').contains(document.activeElement))$('fSens').innerHTML=Object.keys(SENS_L).map(k=>`<label>${SENS_L[k]}<input name="${k}" value="${esc(SN[k])}" autocomplete="off"></label>`).join('')+'<button class="go">Guardar sensores</button>';

 $('bkSub').textContent=bkTxt();
 // registro
 renderReg();
 const feed=[...S.riegos.map(x=>({...x,col:'riegos',k:'Riego',c:'c-water',txt:zona(x.zona).nombre+' · '+num(x.minutos)+' min · '+num(x.litros)+' L'})),
  ...S.cosechas.map(x=>({...x,col:'cosechas',k:'Cosecha',c:'c-lime',txt:cname(x.cultivo)+' · '+(x.unidad&&x.unidad!=='kg'?num(x.cant)+' '+(x.unidad==='pieza'?'piezas':'manojos'):num(x.kg,2)+' kg')})),
  ...S.bitacora.map(x=>({...x,col:'bitacora',k:TN[x.tipo]||'Nota',c:x.tipo==='plaga'?'c-bad':'',txt:x.texto+(x.humedad!==''&&x.humedad!=null?' · humedad '+x.humedad+'%':'')+(x.temp!==''&&x.temp!=null?' · '+x.temp+' °C':'')}))]
  .filter(x=>x.col===FCOL[regTipo])
  .sort((a,b)=>b.fecha.localeCompare(a.fecha)||(b.ts||0)-(a.ts||0));
 $('feed').innerHTML=feed.slice(0,verTodo?feedN:6).map(x=>`<li><div class="day"><small>${MES[parse(x.fecha).getMonth()]}</small><b>${parse(x.fecha).getDate()}</b></div><div class="grow">${esc(x.txt)}${x.nota?`<div class="lines">${esc(x.nota)}</div>`:''}</div>${x.ejemplo?'<span class="chip c-bad">ejemplo</span>':''}<span class="chip ${x.c}">${esc(x.k)}</span><button class="x" data-del="${x.col}/${esc(x.id)}" aria-label="Borrar">✕</button></li>`).join('')||'<li class="empty">Aún no hay registros.</li>';
 if(verTodo&&feed.length>feedN)$('feed').innerHTML+=`<li><button type="button" class="link" data-feed-mas>Ver más (faltan ${feed.length-feedN})</button></li>`;
 $('verTodo').textContent=verTodo?'Ver menos':'Ver todo ('+feed.length+')';

 const ej=S.riegos.concat(S.cosechas,S.bitacora,S.tareas).some(x=>x.ejemplo);
 $('estTxt').textContent=local?'Guardando solo en este navegador':db?'Guardado en la nube':'Cargando datos…';$('cfgBtn').title='Conexiones y ajustes · '+$('estTxt').textContent;
 if(ej&&!$('limpiar')){const b=document.createElement('button');b.id='limpiar';b.className='glass pill';b.textContent='Borrar datos de ejemplo';b.onclick=()=>{['riegos','cosechas','bitacora','tareas'].forEach(c=>S[c].filter(x=>x.ejemplo).forEach(x=>del(c,x.id)));b.remove()};$('estado').append(b)}
 window.V3D&&window.V3D.refresh();
}

function renderReg(){const f=$('fReg');if(f.contains(document.activeElement)&&f.dataset.t===regTipo)return;f.dataset.t=regTipo;const t=today();
 const zo=zonas().map(z=>`<option value="${z.n}">${esc(z.nombre)}</option>`).join('');
 const co=[...S.cultivos].sort((a,b)=>a.nombre.localeCompare(b.nombre)).map(c=>`<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join('');
 f.innerHTML=regTipo==='riego'?`<label>Zona<select name="zona">${zo}</select></label><label>Fecha<input type="date" name="fecha" value="${t}" required></label><label>Minutos<input type="number" name="minutos" min="1" value="20" required></label><label class="g">Nota<input name="nota" placeholder="Opcional"></label><button class="go">Guardar riego</button>`
 :regTipo==='cosecha'?`<label>Cultivo<select name="cultivo">${co}</select></label><label>Fecha<input type="date" name="fecha" value="${t}" required></label><label>Cantidad<input type="number" name="cant" min="0" step="any" required></label><label>Unidad<select name="unidad"><option value="kg">kg</option><option value="pieza">piezas</option><option value="manojo">manojos</option></select></label><label data-saca hidden>Plantas que sacaste<input type="number" name="plantas" min="0" value="0"></label><label class="g">Nota<input name="nota" placeholder="Calidad, plagas…"></label><button class="go">Guardar cosecha</button>`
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
  <div style="display:flex;flex-wrap:wrap;gap:10px">${S.lotes.some(l=>l.cultivo===c.id)?`<p class="sub" style="margin:0;flex-basis:100%">Sus siembras y fechas están en Producción › Mis plantas.</p>`:`<label>Siembra o trasplante<input type="date" name="siembra" value="${esc(c.siembra||'')}"></label>`}<label>Días a cosecha<input type="number" name="dias" min="1" value="${esc(c.dias||'')}"></label></div>
  <label>Temporada de cosecha (árboles)<input name="temporada" value="${esc(c.temporada||'')}" placeholder="Ej. May a ago"></label>
  ${nuevo?'':`<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:end;padding-top:10px;border-top:1px solid var(--edge)"><button type="button" data-cosecha-de="${esc(id)}">Anotar cosecha</button></div>`}
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px"><button class="go">Guardar</button><button type="button" data-close>Cancelar</button>${nuevo?'':`<button type="button" class="x" id="delCrop" style="margin-left:auto">Quitar cultivo</button>`}</div></div></form>`);
 $('fCrop').addEventListener('submit',e=>{e.preventDefault();const f=e.target;put('cultivos',id||uid(),{...c,nombre:f.nombre.value.trim(),zona:Number(f.zona.value),tipo:f.tipo.value,siembra:f.siembra?f.siembra.value:c.siembra||'',dias:Number(f.dias.value)||null,temporada:f.temporada.value.trim()});closeSheet()});
 const dc=$('delCrop');dc&&dc.addEventListener('click',()=>{del('cultivos',id);closeSheet()})}

// ===== Eventos =====
function act(el){
 if(el.dataset.del){const[c,id]=el.dataset.del.split('/');if(c==='riegos')saltaLlave(S.riegos.find(x=>x.id===id));del(c,id)}
 else if(el.dataset.crop)cropSheet(el.dataset.crop);
 else if(el.dataset.zone)zoneSheet(Number(el.dataset.zone));
 else if(el.dataset.newzone)zoneSheet(Math.max(0,...zonas().map(z=>z.n))+1,true);
 else if(el.dataset.newcrop)cropSheet(null,Number(el.dataset.newcrop));
 else if(el.dataset.valve)valvula(zona(el.dataset.valve),el.dataset.on!=='1',el);
 else if(el.id==='limpiaHechas')S.tareas.filter(x=>x.hecha).forEach(x=>del('tareas',x.id));
}
document.addEventListener('click',e=>{if($('sheet').contains(e.target)&&!e.target.closest('[data-valve]'))return;const el=e.target.closest('[data-crop],[data-zone],[data-del],[data-newcrop],[data-newzone],[data-valve],#limpiaHechas');if(el)act(el)});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.tar){const x=S.tareas.find(y=>y.id===t.dataset.tar);if(x)put('tareas',x.id,{...x,hecha:t.checked})}});
// unidad y plantas que se sacan: las mismas cuentas que la hoja de Cosecha
function regCosecha(todo){const f=$('fReg');if(regTipo!=='cosecha'||!f.cultivo||!window.METAS||!window.PLANTAS)return;if(todo){f.unidad.value=METAS.unidad(f.cultivo.value);f.plantas.dataset.tocado=''}
 const d=METAS.saca(f.cultivo.value,Number(f.cant.value)||0,f.unidad.value),l=f.querySelector('[data-saca]');l.hidden=!d;if(d&&!f.plantas.dataset.tocado)f.plantas.value=d.n}
$('fReg').addEventListener('change',e=>{if(e.target.name==='plantas')e.target.dataset.tocado='1';else regCosecha(e.target.name==='cultivo')});
$('fReg').addEventListener('input',e=>{if(e.target.name==='plantas')e.target.dataset.tocado='1';else if(e.target.name==='cant')regCosecha()});
$('seg').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;regTipo=b.dataset.f;[...$('seg').children].forEach(x=>x.setAttribute('aria-pressed',x===b));feedN=60;render();regCosecha(true)});
$('verTodo').addEventListener('click',()=>{verTodo=!verTodo;feedN=60;render()});
$('feed').addEventListener('click',e=>{if(e.target.closest('[data-feed-mas]')){feedN+=60;render()}});
// tareas de la lista de Hoy: marcarlas hechas o dejarlas para después. La de las pilas se vuelve a poner sola a los 90 días.
function pilasHoy(){const x=S.tareas.find(y=>/pila/i.test(y.texto||'')&&!y.hecha)||{};put('tareas',x.id||'pilas',{texto:'Revisar o cambiar las pilas de la llave de riego',...x,hecha:false,vence:ymd(addD(new Date(),90))});flash('Anotado. Te vuelvo a avisar en 3 meses.',4000)}
function hojaTarea(id){const x=S.tareas.find(y=>y.id===id);if(!x)return;
 openSheet(`<h2>${esc(x.texto)}</h2><p class="sub" style="margin:0 0 14px">Era para el ${fmtD(x.vence)}.</p><div class="opts"><button type="button" class="go" id="tarOk">Ya lo hice</button><button type="button" id="tarLuego">Recordarme en una semana</button><button type="button" data-close>Cerrar</button></div>`);
 $('tarOk').onclick=()=>{closeSheet();if(/pila/i.test(x.texto))pilasHoy();else{put('tareas',id,{...x,hecha:true,hechaEl:today()});flash('Hecho: '+x.texto,4000)}};
 $('tarLuego').onclick=()=>{closeSheet();put('tareas',id,{...x,vence:ymd(addD(new Date(),7))})}}
document.addEventListener('click',e=>{const el=e.target.closest('[data-tarea],[data-pilas],[data-cosecha-de],[data-respaldo]');if(!el)return;
 if(el.dataset.tarea)hojaTarea(el.dataset.tarea);
 else if(el.dataset.cosechaDe)METAS.cosechar(el.dataset.cosechaDe);
 else if('respaldo' in el.dataset)$('cfgBtn').click();
 else pilasHoy()});
$('fReg').addEventListener('submit',e=>{e.preventDefault();const f=e.target,ts=Date.now();
 if(regTipo==='riego'){const z=Number(f.zona.value),m=Number(f.minutos.value);put('riegos',uid(),{zona:z,fecha:f.fecha.value,minutos:m,litros:Math.round(m*(zona(z).flujo||0)*10)/10,nota:f.nota.value.trim(),ts})}
 else if(regTipo==='cosecha'){const u=f.unidad.value,v=Number(f.cant.value);put('cosechas',uid(),u==='kg'?{cultivo:f.cultivo.value,fecha:f.fecha.value,kg:v,nota:f.nota.value.trim(),ts}:{cultivo:f.cultivo.value,fecha:f.fecha.value,cant:v,unidad:u,kg:0,nota:f.nota.value.trim(),ts});
  const l=f.querySelector('[data-saca]');if(l&&!l.hidden&&window.PLANTAS)PLANTAS.sacar(f.cultivo.value,Number(f.plantas.value)||0,f.fecha.value)}
 else put('bitacora',uid(),{tipo:f.tipo.value,fecha:f.fecha.value,texto:f.texto.value.trim(),humedad:f.humedad.value,temp:f.temp.value,ts});
 document.activeElement.blur();f.dataset.t='';renderReg();regCosecha(true)});
$('fTar').addEventListener('submit',e=>{e.preventDefault();put('tareas',uid(),{texto:$('tTxt').value.trim(),vence:$('tVence').value,hecha:false,ts:Date.now()});$('tTxt').value='';$('tVence').value=''});
// La llave de pilas riega sola: la app anota esos riegos sola, sin que haya que tocar nada.
// Llena desde el último riego de la llave que quedó anotado (hasta 21 días, por si no abriste la app en vacaciones);
// la primera vez, solo 3 días. Solo si Home Assistant no está midiendo los riegos de verdad.
const LLAVE='Llave programada';
const llaveSin=()=>{const a=S.ajustes.find(x=>x.id==='llaveSin');return a&&Array.isArray(a.l)?a.l:[]};
// si borras un riego de la llave es que ese día no regó: se recuerda para no volver a anotarlo
function saltaLlave(r){if(r&&r.nota===LLAVE)put('ajustes','llaveSin',{l:[...llaveSin(),r.zona+'|'+r.fecha].slice(-60)})}
let llaveVa=false;
async function anotaLlave(){if(HA.ok||llaveVa)return 0;llaveVa=true;try{return await llenaLlave()}finally{llaveVa=false}}
async function llenaLlave(){const t=today();let n=0;const sin=new Set(llaveSin());
 const ult=S.riegos.filter(r=>r.nota===LLAVE).map(r=>r.fecha).sort().pop();const atras=ult?Math.max(3,Math.min(21,daysBetween(ult,t)+1)):3;
 for(const zo of zonas()){if(!zo.dias||!zo.dias.length)continue;const[h,m]=(zo.hora||'07:00').split(':').map(Number);
  for(let i=atras-1;i>=0;i--){const d=addD(parse(t),-i);const f=ymd(d);if(!zo.dias.includes(d.getDay()))continue;const at=new Date(d);at.setHours(h,m+(Number(zo.minutos)||0));if(at>new Date())continue;
   if(sin.has(zo.n+'|'+f)||S.riegos.some(r=>r.zona==zo.n&&r.fecha===f))continue;
   // el mismo id en todos tus dispositivos: dos abiertos a la vez no lo anotan doble
   await put('riegos','llave-'+zo.n+'-'+f,{zona:zo.n,fecha:f,minutos:zo.minutos,litros:Math.round(zo.minutos*(zo.flujo||0)*10)/10,nota:LLAVE,ts:Date.now()});n++}}
 return n}
setInterval(anotaLlave,10*60*1000);
$('fHA').addEventListener('submit',e=>{e.preventDefault();try{localStorage.setItem('ha-url',$('haUrl').value.trim());localStorage.setItem('ha-tok',$('haTok').value.trim())}catch(x){}$('haTok').value='';HA.intentos=0;HA.malToken=false;haConnect()});
$('haOff').addEventListener('click',()=>{try{localStorage.removeItem('ha-tok')}catch(x){}clearTimeout(HA.t);HA.t=0;HA.msg='Sin configurar';HA.ok=false;const w=HA.ws;HA.ws=null;try{w&&w.close()}catch(x){}render()});
$('fSens').addEventListener('submit',e=>{e.preventDefault();const f=e.target,o={};Object.keys(SENS_L).forEach(k=>o[k]=f[k].value.trim());document.activeElement.blur();put('ajustes','sensores',o)});

// ===== Respaldo: todos los datos en un archivo, para no perderlos si se borra el navegador =====
function exportar(){const d={app:'mi-huerto',v:1,fecha:new Date().toISOString()};COLS.forEach(c=>d[c]=S[c]);
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(d)],{type:'application/json'}));a.download='huerto-respaldo-'+today()+'.json';
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
 try{localStorage.setItem('huerto-respaldo',today())}catch(e){}pedirRender()}
async function importar(f){let d;try{d=JSON.parse(await f.text())}catch(e){flash('Ese archivo no es un respaldo válido.');return}
 if(!d||typeof d!=='object'||!COLS.some(c=>Array.isArray(d[c]))){flash('Ese archivo no es un respaldo de Mi huerto.');return}
 const n=COLS.reduce((a,c)=>a+(Array.isArray(d[c])?d[c].length:0),0);
 if(!confirm(`¿Reemplazar todos tus datos por el respaldo${d.fecha?' del '+fmtD(String(d.fecha).slice(0,10)):''}? (${n} registros)`))return;
 for(const c of COLS){if(!Array.isArray(d[c]))continue;const nuevos=d[c].filter(x=>x&&typeof x==='object'&&x.id);const ids=new Set(nuevos.map(x=>String(x.id)));
  for(const x of S[c].filter(x=>!ids.has(String(x.id))))await del(c,x.id);for(const x of nuevos)await put(c,String(x.id),x)}
 const ft=S.ajustes.find(x=>x.id==='foto');try{ft&&String(ft.url).startsWith('data:')?localStorage.setItem('huerto-foto',JSON.stringify({url:ft.url,ar:ft.ar})):localStorage.removeItem('huerto-foto')}catch(e){}
 flash('Respaldo cargado: '+n+' registros.')}
$('bkExp').addEventListener('click',exportar);
$('bkIn').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(f)importar(f)});
const bkTxt=()=>{let u='';try{u=localStorage.getItem('huerto-respaldo')||''}catch(e){}return u?'Último respaldo: '+fmtD(u)+(daysBetween(u,today())>30?' · ya toca otro':''):'Aún no has hecho un respaldo.'};

// ===== Diálogos: el tabulador no se sale del diálogo abierto =====
document.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const d=[...document.querySelectorAll('.dlg.on,#sheet.on')].pop();if(!d)return;
 const fs=[...d.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea,summary,[tabindex="0"]')].filter(x=>x.offsetParent!==null);if(!fs.length)return;
 const a=fs[0],z=fs[fs.length-1];if(!d.contains(document.activeElement)){e.preventDefault();a.focus()}else if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}});


// ===== Mis registros: ver y borrar cosechas, riegos o notas equivocadas (dos toques para borrar) =====
const REG={cosechas:'Cosechas',riegos:'Riegos',bitacora:'Notas'};
function registros(col){const fila=x=>{const d=col==='cosechas'?`<b>${esc(cname(x.cultivo))}</b><small>${x.unidad&&x.unidad!=='kg'?num(x.cant||0)+' '+esc(x.unidad)+(x.cant==1?'':'s'):num(x.kg||0,1)+' kg'}${x.nota?' · '+esc(x.nota):''}</small>`
  :col==='riegos'?`<b>${esc((zona(x.zona)||{nombre:'Zona '+x.zona}).nombre)}</b><small>${num(x.minutos||0)} min · ${num(x.litros||0)} L${x.nota?' · '+esc(x.nota):''}</small>`
  :`<b>${esc(x.texto||x.tipo||'Nota')}</b><small>${esc(x.tipo||'')}</small>`;
  return `<div class="rgfila">${col!=='bitacora'?`<button type="button" class="rgedit" data-editreg="${esc(col)}:${esc(x.id)}" aria-label="Corregir"><span class="rgf">${fmtD(x.fecha)}</span><span class="rgd">${d}</span><i aria-hidden="true">✎</i></button>`:`<span class="rgf">${fmtD(x.fecha)}</span><span class="rgd">${d}</span>`}<button type="button" class="rgdel" data-borra="${esc(col)}:${esc(x.id)}" aria-label="Borrar">✕</button></div>`};
 const xs=[...S[col]].sort((a,b)=>(b.fecha||'').localeCompare(a.fecha||'')||(b.ts||0)-(a.ts||0)).slice(0,80);
 openSheet(`<h2>Mis registros</h2><div class="seg rgtabs">${Object.entries(REG).map(([k,t])=>`<button type="button" data-registros="${k}" aria-pressed="${k===col}">${t} <small>${S[k].length}</small></button>`).join('')}</div>
  <p class="sub">¿Anotaste algo mal? <b>Tócalo</b> para corregirlo, o toca ✕ y luego <b>Borrar</b> para quitarlo. Así tus cuentas quedan reales.</p>
  <div class="rglista">${xs.length?xs.map(fila).join(''):'<p class="sub">No hay nada anotado.</p>'}</div>
  <div class="row" style="margin-top:12px"><button type="button" data-close>Cerrar</button></div>`)}
document.addEventListener('click',e=>{const r=e.target.closest('[data-registros]');if(r){registros(r.dataset.registros);return}
 const b=e.target.closest('[data-borra]');if(!b)return;
 if(!b.classList.contains('seguro')){document.querySelectorAll('.rgdel.seguro').forEach(x=>{x.classList.remove('seguro');x.textContent='✕'});b.classList.add('seguro');b.textContent='Borrar';window.FX&&FX.play('tic');return}
 const [col,id]=b.dataset.borra.split(':');del(col,id);window.FX&&FX.play('cerrar');const f=b.closest('.rgfila');f&&f.classList.add('fuera');setTimeout(()=>registros(col),250);flash('Borrado')});

// corregir una cosecha o un riego ya anotado
function editarReg(col,id){const x=S[col].find(y=>y.id===id);if(!x)return;
 const cosecha=col==='cosechas',u=cosecha?(x.unidad&&x.unidad!=='kg'?x.unidad:'kg'):'';const v=cosecha?(u==='kg'?Number(x.kg||0):Number(x.cant||0)):0;
 openSheet(`<form id="fCorr"><h2>Corregir ${cosecha?'cosecha':'riego'}</h2>
  ${cosecha?`<label>Planta<select name="cultivo">${[...S.cultivos].sort((a,b)=>a.nombre.localeCompare(b.nombre)).map(c=>`<option value="${esc(c.id)}" ${c.id===x.cultivo?'selected':''}>${esc(c.nombre)}</option>`).join('')}</select></label>
  <div class="row2"><label>Cantidad<input name="cant" type="number" min="0" step="${u==='kg'?'0.1':'1'}" inputmode="decimal" value="${v}" required></label>
  <label>En<select name="unidad">${[['kg','kg'],['pieza','piezas'],['manojo','manojos']].map(([k,t])=>`<option value="${k}" ${k===u?'selected':''}>${t}</option>`).join('')}</select></label></div>`
  :`<label>Zona<select name="zona">${zonas().map(z=>`<option value="${z.n}" ${z.n==x.zona?'selected':''}>${esc(z.nombre)}</option>`).join('')}</select></label>
  <div class="row2"><label>Minutos<input name="minutos" type="number" min="0" step="1" value="${Number(x.minutos||0)}"></label><label>Litros<input name="litros" type="number" min="0" step="1" value="${Number(x.litros||0)}"></label></div>`}
  <label>Fecha<input name="fecha" type="date" value="${esc(x.fecha||today())}" max="${today()}" required></label>
  <label>Nota<input name="nota" value="${esc(x.nota||'')}" placeholder="Opcional"></label>
  <div class="row" style="margin-top:12px"><button type="button" data-registros="${col}">Cancelar</button><button class="go">Guardar cambios</button></div></form>`);
 const f=$('fCorr');if(cosecha)f.unidad.onchange=()=>{f.cant.step=f.unidad.value==='kg'?'0.1':'1'};
 f.onsubmit=e=>{e.preventDefault();let o;
  if(cosecha){const uu=f.unidad.value,n=Number(f.cant.value)||0;o={...x,cultivo:f.cultivo.value,fecha:f.fecha.value,nota:f.nota.value.trim()};
   if(uu==='kg'){o.kg=n;delete o.cant;delete o.unidad}else{o.cant=n;o.unidad=uu;o.kg=0}}
  else o={...x,zona:Number(f.zona.value),minutos:Number(f.minutos.value)||0,litros:Number(f.litros.value)||0,fecha:f.fecha.value,nota:f.nota.value.trim()};
  put(col,id,o);window.FX&&FX.play('ok');flash('Corregido');registros(col)}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-editreg]');if(!b)return;const [col,id]=b.dataset.editreg.split(':');window.FX&&FX.play('tic');editarReg(col,id)});
