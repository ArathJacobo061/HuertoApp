// ===== Pestaña "Vista 3D y cámaras" =====
// Usa los datos de app.js a través de window.HUERTO. Three.js se carga solo al abrir la pestaña.
{
const H=()=>window.HUERTO;
const $=id=>document.getElementById(id);
let T=null,scene,cam,ren,sunL,hemi,root,clouds,rain,pick=[],labels=[],leds=[],started=false,raf=0,SEL3=null,ORB={th:.6,ph:.95,r:34,tx:0,tz:0},horaSim=null,CAPA='normal',FOTO_I=0;
const W3=20; // ancho del huerto en metros (aprox.); el largo sale de la proporción de la foto
const LOOK={tomate:[0x3d8a3a,0xe0452c],fresa:[0x4a9a42,0xe23b4e],zanahoria:[0x8fd068,0xf08a24],lechuga:[0xa8e07a,0xd7f5b0],rabano:[0x5fae4c,0xe0559a],chile:[0x3a7d36,0xd73222],cilantro:[0x62c25a,0xa5ea8e],apio:[0x9fd38a,0xcfeeb8],papa:[0x2f6e33,0x5d9a4c],calabacita:[0x3f8c3c,0x8fbf4a],pepino:[0x3c8a3e,0x2f7a2f],cebolla:[0x7fbf6a,0xe8d9a8],cebolla_cambray:[0x8fd070,0xf2f2e6],cebolla_morada:[0x76b866,0x9c3b7a],lechuga_romana:[0x6fbf58,0xbfe89a],lechuga_bola:[0x6fbf58,0xbfe89a],espinaca:[0x2f7f35,0x3f9a45],aguacate:[0x2a5f30,0x4f7a2a],limon:[0x2f7a3a,0xe8e04a],naranja:[0x2b6f35,0xf39a2b],mango:[0x2e7438,0xf2b13a]};
const FRUTO=/tomate|fresa|chile|r[aá]bano|zanahoria|lim[oó]n|naranja|mango|calabacita|pepino|aguacate/i;
const kind=c=>{if(c&&LOOK[c.id])return c.id;const n=(c&&c.nombre||'').toLowerCase();for(const k of Object.keys(LOOK))if(n.includes(k.slice(0,5)))return k;if(/r[aá]bano/.test(n))return 'rabano';if(/lim[oó]n/.test(n))return 'limon';return null};

// Three.js va en js/vendor/ para que la vista 3D funcione sin internet; si falta, se baja de cdnjs.
const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no()};document.head.append(s)});
async function cargarThree(){if(!window.THREE){try{await script('js/vendor/three.min.js')}catch(e){await script('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js')}}return window.THREE}

async function iniciar(){
 if(started)return;started=true;$('v3dMsg').textContent='Cargando el huerto en 3D…';
 try{T=await cargarThree()}catch(e){$('v3dMsg').textContent='No se pudo cargar el motor 3D. Revisa tu conexión.';return}
 const box=$('v3d');
 try{ren=new T.WebGLRenderer({antialias:true});}catch(e){$('v3dMsg').textContent='Tu navegador no tiene WebGL activo, por eso no se puede dibujar en 3D.';return}
 ren.setPixelRatio(Math.min(2,devicePixelRatio));ren.outputEncoding=T.sRGBEncoding;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
 box.prepend(ren.domElement);$('v3dMsg').textContent='';
 scene=new T.Scene();cam=new T.PerspectiveCamera(45,1,.1,500);
 hemi=new T.HemisphereLight(0xdfefff,0x3a5a2a,.7);scene.add(hemi);
 sunL=new T.DirectionalLight(0xfff2d8,1.1);sunL.castShadow=true;sunL.shadow.mapSize.set(2048,2048);const sc=sunL.shadow.camera;sc.left=-30;sc.right=30;sc.top=30;sc.bottom=-30;scene.add(sunL);
 controles(box);
 new ResizeObserver(tam).observe(box);tam();
 construir();loop();
}
function tam(){if(!ren)return;const b=$('v3d');const w=b.clientWidth,h=b.clientHeight;ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}

