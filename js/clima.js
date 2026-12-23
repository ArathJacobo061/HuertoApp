// Modo Clima: temperatura, sol (salida, puesta, horas de luz, UV), humedad, viento, lluvia,
// pronóstico de 5 días y avisos para el huerto. Con internet usa Open-Meteo en vivo;
// sin internet (dentro de Claude) usa promedios del mes. El sol se calcula aquí mismo, con un dibujo
// interactivo de por dónde sale y se mete sobre tu huerto.
{
const H=()=>window.HUERTO;
const{lat:LAT,lon:LON,tz:TZ}=window.HUERTO.LUGAR;
// promedios aproximados por mes en Culiacán (normales climatológicas, redondeadas)
const N={max:[28,30,32,34,37,38,36,36,35,35,32,29],min:[11,11,13,15,19,24,25,25,24,21,16,12],uv:[6,7,9,10,11,12,11,11,10,8,7,5],
 hum:[64,60,55,52,53,62,73,76,75,68,63,65],et0:[3.1,3.9,5.1,6.2,7.1,7,5.8,5.3,5,4.6,3.6,2.9],viento:[9,10,11,12,12,11,9,9,8,8,8,8],
 lluvia:[20,9,4,2,2,25,165,190,150,50,20,25]};
const MESL=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const DIAS=['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'];
const rad=Math.PI/180;
// ===== El sol (algoritmo de la NOAA, exacto a un par de minutos) =====
// minutos de diferencia con UTC en la zona del huerto (Sinaloa: -420, sin horario de verano)
function offMin(d){try{const p=new Intl.DateTimeFormat('en-US',{timeZone:TZ,timeZoneName:'longOffset'}).formatToParts(d).find(x=>x.type==='timeZoneName').value;const m=p.match(/([+-])(\d\d):?(\d\d)?/);return m?(m[1]==='-'?-1:1)*(+m[2]*60+ +(m[3]||0)):0}catch(e){return Math.round(LON/15)*60}}
const fechaLocal=d=>new Intl.DateTimeFormat('en-CA',{timeZone:TZ}).format(d); // 'AAAA-MM-DD' en la hora del huerto
function medianoche(f){const[a,b,c]=f.split('-').map(Number),u=Date.UTC(a,b-1,c);return u-offMin(new Date(u+12*36e5))*6e4}
const otroDia=(f,n)=>{const[a,b,c]=f.split('-').map(Number);return new Date(Date.UTC(a,b-1,c+n)).toISOString().slice(0,10)};
// altura (grados sobre el horizonte) y rumbo (grados desde el norte, en sentido del reloj) del sol en un momento
function posSol(d){const jd=d/864e5+2440587.5,T=(jd-2451545)/36525;
 const L0=((280.46646+T*(36000.76983+T*.0003032))%360+360)%360,M=357.52911+T*(35999.05029-.0001537*T),e=.016708634-T*(.000042037+.0000001267*T);
 const C=Math.sin(M*rad)*(1.914602-T*(.004817+.000014*T))+Math.sin(2*M*rad)*(.019993-.000101*T)+Math.sin(3*M*rad)*.000289;
 const om=125.04-1934.136*T,lam=L0+C-.00569-.00478*Math.sin(om*rad);
 const eps=23+(26+(21.448-T*(46.815+T*(.00059-T*.001813)))/60)/60+.00256*Math.cos(om*rad);
 const dec=Math.asin(Math.sin(eps*rad)*Math.sin(lam*rad)),y=Math.tan(eps*rad/2)**2;
 const eqt=4/rad*(y*Math.sin(2*L0*rad)-2*e*Math.sin(M*rad)+4*e*y*Math.sin(M*rad)*Math.cos(2*L0*rad)-.5*y*y*Math.sin(4*L0*rad)-1.25*e*e*Math.sin(2*M*rad));
 const tst=(((d/6e4)%1440+eqt+4*LON)%1440+1440)%1440,ha=(tst/4-180)*rad,la=LAT*rad;
 const z=Math.acos(Math.max(-1,Math.min(1,Math.sin(la)*Math.sin(dec)+Math.cos(la)*Math.cos(dec)*Math.cos(ha))));
 return{alt:90-z/rad,az:(Math.atan2(Math.sin(ha),Math.cos(ha)*Math.sin(la)-Math.tan(dec)*Math.cos(la))/rad+540)%360}}
// todo un día local: camino del sol cada 2 min, salida, puesta, punto más alto y horas de luz
let CACHE={};
function diaSol(f){if(CACHE[f])return CACHE[f];if(Object.keys(CACHE).length>40)CACHE={};
 const m0=medianoche(f),pts=[],H0=-.833;let sale=null,pone=null,alto=null;
 for(let i=0;i<=1440;i+=2){const t=m0+i*6e4,p={t,...posSol(t)};pts.push(p);if(!alto||p.alt>alto.alt)alto=p;const a=pts[pts.length-2];
  if(a&&a.alt<H0&&p.alt>=H0&&!sale){const k=(H0-a.alt)/(p.alt-a.alt);sale={t:a.t+k*(t-a.t),az:a.az+k*(p.az-a.az)}}
  if(a&&a.alt>=H0&&p.alt<H0){const k=(H0-a.alt)/(p.alt-a.alt);pone={t:a.t+k*(t-a.t),az:a.az+k*(p.az-a.az)}}}
 return CACHE[f]={f,m0,pts,sale,pone,alto,luz:sale&&pone?(pone.t-sale.t)/36e5:0}}
// salida y puesta del día local de `d` (antes tomaba el día UTC y después de las 5 pm daba los de mañana)
function sol(d){const D=diaSol(fechaLocal(d));return{sale:new Date(D.sale?D.sale.t:+d),pone:new Date(D.pone?D.pone.t:+d),alt:D.alto.alt}}
const hm=d=>d.toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:TZ});

