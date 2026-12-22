// Service worker: deja abrir la app sin señal en el huerto.
// Red primero: con internet siempre baja lo más nuevo (así ves tus cambios al editar);
// sin internet usa la última copia guardada. Cambia VERSION si quieres borrar la copia vieja.
const VERSION='huerto-v5';
const BASE=['./','index.html','css/estilos.css','manifest.webmanifest',
 'js/app/nucleo.js','js/app/foto.js','js/app/paneles.js','js/app/tablero.js','js/app/regar.js','js/app/chat.js','js/app/arranque.js',
 'js/dibujos.js','js/vista3d.js','js/metas.js','js/plantas.js','js/sembrar.js','js/clima.js','js/efectos.js','js/vendor/three.min.js',
 'img/huerto-19.webp','img/icono.svg','img/icono-192.png','img/icono-512.png'];
// de otros sitios solo se guardan las letras y Three.js; el clima y Home Assistant siempre van en vivo
const AJENOS=/^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com)\//;

self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(BASE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 if(u.origin!==location.origin&&!AJENOS.test(r.url))return;
 e.respondWith(fetch(r).then(res=>{if(res.ok||res.type==='opaque'){const copia=res.clone();caches.open(VERSION).then(c=>c.put(r,copia))}return res})
  .catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('index.html'):Response.error()))))});