let texs=[];
function texFoto(url){texs=[];const t=new T.TextureLoader().load(url,()=>{texs.forEach(x=>{x.image=t.image;x.needsUpdate=true})});t.encoding=T.sRGBEncoding;t.anisotropy=8;texs.push(t);return t}
function construir(){
 if(!T)return;firma=JSON.stringify([H().S.camas,H().S.cultivos,H().S.camaras,H().foto(),H().S.zonas.map(z=>H().HA.st[z.haV]&&H().HA.st[z.haV].state),!!H().WX()]);const h=H();const F=h.foto();const D3=W3/F.ar;
 if(root)scene.remove(root);root=new T.Group();scene.add(root);pick=[];
 $('v3dLabels').innerHTML='';labels=[];
 // terreno alrededor y suelo con la foto real
 const pasto=new T.Mesh(new T.PlaneGeometry(W3*4,D3*3),new T.MeshStandardMaterial({color:0x335a2c,roughness:1}));pasto.rotation.x=-Math.PI/2;pasto.position.y=-.02;pasto.receiveShadow=true;root.add(pasto);
 const base=texFoto(F.url);
 const suelo=new T.Mesh(new T.PlaneGeometry(W3,D3),new T.MeshStandardMaterial({map:base,roughness:.95}));suelo.rotation.x=-Math.PI/2;suelo.receiveShadow=true;root.add(suelo);
 const madera=new T.MeshStandardMaterial({color:0x8a6a45,roughness:.9});
 h.S.camas.forEach(b=>{
  const I=h.bedInfo(b);const bw=b.w*W3,bd=b.h*D3,x=(b.x+b.w/2-.5)*W3,z=(b.y+b.h/2-.5)*D3;
  const g=new T.Group();g.position.set(x,0,z);g.userData.bed=b.id;root.add(g);
  if(I.area&&b.tipo==='agua'){const r=Math.max(.35,Math.min(bw,bd)/2);const tk=new T.Mesh(new T.CylinderGeometry(r,r*.95,r*2.2,32),new T.MeshStandardMaterial({color:0x2c2f33,roughness:.5}));tk.position.y=r*1.1;tk.castShadow=true;g.add(tk);
   const lv=I.lv!=null?I.lv/100:.6;const w=new T.Mesh(new T.CylinderGeometry(r*1.01,r*1.01,r*2.2*lv,32),new T.MeshStandardMaterial({color:0x5fb4ff,transparent:true,opacity:.35}));w.position.y=r*1.1*lv;g.add(w);pick.push(tk);tk.userData.bed=b.id;}
  else{
   const alto=I.area?.15:.35;
   const t=base.clone();texs.push(t);if(base.image&&base.image.complete)t.needsUpdate=true;t.repeat.set(b.w,b.h);t.offset.set(b.x,1-b.y-b.h);
   const top=new T.MeshStandardMaterial({map:t,roughness:.9});
   const m=new T.Mesh(new T.BoxGeometry(bw,alto,bd),[madera,madera,top,madera,madera,madera]);m.position.y=alto/2;m.castShadow=true;m.receiveShadow=true;m.userData.bed=b.id;g.add(m);pick.push(m);
   // borde de estado
   const ed=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(bw+.06,alto+.02,bd+.06)),new T.LineBasicMaterial({color:new T.Color(I.col)}));ed.position.y=alto/2;g.add(ed);g.userData.edge=ed;
   // plantas en relieve según cultivo y avance
   const c=I.c;const k=kind(c);
   if(c&&k){const[cl,cf]=LOOK[k];const tree=c.tipo==='perenne';const p=I.k.pct!=null?I.k.pct/100:(tree?1:.6);
    if(tree){const r=Math.min(bw,bd)*.4;const tr=new T.Mesh(new T.CylinderGeometry(r*.1,r*.14,r,8),madera);tr.position.y=alto+r/2;g.add(tr);const cp=new T.Mesh(new T.SphereGeometry(r,20,16),new T.MeshStandardMaterial({color:cl,roughness:.8}));cp.position.y=alto+r*1.5;cp.castShadow=true;g.add(cp)}
    else{const paso=Math.max(.35,Math.min(bw,bd)/5);const nx=Math.max(1,Math.floor(bw/paso)),nz=Math.max(1,Math.floor(bd/paso));const n=Math.min(160,nx*nz);
     const rr=paso*.38*(.45+.55*p);const geo=new T.SphereGeometry(1,10,8);const inst=new T.InstancedMesh(geo,new T.MeshStandardMaterial({color:cl,roughness:.85}),n);inst.castShadow=true;
     const fr=FRUTO.test(c.nombre)&&(p>.6||b.frutos)?new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshStandardMaterial({color:cf,roughness:.5}),n):null;
     const M=new T.Matrix4();let i=0;
     for(let a=0;a<nx&&i<n;a++)for(let q=0;q<nz&&i<n;q++,i++){const px=-bw/2+paso*(a+.5),pz=-bd/2+paso*(q+.5),s=rr*(.85+((a*7+q*13)%5)/20);
      M.compose(new T.Vector3(px,alto+s*.8,pz),new T.Quaternion(),new T.Vector3(s,s*.8,s));inst.setMatrixAt(i,M);
      if(fr){const fs=s*.3;M.compose(new T.Vector3(px+s*.5,alto+s*.9,pz+s*.3),new T.Quaternion(),new T.Vector3(fs,fs,fs));fr.setMatrixAt(i,M)}}
     g.add(inst);if(fr)g.add(fr)}}
   // capa de color (mapa de humedad, salud o temperatura), oculta en modo normal
   const cp=new T.Mesh(new T.PlaneGeometry(bw,bd),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.0,depthWrite:false}));cp.rotation.x=-Math.PI/2;cp.position.y=alto+.9;cp.renderOrder=2;g.add(cp);g.userData.capa=cp;g.userData.alto=alto;
   if(I.on){const agua=new T.Mesh(new T.PlaneGeometry(bw,bd),new T.MeshBasicMaterial({color:0x7cc8ff,transparent:true,opacity:.35}));agua.rotation.x=-Math.PI/2;agua.position.y=alto+.03;g.add(agua);g.userData.agua=agua}
  }
  // etiqueta HTML
  const el=document.createElement('button');el.type='button';el.className='lbl';el.dataset.bed3=b.id;
  el.innerHTML=`<i style="background:${I.col}"></i>`;const sp=document.createElement('span');sp.textContent=I.area?b.nombre:I.c?I.c.nombre:'Sin cultivo';el.append(sp);
  $('v3dLabels').append(el);labels.push({el,pos:new T.Vector3(x,.9,z),id:b.id});
 });
 // cámaras como postes, con foquito de estado
 leds=[];
 const foco=(x,y,z,ok,nombre,info)=>{const col=ok==='ok'?0x46e07a:ok==='sim'?0xf2b84b:0xff5a4a;const m=new T.Mesh(new T.SphereGeometry(.09,12,10),new T.MeshBasicMaterial({color:col}));m.position.set(x,y,z);root.add(m);
  const halo=new T.Mesh(new T.SphereGeometry(.2,12,10),new T.MeshBasicMaterial({color:col,transparent:true,opacity:.3}));halo.position.copy(m.position);root.add(halo);leds.push(halo);
  const el=document.createElement('span');el.className='lbl dev '+ok;el.innerHTML=`<i></i>${h.esc(nombre)}`;el.title=info;$('v3dLabels').append(el);labels.push({el,pos:new T.Vector3(x,y+.35,z),id:null})};
 h.S.camaras.forEach(cm=>{const b=h.S.camas.find(x=>x.id===cm.cama);if(!b)return;const x=(b.x-.5)*W3+.15,z=(b.y-.5)*D3+.15;
  const p=new T.Mesh(new T.CylinderGeometry(.04,.04,1.6,6),new T.MeshStandardMaterial({color:0x333333}));p.position.set(x,.8,z);root.add(p);
  const cb=new T.Mesh(new T.BoxGeometry(.25,.16,.16),new T.MeshStandardMaterial({color:0xf0f0f0}));cb.position.set(x+.1,1.62,z);root.add(cb);
  const st=cm.entidad&&h.HA.st[cm.entidad];const reciente=h.S.fotos.some(f=>f.camara===cm.id&&Date.now()-(f.ts||0)<864e5);
  foco(x+.1,1.82,z,cm.fuente==='ha'?(h.HA.ok&&st&&st.state!=='unavailable'?'ok':'off'):cm.fuente==='fotos'?(reciente?'ok':'sim'):'sim',cm.nombre,cm.fuente==='ha'?'Cámara de Home Assistant':cm.fuente==='fotos'?(reciente?'Foto de hoy':'Sin foto de hoy'):'Simulación')});
 // un ESP32 por zona: caja junto a la primera cama de la zona
 // solo se dibujan cuando ya hay Home Assistant: antes serían puros focos rojos de "sin conexión"
 if(h.HA.ok||h.haUrl())h.zonas().forEach(zn=>{const b=h.S.camas.find(x=>{const c=h.S.cultivos.find(k=>k.id===x.cultivo);return c&&c.zona==zn.n});if(!b)return;const x=(b.x+b.w-.5)*W3+.25,z=(b.y-.5)*D3+.2;
  const bx=new T.Mesh(new T.BoxGeometry(.3,.2,.22),new T.MeshStandardMaterial({color:0x1d3b6b,roughness:.4}));bx.position.set(x,.5,z);bx.castShadow=true;root.add(bx);
  const pt=new T.Mesh(new T.CylinderGeometry(.03,.03,.4,6),new T.MeshStandardMaterial({color:0x555555}));pt.position.set(x,.2,z);root.add(pt);
  const ok=h.HA.ok&&(h.HA.st[zn.haH]||h.HA.st[zn.haV]);foco(x,.68,z,ok?'ok':'off','ESP32 '+zn.nombre.split('·')[0].trim(),ok?'Conectado':'Sin conexión')});
 // nubes y lluvia según el clima
 clouds=new T.Group();root.add(clouds);const WX=h.WX();const nub=WX&&WX.current.cloud_cover!=null?Math.round(WX.current.cloud_cover/12):3;
 const cm=new T.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.85,roughness:1});
 for(let i=0;i<nub;i++){const c=new T.Group();for(let j=0;j<5;j++){const s=new T.Mesh(new T.SphereGeometry(1.2+Math.random()*1.2,12,10),cm);s.position.set(j*1.4-3,Math.random()*.6,Math.random()*1.2);c.add(s)}c.position.set(Math.random()*60-30,14+Math.random()*4,Math.random()*50-25);c.userData.v=.004+Math.random()*.006;clouds.add(c)}
 const lluvia=WX&&WX.current.weather_code>=51&&WX.current.weather_code<=82;
 rain=null;if(lluvia){const n=1500,pos=new Float32Array(n*3);for(let i=0;i<n;i++){pos[i*3]=Math.random()*40-20;pos[i*3+1]=Math.random()*18;pos[i*3+2]=Math.random()*40-20}const gm=new T.BufferGeometry();gm.setAttribute('position',new T.BufferAttribute(pos,3));rain=new T.Points(gm,new T.PointsMaterial({color:0xaad4ff,size:.08,transparent:true,opacity:.7}));root.add(rain)}
 luz();capa(CAPA);
}
// capas: pintar las camas por humedad, salud o temperatura
const ESC=(v,a,b,cs)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));const i=Math.min(cs.length-2,Math.floor(t*(cs.length-1)));const f=t*(cs.length-1)-i;return new T.Color(cs[i]).lerp(new T.Color(cs[i+1]),f)};
function capa(k){CAPA=k;document.querySelectorAll('#v3dCapas [data-capa]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.capa===k));if(!T||!root)return;const h=H();
 const tAire=h.haNum(h.sens().t)??(h.WX()&&h.WX().current?h.WX().current.temperature_2m:null);
 root.children.forEach(g=>{const cp=g.userData.capa;if(!cp)return;const b=h.S.camas.find(x=>x.id===g.userData.bed);if(!b)return;const I=h.bedInfo(b);let col=null;
  if(k==='humedad'){const hz=I.z&&h.humZona(I.z);col=hz?ESC(hz.v,15,70,[0xff5a4a,0xf2b84b,0x7cc8ff,0x2f7cff]):new T.Color(0x777777)}
  else if(k==='salud'){col=new T.Color(I.sal?h.SAL[I.sal][1]:(I.c?'#46e07a':'#777777'))}
  else if(k==='temp'){col=tAire!=null?ESC(tAire,10,38,[0x2f7cff,0x46e07a,0xf2b84b,0xff5a4a]):new T.Color(0x777777)}
  cp.material.color=col||new T.Color(0xffffff);cp.material.opacity=k==='normal'?0:.55;cp.visible=k!=='normal';
  if(g.userData.edge)g.userData.edge.material.color=col||new T.Color(I.col)});
 const L=$('v3dLeyenda');if(L)L.innerHTML=k==='humedad'?'<span>Seco</span><i class="g-hum"></i><span>Húmedo</span>':k==='salud'?'<span><b style="background:#46e07a"></b>Sana</span><span><b style="background:#f2b84b"></b>Estrés</span><span><b style="background:#ff7a5c"></b>Plaga</span>':k==='temp'?`<span>Fresco</span><i class="g-temp"></i><span>Calor</span>${tAire!=null?' · '+Math.round(tAire)+'°':' · sin dato'}`:'';
 if(L)L.hidden=k==='normal'}
// sol y cielo según la hora real (o la del control de simulación)
function luz(){if(!T)return;const now=new Date();const h=horaSim!=null?horaSim:now.getHours()+now.getMinutes()/60;
 const a=(h-6)/12*Math.PI;const alt=Math.sin(a);const dia=Math.max(0,alt);
 sunL.position.set(Math.cos(a)*30,Math.max(2,alt*30),-12);sunL.intensity=.15+dia*1.15;
 const cDia=new T.Color(0x8fc3ec),cTarde=new T.Color(0xf3a86b),cNoche=new T.Color(0x0c1730);
 const cielo=dia>.25?cDia.clone():dia>0?cTarde.clone().lerp(cDia,dia*4):cNoche.clone().lerp(cTarde,Math.max(0,alt+.25)*4);
 scene.background=cielo;scene.fog=new T.Fog(cielo,60,140);
 sunL.color=new T.Color(dia>.25?0xfff2d8:0xffb27a);hemi.intensity=.25+dia*.6;
 $('v3dHora').textContent=(horaSim!=null?'Simulado · ':'Ahora · ')+String(Math.floor(h)).padStart(2,'0')+':'+String(Math.round(h%1*60)).padStart(2,'0')}

function controles(box){let d=null,pz=null;const c=ren.domElement,dd=new Map();const dist=()=>{const[a,b]=[...dd.values()];return Math.hypot(a.x-b.x,a.y-b.y)||1};
 c.addEventListener('pointerdown',e=>{dd.set(e.pointerId,{x:e.clientX,y:e.clientY});if(dd.size===2){d=null;pz={d:dist(),r:ORB.r};return}d={x:e.clientX,y:e.clientY,th:ORB.th,ph:ORB.ph,m:false};c.setPointerCapture(e.pointerId)});
 const fin=e=>{dd.delete(e.pointerId);if(dd.size<2)pz=null};c.addEventListener('pointercancel',e=>{fin(e);d=null});
 c.addEventListener('pointermove',e=>{if(dd.has(e.pointerId))dd.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pz&&dd.size===2){ORB.r=Math.max(6,Math.min(80,pz.r*pz.d/dist()));return}if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.abs(dx)+Math.abs(dy)>4)d.m=true;ORB.th=d.th-dx*.006;ORB.ph=Math.max(.25,Math.min(1.45,d.ph-dy*.005))});
 c.addEventListener('pointerup',e=>{fin(e);if(d&&!d.m)tocar(e);d=null});
 c.addEventListener('wheel',e=>{e.preventDefault();ORB.r=Math.max(6,Math.min(80,ORB.r*(e.deltaY>0?1.1:.9)))},{passive:false});
 $('v3dIn').onclick=()=>ORB.r=Math.max(6,ORB.r*.8);$('v3dOut').onclick=()=>ORB.r=Math.min(80,ORB.r*1.25);
 $('v3dReset').onclick=()=>{ORB={th:.6,ph:.95,r:34,tx:0,tz:0};elegir(null)};
 $('v3dLabels').addEventListener('click',e=>{const b=e.target.closest('[data-bed3]');if(b)elegir(b.dataset.bed3)})}
