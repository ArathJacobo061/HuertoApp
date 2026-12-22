// Chat "Pregúntale a tu huerto" (solo funciona dentro de Claude).
// Se carga como script normal: comparte nombres con los demás archivos de js/app/ (ver index.html).

// ===== Chat =====
const conv=[];let sample=null,busy=false;
function addMsg(role,text){const d=document.createElement('div');d.className='msg '+(role==='user'?'u':'a');d.textContent=text;$('msgs').append(d);$('msgs').scrollTop=1e6;return d}
addMsg('assistant','Hola. Conozco tus zonas, cultivos, riegos, el clima y tus tareas. Pregúntame lo que quieras.');
function contextoChat(){const t=today(),SN=sens();
 const z=zonas().map(o=>`${o.nombre}: ${(o.dias||[]).map(d=>DIAS[d]).join(', ')||'sin días'} a las ${o.hora}, ${o.minutos} min, ${o.flujo} L/min${haNum(o.haH)!=null?', humedad en vivo '+haNum(o.haH)+'%':''}${HA.st[o.haV]?', válvula '+HA.st[o.haV].state:''}. Cultivos: ${S.cultivos.filter(c=>c.zona==o.n).map(c=>c.nombre+(c.siembra?` (sembrado ${c.siembra}, ${c.dias} días)`:c.tipo==='perenne'?` (perenne, temporada ${c.temporada||'?'})`:' (sin fecha)')).join('; ')}`).join('\n');
 const r=[...S.riegos].sort((a,b)=>b.fecha.localeCompare(a.fecha)).slice(0,12).map(x=>`${x.fecha} zona ${x.zona} ${x.minutos} min ${x.litros} L`).join('\n');
 const b=[...S.bitacora].sort((a,b)=>b.fecha.localeCompare(a.fecha)).slice(0,10).map(x=>`${x.fecha} ${x.tipo}: ${x.texto}${x.humedad?' humedad '+x.humedad+'%':''}${x.temp?' '+x.temp+'°C':''}`).join('\n');
 const k=S.tareas.filter(x=>!x.hecha).map(x=>`${x.texto}${x.vence?' para '+x.vence:''}`).join('\n');
 const c=[...S.cosechas].sort((a,b)=>b.fecha.localeCompare(a.fecha)).slice(0,10).map(x=>`${x.fecha} ${cname(x.cultivo)} ${x.unidad&&x.unidad!=='kg'?x.cant+' '+x.unidad+'s':x.kg+' kg'}`).join('\n');
 const mt=window.METAS?window.METAS.contexto():'';
 const w=WX?`Ahora ${WX.current.temperature_2m}°C, humedad ${WX.current.relative_humidity_2m}%. Próximos días: `+WX.daily.time.map((f,i)=>`${f} máx ${WX.daily.temperature_2m_max[i]}°, lluvia ${WX.daily.precipitation_sum[i]} mm (${WX.daily.precipitation_probability_max[i]}%), evaporación ${WX.daily.et0_fao_evapotranspiration[i]} mm`).join('; '):'sin datos de clima en vivo';
 const air=haNum(SN.t)!=null?`Sensor del huerto: ${haNum(SN.t)}°C, humedad aire ${haNum(SN.ha)}%.`:'';
 return `Eres el asistente de un huerto casero en ${LUGAR.nombre}, ${LUGAR.estado}. Responde en español, breve y práctico (máximo 6 frases o una lista corta), sin markdown pesado. Usa solo estos datos; si falta algo, dilo y sugiere cómo medirlo. El riego es por goteo con una llave programable de pilas; los sensores ESP32 pueden no estar instalados aún.\nHoy es ${DIASL[new Date().getDay()]} ${t}.\nCLIMA: ${w}\n${air}\nZONAS:\n${z}\nRIEGOS RECIENTES:\n${r||'ninguno'}\nBITÁCORA:\n${b||'vacía'}\nMETAS DE PRODUCCIÓN DEL MES:\n${mt||'sin metas'}\nTAREAS PENDIENTES:\n${k||'ninguna'}\nCOSECHAS:\n${c||'ninguna'}`}
async function preguntar(q){q=q.trim();if(!q||busy)return;
 if(!sample){addMsg('assistant','El chat solo funciona en la versión de la app dentro de Claude.');return}
 busy=true;$('qBtn').disabled=true;addMsg('user',q);conv.push({role:'user',content:q});
 const out=addMsg('assistant','Pensando…');
 const msgs=conv.slice(-10).map((m,i,a)=>i===a.length-1?{role:'user',content:contextoChat()+'\n\nPREGUNTA: '+m.content}:m);
 try{const r=await sample(msgs,{cache:false,onText:({text})=>{out.textContent=text;$('msgs').scrollTop=1e6}});out.textContent=r.text;conv.push({role:'assistant',content:r.text})}
 catch(e){conv.pop();out.textContent=e&&e.code==='rate_limited'?'Demasiadas preguntas seguidas, espera un momento.':e&&e.code==='not_granted'?'No diste permiso para usar el chat. Puedes intentarlo de nuevo.':'No pude responder: '+(e&&e.message||'error')}
 busy=false;$('qBtn').disabled=false}
$('fAsk').addEventListener('submit',e=>{e.preventDefault();const q=$('q').value;$('q').value='';preguntar(q)});
$('quick').addEventListener('click',e=>{const b=e.target.closest('button');if(b)preguntar(b.textContent)});