function datos(){const W=H().WX(),t=new Date(),m=t.getMonth(),h=t.getHours()+t.getMinutes()/60;
 if(W&&W.current){const c=W.current,d=W.daily;
  return{vivo:true,now:c.temperature_2m,sens:c.apparent_temperature,max:d.temperature_2m_max[0],min:d.temperature_2m_min?d.temperature_2m_min[0]:null,hum:c.relative_humidity_2m,viento:c.wind_speed_10m,uv:c.uv_index??(d.uv_index_max?d.uv_index_max[0]:null),uvMax:d.uv_index_max?d.uv_index_max[0]:null,
   et0:d.et0_fao_evapotranspiration[0],nubes:c.cloud_cover,prob:d.precipitation_probability_max[0],lluvia:d.precipitation_sum[0],code:c.weather_code,solH:d.sunshine_duration?d.sunshine_duration[0]/3600:null,
   dias:d.time.map((f,i)=>({f,max:d.temperature_2m_max[i],min:d.temperature_2m_min?d.temperature_2m_min[i]:null,prob:d.precipitation_probability_max[i],mm:d.precipitation_sum[i],uv:d.uv_index_max?d.uv_index_max[i]:null,code:d.weather_code?d.weather_code[i]:null}))}}
 // promedios: temperatura del día con máxima a las 3 de la tarde
 const mx=N.max[m],mn=N.min[m],now=mn+(mx-mn)*(.5+.5*Math.cos((h-15)/24*2*Math.PI));
 const dias=[...Array(5)].map((_,i)=>{const d=new Date(t);d.setDate(d.getDate()+i);const k=d.getMonth();return{f:fechaLocal(d),max:N.max[k],min:N.min[k],prob:Math.min(90,Math.round(N.lluvia[k]/3)),mm:null,uv:N.uv[k],code:null}});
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
 return `<h3>Clima en ${esc(H().LUGAR.nombre)} <span class="chip ${D.vivo?'c-ok':''}">${D.vivo?'<span class="pulse on"></span>En vivo':'Promedios del mes'}</span></h3>
 <div class="chero">${arco}<div><div class="num">${num(D.now,1)}<small>°C</small></div><div style="font-weight:600">${esc(desc)}</div>
  <div class="sub" style="margin:2px 0 0">${D.vivo&&D.sens!=null?'Se siente como '+num(D.sens)+'° · ':''}Máx ${num(D.max)}° · Mín ${D.min!=null?num(D.min)+'°':'—'}${ta!=null?` · Sensor del huerto ${num(ta,1)}°`:''}</div>
  <div class="sub" style="margin:6px 0 0">☀️ ${dia?'Sol arriba':'Ya es de noche'} · ${Math.floor(dur)} h ${Math.round(dur%1*60)} min de luz${D.solH!=null?` · ${num(D.solH,1)} h de sol directo`:''}</div></div></div>
 <div class="sec">El sol sobre tu huerto</div>${solHTML()}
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
 <p class="sub" style="margin:8px 0 0">${D.vivo?'Datos en vivo de Open-Meteo, se actualizan cada 10 minutos. El sol se calcula para tu huerto.':'Dentro de Claude no se puede leer el clima de internet: estos son promedios de '+MESL[t.getMonth()]+' en '+esc(H().LUGAR.nombre)+'. Abierta desde tu compu o Home Assistant se ve en vivo. El sol sí es exacto: se calcula aquí.'}</p>`}