function tocar(e){const r=ren.domElement.getBoundingClientRect();const v=new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);const rc=new T.Raycaster();rc.setFromCamera(v,cam);const hit=rc.intersectObjects(pick,false)[0];elegir(hit?hit.object.userData.bed:null)}
function elegir(id){const nuevo=id!==SEL3;SEL3=id;FOTO_I=0;const h=H();const b=h.S.camas.find(x=>x.id===id);if(b){const F=h.foto();ORB.tx=(b.x+b.w/2-.5)*W3;ORB.tz=(b.y+b.h/2-.5)*W3/F.ar;ORB.r=Math.max(5,Math.min(9,Math.max(b.w*W3,b.h*W3/F.ar)*1.6));ORB.ph=.85;if(nuevo&&window.FX)window.FX.play('abrir')}else{ORB.tx=0;ORB.tz=0;ORB.r=34;ORB.ph=.95}panel()}

function loop(){raf=requestAnimationFrame(loop);if(document.hidden||!$('t-vista').classList.contains('on'))return;
 const k=.07;ORB.tx0=(ORB.tx0??0)+(ORB.tx-(ORB.tx0??0))*k;ORB.tz0=(ORB.tz0??0)+(ORB.tz-(ORB.tz0??0))*k;ORB.r0=(ORB.r0??ORB.r)+(ORB.r-(ORB.r0??ORB.r))*k;ORB.ph0=(ORB.ph0??ORB.ph)+(ORB.ph-(ORB.ph0??ORB.ph))*k;
 cam.position.set(ORB.tx0+ORB.r0*Math.sin(ORB.ph0)*Math.sin(ORB.th),ORB.r0*Math.cos(ORB.ph0),ORB.tz0+ORB.r0*Math.sin(ORB.ph0)*Math.cos(ORB.th));
 leds.forEach((l,i)=>{const s=1+.35*Math.sin(performance.now()/350+i);l.scale.set(s,s,s)});cam.lookAt(ORB.tx0,0,ORB.tz0);
 if(clouds)clouds.children.forEach(c=>{c.position.x+=c.userData.v*10;if(c.position.x>40)c.position.x=-40});
 if(rain){const p=rain.geometry.attributes.position;for(let i=0;i<p.count;i++){let y=p.getY(i)-.35;if(y<0)y=18;p.setY(i,y)}p.needsUpdate=true}
 const t=performance.now()/1000;root&&root.children.forEach(g=>{if(g.userData.agua)g.userData.agua.material.opacity=.2+.18*Math.sin(t*4)});
 const w=ren.domElement.clientWidth,hh=ren.domElement.clientHeight;
 labels.forEach(l=>{const p=l.pos.clone().project(cam);if(!l.id&&ORB.r0>40){l.el.style.display='none';return}const vis=p.z<1&&Math.abs(p.x)<1.05&&Math.abs(p.y)<1.05;l.el.style.display=vis?'':'none';if(vis){l.el.style.transform=`translate(${(p.x*.5+.5)*w}px,${(-p.y*.5+.5)*hh}px) translate(-50%,-100%)`;l.el.classList.toggle('on',l.id===SEL3)}});
 ren.render(scene,cam)}

