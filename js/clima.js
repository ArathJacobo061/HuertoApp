// Modo Clima: temperatura, sol (salida, puesta, horas de luz, UV), humedad, viento, lluvia,
// pronóstico de 5 días y avisos para el huerto. Con internet usa Open-Meteo en vivo;
// sin internet (dentro de Claude) usa promedios de Mazatlán. El sol se calcula aquí mismo.
{
const H=()=>window.HUERTO;
const LAT=23.2494,LON=-106.4111,TZ='America/Mazatlan';
// promedios aproximados por mes en Mazatlán
const N={max:[26,26,27,28,30,31,32,32,32,31,29,27],min:[16,16,17,18,21,25,26,26,26,24,20,17],uv:[6,7,9,10,11,11,11,11,10,9,7,6],
 hum:[68,67,68,70,72,74,76,77,77,73,68,68],et0:[3,3.6,4.3,5,5.4,5.2,4.8,4.6,4.4,4.2,3.5,2.9],viento:[12,13,14,14,13,11,10,10,10,10,11,11],
 lluvia:[15,5,2,1,1,30,170,230,230,70,20,20]};
const MESL=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DIAS=['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
const rad=Math.PI/180;
// salida y puesta del sol (fórmula de la NOAA)
function sol(d){const ini=Date.UTC(d.getUTCFullYear(),0,1),n=Math.floor((d-ini)/864e5)+1,g=2*Math.PI/365*(n-1);
 const eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
 const dc=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
 const ha=Math.acos(Math.cos(90.833*rad)/(Math.cos(LAT*rad)*Math.cos(dc))-Math.tan(LAT*rad)*Math.tan(dc))/rad;
 const base=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate());
 // el día local de Mazatlán (UTC-7) cae casi entero en la misma fecha UTC a mediodía
 const sale=new Date(base+(720-4*(LON+ha)-eq)*6e4),pone=new Date(base+(720-4*(LON-ha)-eq)*6e4);
 return{sale,pone,alt:90-Math.abs(LAT-dc/rad)}}
const hm=d=>d.toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:TZ});

function datos(){const W=H().WX(),t=new Date(),m=t.getMonth(),h=t.getHours()+t.getMinutes()/60;
 if(W&&W.current){const c=W.current,d=W.daily;
  return{vivo:true,now:c.temperature_2m,sens:c.apparent_temperature,max:d.temperature_2m_max[0],min:d.temperature_2m_min?d.temperature_2m_min[0]:null,hum:c.relative_humidity_2m,viento:c.wind_speed_10m,uv:c.uv_index??(d.uv_index_max?d.uv_index_max[0]:null),uvMax:d.uv_index_max?d.uv_index_max[0]:null,
   et0:d.et0_fao_evapotranspiration[0],nubes:c.cloud_cover,prob:d.precipitation_probability_max[0],lluvia:d.precipitation_sum[0],code:c.weather_code,solH:d.sunshine_duration?d.sunshine_duration[0]/3600:null,
   dias:d.time.map((f,i)=>({f,max:d.temperature_2m_max[i],min:d.temperature_2m_min?d.temperature_2m_min[i]:null,prob:d.precipitation_probability_max[i],mm:d.precipitation_sum[i],uv:d.uv_index_max?d.uv_index_max[i]:null,code:d.weather_code?d.weather_code[i]:null}))}}
 // promedios: temperatura del día con máxima a las 3 de la tarde
 const mx=N.max[m],mn=N.min[m],now=mn+(mx-mn)*(.5+.5*Math.cos((h-15)/24*2*Math.PI));
 const dias=[...Array(5)].map((_,i)=>{const d=new Date(t);d.setDate(d.getDate()+i);const k=d.getMonth();return{f:d.toISOString().slice(0,10),max:N.max[k],min:N.min[k],prob:Math.min(90,Math.round(N.lluvia[k]/3)),mm:null,uv:N.uv[k],code:null}});
 return{vivo:false,now:Math.round(Math.max(mn,Math.min(mx,now))*10)/10,max:mx,min:mn,hum:N.hum[m],viento:N.viento[m],uv:null,uvMax:N.uv[m],et0:N.et0[m],nubes:null,prob:dias[0].prob,lluvia:null,code:null,dias,solH:null}}