// ===== Dibujo interactivo: por dónde sale y se mete el sol sobre tu huerto (visto desde arriba, norte arriba) =====
const RUMBOS=['norte','norte-noreste','noreste','este-noreste','este','este-sureste','sureste','sur-sureste','sur','sur-suroeste','suroeste','oeste-suroeste','oeste','oeste-noroeste','noroeste','norte-noroeste'];
const rumbo=az=>RUMBOS[Math.round((az%360+360)%360/22.5)%16];
// estado del dibujo: fecha y hora simuladas (null = hoy / ahora) y giro de la foto mientras se arrastra
const SIM={f:null,hora:null,ori:null,play:0,capa:'sombras'};
const ORI=()=>{if(SIM.ori!=null)return SIM.ori;const a=H().S.ajustes.find(x=>x.id==='orientacion');return a?Number(a.grados)||0:0};
// lado de la foto (como la ves en pantalla) que mira hacia un rumbo
const lado=az=>['arriba','a la derecha','abajo','a la izquierda'][Math.round(((az-ORI())%360+360)%360/90)%4];
const durTxt=h=>{const m=Math.round(h*60);return Math.floor(m/60)+' h '+m%60+' min'};
const fechaTxt=f=>{const[a,b,c]=f.split('-').map(Number);return c+' de '+MESL[b-1]};
const hoyF=()=>fechaLocal(new Date());
function momento(D){const hoy=hoyF();return SIM.hora!=null?D.m0+SIM.hora*36e5:D.f===hoy?Date.now():D.alto.t}
const C0=180,R=132;
const xy=(az,alt)=>{const r=R*(90-Math.max(0,alt))/90,a=az*rad;return[C0+r*Math.sin(a),C0-r*Math.cos(a)]};
const pts2=ps=>ps.filter(p=>p.alt>-.833).map(p=>xy(p.az,p.alt).map(n=>n.toFixed(1)).join(',')).join(' ');
function solSVG(){const h=H(),F=h.foto(),f=SIM.f||hoyF(),D=diaSol(f),ori=ORI(),t=momento(D),P=posSol(t),anio=f.slice(0,4);
 const ver=diaSol(anio+'-06-21'),inv=diaSol(anio+'-12-21');
 let g='';
 // anillos de altura y marcas cada 15°
 g+=`<circle cx="${C0}" cy="${C0}" r="${R}" class="cielo"/>`+[30,60].map(a=>`<circle cx="${C0}" cy="${C0}" r="${(R*(90-a)/90).toFixed(1)}" class="anillo"/><text x="${C0+4}" y="${(C0-R*(90-a)/90+11).toFixed(1)}" class="grado">${a}°</text>`).join('');
 for(let a=0;a<360;a+=15){const k=a%90?a%45?5:9:13,s=Math.sin(a*rad),c=Math.cos(a*rad);g+=`<line x1="${(C0+R*s).toFixed(1)}" y1="${(C0-R*c).toFixed(1)}" x2="${(C0+(R+k)*s).toFixed(1)}" y2="${(C0-(R+k)*c).toFixed(1)}" class="tick"/>`}
 g+=[['N',0],['E',90],['S',180],['O',270]].map(([n,a])=>{const[x,y]=[C0+(R+28)*Math.sin(a*rad),C0-(R+28)*Math.cos(a*rad)];return `<text x="${x.toFixed(1)}" y="${(y+6).toFixed(1)}" class="cardi ${n==='N'?'norte':''}">${n}</text>`}).join('');
 // la foto de tu huerto, girada según hacia dónde apunta
 const L=112,w=F.ar>=1?L:L*F.ar,hh=F.ar>=1?L/F.ar:L,x0=C0-w/2,y0=C0-hh/2;
 g+=`<g transform="rotate(${ori} ${C0} ${C0})"><clipPath id="solClip"><rect x="${x0}" y="${y0}" width="${w}" height="${hh}" rx="6"/></clipPath>
  <image href="${h.esc(F.url)}" x="${x0}" y="${y0}" width="${w}" height="${hh}" preserveAspectRatio="xMidYMid slice" clip-path="url(#solClip)"/>
  <rect x="${x0}" y="${y0}" width="${w}" height="${hh}" rx="6" class="marco"/>
  <path d="M${C0-7} ${y0-4}L${C0} ${y0-14}L${C0+7} ${y0-4}Z" class="flecha"/></g>`;
 // camino del sol en verano, invierno y el día elegido
 g+=`<polyline points="${pts2(ver.pts)}" class="est ver"/><polyline points="${pts2(inv.pts)}" class="est inv"/>`;
 if(ver.sale){const[x,y]=xy(ver.sale.az,0);g+=`<text x="${(x+6).toFixed(1)}" y="${(y-6).toFixed(1)}" class="mini ver">21 jun</text>`}
 if(inv.sale){const[x,y]=xy(inv.sale.az,0);g+=`<text x="${(x+6).toFixed(1)}" y="${(y+14).toFixed(1)}" class="mini inv">21 dic</text>`}
 g+=`<polyline points="${pts2(D.pts)}" class="cam"/>`;
 // salida y puesta
 for(const[k,o]of[['sale',D.sale],['pone',D.pone]]){if(!o)continue;const[x,y]=xy(o.az,0);g+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" class="hz ${k}"/>`}
 // el sol en el momento elegido, su rayo y la sombra que hace una planta
 if(P.alt>0){const[sx,sy]=xy(P.az,P.alt),lg=Math.min(R-12,26/Math.tan(Math.max(P.alt,4)*rad)),ex=C0-lg*Math.sin(P.az*rad),ey=C0+lg*Math.cos(P.az*rad);
  g+=`<line x1="${C0}" y1="${C0}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" class="sombra"/><line x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${C0}" y2="${C0}" class="rayo"/>
   <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="15" class="halo"/><circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="9" class="astro"/>`}
 else g+=`<text x="${C0}" y="${C0+R-22}" class="noche">De noche · el sol está bajo el horizonte</text>`;
 return `<svg class="solsvg" id="solSvg" viewBox="0 0 360 360" role="img" aria-label="Recorrido del sol sobre tu huerto, visto desde arriba con el norte arriba">${g}</svg>`}
function solInfo(){const f=SIM.f||hoyF(),D=diaSol(f),ay=diaSol(otroDia(f,-1)),t=momento(D),P=posSol(t),hoy=f===hoyF();
 if(!D.sale||!D.pone)return '<p class="sub">No se pudo calcular el sol para esta fecha.</p>';
 const dif=Math.round((D.luz-ay.luz)*60);
 return `<div><small>${hoy?'Hoy':fechaTxt(f)}</small><b>${durTxt(D.luz)} de luz</b><span class="sub">${dif?Math.abs(dif)+' min '+(dif>0?'más':'menos')+' que el día anterior':'igual que el día anterior'}</span></div>
  <div><i class="pt sale"></i><span>Sale a las <b>${hm(new Date(D.sale.t))}</b> por el <b>${rumbo(D.sale.az)}</b> (${Math.round(D.sale.az)}°)</span></div>
  <div><i class="pt pone"></i><span>Se mete a las <b>${hm(new Date(D.pone.t))}</b> por el <b>${rumbo(D.pone.az)}</b> (${Math.round(D.pone.az)}°)</span></div>
  <div><i class="pt alto"></i><span>A las ${hm(new Date(D.alto.t))} sube a <b>${Math.round(D.alto.alt)}°</b> hacia el ${rumbo(D.alto.az)}</span></div>
  <div class="enhuerto">${P.alt>0?`A las <b>${hm(new Date(t))}</b> el sol está al ${rumbo(P.az)} a ${Math.round(P.alt)}° de altura: le pega ${lado(P.az)} de tu foto y la sombra cae ${lado(P.az+180)}.`:`El sol sale ${lado(D.sale.az)} de tu foto y se mete ${lado(D.pone.az)}.`}
   Las plantas altas (tomate, chile, frutales) van ${lado(0)} de la foto (el norte) para no taparle el sol a las bajitas.</div>`}
function solHTML(){const f=SIM.f||hoyF(),D=diaSol(f),ori=ORI(),hoy=hoyF(),diaN=Math.round((Date.parse(f)-Date.parse(f.slice(0,4)+'-01-01'))/864e5);
 const hora=SIM.hora!=null?SIM.hora:(momento(D)-D.m0)/36e5;
 return `<div class="solbox" id="solBox"><div id="solDib">${solSVG()}</div><div class="solinfo" id="solInfo">${solInfo()}</div></div>
 <div class="solctl">
  <span>Hora</span><div class="soltl" id="solTl" style="${tlVars(D)}"><input type="range" data-sol="hora" min="0" max="24" step="0.0833" value="${hora.toFixed(2)}" aria-label="Hora del día"><small class="tsa">☀ ${D.sale?hm(new Date(D.sale.t)):''}</small><small class="tpo">${D.pone?hm(new Date(D.pone.t)):''} ☾</small></div><b id="solHora">${hm(new Date(momento(D)))}</b>
  <span>Fecha</span><input type="range" data-sol="dia" min="0" max="364" step="1" value="${diaN}" aria-label="Día del año"><b id="solFecha">${f===hoy?'Hoy':fechaTxt(f)}</b>
  <span>Tu foto</span><input type="range" data-sol="ori" min="0" max="355" step="5" value="${ori}" aria-label="Hacia dónde apunta la parte de arriba de la foto"><b id="solOri">↑ ${rumbo(ori)}</b>
 </div>
 <div class="opts" style="margin:8px 0 2px"><button type="button" data-solbtn="play">${SIM.play?'■ Parar':'▶ Ver el día'}</button><button type="button" data-solbtn="ahora">Ahora</button><button type="button" data-solbtn="ver">Verano (21 jun)</button><button type="button" data-solbtn="inv">Invierno (21 dic)</button></div>
 <div class="sec">En la foto de tu huerto</div>
 <div class="opts" id="solCapas" role="group" aria-label="Qué ver en la foto"><button type="button" data-solcapa="sombras" aria-pressed="${SIM.capa==='sombras'}">◐ Sombras a esta hora</button><button type="button" data-solcapa="horas" aria-pressed="${SIM.capa==='horas'}">☀ Horas de sol del día</button></div>
 <div id="solCamas">${camasLista()}</div>
 <p class="sub" style="margin:4px 0 0">Mueve la hora y mira cómo se mueven las sombras en la foto de la izquierda. Arrastra sobre la línea del sol para moverlo. La flechita verde marca la parte de arriba de tu foto: gira "Tu foto" hasta que apunte hacia donde de verdad mira tu huerto (con la brújula del celular). ${ori?'':'Por ahora se supone que mira al norte.'}</p>`}
// redibuja solo el dibujo y los textos, sin tocar los controles que se están moviendo
function solRedibuja(){const dib=document.getElementById('solDib');if(!dib)return;const f=SIM.f||hoyF(),D=diaSol(f),ori=ORI();
 dib.innerHTML=solSVG();document.getElementById('solInfo').innerHTML=solInfo();
 const set=(id,t)=>{const e=document.getElementById(id);if(e)e.textContent=t};set('solHora',hm(new Date(momento(D))));set('solFecha',f===hoyF()?'Hoy':fechaTxt(f));set('solOri','↑ '+rumbo(ori));
 const hr=document.querySelector('[data-sol=hora]');if(hr&&document.activeElement!==hr)hr.value=((momento(D)-D.m0)/36e5).toFixed(2);
 const dr=document.querySelector('[data-sol=dia]');if(dr&&document.activeElement!==dr)dr.value=Math.round((Date.parse(f)-Date.parse(f.slice(0,4)+'-01-01'))/864e5);
 const pb=document.querySelector('[data-solbtn=play]');if(pb)pb.textContent=SIM.play?'■ Parar':'▶ Ver el día';
 const tl=document.getElementById('solTl');if(tl){tl.setAttribute('style',tlVars(D));tl.querySelector('.tsa').textContent='☀ '+(D.sale?hm(new Date(D.sale.t)):'');tl.querySelector('.tpo').textContent=(D.pone?hm(new Date(D.pone.t)):'')+' ☾'}
 document.querySelectorAll('[data-solcapa]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.solcapa===SIM.capa));
 const lc=document.getElementById('solCamas');if(lc)lc.innerHTML=camasLista();
 pintarFoto()}
// la foto grande se repinta una vez por cuadro aunque el control se mueva muy rápido
let pf=0;const pintarFoto=()=>{if(!pf)pf=requestAnimationFrame(()=>{pf=0;H().pintaCamas&&H().pintaCamas()})};
function solPara(){clearInterval(SIM.play);SIM.play=0}
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.sol;if(!k)return;const v=Number(e.target.value);
 if(k==='hora'){solPara();SIM.hora=v}
 else if(k==='dia'){const a=(SIM.f||hoyF()).slice(0,4),f=new Date(Date.UTC(+a,0,1+v)).toISOString().slice(0,10);SIM.f=f===hoyF()?null:f}
 else if(k==='ori')SIM.ori=v;
 solRedibuja()});