// ===== Cámaras =====
const FUENTE={fotos:'Fotos desde el celular',ha:'Cámara de Home Assistant',sim:'Simulación'};
function feedHTML(cm,grande){const h=H();const b=h.S.camas.find(x=>x.id===cm.cama);const fotos=h.S.fotos.filter(f=>f.camara===cm.id).sort((a,b)=>(b.ts||0)-(a.ts||0));
 const st=cm.entidad&&h.HA.st[cm.entidad];
 if(cm.fuente==='ha'&&st&&h.HA.ok&&!window.claude){const u=h.haUrl();return `<img class="feed" alt="Cámara en vivo" src="${h.esc(u.replace(/\/$/,'')+'/api/camera_proxy_stream/'+cm.entidad+'?token='+(st.attributes&&st.attributes.access_token||''))}"><span class="rec live">EN VIVO</span>`}
 if(cm.fuente==='fotos'&&fotos[0])return `<img class="feed" alt="Última foto" src="${h.esc(fotos[0].url)}"><span class="rec">FOTO · ${h.esc(new Date(fotos[0].ts).toLocaleString('es-MX',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))}</span>`;
 // simulación: acercamiento de la cama en la foto aérea, con movimiento leve
 const F=h.foto();if(!b)return '<div class="feed empty">Sin cama asignada</div>';
 const bx=b.w>=1?0:b.x/(1-b.w)*100,by=b.h>=1?0:b.y/(1-b.h)*100;
 return `<div class="feed sim" style="background-image:url('${String(F.url).replace(/['\\]/g,'')}');background-size:${100/b.w*1.15}% ${100/b.h*1.15}%;background-position:${bx}% ${by}%"></div><span class="rec sim">SIMULACIÓN${cm.fuente==='ha'?' · cámara sin conexión':cm.fuente==='fotos'?' · sin fotos aún':''}</span>`}
