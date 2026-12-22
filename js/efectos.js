// Sonidos suaves hechos con Web Audio (sin archivos) y detalles de animación.
// Se pueden apagar con el botón de bocina; la preferencia se guarda en este navegador.
{
const $=id=>document.getElementById(id);
let ctx=null,on=(()=>{try{return localStorage.getItem('huerto-sonido')!=='0'}catch(e){return true}})();
const ac=()=>{if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;ctx=new A()}if(ctx.state==='suspended')ctx.resume();return ctx};
// una nota con ataque corto y caída suave
function nota(f,{t=0,dur=.18,tipo='sine',vol=.07,a=f}={}){const c=ac();if(!c||!on)return;const t0=c.currentTime+t;
 const o=c.createOscillator(),g=c.createGain();o.type=tipo;o.frequency.setValueAtTime(f,t0);if(a!==f)o.frequency.exponentialRampToValueAtTime(a,t0+dur);
 g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+.012);g.gain.exponentialRampToValueAtTime(.0001,t0+dur);
 o.connect(g);g.connect(c.destination);o.start(t0);o.stop(t0+dur+.02)}
const SON={
 estado:()=>{nota(523,{dur:.16});nota(784,{t:.07,dur:.22,vol:.05})},
 riego:()=>{nota(900,{a:380,dur:.22,vol:.08});nota(700,{t:.12,a:300,dur:.2,vol:.05})},          // gota de agua
 clima:()=>{nota(659,{tipo:'triangle',dur:.3,vol:.05});nota(988,{t:.09,tipo:'triangle',dur:.35,vol:.035})},
 salud:()=>{nota(440,{dur:.2});nota(554,{t:.08,dur:.26,vol:.05})},
 produccion:()=>{[523,659,784].forEach((f,i)=>nota(f,{t:i*.06,dur:.22,vol:.05}))},
 alerta:()=>{nota(880,{t:.28,dur:.14,vol:.045,tipo:'triangle'});nota(660,{t:.4,dur:.2,vol:.045,tipo:'triangle'})},
 abrir:()=>nota(620,{a:820,dur:.14,vol:.05}),
 cerrar:()=>nota(700,{a:480,dur:.14,vol:.045}),
 ok:()=>{[659,784,1047].forEach((f,i)=>nota(f,{t:i*.07,dur:.25,vol:.055}))},
 tic:()=>nota(1400,{dur:.05,vol:.025,tipo:'triangle'}),
 // inventario: elegir, examinar, colocar, no se puede, cosechar, sembrar
 sel:()=>{nota(1175,{dur:.06,vol:.04,tipo:'square'});nota(1568,{t:.05,dur:.08,vol:.03,tipo:'square'})},
 pop:()=>nota(380,{a:900,dur:.09,vol:.06}),
 colocar:()=>{nota(220,{a:140,dur:.12,vol:.09,tipo:'triangle'});nota(880,{t:.08,dur:.16,vol:.045});nota(1320,{t:.14,dur:.2,vol:.035})},
 nope:()=>{nota(196,{dur:.12,vol:.05,tipo:'square'});nota(185,{t:.1,dur:.14,vol:.05,tipo:'square'})},
 cosecha:()=>{[988,1319].forEach((f,i)=>nota(f,{t:i*.08,dur:.22,vol:.05,tipo:'triangle'}))},
 sembrar:()=>{nota(330,{a:520,dur:.18,vol:.06});nota(660,{t:.12,dur:.2,vol:.04})}};
const play=k=>{try{SON[k]&&SON[k]()}catch(e){}};
window.FX={play,modo:(m,alertas)=>{play(m);if(alertas)play('alerta')}};

// botón de sonido
const pinta=()=>{const b=$('sndBtn');if(b){b.setAttribute('aria-pressed',on);b.title=on?'Sonidos activados':'Sonidos apagados'}};pinta();
$('sndBtn')&&$('sndBtn').addEventListener('click',()=>{on=!on;try{localStorage.setItem('huerto-sonido',on?'1':'0')}catch(e){}pinta();if(on)play('tic')});

// sonidos de la interfaz
document.addEventListener('click',e=>{const t=e.target;
 if(t.closest('#fab'))play('abrir');
 else if(t.closest('#regX')||t.id==='regDlg'||t.id==='sheet'||t.closest('#metaX,#semX,#mcX'))play('cerrar');
 else if(t.closest('[data-bed],[data-area],.pb-row,.opts button,.seg button:not([data-m])'))play('tic')},true);
document.addEventListener('submit',e=>{if(e.target.closest('#regDlg,#sheet,#side'))setTimeout(()=>play('ok'),30)},true);
}

// al terminar de cargar todos los módulos, volver a dibujar para que General muestre clima y metas
window.HUERTO&&window.HUERTO.render&&setTimeout(()=>{try{window.HUERTO.render()}catch(e){}},0);