function avisos(D){const a=[],dl=D.dias.slice(0,2);
 const max=D.max,uv=D.uvMax??D.uv;
 if(max>=33)a.push(['a-bad','Calor fuerte ('+Math.round(max)+'°)','Pon sombra a lechuga y cilantro, y riega temprano en la mañana.']);
 else if(max>=30)a.push(['a-warn','Día caluroso ('+Math.round(max)+'°)','Revisa la humedad de las hortalizas por la tarde.']);
 if(uv!=null&&uv>=8)a.push(['a-warn','Sol muy fuerte (UV '+Math.round(uv)+')','Malla sombra de 12 a 4 de la tarde para hortalizas de hoja.']);
 if(dl.some(d=>(d.mm||0)>=5||(D.vivo&&(d.prob||0)>=60)))a.push(['a-go','Se viene lluvia','Puedes saltar el riego de la zona que reciba la lluvia.']);
 if(D.min!=null&&D.min<=10)a.push(['a-warn','Noche fría ('+Math.round(D.min)+'°)','Cubre fresas y lechugas al atardecer.']);
 if(D.viento>=30)a.push(['a-warn','Viento fuerte','Amarra tomates y chiles a sus tutores.']);
 if(D.et0>=5)a.push(['a-warn','Mucha evaporación ('+H().num(D.et0,1)+' mm)','El suelo se seca rápido: considera un riego extra corto.']);
 if(D.hum>=85&&D.now>=25)a.push(['a-warn','Humedad alta','Vigila hongos en tomate y fresa; riega al pie, no las hojas.']);
 if(!a.length)a.push(['a-go','Buen clima para el huerto','Sin calor extremo, lluvia ni viento fuerte a la vista.']);
 return a}

// barra con escala y marcador
function barra(et,val,{min=0,max=100,uni='',dec=0,desde=null,grad=null,txt=null}={}){if(val==null)return `<div class="cb"><span>${et}</span><span class="pbar"></span><b>—</b></div>`;
 const p=v=>Math.max(0,Math.min(100,(v-min)/(max-min)*100));const l=desde!=null?p(desde):0,w=p(val)-l;
 return `<div class="cb"><span>${et}</span><span class="pbar${grad?' grad':''}" ${grad?`style="--g:${grad}"`:''}><i style="left:${l}%;width:${grad?p(val):w}%"></i>${grad?`<s style="left:${p(val)}%"></s>`:''}</span><b>${txt??(desde!=null?H().num(desde,dec)+'–':'')+H().num(val,dec)+uni}</b></div>`}
const uvTxt=u=>u==null?'—':u<3?'bajo':u<6?'moderado':u<8?'alto':u<11?'muy alto':'extremo';