function renderCams(){const h=H();if(!h)return;const S=h.S;
 $('camGrid').innerHTML=S.camaras.map(cm=>{const b=S.camas.find(x=>x.id===cm.cama);const I=b?h.bedInfo(b):null;const fotos=S.fotos.filter(f=>f.camara===cm.id).sort((a,b)=>(b.ts||0)-(a.ts||0));const ult=fotos.find(f=>f.analisis);
  return `<div class="card cam"><div class="feedbox">${feedHTML(cm)}</div>
  <h3 style="margin:12px 0 4px"><span>${h.esc(cm.nombre)}</span><span class="chip">${h.esc(FUENTE[cm.fuente]||'')}</span></h3>
  <div class="lines">${b?h.esc((I.c?I.c.nombre:b.nombre)+' · '+b.nombre):'Sin cama'}${I&&I.sal?' · '+h.esc(I.sal):''}</div>
  ${fotos.length>1?`<div class="hist">${fotos.slice(0,8).map(f=>`<img src="${h.esc(f.url)}" alt="Foto anterior">`).join('')}</div>`:''}
  ${ult?`<p class="ana">${h.esc(ult.analisis)}</p>`:''}
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
   <label class="pill filebtn go-file">Tomar o subir foto<input type="file" accept="image/*" capture="environment" data-camfoto="${h.esc(cm.id)}"></label>
   <button type="button" class="pill" data-camver="${h.esc(cm.cama||'')}">Ver en 3D</button>
   <button type="button" class="pill x" data-camdel="${h.esc(cm.id)}">Quitar</button></div>
  <p class="sub" data-camst="${h.esc(cm.id)}"></p></div>`}).join('')||'<p class="empty">Aún no hay cámaras. Agrega una para cada cama que quieras vigilar.</p>';
 const sel=$('camCama');const v=sel.value;sel.innerHTML=S.camas.map(b=>{const I=h.bedInfo(b);return `<option value="${h.esc(b.id)}">${h.esc((I.c?I.c.nombre:b.nombre)+' · '+b.nombre)}</option>`}).join('');if(v)sel.value=v;
 $('camEnt').closest('label').hidden=$('camFuente').value!=='ha'}
// ===== historial de sensores (24 h, guardado en este navegador) =====
const HK='huerto-hist';let HIST={};try{HIST=JSON.parse(localStorage.getItem(HK)||'{}')}catch(e){}
function muestrear(){const h=H();if(!h)return;const ids=[...h.zonas().map(z=>z.haH),h.sens().t,h.sens().ha,h.sens().luz].filter(Boolean);const now=Date.now();let cambio=false;
 ids.forEach(id=>{const v=h.haNum(id);if(v==null)return;const a=HIST[id]=(HIST[id]||[]).filter(p=>now-p[0]<864e5);if(!a.length||now-a[a.length-1][0]>5*6e4){a.push([now,v]);cambio=true}});
 if(cambio)try{localStorage.setItem(HK,JSON.stringify(HIST))}catch(e){}}
setInterval(muestrear,5*6e4);
function chispa(id,col){const a=(id&&HIST[id]||[]).filter(p=>Date.now()-p[0]<864e5);if(a.length<2)return `<svg class="spk" viewBox="0 0 120 30"><line x1="0" y1="15" x2="120" y2="15" stroke="rgba(255,255,255,.2)" stroke-dasharray="3 4"/></svg>`;
 const t0=Date.now()-864e5,vs=a.map(p=>p[1]),mn=Math.min(...vs),mx=Math.max(...vs),r=mx-mn||1;const pts=a.map(p=>`${((p[0]-t0)/864e5*120).toFixed(1)},${(27-(p[1]-mn)/r*24).toFixed(1)}`).join(' ');
 return `<svg class="spk" viewBox="0 0 120 30"><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round" pathLength="100"/></svg>`}