document.addEventListener('change',e=>{if(e.target.dataset&&e.target.dataset.sol==='ori'){const g=Number(e.target.value);SIM.ori=null;H().put('ajustes','orientacion',{grados:g})}});
document.addEventListener('click',e=>{const c=e.target.closest('[data-solcapa]');if(c){SIM.capa=c.dataset.solcapa;solRedibuja();H().pintaCamas&&H().pintaCamas();return}
 const b=e.target.closest('[data-solbtn]');if(!b)return;const k=b.dataset.solbtn,a=hoyF().slice(0,4);
 if(k==='play'){if(SIM.play){solPara()}else{const D=diaSol(SIM.f||hoyF());if(!D.sale)return;let h=(D.sale.t-D.m0)/36e5-.25;const fin=(D.pone.t-D.m0)/36e5+.25;
  SIM.play=setInterval(()=>{h+=.05;SIM.hora=h;if(h>=fin){solPara();SIM.hora=null}solRedibuja()},40)}}
 else{solPara();if(k==='ahora'){SIM.f=null;SIM.hora=null}else{SIM.f=a+(k==='ver'?'-06-21':'-12-21');SIM.hora=null}}
 solRedibuja()});
// arrastrar el dedo o el ratón sobre el camino del sol mueve la hora
{let arr=false;const mover=e=>{const sv=e.target.closest&&e.target.closest('#solSvg');if(!sv)return;const r=sv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*360,y=(e.clientY-r.top)/r.height*360;
  const D=diaSol(SIM.f||hoyF());let best=null,bd=1e9;for(const p of D.pts){if(p.alt<=0)continue;const[px,py]=xy(p.az,p.alt),d=(px-x)**2+(py-y)**2;if(d<bd){bd=d;best=p}}
  if(best&&bd<40*40){solPara();SIM.hora=(best.t-D.m0)/36e5;solRedibuja()}};
 document.addEventListener('pointerdown',e=>{if(e.target.closest&&e.target.closest('#solSvg')){arr=true;mover(e)}});
 document.addEventListener('pointermove',e=>{if(arr)mover(e)});
 document.addEventListener('pointerup',()=>arr=false);document.addEventListener('pointercancel',()=>arr=false)}

