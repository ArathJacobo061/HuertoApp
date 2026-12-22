// Dibujos de cada cultivo (SVG hechos a mano, sin archivos) y la celebración de hojitas.
// window.DIBUJO(id) da el dibujo de un cultivo; window.CELEBRA(elemento) lanza hojitas desde ahí.
{
const V='viewBox="0 0 48 48" aria-hidden="true" class="dib"';
const brillo=(x,y,rx,ry)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".35" transform="rotate(-30 ${x} ${y})"/>`;
const hojas=(c='#3fae4a')=>`<path d="M24 14c-3-5-8-7-12-6 1 4 5 7 12 6Z" fill="${c}"/><path d="M24 14c2-5 7-8 12-7-1 5-6 8-12 7Z" fill="${c}"/>`;
const tallo=(x1,y1,x2,y2,c='#3fae4a',w=3)=>`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const cebolla=(c,c2)=>`${tallo(22,18,19,4,'#4caf50',2.6)}${tallo(26,18,29,4,'#66bb6a',2.6)}<path d="M24 16c-9 6-14 12-12 19 2 6 8 9 12 9s10-3 12-9c2-7-3-13-12-19Z" fill="${c}"/><path d="M24 18c-4 6-5 15-2 25M24 18c4 6 5 15 2 25" stroke="${c2}" stroke-width="1.4" fill="none" opacity=".6"/>${brillo(18,30,3,6)}`;
const D={
 tomate:`<path d="M24 12c-9 0-16 6-16 15 0 9 7 15 16 15s16-6 16-15c0-9-7-15-16-15Z" fill="#ff5a4e"/><path d="M24 12c-4 0-7 1-10 3 4 1 7 3 10 3s6-2 10-3c-3-2-6-3-10-3Z" fill="#d63c32" opacity=".4"/><path d="M24 15l-3-6 3 2 3-2-3 6 6-2-5 4 6 1-7 0 2 4-2-3-2 3 2-4-7 0 6-1-5-4Z" fill="#3fae4a"/>${brillo(16,24,3,5)}`,
 chile:`<path d="M15 14c12-2 22 6 21 20-1 7-4 10-6 8-1-1 0-3 0-6 0-9-6-15-14-16Z" fill="#e8382f"/><path d="M12 10c3-3 7-2 7 2l-2 4c-3 0-5-2-5-6Z" fill="#3fae4a"/>${tallo(13,10,10,5,'#2e7d32',2.4)}${brillo(24,20,2,5)}`,
 calabacita:`<rect x="7" y="17" width="34" height="15" rx="7.5" fill="#5fa83a" transform="rotate(-18 24 24)"/><path d="M11 28l26-9M12 23l25-8" stroke="#8fd062" stroke-width="1.6" opacity=".7" transform="rotate(0)"/><rect x="36" y="11" width="6" height="5" rx="2" fill="#7a5a2a" transform="rotate(-18 39 13)"/>${brillo(18,22,2,6)}`,
 pepino:`<rect x="6" y="18" width="36" height="13" rx="6.5" fill="#2f8a3e" transform="rotate(-24 24 24)"/><g fill="#a5e07a"><circle cx="15" cy="29" r="1"/><circle cx="21" cy="25" r="1"/><circle cx="27" cy="23" r="1"/><circle cx="33" cy="19" r="1"/><circle cx="19" cy="30" r="1"/><circle cx="29" cy="26" r="1"/></g>${brillo(17,24,1.6,5)}`,
 fresa:`<path d="M24 43C11 34 9 18 24 17c15 1 13 17 0 26Z" fill="#ff3b5c"/><g fill="#ffe27a"><ellipse cx="19" cy="25" rx=".9" ry="1.3"/><ellipse cx="26" cy="24" rx=".9" ry="1.3"/><ellipse cx="30" cy="29" rx=".9" ry="1.3"/><ellipse cx="22" cy="31" rx=".9" ry="1.3"/><ellipse cx="17" cy="30" rx=".9" ry="1.3"/><ellipse cx="26" cy="35" rx=".9" ry="1.3"/><ellipse cx="21" cy="37" rx=".9" ry="1.3"/></g><path d="M24 18l-7-4 4 0-3-4 6 3 0-5 1 5 5-4-2 5 5 0-7 4Z" fill="#3fae4a"/>`,
 zanahoria:`<path d="M15 17h18l-8 27c-.4 1.3-1.6 1.3-2 0Z" fill="#ff8a2b" stroke="#ff8a2b" stroke-width="2" stroke-linejoin="round"/><path d="M18 23h4M20 29h4M21 35h3" stroke="#c95e10" stroke-width="1.6" stroke-linecap="round"/>${tallo(24,17,24,5)}${tallo(24,17,17,7)}${tallo(24,17,31,7)}`,
 rabano:`<circle cx="24" cy="30" r="11" fill="#e23a7a"/><path d="M24 41l0 5" stroke="#f3d7e2" stroke-width="2" stroke-linecap="round"/><path d="M24 38c-3 0-6-2-7-5 3 1 5 1 7 1s4 0 7-1c-1 3-4 5-7 5Z" fill="#fff" opacity=".85"/><path d="M24 19c-4-6-9-9-14-8 2 5 7 8 14 8Z" fill="#3fae4a"/><path d="M24 19c3-7 8-10 14-9-2 6-7 9-14 9Z" fill="#4caf50"/>${brillo(19,26,2.4,4)}`,
 papa:`<path d="M10 26c0-8 7-13 15-12 9 1 14 6 13 13-1 8-8 12-16 11-8-1-12-5-12-12Z" fill="#c9965a"/><g fill="#8d6335"><circle cx="18" cy="22" r="1.3"/><circle cx="29" cy="20" r="1.1"/><circle cx="32" cy="30" r="1.3"/><circle cx="21" cy="33" r="1.1"/></g>${brillo(17,24,2.6,4.5)}`,
 cebolla:cebolla('#e7b45a','#b37f2a'),
 cebolla_morada:cebolla('#9b3b8f','#5e1d57'),
 cebolla_cambray:`${tallo(20,30,16,4,'#4caf50',3)}${tallo(24,30,24,3,'#66bb6a',3)}${tallo(28,30,32,4,'#4caf50',3)}<ellipse cx="24" cy="36" rx="9" ry="8" fill="#f4efe2"/><path d="M24 44v3M21 44l-2 3M27 44l2 3" stroke="#d8cfb8" stroke-width="1.4" stroke-linecap="round"/>${brillo(20,34,2,4)}`,
 lechuga:`<circle cx="24" cy="27" r="16" fill="#7fcf4a"/><path d="M9 27c4-6 9-8 15-8s11 2 15 8c-4 4-9 6-15 6s-11-2-15-6Z" fill="#a6e36d"/><path d="M15 27c3-3 6-4 9-4s6 1 9 4c-3 3-6 4-9 4s-6-1-9-4Z" fill="#d4f59b"/><path d="M24 19v16" stroke="#e9ffd0" stroke-width="1.4" opacity=".8"/>`,
 lechuga_romana:`<path d="M24 44c-7-6-10-17-7-30 2-6 5-8 7-8s5 2 7 8c3 13 0 24-7 30Z" fill="#3e9a3a"/><path d="M24 44c-4-6-5-17-3-28 1-4 2-6 3-6s2 2 3 6c2 11 1 22-3 28Z" fill="#7fcf4a"/><path d="M24 12v32" stroke="#d9f7b8" stroke-width="1.6"/>`,
 espinaca:`<path d="M24 44C10 38 7 22 16 12c4-4 12-5 16 0 9 10 6 26-8 32Z" fill="#2e7d32"/><path d="M24 42V12M24 22l-6-4M24 28l7-5M24 34l-7-4" stroke="#8fd062" stroke-width="1.5" stroke-linecap="round" fill="none"/>`,
 cilantro:`${tallo(24,44,24,18,'#4caf50',2)}${tallo(24,32,14,20,'#4caf50',2)}${tallo(24,28,34,16,'#4caf50',2)}<g fill="#66bb6a"><circle cx="24" cy="14" r="5"/><circle cx="12" cy="17" r="4.5"/><circle cx="36" cy="13" r="4.5"/><circle cx="18" cy="9" r="3.5"/><circle cx="30" cy="8" r="3.5"/></g><g fill="#a6e36d"><circle cx="23" cy="13" r="2"/><circle cx="11" cy="16" r="1.8"/><circle cx="35" cy="12" r="1.8"/></g>`,
 limon:`<path d="M8 26c0-8 7-13 16-13s16 5 16 13-7 13-16 13S8 34 8 26Z" fill="#c6e04a" transform="rotate(-15 24 26)"/><circle cx="40" cy="22" r="2" fill="#a8c43a"/>${hojas('#3fae4a')}${brillo(17,22,2.6,5)}`,
 naranja:`<circle cx="24" cy="28" r="15" fill="#ff9a2e"/><g fill="#e07a12" opacity=".5"><circle cx="18" cy="30" r=".8"/><circle cx="28" cy="34" r=".8"/><circle cx="30" cy="25" r=".8"/><circle cx="22" cy="37" r=".8"/></g>${hojas('#3fae4a')}${brillo(18,23,3,5)}`,
 mango:`<defs><linearGradient id="dgm" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ff5a3c"/><stop offset=".5" stop-color="#ffb52e"/><stop offset="1" stop-color="#ffe14d"/></linearGradient></defs><path d="M14 16c8-6 22-3 24 9 2 11-7 18-16 17-9-1-13-7-12-14 1-5 4-6 4-12Z" fill="url(#dgm)"/>${tallo(16,15,13,8,'#6d4c2a',2.4)}<path d="M15 11c4-4 9-4 12-1-4 3-8 3-12 1Z" fill="#3fae4a"/>${brillo(29,22,2.4,5)}`,
 aguacate:`<path d="M24 6c-6 0-8 7-10 13-3 8-5 11-5 15 0 6 6 11 15 11s15-5 15-11c0-4-2-7-5-15-2-6-4-13-10-13Z" fill="#355e2b"/><path d="M24 10c-4 0-6 6-7 11-2 7-4 9-4 13 0 5 5 8 11 8s11-3 11-8c0-4-2-6-4-13-1-5-3-11-7-11Z" fill="#c5e07c"/><circle cx="24" cy="32" r="6.5" fill="#8a5a2b"/>${brillo(22,30,1.6,2.6)}`,
 lechuga_bola:`<circle cx="24" cy="28" r="15" fill="#9ad65a"/><path d="M11 30c3-7 8-10 13-10s10 3 13 10c-4 4-8 6-13 6s-9-2-13-6Z" fill="#c4ec86"/><circle cx="24" cy="28" r="7" fill="#e3f9b8"/><path d="M14 22c4-3 7-4 10-4M34 22c-4-3-7-4-10-4" stroke="#6fb33c" stroke-width="1.4" fill="none"/>`,
 brocoli:`<path d="M20 44l2-14h4l2 14Z" fill="#8fd062"/><path d="M22 32l-5-6M26 32l5-6" stroke="#8fd062" stroke-width="2.4" stroke-linecap="round"/><g fill="#2f7d32"><circle cx="15" cy="20" r="7"/><circle cx="33" cy="20" r="7"/><circle cx="24" cy="15" r="8"/><circle cx="24" cy="24" r="6"/></g><g fill="#4caf50"><circle cx="13" cy="18" r="2.4"/><circle cx="22" cy="12" r="2.6"/><circle cx="31" cy="17" r="2.4"/><circle cx="26" cy="22" r="2"/><circle cx="18" cy="23" r="2"/></g>`,
 apio:`<path d="M17 44c-1-10 0-22 3-30M24 44V12M31 44c1-10 0-22-3-30" stroke="#9ad65a" stroke-width="4.5" stroke-linecap="round" fill="none"/><path d="M17 44c-1-10 0-22 3-30M24 44V12M31 44c1-10 0-22-3-30" stroke="#d4f59b" stroke-width="1.3" stroke-linecap="round" fill="none"/><g fill="#3fae4a"><circle cx="19" cy="11" r="4"/><circle cx="24" cy="8" r="4.5"/><circle cx="29" cy="11" r="4"/><circle cx="15" cy="14" r="3"/><circle cx="33" cy="14" r="3"/></g>`,
 chile_serrano:`<path d="M18 12c8 0 13 10 12 24-.3 5-2 8-3.5 7-1-.6-.5-3-.5-6 0-10-3-17-8-19Z" fill="#2e9e3a"/><path d="M15 9c3-2 6-1 6 2l-1 3c-3 0-5-2-5-5Z" fill="#1f6b28"/>${tallo(16,9,13,4,'#1f6b28',2.2)}${brillo(23,22,1.5,5)}`,
 brote:`<path d="M24 44V24" stroke="#3fae4a" stroke-width="3" stroke-linecap="round"/><path d="M24 26c0-8-6-13-14-13 0 8 6 13 14 13Z" fill="#5fd07e"/><path d="M24 23c0-7 5-12 13-12 0 7-5 12-13 12Z" fill="#c6f36b"/>`};
D.fresas=D.fresa;
window.DIBUJO=id=>`<svg ${V}>${D[id]||D.brote}</svg>`;

// hojitas de celebración que saltan desde un elemento
const quieto=()=>window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
window.CELEBRA=(el,n=14)=>{if(!el||quieto()||!el.animate)return;const r=el.getBoundingClientRect();const cx=r.left+r.width/2,cy=r.top+r.height/2;
 const cols=['#c6f36b','#5fd07e','#ffb52e','#ff8a4c','#7cc8ff'];
 for(let i=0;i<n;i++){const s=document.createElement('i');s.className='hojita';const c=cols[i%cols.length];
  s.style.cssText=`left:${cx}px;top:${cy}px;background:${c}`;document.body.appendChild(s);
  const a=Math.PI*2*i/n+Math.random()*.5,d=50+Math.random()*60,x=Math.cos(a)*d,y=Math.sin(a)*d-40,g=rnd(-200,200);
  s.animate([{transform:'translate(-50%,-50%) scale(.4) rotate(0deg)',opacity:1},{transform:`translate(calc(-50% + ${x}px),calc(-50% + ${y}px)) scale(1) rotate(${g}deg)`,opacity:1,offset:.6},{transform:`translate(calc(-50% + ${x*1.2}px),calc(-50% + ${y+60}px)) scale(.8) rotate(${g*1.6}deg)`,opacity:0}],{duration:900+Math.random()*300,easing:'cubic-bezier(.2,.7,.3,1)'}).onfinish=()=>s.remove()}};
const rnd=(a,b)=>a+Math.random()*(b-a);
// cuenta de 0 al número (para los porcentajes grandes)
window.CUENTA=root=>{if(quieto())return;(root||document).querySelectorAll('[data-cuenta]').forEach(el=>{const fin=Number(el.dataset.cuenta)||0;if(!fin)return;const t0=performance.now(),dur=700;
 const paso=t=>{const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,3);el.textContent=Math.round(fin*e)+(el.dataset.suf||'');if(k<1)requestAnimationFrame(paso)};requestAnimationFrame(paso)})};
}