const TIPOS={plaga:['Plaga','#ff5a4a'],hoja_amarilla:['Hoja amarilla','#f2d24b'],fruto_listo:['Fruto listo','#46e07a'],enfermedad:['Enfermedad','#c06bff'],otro:['Ojo','#7cc8ff']};
function fotosDe(b){const h=H();const cms=h.S.camaras.filter(c=>c.cama===b.id).map(c=>c.id);return h.S.fotos.filter(f=>cms.includes(f.camara)||f.cama===b.id).sort((a,b)=>(b.ts||0)-(a.ts||0))}
function cajas(f){if(!f||!Array.isArray(f.hallazgos))return '';return f.hallazgos.map(x=>{const t=TIPOS[x.tipo]||TIPOS.otro;const c=v=>Math.max(0,Math.min(100,Number(v)*100||0));
 return `<div class="caja" style="left:${c(x.x)}%;top:${c(x.y)}%;width:${c(x.w)}%;height:${c(x.h)}%;--k:${t[1]}"><span>${H().esc(x.etiqueta||t[0])}</span></div>`}).join('')}

function panel(){const h=H();if(!h)return;const sd=$('v3dSide');const b=h.S.camas.find(x=>x.id===SEL3);
 if(sd.contains(document.activeElement)&&document.activeElement.type==='range')return;
 sd.classList.toggle('v3entra',sd.dataset.k!==String(SEL3));sd.dataset.k=String(SEL3);
 if(!b){const sanos=h.S.camas.filter(x=>x.cultivo&&(!x.salud||x.salud==='sana')).length,tot=h.S.camas.filter(x=>x.cultivo).length;
  sd.innerHTML=`<h3>Gemelo digital del huerto</h3><p class="sub" style="margin-top:0">Toca una cama en el 3D y la cámara vuela hacia ella para ver su planta en vivo. Usa las capas de arriba para pintar el huerto por humedad, salud o temperatura.</p>
  <div class="kv"><div>Camas sanas<b>${sanos}/${tot}</b>según tu última revisión</div><div>Cámaras<b>${h.S.camaras.length}</b>${h.S.camaras.filter(c=>c.fuente==='ha').length} de Home Assistant</div><div>Sensores ESP32<b>${h.zonas().filter(z=>h.HA.ok&&h.HA.st[z.haH]).length}/${h.zonas().length}</b>zonas conectadas</div><div>Fotos<b>${h.S.fotos.length}</b>en el historial</div></div>
  <div class="sec">Foquitos en el 3D</div><div class="leg3"><span><b style="background:#46e07a"></b>Conectado</span><span><b style="background:#f2b84b"></b>Simulación o sin foto de hoy</span><span><b style="background:#ff5a4a"></b>Sin conexión</span></div>`;return}
 const I=h.bedInfo(b);const cm=h.S.camaras.find(c=>c.cama===b.id);const fs=fotosDe(b);FOTO_I=Math.min(FOTO_I,Math.max(0,fs.length-1));const f=fs[FOTO_I];
 const z=I.z,hz=z&&h.humZona(z);const SN=h.sens();
 const vivo=cm&&cm.fuente==='ha'&&h.HA.ok&&cm.entidad&&h.HA.st[cm.entidad]&&!window.claude;
 const feed=f&&(FOTO_I>0||!vivo)?`<img class="feed" alt="Foto de la cama" src="${h.esc(f.url)}"><span class="rec">${FOTO_I?'FOTO':'ÚLTIMA FOTO'} · ${h.esc(new Date(f.ts).toLocaleString('es-MX',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))}</span><div class="cajas">${cajas(f)}</div>`:feedHTML(cm||{fuente:'sim',cama:b.id,nombre:''});
 // etapa
 const c=I.c,E=I.E||[],ei=I.ei||0;const fin=c&&h.cosechaEst(c);const faltan=fin?Math.ceil((fin-h.parse(h.today()))/864e5):null;
 const etapa=c?`<div class="sec">Etapa de la planta</div><div class="etp">${E.map((e,i)=>`<div class="${i<ei?'done':i===ei?'now':''}"><i></i><small>${h.esc(e)}</small></div>`).join('')}</div>
  <div class="lines">${c.tipo==='perenne'?(h.enTemporada(c)?'Árbol en temporada de fruta':'Árbol fuera de temporada · '+h.esc(c.temporada||'')):faltan==null||I.k.fuera?h.esc(I.k.info)+(I.k.fuera?': míralas en Mis plantas':''):faltan>0?`Faltan <b>${faltan} días</b> para cosechar (${h.esc(fin.toLocaleDateString('es-MX',{day:'numeric',month:'short'}))})`:'¡Lista para cosechar!'}</div>`:'';
 const sens=[['Humedad del suelo',hz?Math.round(hz.v)+'%':'—',hz?(hz.vivo?'en vivo':'a mano'):'sin sensor',z&&z.haH,'#7cc8ff'],
  ['Temperatura',h.haNum(SN.t)!=null?h.num(h.haNum(SN.t),1)+'°':'—',h.haNum(SN.t)!=null?'sensor del huerto':'sin sensor',SN.t,'#f2b84b'],
  ['Humedad del aire',h.haNum(SN.ha)!=null?Math.round(h.haNum(SN.ha))+'%':'—',h.haNum(SN.ha)!=null?'en vivo':'sin sensor',SN.ha,'#9ad7ff'],
  ['Luz',SN.luz&&h.haNum(SN.luz)!=null?h.num(h.haNum(SN.luz))+' lx':'—',SN.luz&&h.haNum(SN.luz)!=null?'en vivo':'sin sensor de luz',SN.luz,'#ffe27a']];
 const sal=I.sal||'sana';
 sd.innerHTML=`<h3><span><span class="zdot" style="background:${I.col}"></span>${h.esc(b.nombre)}${z?' · '+h.esc(z.nombre):''}</span><button class="x" type="button" id="v3dClose">Cerrar</button></h3>
  <div class="v3t"><h2>${h.esc(I.area?b.nombre:c?c.nombre:'Sin cultivo')}</h2><span class="chip ${sal==='sana'?'c-ok':sal==='estres'?'c-warn':'c-bad'}">${h.esc(h.SAL[sal][0])}</span></div>
  <div class="feedbox">${feed}</div>
  ${fs.length>1?`<div class="tline"><input type="range" id="v3Tl" min="0" max="${fs.length-1}" value="${fs.length-1-FOTO_I}" aria-label="Línea de tiempo de fotos"><div class="lines">${fs.length} fotos · desliza para ver cómo ha crecido · ${h.esc(new Date(fs[fs.length-1].ts).toLocaleDateString('es-MX',{day:'numeric',month:'short'}))} → hoy</div></div>`:''}
  ${f&&f.analisis?`<p class="ana">${h.esc(f.analisis)}</p>`:''}
  <div class="opts" style="margin:10px 0 0"><button type="button" class="go" id="v3Rev">Revisar ahora con IA</button><label class="pill filebtn">Tomar foto<input type="file" accept="image/*" capture="environment" id="v3Foto"></label><button type="button" class="pill" id="v3dDash">Abrir en el tablero</button></div>
  <p class="sub" id="v3St" style="margin:6px 0 0"></p>
  <div class="sec">Sensores en tiempo real · últimas 24 h</div>
  <div class="sens3">${sens.map(([n,v,s,id,col])=>`<div><span>${n}<small>${s}</small></span>${chispa(id,col)}<b>${v}</b></div>`).join('')}</div>
  ${etapa}`;
 $('v3dClose').onclick=()=>elegir(null);
 $('v3dDash').onclick=()=>{location.hash='#tablero';h.selectBed(b.id)};
 const tl=$('v3Tl');tl&&(tl.oninput=e=>{FOTO_I=fs.length-1-Number(e.target.value);const ff=fs[FOTO_I];const fb=sd.querySelector('.feedbox');fb.innerHTML=`<img class="feed" alt="Foto de la cama" src="${h.esc(ff.url)}"><span class="rec">FOTO · ${h.esc(new Date(ff.ts).toLocaleString('es-MX',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))}</span><div class="cajas">${cajas(ff)}</div>`;window.FX&&window.FX.play('tic')});
 $('v3Foto').onchange=e=>{const fl=e.target.files[0];if(!fl)return;let id=cm&&cm.id;if(!id){id=h.uid();h.put('camaras',id,{nombre:'Cámara '+(c?c.nombre:b.nombre),cama:b.id,fuente:'fotos',entidad:''})}subirFoto(id,fl,'v3St')};
 $('v3Rev').onclick=()=>revisar(b,f)}