// ===== Sombras y horas de sol sobre la foto del huerto =====
// Altura aproximada (m) de lo que crece en cada cama y de las áreas: lo alto da sombra a lo bajo.
const ALTO={limon:2.5,mango:3,naranja:2.5,aguacate:3,tomate:1.4,pepino:1.5,chile:.9,calabacita:.7,papa:.6,cebolla:.5,cebolla_morada:.5,cebolla_cambray:.4,cilantro:.4,zanahoria:.35,espinaca:.3,lechuga:.3,lechuga_romana:.35,lechuga_bola:.35,rabano:.25,fresa:.2,apio:.5,brocoli:.6,chile_serrano:.9};
const ALTO_AREA={casa:3.5,bodega:2.5,agua:1.6,otro:1};
// horas de sol directo que pide cada cultivo como mínimo
const PIDE={tomate:6,chile:6,calabacita:6,pepino:6,fresa:6,limon:6,mango:6,naranja:6,aguacate:6,papa:6,cebolla:6,cebolla_morada:6,cebolla_cambray:5,zanahoria:5,rabano:4,lechuga:4,lechuga_romana:4,lechuga_bola:4,espinaca:4,cilantro:4,apio:5,brocoli:6,chile_serrano:6};
const HOJA=/lechuga|espinaca|cilantro/;
const esArea=b=>b.tipo&&b.tipo!=='cultivo';
const altoDe=b=>esArea(b)?(ALTO_AREA[b.tipo]||1):b.cultivo?(ALTO[b.cultivo]??.5):.1;
const momentoSel=()=>momento(diaSol(SIM.f||hoyF()));
// tamaño real de la foto en metros: se supone que una cama mide 1.2 m de ancho
function escala(){const h=H(),ar=h.foto().ar,cs=h.S.camas.filter(b=>!esArea(b)).map(b=>Math.min(b.w,b.h/ar)).sort((a,b)=>a-b);const W=1.2/(cs.length?cs[cs.length>>1]:.15);return{W,H:W/ar}}
// cuánto se corre la sombra (en fracciones de la foto) de algo de `alto` metros con el sol en P
function corre(P,alto,E){const L=Math.min(40,alto/Math.tan(Math.max(P.alt,1.5)*rad)),t=(P.az+180-ORI())*rad;return[L*Math.sin(t)/E.W,-L*Math.cos(t)/E.H]}
function envolvente(P){P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const lo=[],up=[];
 for(const p of P){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}
 for(const p of P.reverse()){while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}return lo.slice(0,-1).concat(up.slice(0,-1))}
