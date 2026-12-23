// Paneles junto a la foto: modo Riego, resumen General, modo Salud y detalle de cada cama.
// Se carga como script normal: comparte nombres con los demás archivos de js/app/ (ver index.html).

// ===== Panel del modo Riego =====
const UMBRAL=35; // % de humedad del suelo abajo del cual conviene regar
function lluviaPronto(){if(!WX||!WX.daily)return null;const d=WX.daily;for(let i=0;i<2;i++){if((d.precipitation_sum[i]||0)>=5||(d.precipitation_probability_max[i]||0)>=60)return{i,mm:d.precipitation_sum[i]||0,p:d.precipitation_probability_max[i]||0}}return null}
function humZona(z){const h=haNum(z.haH);if(h!=null)return{v:h,vivo:true};const l=lastLectura('humedad');
 // una lectura a mano vale mientras sea reciente y no se haya regado después: la tierra cambia
 if(!l||daysBetween(l.fecha,today())>3||S.riegos.some(r=>r.zona==z.n&&r.fecha>l.fecha))return null;return{v:Number(l.humedad),vivo:false,f:l.fecha}}
// nivel del tinaco: el sensor en vivo, o el último que anotaste a mano
function nivelTinaco(){const h=haNum(sens().nivel);if(h!=null)return{v:h,vivo:true};const l=lastLectura('nivel');return l?{v:Number(l.nivel),vivo:false,f:l.fecha,viejo:daysBetween(l.fecha,today())>7}:null}
// dibujo grande del tinaco: agua con olas y burbujas, regla de nivel y tubo hacia las plantas
const TQ_TOP=44,TQ_BOT=172;const tqY=lv=>(TQ_BOT-(TQ_BOT-TQ_TOP)*Math.max(0,Math.min(100,lv))/100).toFixed(1);
function tinacoSVG(lv,on){const y=tqY(lv!=null?lv:50),col=lv==null?'#5b7f99':'#4fb3ff';
 return `<svg class="tqsvg ${on?'fluye':''}" viewBox="0 0 330 200" role="img" aria-label="Tinaco ${lv!=null?'al '+num(lv)+'%':'sin medir'}">
 <defs><linearGradient id="tqAgua" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".95"/><stop offset="1" stop-color="#1a5c96"/></linearGradient>
  <linearGradient id="tqCuerpo" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0f1c24"/><stop offset=".45" stop-color="#2b4352"/><stop offset="1" stop-color="#0f1c24"/></linearGradient>
  <clipPath id="tqDentro"><rect x="38" y="${TQ_TOP}" width="104" height="${TQ_BOT-TQ_TOP}" rx="16"/></clipPath></defs>
 <path d="M0 186h330" stroke="#5a4325" stroke-width="6" stroke-linecap="round"/>
 <rect x="30" y="36" width="120" height="144" rx="22" fill="url(#tqCuerpo)" stroke="#7cc8ff" stroke-opacity=".5" stroke-width="2"/>
 <ellipse cx="90" cy="34" rx="44" ry="9" fill="#2b4352" stroke="#7cc8ff" stroke-opacity=".5" stroke-width="2"/><rect x="74" y="18" width="32" height="14" rx="4" fill="#3c5a6d"/>
 <g clip-path="url(#tqDentro)"><rect x="38" y="${TQ_TOP}" width="104" height="${TQ_BOT-TQ_TOP}" fill="rgba(0,0,0,.35)"/>
  <g class="tq-agua${lv==null?' fantasma':''}" style="--y:${y}px"><g class="tq-ola1"><path d="M-80 0 q13 -7 26 0 t26 0 t26 0 t26 0 t26 0 t26 0 t26 0 t26 0 t26 0 t26 0 V200 H-80Z" fill="url(#tqAgua)"/></g>
   <g class="tq-ola2"><path d="M-80 5 q13 -6 26 0 t26 0 t26 0 t26 0 t26 0 t26 0 t26 0 t26 0 t26 0 t26 0 V200 H-80Z" fill="${col}" opacity=".35"/></g>
   ${lv!==0?`<g class="tq-burb" fill="#d9f0ff"><circle cx="58" cy="120" r="2.4"/><circle cx="92" cy="140" r="1.8"/><circle cx="118" cy="128" r="2.2"/><circle cx="76" cy="150" r="1.5"/></g>`:''}</g></g>
 <g stroke="#cfe9ff" stroke-opacity=".55">${[0,25,50,75,100].map(p=>`<path d="M150 ${tqY(p)}h${p%50?6:10}" stroke-width="1.5"/>`).join('')}</g>
 <g fill="#9fb7c6" font-size="9" font-family="Inter,sans-serif">${[50,100].map(p=>`<text x="164" y="${(+tqY(p)+3).toFixed(1)}">${p}%</text>`).join('')}</g>
 <text class="tq-num" x="90" y="112" text-anchor="middle" font-family="Manrope,sans-serif" font-weight="800" font-size="30" fill="#fff">${lv!=null?num(lv)+'%':'?'}</text>
 <path class="tq-tubo" d="M150 168 H205 V150 H250 V168 H296" fill="none" stroke="#3c5a6d" stroke-width="7" stroke-linejoin="round"/>
 <path class="tq-flujo" d="M150 168 H205 V150 H250 V168 H296" fill="none" stroke="#7cc8ff" stroke-width="3" stroke-dasharray="6 9" stroke-linejoin="round"/>
 <rect x="196" y="140" width="24" height="20" rx="4" fill="#2b4352" stroke="#7cc8ff" stroke-opacity=".6"/><circle cx="208" cy="150" r="5" fill="none" stroke="#9fd3ff" stroke-width="1.5" class="tq-bomba"/>
 <text x="208" y="134" text-anchor="middle" fill="#9fb7c6" font-size="8.5" font-family="Inter,sans-serif">bomba</text>
 <g class="tq-gotas" fill="#7cc8ff"><path d="M300 172c0 0-3 4-3 6a3 3 0 0 0 6 0c0-2-3-6-3-6Z"/><path d="M310 168c0 0-3 4-3 6a3 3 0 0 0 6 0c0-2-3-6-3-6Z"/></g>
 <g class="tq-mata"><path d="M308 186v-14" stroke="#3fae4a" stroke-width="3" stroke-linecap="round"/><path d="M308 176c0-7-5-10-11-10 0 6 5 10 11 10Z" fill="#5fd07e"/><path d="M308 173c0-6 4-9 10-9 0 6-4 9-10 9Z" fill="#c6f36b"/></g>
 </svg>`}