// recorte de la cama en la foto aérea, para revisar aunque no haya cámara
function recorte(b){return new Promise((ok,no)=>{const F=H().foto();const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{try{const W=im.naturalWidth,Hh=im.naturalHeight;const cw=Math.max(64,Math.round(b.w*W)),ch=Math.max(64,Math.round(b.h*Hh));const cv=document.createElement('canvas');const k=Math.min(1,1024/Math.max(cw,ch));cv.width=cw*k;cv.height=ch*k;cv.getContext('2d').drawImage(im,b.x*W,b.y*Hh,cw,ch,0,0,cv.width,cv.height);cv.toBlob(bl=>bl?ok(new File([bl],'cama.jpg',{type:'image/jpeg'})):no(new Error('sin imagen')),'image/jpeg',.88)}catch(e){no(e)}};im.onerror=no;im.src=F.url})}
async function aArchivo(url){const r=await fetch(url);const bl=await r.blob();return new File([bl],'foto.jpg',{type:bl.type||'image/jpeg'})}
async function revisar(b,f){const h=H();const say=t=>{const e=$('v3St');if(e)e.textContent=t};const sample=h.sample();
 if(!sample){say('La revisión con IA solo funciona dentro de Claude.');return}
 const c=b&&h.S.cultivos.find(x=>x.id===b.cultivo);let file=null,origen='';
 try{if(f){file=await aArchivo(f.url);origen='foto'}else{file=await recorte(b);origen='aerea'}}catch(e){say('No pude leer la imagen. Toma una foto de la cama y vuelve a intentar.');return}
 say('Claude está revisando la planta…');const bt=$('v3Rev');if(bt){bt.disabled=true;bt.classList.add('cargando')}
 try{const r=await sample(`Foto de una cama de huerto casero en ${window.HUERTO.LUGAR.nombre}${c?' con '+c.nombre:''}${origen==='aerea'?' (vista aérea, baja resolución)':''}. Revisa la salud de las plantas.
Responde SOLO con JSON, sin texto extra, con esta forma:
{"salud":"sana|estres|plaga|enferma","resumen":"máximo 3 frases en español: qué ves y qué recomiendas","frutos":número aproximado o null,"hallazgos":[{"tipo":"plaga|hoja_amarilla|fruto_listo|enfermedad|otro","etiqueta":"texto corto","x":0-1,"y":0-1,"w":0-1,"h":0-1}]}
x,y,w,h son la caja de cada hallazgo como fracción del ancho y alto de la imagen (x,y = esquina superior izquierda). Máximo 8 hallazgos. Si no ves nada, hallazgos vacío.`,{images:[file],cache:false});
  const m=r.text.match(/\{[\s\S]*\}/);if(!m)throw new Error('sin json');const J=JSON.parse(m[0]);
  const sal=String(J.salud||'').toLowerCase().replace('é','e');const hall=(J.hallazgos||[]).slice(0,8);
  let fid=f&&f.id,doc;
  if(f){doc={...f,analisis:J.resumen||'',salud:sal,hallazgos:hall}}
  else{fid=h.uid();let url=null;if(h.assets()){try{const a=await h.assets().upload(file);url=a.url}catch(e){}}if(!url)url=(await h.achicarFoto(file,1280)).url();doc={cama:b.id,camara:'',url,ts:Date.now(),analisis:J.resumen||'',salud:sal,hallazgos:hall,origen}}
  const {id,...rest}=doc;h.put('fotos',fid,rest);FOTO_I=0;
  const cambios={};if(['sana','estres','plaga','enferma'].includes(sal)&&sal!==(b.salud||'sana'))cambios.salud=sal;if(J.frutos!=null&&Number(J.frutos)>=0)cambios.frutos=Number(J.frutos);
  if(Object.keys(cambios).length)h.put('camas',b.id,{...b,...cambios});
  window.FX&&window.FX.play(sal&&sal!=='sana'?'alerta':'ok');
  setTimeout(()=>{const e=$('v3St');if(e)e.textContent=`Revisión lista: ${hall.length} hallazgo${hall.length===1?'':'s'} marcado${hall.length===1?'':'s'} en la imagen${cambios.salud?' · salud de la cama actualizada':''}.`},60)}
 catch(e){say(e.code==='not_granted'?'No diste permiso para que Claude revise la foto.':e.code==='rate_limited'?'Demasiadas revisiones seguidas, espera un momento.':e.code==='images_unavailable'?'Esta vista no puede enviar imágenes a Claude.':'No se pudo revisar la foto. Intenta con otra foto.')}
 finally{const bt2=$('v3Rev');if(bt2){bt2.disabled=false;bt2.classList.remove('cargando')}}}