const esquinas=b=>[[b.x,b.y],[b.x+b.w,b.y],[b.x+b.w,b.y+b.h],[b.x,b.y+b.h]];
const sombraDe=(b,[dx,dy])=>{const c=esquinas(b);return envolvente(c.concat(c.map(([x,y])=>[x+dx,y+dy])))};
function dentro([px,py],pl){let d=false;for(let i=0,j=pl.length-1;i<pl.length;j=i++){const[xi,yi]=pl[i],[xj,yj]=pl[j];if((yi>py)!==(yj>py)&&px<(xj-xi)*(py-yi)/(yj-yi)+xi)d=!d}return d}
// ¿qué parte de la cama b (0 a 1) le da el sol en P? Solo dan sombra las cosas más altas que sus plantas.
function luzCama(b,P,E,cs){const hb=altoDe(b),pts=[[.5,.5],[.2,.2],[.8,.2],[.2,.8],[.8,.8]].map(([u,w])=>[b.x+u*b.w,b.y+w*b.h]);
 const pl=cs.filter(o=>o!==b&&altoDe(o)>hb+.05).map(o=>sombraDe(o,corre(P,altoDe(o)-hb,E)));return pts.filter(p=>!pl.some(q=>dentro(p,q))).length/pts.length}
// horas de sol directo de cada cama en el día elegido (cada 10 min), guardadas mientras nada cambie
let HC={k:''};
function horasSol(){const cs=H().S.camas,f=SIM.f||hoyF(),k=f+'|'+ORI()+'|'+cs.map(b=>[b.id,b.x,b.y,b.w,b.h,b.cultivo,b.tipo].join()).join(';');if(HC.k===k)return HC.v;
 const D=diaSol(f),E=escala(),v={};cs.forEach(b=>v[b.id]=0);
 D.pts.forEach((P,i)=>{if(i%5||P.alt<=2)return;cs.forEach(b=>{if(!esArea(b))v[b.id]+=luzCama(b,P,E,cs)/6})});
 HC={k,v};return v}