function tinaco(){const cT=S.camas.find(x=>x.tipo==='agua');const cap=cT&&cT.capacidad||0;const N=nivelTinaco();const lv=N?N.v:null;
 const t=today();const dias=[...Array(7)].map((_,i)=>{const d=ymd(addD(parse(t),i-6));return{d,l:S.riegos.filter(r=>r.fecha===d).reduce((a,r)=>a+Number(r.litros||0),0)}});
 const tot=dias.reduce((a,x)=>a+x.l,0),prom=tot/7;return{cap,lv,N,dias,tot,prom,quedan:lv!=null&&cap&&prom>0&&!(N.f&&daysBetween(N.f,t)>2)?lv/100*cap/prom:null}}
function riegoPanel(){const ZS=zonas(),T=tinaco(),ll=lluviaPronto();
 // cada zona: los dibujos de lo que tiene, una gota que se llena y cuándo le toca
 const GOTA='M12 2C12 2 3 13 3 19a9 9 0 0 0 18 0C21 13 12 2 12 2Z';
 const gota=(pct,k,col)=>`<svg viewBox="0 0 24 30" class="gota" aria-hidden="true"><defs><clipPath id="gc${k}"><path d="${GOTA}"/></clipPath></defs><path d="${GOTA}" fill="rgba(124,200,255,.1)"/><g clip-path="url(#gc${k})"><g class="gnivel" style="--h:${(28*pct/100).toFixed(1)}px"><rect x="0" y="${(30-28*pct/100).toFixed(1)}" width="24" height="30" fill="${col}"/></g></g><path d="${GOTA}" fill="none" stroke="${col}" stroke-width="1.6"/></svg>`;
 const sedZ=z=>{const h=humZona(z);return !valveOn(z)&&((h&&h.v<(Number(z.umbral)||UMBRAL))||zoneState(z).atr)};
 const urge=ZS.filter(sedZ);
 const tarjetas=[...urge,...ZS.filter(z=>!sedZ(z))].map((z,i)=>{const h=humZona(z),on=valveOn(z),zs=zoneState(z),u=Number(z.umbral)||UMBRAL;const seca=h&&h.v<u;const nx=proxRiegos(z,8)[0];
  const ps=plantasZona(z),vivo=VIVO&&VIVO.n==z.n;
  // sin sensor, la gota dice qué tan reciente fue el riego: hoy llena, ayer 2/3, antier 1/3
  const pct=h?h.v:on?100:zs.ur?Math.max(8,100-zs.hace*34):8;
  const est=on?['Regando','c-water']:seca?['Tierra seca','c-bad']:zs.atr?['Lleva '+zs.hace+' días sin agua','c-warn']:null;const ur=sedZ(z);
  const agua=h?`Tierra al ${num(h.v)}%${h.vivo?'':' (a mano)'}`:zs.ur?(zs.hace===0?'Regada hoy':zs.hace===1?'Regada ayer':'Regada hace '+zs.hace+' días'):'Sin riegos anotados';
  const linea=vivo?`<b>Regando</b> · quedan <b data-vivo-t>${mmss(VIVO.fin-Date.now())}</b>`:on?'<b>Regando</b> con la llave':esc(agua)+(nx?' · le toca <b>'+esc(relDia(nx))+' '+esc(z.hora)+'</b>':'');
  return `<div class="zcard ${on?'on':''} ${ur?'sed':'ok'}" style="--zc:${zcol(z.n)};--i:${i}">
   <button type="button" class="zc-main" data-area="z:${z.n}" aria-label="Zona ${z.n}, ${esc(zNom(z))}: verla en la foto">
    ${ur?'<span class="zc-urge">Hay que regar</span>':''}<span class="zc-head"><span class="znum">${z.n}</span><span class="zc-n">${esc(zNom(z))}<small>Zona ${z.n}${est?` · <em class="${est[1]}">${est[0]}</em>`:''}</small></span>${gota(pct,'z'+z.n,seca?'var(--coral)':'var(--water)')}</span>
    <span class="zplantas">${ps.map(c=>`<span>${window.DIBUJO?DIBUJO(c.id):''}${esc(c.nombre)}</span>`).join('')||'<span>Sin plantas</span>'}</span>
    <span class="zc-a">${linea}</span>${vivo?`<span class="zc-prog" data-vivo-p style="--p:${((Date.now()-VIVO.ini)/(VIVO.fin-VIVO.ini)*100).toFixed(1)}"><i></i></span>`:''}</button>
   <div class="zc-acc">${on?`<button type="button" class="zc-stop" data-parar="${z.n}">Detener</button>`:`<button type="button" class="${ur?'go':'zc-r'}" data-regar="${z.n}"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 3S5 11 5 15a7 7 0 0 0 14 0c0-4-7-12-7-12Z" fill="currentColor"/></svg>Regar ${esc(zNom(z))}</button>`}<button type="button" class="x zc-h" data-zone="${z.n}" aria-label="Horario de la zona ${z.n}" title="Horario"><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>Horario</span></button></div></div>`}).join('');
 // lo más importante arriba: el próximo riego (o que viene lluvia), con dibujo animado
 const regando=ZS.find(valveOn);
 const prox=ZS.map(z=>({z,d:proxRiegos(z,8)[0]})).filter(x=>x.d).sort((a,b)=>a.d-b.d)[0];
 const hoyN=ZS.filter(z=>proxRiegos(z,1).length).length;
 const REGADERA=`<svg class="regadera" viewBox="0 0 120 84" aria-hidden="true"><g class="lata"><path d="M40 34c0-15 26-15 26 0" stroke="#5aa9e6" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="30" y="32" width="46" height="34" rx="9" fill="#7cc8ff"/><rect x="34" y="38" width="12" height="20" rx="5" fill="#fff" opacity=".3"/><path d="M74 48l24-15" stroke="#7cc8ff" stroke-width="6" stroke-linecap="round"/><rect x="94" y="25" width="11" height="13" rx="3" fill="#5aa9e6" transform="rotate(-32 99 31)"/></g><g class="gotas" fill="#7cc8ff"><path d="M104 44c0 0-3 4-3 6a3 3 0 0 0 6 0c0-2-3-6-3-6Z"/><path d="M111 40c0 0-3 4-3 6a3 3 0 0 0 6 0c0-2-3-6-3-6Z"/><path d="M98 48c0 0-3 4-3 6a3 3 0 0 0 6 0c0-2-3-6-3-6Z"/></g><path d="M84 80h34" stroke="#7a5a2a" stroke-width="4" stroke-linecap="round"/><g class="matas"><path d="M101 78V68" stroke="#3fae4a" stroke-width="2.4" stroke-linecap="round"/><path d="M101 70c0-5-4-8-9-8 0 5 4 8 9 8Z" fill="#5fd07e"/><path d="M101 69c0-4 3-7 8-7 0 5-3 7-8 7Z" fill="#c6f36b"/></g></svg>`;
 const NUBE=`<svg class="regadera nube" viewBox="0 0 120 84" aria-hidden="true"><path d="M30 46a14 14 0 0 1 4-27 20 20 0 0 1 38-2 15 15 0 0 1 16 29Z" fill="#cfe3f5"/><g class="gotas lluvia" fill="#7cc8ff"><path d="M40 54c0 0-3 4-3 6a3 3 0 0 0 6 0c0-2-3-6-3-6Z"/><path d="M58 56c0 0-3 4-3 6a3 3 0 0 0 6 0c0-2-3-6-3-6Z"/><path d="M76 54c0 0-3 4-3 6a3 3 0 0 0 6 0c0-2-3-6-3-6Z"/></g></svg>`;
 const hero=ll?`<div class="rhero lluvia"><div><span>Se espera lluvia</span><b>No riegues ${ll.i?'mañana':'hoy'}</b><small>${ll.mm?num(ll.mm,1)+' mm':''}${ll.mm&&ll.p?' · ':''}${ll.p?ll.p+'% de probabilidad':''} · si la llave está programada, puedes saltar ese riego.</small></div>${NUBE}</div>`
  :VIVO&&zonas().some(z=>z.n==VIVO.n)?(()=>{const z=zona(VIVO.n);return `<div class="rhero on vivo" style="--zc:${zcol(z.n)}"><div><span>Regando ahora · Zona ${z.n}</span><b>${esc(zNom(z))}</b><span class="rh-t" data-vivo-t>${mmss(VIVO.fin-Date.now())}</span><small>${esc(plantasZona(z).map(c=>c.nombre).join(', ')||'')}</small><span class="zc-prog" data-vivo-p style="--p:${((Date.now()-VIVO.ini)/(VIVO.fin-VIVO.ini)*100).toFixed(1)}"><i></i></span><button type="button" class="zc-stop" data-parar="${z.n}">Detener</button></div>${REGADERA}</div>`})()
  :urge.length?`<div class="rhero sed" style="--zc:${zcol(urge[0].n)}"><div><span>${urge.length>1?'Hay '+urge.length+' zonas por regar':'Hay que regar'}</span><b>Zona ${urge[0].n} · ${esc(zNom(urge[0]))}</b><small>${esc(plantasZona(urge[0]).map(c=>c.nombre).join(', '))}</small><button type="button" class="go" data-regar="${urge[0].n}">Regar ${esc(zNom(urge[0]))}</button></div>${REGADERA}</div>`
  :regando?`<div class="rhero on"><div><span>Ahora mismo</span><b>Regando ${esc(regando.nombre.split('·').pop().trim())}</b><small>${num(regando.minutos)} min de programa</small></div>${REGADERA}</div>`
  :prox?`<div class="rhero"><div><span>Todo al día · próximo riego</span><b><span class="cap">${esc(relDia(prox.d))}</span> a las ${esc(prox.z.hora)}</b><small>${esc(prox.z.nombre.split('·').pop().trim())} · ${num(prox.z.minutos)} min${prox.z.flujo?' · unos '+num(prox.z.minutos*prox.z.flujo)+' L':''}${hoyN>1?' · hoy riegan '+hoyN+' zonas':''}</small></div>${REGADERA}</div>`
  :`<div class="rhero"><div><span>Riego</span><b>Sin programa</b><small>Toca una zona para ponerle días y hora.</small></div>${REGADERA}</div>`;
 const todosSin=ZS.every(z=>!humZona(z));
 const N=T.N,lvv=N?N.v:null;const est=lvv==null?['Sin medir','']:N.viejo?['Mídelo otra vez','c-warn']:lvv>=85?['Lleno','c-water']:lvv>=40?['Bien','c-ok']:lvv>=20?['Bajo','c-warn']:['Muy bajo','c-bad'];
 const hace=N&&N.f?daysBetween(N.f,today()):null;
 const regAhora=ZS.some(valveOn);
 const tqCard=`<div class="tqcard ${lvv!=null&&lvv<20?'mal':lvv!=null&&lvv<40?'bajo':''}">${tinacoSVG(lvv,regAhora)}<div class="tqc-i"><span class="tqc-h">Tinaco${T.cap?' · '+num(T.cap)+' L':''} <span class="chip ${est[1]}">${est[0]}</span></span>
  <b>${lvv!=null?num(lvv)+'%':'¿Qué nivel tiene?'}</b>
  <small>${lvv!=null&&T.cap?'Quedan unos '+num(lvv/100*T.cap)+' L':''}${T.quedan!=null?' · alcanza para <strong>'+num(T.quedan)+' días</strong>':''}${lvv==null?'Anótalo a ojo o conecta el sensor de nivel.':''}</small>
  <small class="tqc-f">${N?(N.vivo?'<span class="pulse on"></span> Sensor en vivo':'Anotado '+(hace===0?'hoy':hace===1?'ayer':'hace '+hace+' días')):'Sin sensor todavía'}</small>
  ${N&&N.vivo?'':`<label class="tqc-r"><span>Mueve para anotar el nivel</span><input type="range" min="0" max="100" step="5" value="${lvv!=null?lvv:50}" data-nivel-r aria-label="Nivel del tinaco en porcentaje"></label><button type="button" class="go" data-nivel-ok>Guardar nivel</button>`}</div></div>`;
 const mx=Math.max(1,...T.dias.map(x=>x.l));
 const lit=`<div class="lweek">${T.dias.map((x,i)=>{const d=parse(x.d);return `<div title="${fmtD(x.d)}: ${num(x.l)} L"><b>${x.l?num(x.l):''}</b><i style="height:${x.l/mx*100}%" class="${i===6?'hoy':''}"></i><small>${DIAS[d.getDay()].slice(0,2)}</small></div>`}).join('')}</div>`;
 const lv=T.lv;
 const tank=`<svg class="tank" viewBox="0 0 90 110" aria-label="Nivel del tinaco"><defs><clipPath id="tq"><rect x="8" y="10" width="74" height="92" rx="12"/></clipPath></defs>
  <rect x="8" y="10" width="74" height="92" rx="12" fill="rgba(255,255,255,.06)" stroke="rgba(255,255,255,.35)" stroke-width="2"/><rect x="30" y="3" width="30" height="9" rx="3" fill="rgba(255,255,255,.3)"/>
  ${lv!=null?`<g clip-path="url(#tq)"><g class="agua" style="--y:${(102-92*lv/100).toFixed(1)}px"><path class="ola" d="M-80 0 Q-60 -6 -40 0 T0 0 T40 0 T80 0 T120 0 T160 0 V120 H-80Z" fill="rgba(124,200,255,.85)"/><path class="ola o2" d="M-80 3 Q-60 -3 -40 3 T0 3 T40 3 T80 3 T120 3 T160 3 V120 H-80Z" fill="rgba(124,200,255,.45)"/></g></g>`:''}
  <text x="45" y="62" text-anchor="middle" font-family="Manrope,sans-serif" font-weight="700" font-size="17" fill="#eef5e9">${lv!=null?num(lv)+'%':'?'}</text></svg>`;
 return `<h3>Riego <span class="chip ${HA.ok?'c-ok':''}">${HA.ok?'<span class="pulse on"></span>En vivo':'Llave programada'}</span></h3>
 ${hero}
 ${tqCard}
 <div class="sec">Tus zonas <span class="sub" style="margin:0;font-weight:500">· ${urge.length?urge.length===1?'1 necesita agua':urge.length+' necesitan agua':'ninguna necesita agua ahora'}</span></div><div class="zcards">${tarjetas}</div>
 ${todosSin?'<p class="sub nota">La gota se llena cuando la zona se riega y se vacía con los días. Con sensores de humedad mostrará qué tan mojada está la tierra.</p>':''}
 <div class="rgrid"><div><div class="sec">Agua esta semana${S.riegos.length?' <button type="button" class="x rg-ver" data-registros="riegos">Ver y corregir</button>':''}</div>${T.tot?lit+`<div class="lines">${num(T.tot)} L en 7 días · ${num(T.prom)} L por día</div>`:'<div class="lines">Aún no hay riegos anotados esta semana.</div>'}</div>
  </div>`}

// ===== Modo General: saludo y la lista de lo que toca hoy =====
// Cada renglón lleva a donde se resuelve (una cama, un modo o la ficha del cultivo).
function pendientesHoy(){const ZS=zonas(),t=today(),now=new Date(),out=[];
 const cb=S.camas.filter(x=>!isArea(x)&&x.cultivo);const ll=lluviaPronto();
 ZS.forEach(z=>{const h=humZona(z);if(h&&h.v<(Number(z.umbral)||UMBRAL))out.push({p:0,col:'var(--coral)',t:'Riega '+z.nombre.split('·').pop().trim(),s:'La tierra está en '+num(h.v)+'%',chip:'Seca',cc:'c-bad',a:`data-area="z:${z.n}"`})});
 {const T=tinaco();if(T.lv!=null&&T.lv<25&&!T.N.viejo)out.push({p:0,col:'var(--coral)',t:'El tinaco está bajo',s:'Al '+num(T.lv)+'%'+(T.quedan!=null?' · alcanza para '+num(T.quedan)+' días':''),chip:'Llénalo',cc:'c-bad',a:'data-ir="riego"'})}
 if(ll)out.push({p:1,col:'var(--water)',t:'No riegues '+(ll.i?'mañana':'hoy'),s:'Se espera lluvia'+(ll.mm?' · '+num(ll.mm,1)+' mm':'')+(ll.p?' · '+ll.p+'%':''),chip:'Lluvia',cc:'c-water',a:'data-ir="riego"'});
 const orden={enferma:0,plaga:1,estres:2};
 cb.filter(x=>x.salud&&x.salud!=='sana').sort((a,b)=>orden[a.salud]-orden[b.salud]).forEach(x=>out.push({p:2,col:SAL[x.salud][1],t:'Revisa '+cname(x.cultivo).toLowerCase(),s:x.nombre+(x.nota?' · '+x.nota:''),chip:SAL[x.salud][0],cc:x.salud==='estres'?'c-warn':'c-bad',a:`data-bed="${esc(x.id)}"`}));
 const atr=ZS.filter(z=>zoneState(z).atr);atr.forEach(z=>out.push({p:3,col:'var(--amber)',t:'Riego atrasado en '+z.nombre.split('·').pop().trim(),s:'Revisa la llave o anota el riego',chip:'Atrasado',cc:'c-warn',a:`data-area="z:${z.n}"`}));
 S.tareas.filter(x=>!x.hecha&&!x.ejemplo&&x.vence&&x.vence<=t).forEach(x=>out.push({p:3,col:'var(--amber)',t:x.texto,s:x.vence<t?'Era para el '+fmtD(x.vence):'Para hoy',chip:'Tarea',cc:'c-warn',a:`data-tarea="${esc(x.id)}"`}));
 // cosechas: una línea por cultivo listo o en temporada
 // (lo mismo que dice la pestaña Cosecha, y solo en su día: sábado todo, miércoles lo que crece rápido)
 if(window.METAS&&window.PLANTAS){const Q=METAS.cosechaHoy();
  // muchas a la vez van en un solo renglón, para que la lista quepa en la pantalla
  if(Q.hoy.length>4)out.push({p:4,ic:Q.hoy[0].id,col:'var(--lime)',t:'Hoy cosecha '+Q.hoy.length+' cultivos',s:Q.hoy.map(x=>cname(x.id).toLowerCase()).join(', '),chip:'Listos',cc:'c-ok',a:'data-ir="cosechar"'});
  else Q.hoy.forEach(x=>out.push({p:4,ic:x.id,col:'var(--lime)',t:'Cosecha '+cname(x.id).toLowerCase(),s:(x.n&&!x.arbol?x.n+' ':'')+x.donde,chip:'Lista',cc:'c-ok',a:'data-ir="cosechar"'}));
  if(Q.luego.length)out.push({p:5,ic:Q.luego[0].id,col:'var(--lime)',t:Q.luego.length+(Q.luego.length===1?' cultivo listo':' cultivos listos')+' para el '+Q.dia,s:Q.luego.map(x=>cname(x.id).toLowerCase()).join(', '),chip:'Listas',cc:'',a:'data-ir="cosechar"'});
  PLANTAS.avisos().forEach(x=>out.push({p:3,ic:x.id,col:'var(--amber)',t:x.t,s:x.s,chip:x.chip,cc:'c-warn',a:x.a}))}
 // árboles en temporada: pide ver la fruta (los jóvenes solo si ya anotaste flor o fruta)
 S.cultivos.filter(c=>c.tipo==='perenne'&&Number(c.arboles)&&enTemporada(c)&&frutaDe(c)!=='madura'&&(c.edad!=='joven'||frutaDe(c))&&!S.cosechas.some(k=>k.cultivo===c.id&&daysBetween(k.fecha,t)<7)&&(!c.frutaDesde||daysBetween(c.frutaDesde,t)>=14))
  .forEach(c=>out.push({p:4,ic:c.id,col:'var(--lime)',t:c.nombre+' en temporada',s:frutaDe(c)==='verde'?'Tenía fruta verde: toca para decir si ya está lista':'Toca para anotar cómo va la fruta',chip:'Temporada',cc:'c-ok',a:`data-pl-arbol="${esc(c.id)}"`}));
 const al=window.METAS?window.METAS.primera(true):null;if(al)out.push({p:5,col:'var(--m-produccion)',t:al,s:'Producción del mes',chip:'Meta',cc:'',a:'data-ir="produccion"'});
 // riegos que hace la llave hoy (se anotan solos)
 const hoyR=ZS.filter(z=>(z.dias||[]).includes(now.getDay()));
 if(hoyR.length){const hechos=hoyR.filter(z=>S.riegos.some(r=>r.zona==z.n&&r.fecha===t)).length;out.push({p:6,col:'var(--water)',t:hechos===hoyR.length?'Riegos de hoy hechos':'Riego de la llave hoy',s:hoyR.map(z=>z.hora+' '+z.nombre.split('·').pop().trim()).join(' · '),chip:hechos+' de '+hoyR.length,cc:hechos===hoyR.length?'c-ok':'c-water',a:'data-ir="riego"'})}
 // camas vacías que se pueden sembrar en esta época
 const vac=window.SEMBRAR?S.cultivos.filter(c=>c.tipo!=='perenne'&&S.camas.some(x=>x.cultivo===c.id)&&!siembraDe(c)&&['ya','luego'].includes(SEMBRAR.plan(c).k)):[];
 if(vac.length)out.push({p:7,ic:vac[0].id,col:'var(--mute)',t:vac.length===1?'La cama de '+vac[0].nombre.toLowerCase()+' está sin sembrar':vac.length+' camas sin sembrar',s:'Es buena época · '+vac.slice(0,3).map(c=>c.nombre.toLowerCase()).join(', ')+(vac.length>3?'…':''),chip:'Sembrar',cc:'',a:'data-ir="semana"'});
 // fuera de Claude los datos viven solo en este navegador
 if(local&&S.lotes.length){let u='';try{u=localStorage.getItem('huerto-respaldo')||''}catch(e){}if(!u||daysBetween(u,t)>30)out.push({p:7,col:'var(--mute)',t:'Guarda un respaldo de tus datos',s:u?'El último es del '+fmtD(u):'Todavía no has hecho ninguno',chip:'Respaldo',cc:'',a:'data-respaldo'})}
 return out.sort((a,b)=>a.p-b.p)}
function generalTop(){const h=new Date().getHours();const sal=h<12?'Buenos días':h<19?'Buenas tardes':'Buenas noches';
 const D=window.CLIMA?window.CLIMA.datos():null;const P=pendientesHoy();const urg=P.filter(x=>x.p<4).length;
 const fila=x=>`<button type="button" ${x.a}><span>${x.ic&&window.DIBUJO?`<span class="hoy-i">${DIBUJO(x.ic)}</span>`:`<span class="zdot" style="background:${x.col}"></span>`}${esc(x.t)} <span class="lines">${esc(x.s)}</span></span><span class="chip ${x.cc}">${esc(x.chip)}</span></button>`;
 return `<div class="saludo"><b>${sal}</b>${D?` · ${num(D.now)}°${D.vivo&&D.code!=null?' y '+(WMO[D.code]||'').toLowerCase():''}`:''}</div>
 <h3 class="hoyT">Hoy <span class="chip ${urg?'c-warn':'c-ok'}">${urg?urg+(urg===1?' pendiente':' pendientes'):'todo en orden'}</span></h3>
 <div class="blist hoy">${P.map(fila).join('')||'<p class="empty">Nada pendiente hoy. Disfruta tu huerto.</p>'}</div>`}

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
 ${mal.length?stack:''}
 ${mal.length?`<div class="sec">Por revisar</div><div class="blist">${mal.map(x=>`<button type="button" data-bed="${esc(x.id)}"><span><span class="zdot" style="background:${SAL[sal(x)][1]}"></span>${esc(cname(x.cultivo))} <span class="lines">${esc(x.nombre)}${x.nota?' · '+esc(x.nota):''}</span></span><span class="chip ${sal(x)==='estres'?'c-warn':'c-bad'}">${SAL[sal(x)][0]}</span></button>`).join('')}</div>
 <div class="sec">Por cultivo</div><div class="pblist">${filas}</div>
 ${zr.length>1?`<div class="sec">Por zona</div>${zr.map(r=>`<button type="button" class="pb-row hrow" data-area="z:${r.z.n}"><span class="pb-n"><span class="zdot" style="background:${zcol(r.z.n)}"></span>${esc(r.z.nombre)}</span><span class="pbar"><i style="width:${r.p}%;background:${pc(r.p)}"></i></span><span class="pb-v">${num(r.p)} / 100</span><span></span></button>`).join('')}`:''}`
 :`<p class="sub nota">Si ves plaga, hojas amarillas o plantas marchitas, toca la cama en la foto y márcala. Aquí aparecerá lo que haya que revisar.</p>`}
 ${sem.some(Boolean)?`<div class="sec">Problemas anotados por semana</div>${graf}<p class="sub" style="margin:4px 0 0">Cuenta las notas de plaga, hongos o enfermedad en tu registro.</p>`:''}
 <div class="opts" style="margin-top:12px"><a class="pill glass btnlink" href="#vista">Ver cámaras y fotos</a></div>`}
let LADO='';
function renderSide(){const sd=$('side');if(sd.contains(document.activeElement)&&document.activeElement.tagName==='INPUT')return;
 const lk=MODO+'|'+SEL+'|'+CHIP;sd.classList.toggle('quieto',lk===LADO);if(lk!==LADO){sd.classList.remove('entra');void sd.offsetWidth;sd.classList.add('entra')}LADO=lk;
 park();const b=S.camas.find(x=>x.id===SEL);
 if(!b&&!FOCUS&&MODO==='riego'){sd.innerHTML=riegoPanel();mover('riegoCard',sd);return}
 if(!b&&!FOCUS&&MODO==='clima'&&window.CLIMA){sd.innerHTML=window.CLIMA.panel();return}
 if(!b&&!FOCUS&&PANEL[MODO]&&MODO!=='produccion'){const [t,...ids]=PANEL[MODO];sd.innerHTML=`<h3>${esc(t[0])}</h3>`;ids.forEach(id=>mover(id,sd));return}
 if(!b&&!FOCUS&&MODO==='salud'){sd.innerHTML=saludPanel();return}
 if(PROD()&&!b){const M=window.METAS;
  if(b){const I=bedInfo(b);sd.innerHTML=`<h3><span><span class="zdot" style="background:${I.col}"></span>${esc(b.nombre)}</span><button class="x" type="button" data-area="all">Cerrar</button></h3><h2 style="font-size:30px;line-height:1.05;margin-bottom:10px">${esc(I.c?I.c.nombre:'Sin cultivo')}</h2>`+(I.c?`<div class="metas-p">${M.panel([I.c.id])}</div>`:'<p class="sub">Asigna un cultivo a esta cama en modo General para ponerle meta.</p>');return}
  if(FOCUS){const ids=[...new Set(S.camas.filter(x=>FOCUS.includes(x.id)).map(x=>x.cultivo).filter(Boolean))];sd.innerHTML=`<div class="metas-p">${M.panel(ids)}</div><div class="opts"><button type="button" data-area="all">Ver todo el huerto</button></div>`;return}
  sd.innerHTML=`<div class="metas-p">${M.panel(null)}</div>`;if(sd.querySelector('.ccal'))mover('cKg',sd);if(!sd.classList.contains('quieto'))window.CUENTA&&CUENTA(sd);return}
 if(!b&&FOCUS){const t=CHIP.slice(0,1),id=CHIP.slice(2);const bs=S.camas.filter(x=>FOCUS.includes(x.id));const z=t==='z'?zona(id):null;const c=t==='c'?S.cultivos.find(x=>x.id===id):null;
  const zs=z?zoneState(z):null;const hv=z?haNum(z.haH):null;const nx=z?proxRiegos(z,8)[0]:null;const k=c?cropState(c,false):null;
  sd.innerHTML=`<h3><span>${z?'Zona de riego':'Cultivo'} · ${bs.length} ${bs.length===1?'cama':'camas'}</span><button class="x" type="button" data-area="all">Cerrar</button></h3><h2 style="font-size:30px;line-height:1.05;margin-bottom:12px">${esc(z?z.nombre:c?c.nombre:'')}</h2>
  ${z?`<div class="kv"><div>Humedad<b>${hv!=null?num(hv)+'%':'—'}</b>${hv!=null?'en vivo':'sin sensor'}</div><div>Último riego<b>${zs.ur?(zs.hace===0?'Hoy':zs.hace===1?'Ayer':'Hace '+zs.hace+' d'):'—'}</b>${zs.atr?'le falta riego':'a tiempo'}</div><div>Próximo<b>${nx?esc(relDia(nx)):'—'}</b>${nx?esc(z.hora)+' · '+num(z.minutos)+' min':'sin programa'}</div><div>Por riego<b>${num(z.minutos*z.flujo)} L</b>${num(z.flujo,1)} L/min</div></div>`
   :`<div class="kv"><div>Estado<b>${esc(k.info)}</b>${k.pct!=null?num(k.pct)+'% del ciclo':'mira Mis plantas'}</div><div>Zona<b>${esc(zona(c.zona).nombre.split('·').pop().trim())}</b>riego</div></div>${k.pct!=null?segBar(k.pct,'#c6f36b'):''}`}
  <div class="sec">Camas</div><div class="blist">${bs.map(x=>{const I=bedInfo(x);return `<button type="button" data-bed="${esc(x.id)}"><span><span class="zdot" style="background:${I.col}"></span>${esc(I.c?I.c.nombre:x.nombre)} <span class="lines">${esc(x.nombre)}</span></span><span class="chip">${esc(I.sal?SAL[I.sal][0]:I.extra||I.k.info)}</span></button>`}).join('')}</div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">${z?`${valveOn(z)?`<button type="button" data-parar="${z.n}">Detener riego</button>`:`<button type="button" class="go" data-regar="${z.n}">Regar ahora</button>`}<button type="button" data-zone="${z.n}">Horario</button>`:`<button type="button" data-crop="${esc(c.id)}">Editar cultivo</button>`}</div>`;return}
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
 if(!b){const vivos=vivasDe;const fuera=S.cultivos.filter(c=>!S.camas.some(x=>x.cultivo===c.id)&&vivos(c.id).some(l=>l.donde!=='torre'));
  const cb=S.camas.filter(x=>!isArea(x)&&x.cultivo);const sanas=cb.filter(x=>!x.salud||x.salud==='sana').length;
  const crec=cb.filter(x=>{const c=cropOf(x);return c&&cropState(c,false).pct!=null&&cropState(c,false).st!=='lime'}).length;
  sd.innerHTML=generalTop()+`<button type="button" class="resumen" data-ir="salud"><b>${cb.length}</b> camas<i></i><b>${sanas===cb.length?'todas':sanas}</b> sanas${crec?`<i></i><b>${crec}</b> creciendo`:''}<em>›</em></button>
  ${fuera.length?`<div class="sec">Fuera de la foto</div><div class="blist">${fuera.map(c=>{const ls=vivos(c.id).filter(l=>l.donde!=='torre'),n=ls.reduce((a,l)=>a+Number(l.n||0),0),t=ls.every(l=>l.donde==='torre'),s=ls.every(l=>['esponja','mezcla'].includes(l.donde));return `<button type="button" data-ir="plantas"><span><span class="hoy-i">${window.DIBUJO?DIBUJO(c.id):''}</span>${esc(c.nombre)}</span><span class="chip">${n} ${t?'en la torre':s?'en semillero':'sembradas'}</span></button>`}).join('')}</div>`:''}
  <div class="pie"><span>Toca una cama en la foto para verla y anotar.</span><span><button type="button" class="x" data-newcrop="1">+ Cultivo</button><button type="button" class="x" data-newzone="1">+ Zona</button></span></div>`;return}
 fichaCama(b,sd)}
// ===== Ficha de una cama: la misma en todos los modos. Arriba qué le pasa y qué hacer; 4 pestañas grandes =====
let FTAB=null;const TAB_MODO={riego:'agua',salud:'salud',produccion:'meta',estado:'crece',clima:'crece'};
const NOTAS=[['plaga','🐛 Pulgón'],['plaga','🐌 Caracol'],['estres','🟡 Hojas amarillas'],['estres','🥀 Marchita'],['enferma','🍄 Hongo'],['sana','✨ Se ve bien']];
function fichaCama(b,sd){const I=bedInfo(b),c=I.c,z=I.z,F=foto();const A=avisoCama(b,I);const M=window.METAS;
 const tab=FTAB&&FTAB.b===b.id&&FTAB.m===MODO?FTAB.t:(TAB_MODO[MODO]||'crece');
 const bx=b.w>=1?0:b.x/(1-b.w)*100,byy=b.h>=1?0:b.y/(1-b.h)*100;
 const nx=z?proxRiegos(z,8)[0]:null;const hz=z?humZona(z):null,hv=I.hv!=null?I.hv:hz?hz.v:null;
 const mes=today().slice(0,7);const ks=c?S.cosechas.filter(k=>k.cultivo===c.id):[];const kmes=ks.filter(k=>(k.fecha||'').startsWith(mes));
 const P=c&&window.SEMBRAR&&c.tipo!=='perenne'?SEMBRAR.plan(c):null;const en=c?vivasDe(c.id).filter(l=>l.donde==='cama'):[];const nPl=en.reduce((a,l)=>a+Number(l.n||0),0);
 const meta=c&&S.metas.find(m=>m.cultivo===c.id&&Number(m.meta)>0);const R=meta&&M?M.calc(meta):null;
 // lo que conviene hacer ahora, con su botón
 const ahora=!c?{t:'Esta cama está libre',s:'Elige qué sembrar aquí abajo, en "Cambiar cultivo".',b:''}
  :A.k==='plaga'?{t:A.t==='Estrés'?'Las plantas se ven estresadas':'Hay '+A.t.toLowerCase()+' en esta cama',s:b.nota||'Revisa las hojas por abajo y anota qué viste.',b:`<button type="button" class="go" data-ftab="salud">Ver salud</button>`}
  :A.k==='agua'&&!I.on?{t:'Le hace falta agua',s:hv!=null?'La tierra está al '+num(hv)+'% de humedad.':I.zs.ur?'Último riego hace '+I.zs.hace+' días.':'No hay riegos anotados en esta zona.',b:z?`<button type="button" class="go" data-regar="${z.n}">💧 Regar ${esc(z.nombre.split('·').pop().trim())}</button>`:''}
  :I.on?{t:'Regando ahora',s:'El agua está corriendo en esta zona.',b:z?`<button type="button" data-parar="${z.n}">Detener</button>`:''}
  :A.k==='cosecha'?{t:c.tipo==='perenne'?'Es temporada de '+c.nombre.toLowerCase():'¡Ya se puede cosechar!',s:kmes.length?'Este mes llevas '+kmes.length+(kmes.length===1?' cosecha':' cosechas')+'.':'Anota lo que cortes para ver tu avance.',b:`<button type="button" class="go" data-cosecha-de="${esc(c.id)}">🧺 Anotar cosecha</button>`}
  :A.k==='sembrar'?{t:'Toca sembrar '+P.n+' '+c.nombre.toLowerCase(),s:P.donde==='cama'?'Van directo en esta cama.':'Primero en esponja; luego pasan aquí.',b:`<button type="button" class="go" data-sembrar="${esc(c.id)}">🌱 Ya sembré</button>`}
  :A.k==='crece'?{t:I.k.fuera?c.nombre+': '+I.k.info.toLowerCase():'Va creciendo bien',s:I.k.fuera?'Cuando pasen a esta cama se cuentan aquí.':I.k.info+(nPl?' · '+nPl+' plantas':''),b:''}
  :c.tipo==='perenne'?{t:I.k.info,s:c.temporada?'Temporada: '+c.temporada:'',b:`<button type="button" data-ir="plantas">Ver árbol</button>`}
  :{t:'Todavía no hay nada sembrado',s:P&&P.k==='fuera'?'Su época vuelve en '+['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'][P.vuelve]+'.':'Siembra cuando quieras.',b:`<button type="button" class="go" data-sembrar="${esc(c.id)}">🌱 Anotar siembra</button>`};
 const T=[['agua','💧','Agua',I.on?'Regando':hv!=null?num(hv)+'%':I.zs.ur?(I.zs.hace===0?'Hoy':I.zs.hace===1?'Ayer':'Hace '+I.zs.hace+' d'):'—','#38b6ff'],
  ['crece','🌱','Crece',c?(I.k.pct!=null?Math.round(I.k.pct)+'%':c.tipo==='perenne'?I.E[I.ei]:I.k.fuera?I.k.info:'Vacía'):'—','#2fe08a'],
  ['salud','❤️','Salud',SAL[b.salud||'sana'][0],SAL[b.salud||'sana'][1]],
  ['meta','🎯','Meta',R?Math.round(R.pct)+'%':'—','#d4ff3a']];
 let cuerpo='';
 if(tab==='agua')cuerpo=z?`<div class="kv"><div>Humedad<b>${hv!=null?num(hv)+'%':'—'}</b>${I.hv!=null?'en vivo':hz?'a mano':'sin sensor'}</div><div>Último riego<b>${I.zs.ur?(I.zs.hace===0?'Hoy':I.zs.hace===1?'Ayer':'Hace '+I.zs.hace+' d'):'—'}</b>${I.zs.atr?'le falta':'a tiempo'}</div><div>Próximo<b>${nx?esc(relDia(nx)):'—'}</b>${nx?esc(z.hora)+' · '+num(z.minutos)+' min':'sin horario'}</div></div>
   <p class="sub">Esta cama es de la <b style="color:${zcol(z.n)}">${esc(z.nombre)}</b>. Al regarla se riegan todas las camas de esa zona.</p>
   <div class="fc-acc">${valveOn(z)?`<button type="button" data-parar="${z.n}">Detener riego</button>`:`<button type="button" class="go" data-regar="${z.n}">💧 Regar ahora</button>`}<button type="button" data-zone="${z.n}">🕒 Horario</button></div>`:'<p class="sub">Esta cama no tiene zona de riego.</p>';
 else if(tab==='crece')cuerpo=c?`${I.k.pct!=null?`<div class="fc-crece"><span>${esc(I.k.info)}</span><b>${Math.round(I.k.pct)}%</b></div>${segBar(I.k.pct,'#2fe08a')}`:''}
   <div class="sec">¿En qué etapa va? <small>toca para corregir</small></div><div class="steps">${I.E.map((e,i)=>`<button type="button" data-etapa="${i}" class="${i<I.ei?'done':i===I.ei?'now':''}">${e}</button>`).join('')}</div>
   <div class="kv">${c.tipo!=='perenne'?`<div>En esta cama<b>${nPl||'—'}</b>${nPl?'plantas':'nada sembrado'}</div>`:''}<div>Frutos a la vista<b class="fc-fr"><button type="button" data-fr="-1" aria-label="Menos">−</button>${num(b.frutos||0)}<button type="button" data-fr="1" aria-label="Más">+</button></b>cuéntalos al pasar</div></div>
   <div class="fc-acc">${c.tipo!=='perenne'?`<button type="button" data-sembrar="${esc(c.id)}">🌱 Anotar siembra</button>`:''}<button type="button" data-ir="plantas">🪴 Ver en Mis plantas</button></div>`:'<p class="sub">Asigna un cultivo para ver cómo crece.</p>';
 else if(tab==='salud')cuerpo=`<div class="fc-sal">${Object.entries(SAL).map(([k,v])=>`<button type="button" data-salud="${k}" aria-pressed="${(b.salud||'sana')===k}" style="--c:${v[1]}">${v[0]}</button>`).join('')}</div>
   <div class="sec">¿Qué viste? <small>un toque y queda anotado</small></div><div class="fc-chips">${NOTAS.map(([k,t])=>`<button type="button" data-nota-rapida="${esc(t.replace(/^\S+\s/,''))}" data-sal="${k}">${t}</button>`).join('')}</div>
   <div class="sec">Nota</div><input id="bNota" value="${esc(b.nota||'')}" placeholder="Ej. hojas amarillas en la orilla" style="width:100%">`;
 else cuerpo=c&&M?`<div class="metas-p">${M.panel([c.id])}</div>`:'<p class="sub">Asigna un cultivo para ponerle meta.</p>';
 sd.innerHTML=`<h3><span><span class="zdot" style="background:${A.col}"></span>${esc(b.nombre)}${z?` · <span style="color:${zcol(z.n)}">${esc(z.nombre)}</span>`:''}</span><button class="x" type="button" id="selClose">Cerrar</button></h3>
  <div class="fcab" style="--c:${A.col}"><span class="fc-dib">${c&&window.DIBUJO?DIBUJO(c.id):''}</span><div><h2>${esc(c?c.nombre:'Sin cultivo')}</h2><span class="fc-av">${A.ico?A.ico+' ':''}${esc(A.t)}</span></div>
   <div class="thumb" style="width:calc(84px * ${(b.w*F.ar/b.h).toFixed(3)});max-width:130px;aspect-ratio:${(b.w*F.ar/b.h).toFixed(3)};background-image:url('${String(F.url).replace(/['\\]/g,'')}');background-size:${100/b.w}% ${100/b.h}%;background-position:${bx}% ${byy}%"></div></div>
  <div class="fc-ahora" style="--c:${A.col}"><div><b>${esc(ahora.t)}</b>${ahora.s?`<small>${esc(ahora.s)}</small>`:''}</div>${ahora.b}</div>
  <div class="fc-tabs" role="tablist">${T.map(([k,ic,t,v,col])=>`<button type="button" role="tab" data-ftab="${k}" aria-selected="${tab===k}" style="--c:${col}"><i>${ic}</i><small>${t}</small><b>${esc(v)}</b></button>`).join('')}</div>
  <div class="fc-cuerpo" role="tabpanel">${cuerpo}</div>
  <details style="margin-top:12px"><summary>Cambiar cultivo o quitar cama</summary><div style="display:grid;gap:8px;margin-top:8px">
   <label>Nombre de la cama<input id="bNom" value="${esc(b.nombre)}"></label>
   <label>Tipo<select id="bTipo">${Object.entries(AREA).map(([k,v])=>`<option value="${k}" ${k===(b.tipo||'cultivo')?'selected':''}>${v}</option>`).join('')}</select></label>
   <label>Cultivo<select id="bCul"><option value="">Sin cultivo</option>${[...S.cultivos].sort((a,b)=>a.nombre.localeCompare(b.nombre)).map(x=>`<option value="${esc(x.id)}" ${x.id===b.cultivo?'selected':''}>${esc(x.nombre)}</option>`).join('')}</select></label>
   <div style="display:flex;gap:8px;flex-wrap:wrap">${c?`<button type="button" data-crop="${esc(c.id)}">Editar cultivo</button>`:''}<button type="button" class="x" id="bDel">Quitar cama</button></div></div></details>`;
 const upd=o=>put('camas',b.id,{...b,...o});const q=x=>sd.querySelectorAll(x);
 q('[data-ftab]').forEach(x=>x.onclick=()=>{FTAB={b:b.id,t:x.dataset.ftab,m:MODO};window.FX&&FX.play('tic');renderSide()});
 q('[data-etapa]').forEach(x=>x.onclick=()=>{upd({etapa:Number(x.dataset.etapa)===etapaAuto(c)?'':Number(x.dataset.etapa)});window.FX&&FX.play('ok')});
 q('[data-salud]').forEach(x=>x.onclick=()=>{upd({salud:x.dataset.salud});window.FX&&FX.play(x.dataset.salud==='sana'?'ok':'tic')});
 q('[data-nota-rapida]').forEach(x=>x.onclick=()=>{const t=x.dataset.notaRapida,k=x.dataset.sal;upd({salud:k,nota:k==='sana'?'':t});
  put('bitacora',uid(),{tipo:'nota',fecha:today(),texto:(c?c.nombre:b.nombre)+': '+t,cama:b.id,ts:Date.now()});window.FX&&FX.play(k==='sana'?'ok':'tic');flash('Anotado: '+t)});
 q('[data-fr]').forEach(x=>x.onclick=()=>{const d=Number(x.dataset.fr);upd({frutos:Math.max(0,(b.frutos||0)+d)});window.FX&&FX.play('tic')});
 const bn=$('bNota');bn&&(bn.onchange=e=>upd({nota:e.target.value.trim()}));
 $('bNom').onchange=e=>upd({nombre:e.target.value.trim()||b.nombre});
 $('bCul').onchange=e=>upd({cultivo:e.target.value,etapa:''});
 $('bTipo').onchange=e=>upd({tipo:e.target.value});
 $('bDel').onclick=()=>{SEL=null;del('camas',b.id);VIEW={s:1,x:0,y:0};applyView(true)};
 $('selClose').onclick=()=>goArea('all');
}