async function subirFoto(camId,file,stId){const h=H();const st=stId?$(stId):document.querySelector(`[data-camst="${CSS.escape(camId)}"]`);const say=t=>{if(st)st.textContent=t};
 let url=null,id=null;
 if(h.assets()){try{say('Subiendo foto…');const a=await h.assets().upload(file);url=a.url;id=a.id}catch(e){say('No se pudo subir: '+(e.message||e));return}}
 else{try{url=(await h.achicarFoto(file,1280)).url()}catch(e){say('No se pudo abrir la foto: '+e.message);return}}
 const fid=h.uid();const doc={camara:camId,url,asset:id,ts:Date.now(),analisis:''};h.put('fotos',fid,doc);
 const sample=h.sample();if(!sample){say('Foto guardada. La revisión con Claude solo funciona dentro de Claude.');return}
 const cm=h.S.camaras.find(c=>c.id===camId);const b=cm&&h.S.camas.find(x=>x.id===cm.cama);const c=b&&h.S.cultivos.find(x=>x.id===b.cultivo);
 say('Claude está revisando las plantas…');
 try{const r=await sample(`Esta es una foto de una cama de huerto casero en ${window.HUERTO.LUGAR.nombre}${c?' con '+c.nombre:''}. Revisa el estado de las plantas y frutos. Responde en español, máximo 4 frases. La primera línea debe ser exactamente "SALUD: sana", "SALUD: estres", "SALUD: plaga" o "SALUD: enferma". Luego di qué ves (color de hojas, plagas, madurez de frutos, cuántos frutos se ven aprox.) y una recomendación concreta. Si la foto no muestra plantas, dilo.`,{images:[file],cache:false});
  const txt=r.text.trim();const m=txt.match(/SALUD:\s*(sana|estres|estrés|plaga|enferma)/i);const sal=m?m[1].toLowerCase().replace('é','e'):null;
  const cuerpo=txt.replace(/^SALUD:.*\n?/i,'').trim();h.put('fotos',fid,{...doc,analisis:cuerpo,salud:sal||''});
  say(sal&&b?'Revisión lista.':'Revisión lista.');
  if(sal&&b&&sal!==(b.salud||'sana')){const btn=document.createElement('button');btn.type='button';btn.className='pill';btn.textContent='Marcar la cama como "'+sal+'"';btn.onclick=()=>{h.put('camas',b.id,{...b,salud:sal});btn.remove()};st&&st.append(' ',btn)}}
 catch(e){say(e.code==='not_granted'?'No diste permiso para que Claude revise la foto.':e.code==='rate_limited'?'Demasiadas revisiones seguidas, espera un momento.':e.code==='images_unavailable'?'Esta vista no puede enviar imágenes a Claude.':'No se pudo revisar la foto.')}}

// eventos de la pestaña
$('camFuente').onchange=()=>{$('camEnt').closest('label').hidden=$('camFuente').value!=='ha'};
$('camForm').onsubmit=e=>{e.preventDefault();const h=H();h.put('camaras',h.uid(),{nombre:$('camNom').value.trim()||'Cámara',cama:$('camCama').value,fuente:$('camFuente').value,entidad:$('camEnt').value.trim()});$('camNom').value='';e.target.closest('details').open=false};
$('camGrid').addEventListener('change',e=>{const i=e.target.closest('[data-camfoto]');if(i&&i.files[0]){subirFoto(i.dataset.camfoto,i.files[0]);i.value=''}});
$('camGrid').addEventListener('click',e=>{const h=H();const d=e.target.closest('[data-camdel]');if(d)h.del('camaras',d.dataset.camdel);const v=e.target.closest('[data-camver]');if(v&&v.dataset.camver){elegir(v.dataset.camver);$('v3d').scrollIntoView({behavior:'smooth',block:'center'})}});
$('v3dCapas').addEventListener('click',e=>{const b=e.target.closest('[data-capa]');if(b){capa(b.dataset.capa);window.FX&&window.FX.play('tic')}});
$('v3dHoraIn').oninput=e=>{const v=Number(e.target.value);horaSim=v>=24?null:v;luz()};

let tmr=0,firma='';
window.V3D={refresh(){clearTimeout(tmr);tmr=setTimeout(()=>{muestrear();const h=H();const f=JSON.stringify([h.S.camas,h.S.cultivos,h.S.camaras,h.foto(),h.S.zonas.map(z=>h.HA.st[z.haV]&&h.HA.st[z.haV].state),!!h.WX()]);if(started&&f!==firma){firma=f;construir()}else if(started)capa(CAPA);renderCams();panel()},150)},abrir(){iniciar();renderCams();panel();setTimeout(tam,50)},luz,elegir:id=>elegir(id)};
}