const colHoras=h=>h<3?'#6b7cff':h<5?'#7cc8ff':h<7?'#ffd84a':'#ff9a3c';
// color y etiqueta de cada cama en la foto (modo Clima)
function camaSol(b){if(esArea(b))return{col:'#e2cfa8',extra:''};
 if(SIM.capa==='horas'){const h=horasSol()[b.id]||0;return{col:colHoras(h),extra:'☀ '+H().num(h,1)+' h'}}
 const P=posSol(momentoSel());if(P.alt<=0)return{col:'#8a96c8',extra:'de noche'};
 const l=luzCama(b,P,escala(),H().S.camas);return l>.6?{col:'#ffd84a',extra:'☀ sol'}:l>0?{col:'#f2b84b',extra:'◑ media sombra'}:{col:'#8a96c8',extra:'◐ sombra'}}
// capa sobre la foto: sombras a esa hora (sin tapar la cama que la hace) o mapa de horas de sol
function sombrasSVG(){const cs=H().S.camas,sv=x=>`<svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">${x}</svg>`,n=x=>x.toFixed(4);
 if(SIM.capa==='horas'){const v=horasSol();return sv(cs.filter(b=>!esArea(b)).map(b=>`<rect x="${n(b.x)}" y="${n(b.y)}" width="${n(b.w)}" height="${n(b.h)}" fill="${colHoras(v[b.id]||0)}" opacity=".45"/>`).join(''))}
 const P=posSol(momentoSel());if(P.alt<=0)return sv('<rect width="1" height="1" fill="#0a1030" opacity=".5"/>');
 const E=escala(),ds=cs.map(b=>{const h=sombraDe(b,corre(P,altoDe(b),E));return 'M'+h.map(p=>n(p[0])+','+n(p[1])).join('L')+'Z M'+esquinas(b).map(p=>n(p[0])+','+n(p[1])).join('L')+'Z'});
 const calido=P.alt<20?(20-P.alt)/20*.3:0;
 return sv(`${calido?`<rect width="1" height="1" fill="#ff9a3c" opacity="${calido.toFixed(2)}"/>`:''}<g fill="#050a1c" opacity=".42">${ds.map(d=>`<path d="${d}" fill-rule="evenodd"/>`).join('')}</g>`)}
