// ===== Regar una zona ahora: eliges los minutos y ves la cuenta atrás en vivo =====
// Con Home Assistant abre la válvula y la cierra sola al terminar (haTrack anota el riego).
// Sin válvula conectada funciona como cronómetro para regar con la manguera y al terminar anota el riego.
const zNom=z=>z.nombre.split('·').pop().trim();
// plantas que riega la zona: las que tienen cama, las sembradas fuera de la torre y las que tienen meta
const plantasZona=z=>S.cultivos.filter(c=>c.zona==z.n&&(S.camas.some(x=>x.cultivo===c.id)||S.lotes.some(l=>l.cultivo===c.id&&!l.fallo&&l.donde!=='torre')||S.metas.some(m=>m.cultivo===c.id&&Number(m.meta)>0)));
const mmss=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function guardaVivo(){try{VIVO?localStorage.setItem('huerto-regando',JSON.stringify(VIVO)):localStorage.removeItem('huerto-regando')}catch(e){}}

function regarSheet(n){const z=zona(n);const ps=plantasZona(z);const ha=!!(HA.ok&&z.haV&&HA.st[z.haV]);
 const opts=[...new Set([1,3,5,10,Number(z.minutos)||0])].filter(Boolean).sort((a,b)=>a-b);const def=Number(z.minutos)||5;
 openSheet(`<form id="fRegar" class="regsheet" style="--zc:${zcol(z.n)}">
  <div class="rs-cab"><span class="znum">${z.n}</span><div><small>Zona ${z.n}</small><h2>Regar ${esc(zNom(z))}</h2></div></div>
  <div class="sec">Le llega agua a</div>
  <div class="zplantas">${ps.map(c=>`<span>${window.DIBUJO?DIBUJO(c.id):''}${esc(c.nombre)}</span>`).join('')||'<span>Sin plantas asignadas</span>'}</div>
  <div class="sec">¿Cuánto tiempo?</div>
  <div class="rmin">${opts.map(m=>`<label><input type="radio" name="min" value="${m}" ${m===def?'checked':''}><span><b>${m}</b> min${m===Number(z.minutos)?'<small>lo normal</small>':''}</span></label>`).join('')}</div>
  <p class="sub" id="rsL" style="margin:10px 0 0"></p>
  <p class="sub nota">${ha?'Se abre la válvula y se cierra sola al terminar.':'Todavía no hay válvula conectada: abre tú la llave o la manguera. Yo cuento el tiempo y anoto el riego al terminar.'}</p>
  <div class="row" style="margin-top:12px"><button type="button" data-close>Cancelar</button><button class="go rs-go">Empezar a regar</button></div></form>`);
 const f=$('fRegar');const lit=()=>{const m=Number(f.min.value);$('rsL').textContent=z.flujo?'Unos '+num(m*z.flujo)+' litros':''};lit();
 f.addEventListener('change',lit);
 f.addEventListener('submit',e=>{e.preventDefault();closeSheet();empezarRiego(z,Number(f.min.value))})}

function empezarRiego(z,min){if(VIVO&&VIVO.n!=z.n)terminarRiego(false,true);
 const ha=!!(HA.ok&&z.haV&&HA.st[z.haV]);const t=Date.now();
 VIVO={n:z.n,ini:t,fin:t+min*60000,min,ha};guardaVivo();
 if(ha)valvula(z,true);
 window.FX&&FX.play('ok');flash('Regando '+zNom(z)+' · '+min+' min');LADO='';render()}

// completo: se acabó el tiempo; callado: no avisar (al cambiar de zona)
function terminarRiego(completo,callado){if(!VIVO)return;const v=VIVO;const z=zona(v.n);VIVO=null;guardaVivo();
 const ms=Math.min(Date.now(),v.fin)-v.ini;const min=Math.max(.1,Math.round(ms/6000)/10);
 if(v.ha){if(valveOn(z))valvula(z,false)}
 else if(ms>5000)put('riegos',uid(),{zona:z.n,fecha:today(),minutos:min,litros:Math.round(min*(z.flujo||0)*10)/10,nota:'A mano desde la app',ts:Date.now()});
 if(!callado){flash((completo?'Listo: ':'Detenido: ')+zNom(z)+' regada '+num(min,min<1?1:0)+' min'+(z.flujo&&!v.ha?' · unos '+num(min*z.flujo)+' L':''));window.FX&&FX.play('ok')}
 LADO='';render()}

// cada segundo: mueve la cuenta atrás sin redibujar todo
setInterval(()=>{if(!VIVO)return;const r=VIVO.fin-Date.now();
 if(r<=0){terminarRiego(true);return}
 const p=(1-r/(VIVO.fin-VIVO.ini))*100;
 document.querySelectorAll('[data-vivo-t]').forEach(e=>e.textContent=mmss(r));
 document.querySelectorAll('[data-vivo-p]').forEach(e=>e.style.setProperty('--p',p.toFixed(1)))},1000);
// si la app se cerró mientras regaba y ya pasó el tiempo, lo cierra y lo anota
setTimeout(()=>{if(VIVO&&VIVO.fin<=Date.now())terminarRiego(true,true)},1500);

document.addEventListener('click',e=>{const el=e.target.closest('[data-regar],[data-parar]');if(!el)return;
 if(el.dataset.regar)regarSheet(Number(el.dataset.regar));
 else{const z=zona(el.dataset.parar);if(VIVO&&VIVO.n==z.n)terminarRiego(false);else valvula(z,false,el)}});

// ===== Nivel del tinaco a mano: mueves la barra y el agua sube o baja en vivo =====
document.addEventListener('input',e=>{const r=e.target.closest('[data-nivel-r]');if(!r)return;const c=r.closest('.tqcard');const v=Number(r.value);
 const g=c.querySelector('.tq-agua');if(g){g.style.setProperty('--y',tqY(v)+'px');g.classList.remove('fantasma')}const t=c.querySelector('.tq-num');if(t)t.textContent=v+'%';c.classList.add('moviendo')});
document.addEventListener('click',e=>{const b=e.target.closest('[data-nivel-ok]');if(!b)return;const r=b.closest('.tqcard').querySelector('[data-nivel-r]');const v=Number(r.value);
 put('bitacora',uid(),{tipo:'lectura',fecha:today(),nivel:v,texto:'Nivel del tinaco: '+v+'%',ts:Date.now()});flash('Tinaco al '+v+'% anotado');window.FX&&FX.play('ok')});
// arrastrar sobre el dibujo del tinaco también cambia el nivel (cuando no hay sensor en vivo)
{let tqArr=null;const nivelDe=(svg,ev)=>{const r=svg.getBoundingClientRect();const y=(ev.clientY-r.top)/r.height*200;return Math.round(Math.max(0,Math.min(100,(TQ_BOT-y)/(TQ_BOT-TQ_TOP)*100))/5)*5};
 const mueve=(svg,ev)=>{const c=svg.closest('.tqcard');const r=c&&c.querySelector('[data-nivel-r]');if(!r)return;r.value=nivelDe(svg,ev);r.dispatchEvent(new Event('input',{bubbles:true}))};
 document.addEventListener('pointerdown',e=>{const s=e.target.closest('.tqsvg');if(!s||!s.closest('.tqcard').querySelector('[data-nivel-r]'))return;tqArr=s;s.setPointerCapture&&s.setPointerCapture(e.pointerId);mueve(s,e);e.preventDefault()});
 document.addEventListener('pointermove',e=>{if(tqArr)mueve(tqArr,e)});
 document.addEventListener('pointerup',()=>{tqArr=null});}