function panel(){const {esc,num,WMO,haNum,sens,lastLectura}=H();const D=datos();const t=new Date();
 const S0=sol(t),dur=(S0.pone-S0.sale)/36e5,f=(t-S0.sale)/(S0.pone-S0.sale),dia=f>=0&&f<=1;
 const ang=Math.PI*Math.max(0,Math.min(1,f)),sx=130-110*Math.cos(ang),sy=118-100*Math.sin(ang);
 const arco=`<svg class="solarc" viewBox="0 0 260 140" aria-label="Recorrido del sol hoy"><path d="M20 118 A110 100 0 0 1 240 118" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="3" stroke-dasharray="4 6"/>
  <path class="hecho" d="M20 118 A110 100 0 0 1 240 118" fill="none" stroke="#f2b84b" stroke-width="3" pathLength="100" stroke-dasharray="${(dia?f:f>1?1:0)*100} 100"/>
  <line x1="8" y1="118" x2="252" y2="118" stroke="rgba(255,255,255,.25)"/>
  ${dia?`<g class="astro" style="transform:translate(${sx}px,${sy}px)"><circle r="16" fill="rgba(255,210,90,.25)"/><circle r="10" fill="#ffd25a"/></g>`:`<g class="astro" style="transform:translate(130px,70px)"><circle r="10" fill="#dfe8ff"/><circle cx="5" cy="-4" r="9" fill="var(--bg,#08142c)"/></g>`}
  <text x="20" y="136" fill="#a9bba3" font-size="11" text-anchor="middle">${hm(S0.sale)}</text><text x="240" y="136" fill="#a9bba3" font-size="11" text-anchor="middle">${hm(S0.pone)}</text></svg>`;
 const ta=haNum(sens().t),ha=haNum(sens().ha);
 const desc=D.code!=null?(WMO[D.code]||''):(D.vivo?'':'Promedio de '+MESL[t.getMonth()]);
 const uv=D.uv??D.uvMax;
 const dias=D.dias.map((d,i)=>{const dd=new Date(d.f+'T12:00');return `<div class="cd"><small>${i?DIAS[dd.getDay()]:'Hoy'}</small><span class="lluv"><i style="height:${d.prob||0}%"></i></span><b>${d.prob!=null?d.prob+'%':''}</b><span class="rng"><i style="bottom:${(d.min-5)/35*100}%;height:${(d.max-d.min)/35*100}%"></i></span><em>${Math.round(d.max)}°<br><small>${d.min!=null?Math.round(d.min)+'°':''}</small></em></div>`}).join('');
 return `<h3>Clima en Mazatlán <span class="chip ${D.vivo?'c-ok':''}">${D.vivo?'<span class="pulse on"></span>En vivo':'Promedios del mes'}</span></h3>
 <div class="chero">${arco}<div><div class="num">${num(D.now,1)}<small>°C</small></div><div style="font-weight:600">${esc(desc)}</div>
  <div class="sub" style="margin:2px 0 0">${D.vivo&&D.sens!=null?'Se siente como '+num(D.sens)+'° · ':''}Máx ${num(D.max)}° · Mín ${D.min!=null?num(D.min)+'°':'—'}${ta!=null?` · Sensor del huerto ${num(ta,1)}°`:''}</div>
  <div class="sub" style="margin:6px 0 0">☀️ ${dia?'Sol arriba':'Ya es de noche'} · ${Math.floor(dur)} h ${Math.round(dur%1*60)} min de luz${D.solH!=null?` · ${num(D.solH,1)} h de sol directo`:''}</div></div></div>
 <div class="cbars">
  ${barra('Temperatura',D.max,{min:5,max:40,desde:D.min,uni:'°',txt:`${D.min!=null?num(D.min)+'° – ':''}${num(D.max)}°`})}
  ${barra('Índice UV',uv,{min:0,max:12,grad:'linear-gradient(90deg,#5fd07e,#e6d36b 30%,#f2b84b 50%,#ff7a5c 75%,#c6a0ff)',txt:uv!=null?num(uv)+' · '+uvTxt(uv):'—'})}
  ${barra('Humedad del aire',ha??D.hum,{max:100,uni:'%'})}
  ${barra('Viento',D.viento,{max:50,uni:' km/h'})}
  ${barra('Evaporación',D.et0,{max:8,uni:' mm',dec:1})}
  ${barra('Lluvia hoy',D.prob,{max:100,uni:'%',txt:D.prob!=null?D.prob+'%'+(D.lluvia?` · ${num(D.lluvia,1)} mm`:''):'—'})}
  ${D.nubes!=null?barra('Nubes',D.nubes,{max:100,uni:'%'}):''}
 </div>
 <div class="sec">Próximos 5 días</div><div class="cdias">${dias}</div>
 <div class="sec">Avisos para el huerto</div><ul class="alertas">${avisos(D).map(a=>`<li class="${a[0]}"><b>${esc(a[1])}</b><span>${esc(a[2])}</span></li>`).join('')}</ul>
 <p class="sub" style="margin:8px 0 0">${D.vivo?'Datos en vivo de Open-Meteo, se actualizan cada 10 minutos. El sol se calcula para tu huerto.':'Dentro de Claude no se puede leer el clima de internet: estos son promedios de '+MESL[t.getMonth()]+' en Mazatlán. Abierta desde tu compu o Home Assistant se ve en vivo. El sol sí es exacto: se calcula aquí.'}</p>`}
window.CLIMA={panel,sol,datos};
}