// tono de la luz sobre la foto según la altura del sol
function luz(){const P=posSol(momentoSel());return P.alt<=0?'rgba(40,55,140,.32)':P.alt<12?'rgba(255,160,80,.2)':'transparent'}
// brújula en la esquina de la foto: dónde está el norte y de dónde viene el sol
function rosa(){const t=momentoSel(),P=posSol(t),o=ORI();
 return `<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="30" class="rf"/><g transform="rotate(${-o} 40 40)"><path d="M40 14L45 40H35Z" fill="#ff6b6b"/><path d="M40 66L45 40H35Z" fill="rgba(255,255,255,.5)"/><text x="40" y="9" text-anchor="middle" class="rn">N</text></g>
  ${P.alt>0?`<g transform="rotate(${(P.az-o).toFixed(1)} 40 40)"><line x1="40" y1="40" x2="40" y2="12" stroke="#ffd25a" stroke-width="2" stroke-dasharray="3 3"/><circle cx="40" cy="10" r="7" fill="#ffd25a" stroke="#fff3c4" stroke-width="1.5"/></g>`:''}<circle cx="40" cy="40" r="3" fill="#eef5e9"/></svg><b>${P.alt>0?'☀':'☾'} ${hm(new Date(t))}</b>`}
// pinta la barra de hora: noche, amanecer, día, atardecer
function tlVars(D){if(!D.sale||!D.pone)return '';const p=t=>((t-D.m0)/864e5*100).toFixed(1)+'%';return `--sa:${p(D.sale.t)};--pu:${p(D.pone.t)}`}
// lista: qué cultivos no reciben el sol que piden
function camasLista(){const h=H(),v=horasSol(),f=SIM.f||hoyF(),mes=+f.slice(5,7);
 const cb=h.S.camas.filter(b=>!esArea(b)&&b.cultivo&&PIDE[b.cultivo]);if(!cb.length)return '';
 const poco=cb.filter(b=>v[b.id]<PIDE[b.cultivo]-.25).sort((a,b)=>(v[a.id]-PIDE[a.cultivo])-(v[b.id]-PIDE[b.cultivo]));
 const calor=mes>=5&&mes<=9,hojas=calor?cb.filter(b=>HOJA.test(b.cultivo)&&v[b.id]>7):[];
 const ley=`<div class="hleg" style="margin:2px 0 8px">${[['#6b7cff','menos de 3 h'],['#7cc8ff','3 a 5 h'],['#ffd84a','5 a 7 h'],['#ff9a3c','7 h o más']].map(([c,t])=>`<span><i style="background:${c}"></i>${t}</span>`).join('')}</div>`;
 return `${SIM.capa==='horas'?ley:''}<div class="solres ${poco.length?'mal':'bien'}"><b>${cb.length-poco.length} de ${cb.length} camas</b> reciben el sol que piden ${f===hoyF()?'hoy':'el '+fechaTxt(f)}.</div>
 ${poco.length?`<div class="blist">${poco.map(b=>`<button type="button" data-bed="${h.esc(b.id)}"><span><span class="zdot" style="background:${colHoras(v[b.id])}"></span>${h.esc(h.cname(b.cultivo))} <span class="sub">${h.esc(b.nombre)}</span></span><span class="chip c-warn">${h.num(v[b.id],1)} h · pide ${PIDE[b.cultivo]}+</span></button>`).join('')}</div>`:''}
 ${hojas.length?`<p class="sub" style="margin:8px 0 0">☀ De mayo a septiembre el sol de la tarde en ${h.esc(h.LUGAR.nombre)} quema las hojas: ${hojas.map(b=>h.esc(h.cname(b.cultivo).toLowerCase())).join(', ')} agradecen malla sombra del lado poniente después de las 2 pm.</p>`:''}
 <p class="sub" style="margin:6px 0 0;font-size:12px">Cálculo aproximado: alturas típicas de cada cultivo y camas de 1.2 m de ancho.</p>`}
window.CLIMA={panel,sol,datos,posSol,diaSol,camaSol,sombrasSVG,rosa,luz,horasSol};
// clima.js carga después del primer dibujo: si la app abrió en modo Clima, repinta ya con sombras
H().render();
}
