// Arranque: puente para la vista 3D, pestañas, catálogo de plantas, migraciones y carga de datos. Va al final.
// Se carga como script normal: comparte nombres con los demás archivos de js/app/ (ver index.html).

// ===== Puente para la pestaña 3D y navegación por pestañas =====
window.HUERTO={viva,vivasDe,siembraDe,frutaDe,render:()=>render(),pintaCamas:()=>pintaCamas(),LUGAR,achicarFoto,flash,humZona,cosechaEst,SAL,today,parse,zcol,zoneState,valveOn,zonas,sens,lastLectura,WMO,S,put,del,uid,esc,num,fmtD,openSheet,closeSheet,enTemporada,foto,zona,bedInfo,cname,haNum,HA,selectBed,WX:()=>WX,sample:()=>sample,assets:()=>assets,haUrl:()=>{try{return localStorage.getItem('ha-url')||''}catch(e){return ''}}};
function tab(){const v=location.hash==='#vista'?'vista':'tablero';$('t-tablero').classList.toggle('on',v==='tablero');$('t-vista').classList.toggle('on',v==='vista');document.querySelectorAll('.tabs a').forEach(a=>a.toggleAttribute('aria-current',a.getAttribute('href')==='#'+v));if(v==='vista'&&window.V3D)window.V3D.abrir()}
window.addEventListener('hashchange',tab);setTimeout(tab,0);

// ===== Arranque =====
// app instalable y sin señal: solo en https o localhost (no dentro de Claude ni abriendo el archivo directo)
if('serviceWorker' in navigator&&window.isSecureContext&&!window.claude&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});
render();
clima();setInterval(clima,600000);haConnect();setInterval(render,60000);
// ===== Catálogo: la lista de arath son 22 (dic 2026) =====
// [id, nombre, zona, días a cosecha]  ·  frutales: [id, nombre, temporada]
const CATALOGO_V=20;
const ANUALES=[['tomate','Tomate',80],['chile','Chile jalapeño',85],['chile_serrano','Chile serrano',85],['calabacita','Calabacita',50],['pepino','Pepino',55],['fresa','Fresas',90],['zanahoria','Zanahoria',75],['rabano','Rábano',28],['papa','Papa',100],['cebolla','Cebolla',120],['cebolla_cambray','Cebolla cambray',70],['cebolla_morada','Cebolla morada',120],['lechuga','Lechuga orejona',55],['lechuga_bola','Lechuga bola',75],['brocoli','Brócoli',80],['apio','Apio',100],['espinaca','Espinaca',45],['cilantro','Cilantro',45]];
const FRUTALES=[['limon','Limón','Todo el año, más en verano'],['mango','Mango','May a ago'],['naranja','Naranja','Nov a mar'],['aguacate','Aguacate','Jul a oct']];
// 4 zonas de riego según el agua que toma cada planta
const ZONAS4=[{id:'z1',nombre:'Zona 1 · Hojas',flujo:4,dias:[0,1,2,3,4,5,6],hora:'07:00',minutos:10,umbral:50},
 {id:'z2',nombre:'Zona 2 · Raíces y bulbos',flujo:4,dias:[0,1,2,3,4,5,6],hora:'07:20',minutos:15,umbral:40},
 {id:'z3',nombre:'Zona 3 · Frutos',flujo:4,dias:[1,3,5],hora:'07:45',minutos:25,umbral:40},
 {id:'z4',nombre:'Zona 4 · Frutales',flujo:6,dias:[1,4],hora:'06:00',minutos:60,umbral:30}];
const ZONA_DE={lechuga_bola:1,brocoli:1,apio:1,chile_serrano:3,lechuga:1,lechuga_romana:1,espinaca:1,cilantro:1,fresa:1,rabano:2,zanahoria:2,papa:2,cebolla:2,cebolla_cambray:2,cebolla_morada:2,tomate:3,chile:3,calabacita:3,pepino:3,limon:4,mango:4,naranja:4,aguacate:4};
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
// Lo que ya está sembrado (dic 2026): se anota una sola vez en cada copia de la app que aún no lo tenga.
const SIEMBRAS0=[['torre1-lechuga-bola','lechuga_bola',11,'2026-11-30','torre','t1',1],['torre1-brocoli','brocoli',2,'2026-11-30','torre','t1',1],
 ['fresa-esponja','fresa',6,'2026-12-15','esponja'],['fresa-mezcla','fresa',8,'2026-12-15','mezcla'],['tomate','tomate',8,'2026-12-15','esponja'],
 ['jalapeno','chile',8,'2026-12-15','esponja'],['orejona','lechuga',30,'2026-12-15','esponja'],['cilantro','cilantro',16,'2026-11-30','esponja']];
function siembrasIniciales(){if(S.ajustes.some(x=>x.id==='siembras0'))return;
 if(!S.lotes.length)SIEMBRAS0.forEach(([id,c,n,f,d,t,b])=>put('lotes',id,{cultivo:c,n,fecha:f,donde:d,torre:t||'',brote:b?f:'',ts:Date.now()}));
 if(!S.ajustes.some(x=>x.id==='torres'))put('ajustes','torres',{lista:[{id:'t1',nombre:'Torre 1',hoyos:18},{id:'t2',nombre:'Torre 2',hoyos:30}]});
 SIEMBRAS0.forEach(([,c,,f])=>{const x=S.cultivos.find(y=>y.id===c);if(x&&!x.siembra)put('cultivos',c,{...x,siembra:f})});
 put('ajustes','siembras0',{v:1})}
// los árboles (dic 2026): uno de cada uno, injertos jóvenes comprados juntos; el naranjo ya tiene fruta verde
function arbolesIniciales(){if(S.ajustes.some(x=>x.id==='arboles0'))return;
 [['mango',''],['limon',''],['naranja','verde']].forEach(([id,fr])=>{const c=S.cultivos.find(x=>x.id===id);if(c&&c.arboles==null)put('cultivos',id,{...c,arboles:1,injerto:true,edad:'joven',fruta:fr,frutaDesde:fr?'2026-12-22':'',nota:'Comprados juntos, edad exacta desconocida'})});
 put('ajustes','arboles0',{v:1})}
// la cama de chile se parte en dos: arriba jalapeño, abajo serrano (una sola vez)
function camaChiles(){if(S.ajustes.some(x=>x.id==='camaChiles'))return;const e=S.camas.find(b=>b.id==='cE');
 if(e&&e.cultivo==='chile'&&!S.camas.some(b=>b.cultivo==='chile_serrano')){const h=Math.round(e.h/2*10000)/10000;
  put('camas','cE',{...e,h,mitad:'a'});put('camas','cE2',{nombre:'Cama E (abajo)',cultivo:'chile_serrano',x:e.x,y:Math.round((e.y+h)*10000)/10000,w:e.w,h:Math.round((e.h-h)*10000)/10000,mitad:'b'})}
 put('ajustes','camaChiles',{v:1})}
// Las lechugas viven en las torres hidropónicas, no en camas: sus camas quedan para el apio y el brócoli (una sola vez)
function camasLibres(){if(S.ajustes.some(x=>x.id==='camasLibres'))return;
 [['cB','lechuga','apio'],['cC','lechuga_bola','brocoli']].forEach(([id,de,a])=>{const b=S.camas.find(x=>x.id===id);if(b&&b.cultivo===de&&!S.camas.some(x=>x.cultivo===a))put('camas',id,{...b,cultivo:a})});
 put('ajustes','camasLibres',{v:1})}
// Una versión anterior dejó el brócoli y la bola fuera de la lista; arath los quiere: vuelven a la cantidad sugerida
function regresaBrocoli(){if(!S.ajustes.some(x=>x.id==='lista21'))return;
 S.cultivos.filter(c=>['brocoli','lechuga_bola'].includes(c.id)&&c.quiero===0).forEach(c=>{const x={...c};delete x.quiero;put('cultivos',c.id,x)});
 del('ajustes','lista21')}
// arath tiene una sola lechuga además de la orejona, y es redonda: es la bola (75 días), no romana.
// Pasa a bola todo lo que haya como romana (también lo que una versión anterior juntó ahí) y quita la repetida.
function juntarBola(){const B='lechuga_bola',R='lechuga_romana';const r=S.cultivos.find(x=>x.id===R),b=S.cultivos.find(x=>x.id===B);
 ['lotes','cosechas','camas'].forEach(col=>S[col].filter(x=>x.cultivo===R).forEach(x=>{const o={...x,cultivo:B};delete o.antes;put(col,x.id,o)}));
 const mb=S.metas.find(m=>m.cultivo===B),mr=S.metas.find(m=>m.cultivo===R);
 if(mr&&!mb){const o={...mr,cultivo:B};delete o.antes;put('metas','m-'+B,o);del('metas',mr.id)}
 if(!r)return;const o={...catalogo().find(c=>c.id===B),...(b||{})};if(r.siembra&&(!o.siembra||r.siembra<o.siembra))o.siembra=r.siembra;if(o.quiero==null&&r.quiero!=null)o.quiero=r.quiero;
 put('cultivos',B,o);if(!(mb&&mr))del('cultivos',R)}
// Metas viejas que guardaban sus plantas aparte: pasan a Mis plantas, que es la única cuenta (una sola vez)
function siembrasALotes(){if(S.ajustes.some(x=>x.id==='siembrasLotes'))return;
 S.metas.filter(m=>!S.lotes.some(l=>l.cultivo===m.cultivo)).forEach(m=>{const ss=Array.isArray(m.siembras)&&m.siembras.length?m.siembras:m.ultima&&Number(m.plantas)>0?[{fecha:m.ultima,n:Number(m.plantas)}]:[];
  ss.filter(x=>x.fecha&&Number(x.n)>0).forEach((x,i)=>put('lotes','meta-'+m.cultivo+'-'+i,{cultivo:m.cultivo,n:Number(x.n),fecha:x.fecha,donde:'cama',torre:'',brote:x.fecha,ts:Date.now()}))});
 put('ajustes','siembrasLotes',{v:1})}
let sincronizado=false;
// Deja exactamente las plantas del catálogo: agrega las que faltan, pone los nombres de la lista y quita las que no están (una sola vez).
function sincronizarCatalogo(){if(sincronizado)return;sincronizado=true;setTimeout(anotaLlave,4000);migrarZonas();migrarCamas();setTimeout(siembrasIniciales,1500);setTimeout(arbolesIniciales,1600);setTimeout(camaChiles,1800);setTimeout(regresaBrocoli,1900);setTimeout(juntarBola,2000);setTimeout(camasLibres,2100);setTimeout(siembrasALotes,2200);const aj=S.ajustes.find(x=>x.id==='catalogo');if(aj&&Number(aj.v)>=CATALOGO_V)return;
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
