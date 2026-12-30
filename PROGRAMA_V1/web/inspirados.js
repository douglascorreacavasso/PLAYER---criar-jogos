'use strict';
(()=>{
const $=q=>document.querySelector(q),T=THREE,canvas=$('canvas'),sceneBox=$('#scene');
const renderer=new T.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(1.65,devicePixelRatio));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.17;
const TAU=Math.PI*2,keys=new Set(),ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0);
let rig,scene,camera,arena,level,s,resources=[],updates=[],controls=[],beams=[],clock=0,hero,beacon,carry,ringPool,started,focus=-1,drag,jump=false,finished;
const own=v=>(resources.push(v),v);
const mat=(color,extra={})=>own(new T.MeshStandardMaterial({color,...extra}));
const flat=color=>own(new T.MeshBasicMaterial({color,toneMapped:false}));
function mesh(g,m,x,y,z,parent=scene){
 const o=new T.Mesh(own(g),m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o;
}
const box=(m,x,y,z,w,h,d,p)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,p);
const disk=(m,x,y,z,r,h,p,n=40)=>mesh(new T.CylinderGeometry(r,r,h,n),m,x,y,z,p);
function ring(m,x,y,z,r,t,p){
 const o=mesh(new T.TorusGeometry(r,t,7,80),m,x,y,z,p);o.rotation.x=Math.PI/2;return o;
}
function light(c,x,y,z,power,d,parent=scene){
 const l=new T.PointLight(c,power,d);l.position.set(x,y,z);parent.add(l);return l;
}
function stone(){
 const c=document.createElement('canvas');c.width=c.height=1024;
 const ctx=c.getContext('2d'),im=ctx.createImageData(1024,1024);
 let seed=19;
 for(let i=0;i<1024*1024;i++){
  const x=i%1024,y=i>>10,u=x-512,v=y-512,r=Math.hypot(u,v);
  const line=arena?(r%92<3||Math.abs(Math.sin(Math.atan2(v,u)*9))*r<11):(x%128<3||y%128<3);
  const k=66+14*Math.sin(.033*x+Math.sin(y*.043))+9*Math.sin(.046*y+Math.sin(x*.1))+((seed=Math.imul(seed,1664525)+1013904223>>>0)%38)-19-(line?45:0);
  im.data.set(arena?[k+22,k+6,k+3,255]:[k,k+28,k+39,255],4*i);
 }
 Pillars.relief(im);ctx.putImageData(im,0,0);const tex=own(new T.CanvasTexture(c));tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Pillars.active?.aniso??4;return tex;
}
function layout(){
 const w=sceneBox.clientWidth,h=sceneBox.clientHeight,ratio=w/h;
 const half=Math.max(arena?5.85:5.43,(arena?6.82:7.18)/ratio);
 camera.left=-half*ratio;camera.right=half*ratio;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();
 renderer.setSize(w,h,false);
}
function build(){
 for(const res of resources)res.dispose();
 updates=[];resources=[];controls=[];beams=[];clock=0;drag=null;jump=finished=false;started=false;focus=-1;keys.clear();
 scene=new T.Scene();camera=new T.OrthographicCamera(-8,8,6,-6,.1,100);
 camera.position.set(0,arena?16:22,arena?13:10);camera.lookAt(0,0,0);layout();
 const bg=arena?0x251521:0x08232f;
 scene.background=new T.Color(bg);scene.fog=new T.Fog(bg,24,40);
 scene.add(new T.HemisphereLight(arena?0xffdebf:0xb8efff,0x4d333b,1.7));
 const sun=new T.DirectionalLight(arena?0xffaf74:0xbef2ff,2.1);sun.position.set(-5,12,-4);
 sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.5,far:34});
 sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.022;scene.add(sun);own(sun.shadow);
 const tex=stone(),floor=mat(0xffffff,{map:tex,bumpMap:tex,bumpScale:Pillars.active?.bump??.13,roughness:Pillars.active?.rough??.55});
 const brass=mat(0xe8ad60,{metalness:.67,roughness:.35}),iron=mat(0x243342,{metalness:.4}),rim=mat(0x667477,{map:tex});
 const amber=flat(0xffcc69),aqua=flat(0x8affe5),orange=flat(0xff6234);
 const radius=arena?6.24:7.5;
 disk(floor,0,-.23,0,radius,.45,scene,96);
 for(const r of [radius-.14,radius-.32])ring(brass,0,.01,0,r,.038);
 if(arena)for(const r of [1.3,3.1,4.95])ring(brass,0,.015,0,r,.022);
 for(let i=0;i<32;i++){
  const a=i*TAU/32,x=Math.sin(a)*radius,z=Math.cos(a)*radius;
  const tall=z< -2||Math.abs(x)>radius*.94;
  const h=tall?2.3+Math.sin(i*.94)*.78:.25;
  disk(rim,x,h/2,z,.33,h,scene,8);disk(brass,x,h,z,.37,.095,scene,8);
  if(tall){
   disk(iron,x,h+.18,z,.21,.31,scene,8);
   mesh(new T.OctahedronGeometry(.245),arena?amber:aqua,x,h+.45,z);
  }
  if(tall&&i%4===0){
   if(arena)updates.push(MotrizFlame.source(scene,resources,x,h+.28,z,.76,i,MOTRIZ_RECIPE));
   light(arena?0xff6817:0x4ccaff,x,h+.5,z,8,5);
  }
  const block=box(rim,x*1.25,-1.18,z*1.25,2.3,1.2,2.5);block.rotation.y=a;
  if(tall){
   const tower=disk(floor,x*1.55,-.8,z*1.55,1.05,7+i%3,scene,8);
   mesh(new T.ConeGeometry(1.32,3.9,8),iron,tower.position.x,4.58+i%3*.5,tower.position.z);
  }
 }
 const particles=own(new T.BufferGeometry()),pts=[];
 for(let i=0;i<390;i++)pts.push(Math.sin(i*6.56)*11,Math.cos(i*9.46)*4,Math.sin(i*.346)*11);
 particles.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 const specks=new T.Points(particles,own(new T.PointsMaterial({color:arena?0xffac5b:0xa1f7ff,size:.048,transparent:true,opacity:.58})));
 scene.add(specks);updates.push(t=>{specks.rotation.y=t*.025;specks.position.y=Math.sin(t*.38)});
 if(!arena){
  s=AshGames.optical(level);
  const mirror=mat(0xbde4fa,{metalness:.55,emissive:0x306a84,roughness:.13});
  for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++){
   const X=x*1.8,Z=z*1.8;
   const tile=box(floor,X,.046,Z,1.746,.11,1.746);tile.receiveShadow=true;
   for(const k of [-1,1])for(const j of [-1,1])disk(brass,X+k*.74,.11,Z+j*.74,.042,.03,scene,6);
  }
  for(const [x,z] of s.mirrors){
   const g=new T.Group();g.position.set((x-2)*1.8,.12,(z-2)*1.8);scene.add(g);
   disk(iron,0,.12,0,.75,.22,g);ring(brass,0,.235,0,.71,.046,g);
   const outline=ring(aqua,0,.26,0,.79,.029,g);outline.visible=false;
   box(brass,0,.47,0,1.59,.57,.16,g);box(mirror,0,.51,0,1.42,.44,.19,g);
   box(aqua,0,.755,0,1.36,.035,.07,g);
   for(const side of [-1,1])disk(brass,side*.754,.5,0,.089,.68,g,8);
   controls.push({g,outline});
  }
  for(const [x,z,c] of [[-5.4,(s.start-2)*1.8,amber],[5.4,(s.exit-2)*1.8,aqua]]){
   disk(iron,x,.26,z,.59,.51);ring(brass,x,.53,z,.55,.05);
   const gem=mesh(new T.OctahedronGeometry(.44),c,x,.89,z);updates.push(t=>gem.rotation.y=t);
   light(x<0?0xffad42:0x6bffe9,x,1,z,6,3);
  }
  const halo=own(new T.MeshBasicMaterial({color:0xffaf3d,transparent:true,opacity:.17,depthWrite:false}));
  for(let i=0;i<12;i++){
   const g=new T.Group();scene.add(g);
   box(amber,0,0,0,1,.05,.062,g);box(halo,0,0,0,1,.16,.21,g);beams.push(g);
  }
  reflect();
 }else{
  s=AshGames.vigil();
  disk(iron,0,.15,0,.73,.3);ring(brass,0,.34,0,.72,.043);ring(aqua,0,.36,0,.57,.029);
  updates.push(MotrizFlame.source(scene,resources,0,.31,0,.72,1,MOTRIZ_RECIPE));
  light(0xff9020,0,1,0,13,5);
  rig=PlayerRig.create(scene,own,'runner',tex);hero=rig.root;
  ring(aqua,0,.035,0,.46,.035,hero);
  carry=mesh(new T.OctahedronGeometry(.22),amber,0,2.19,0,hero);
  beacon=new T.Group();scene.add(beacon);
  for(const v of s.points){
   disk(iron,v.x,.07,v.z,.65,.13);ring(brass,v.x,.15,v.z,.56,.048);
  }
  mesh(new T.OctahedronGeometry(.39),amber,0,.87,0,beacon);
  ring(amber,0,.2,0,.67,.044,beacon);light(0xffb51b,0,1,0,7,3,beacon);
  ringPool=Array.from({length:4},()=>ring(orange,0,.16,0,1,.036));
 }
}
function reflect(){
 controls.forEach(({g,outline},i)=>{g.rotation.y=s.mirrors[i][2]?-Math.PI/4:Math.PI/4;outline.visible=i===focus});
 beams.forEach((g,i)=>{
  const a=s.path[i],b=s.path[i+1];g.visible=!!b;if(!b)return;
  g.position.set((a[0]+b[0]-4)*.9,.64,(a[1]+b[1]-4)*.9);
  g.rotation.y=a[0]===b[0]?Math.PI/2:0;
  g.scale.x=Math.hypot(b[0]-a[0],b[1]-a[1])*1.8;
 });
}
function switchGame(isArena,n=0){
 Pillars.mount('01.01-'+Number(isArena));
 arena=isArena;level=n;
 $('#message').hidden=true;$('#jump').hidden=!arena;
 $('#mirror').classList.toggle('active',!arena);$('#arena').classList.toggle('active',arena);
 $('h1').textContent=arena?'Vigília das Cinzas':'Rosácea das Marés';
 $('#help').textContent=arena?'Leve os quatro cristais dourados ao fogo central. Use WASD, setas ou arraste para andar. Pule os anéis vermelhos com Espaço ou Pular.':'Conduza a luz dourada ao cristal azul. Toque nos espelhos para girar. No teclado, escolha com as setas e gire com Espaço.';
 build();canvas.focus({preventScroll:true});
}
function finish(text){
 if(text!=='A chama se apagou')Pillars.finish();
 finished=true;$('#message').hidden=false;$('h2').textContent=text;
 $('#next').textContent=(!arena&&level<2)?'Próxima câmara':'Jogar novamente';
}
function play(){
 if(finished)return;
 if(arena){
  const oldX=s.player.x,oldZ=s.player.z;
  if(started){
   let x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
   let z=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
   if(drag){x=(drag.x-s.player.x)*3;z=(drag.z-s.player.z)*3}
   s.step(x,z,jump);jump=false;
   if(x||z)hero.rotation.y=Math.atan2(-x,-z);
  }
  rig.animate(1/60,clock,60*Math.hypot(oldX-s.player.x,oldZ-s.player.z),0,false,s.player.y>.02);
  hero.position.set(s.player.x,s.player.y,s.player.z);
  carry.visible=s.carrying;carry.rotation.y=clock*2;beacon.visible=!s.carrying&&!s.end;
  const dest=s.points[s.count];if(dest)beacon.position.set(dest.x,0,dest.z);
  beacon.rotation.y=clock*1.5;
  ringPool.forEach((o,i)=>{const w=s.waves[i];o.visible=!!w;if(w)o.scale.set(w.radius,w.radius,1)});
  if(s.end)finish(s.end);
 }else if(s.won)finish(level===2?'A rosácea despertou':'Câmara iluminada');
 const text=arena?'Vida '+s.hp+'/3   ·   Resgates '+s.count+'/4   ·   '+(s.carrying?'Volte ao centro':started?Math.floor(s.time)+' s':'Mova-se para começar'):'Câmara '+(level+1)+'/3   ·   Giros '+s.moves;
 if($('#hud').textContent!==text)$('#hud').textContent=text;
}
function point(e){
 const b=canvas.getBoundingClientRect();
 ray.setFromCamera(new T.Vector2(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height),camera);
 return ray.ray.intersectPlane(plane,new T.Vector3());
}
canvas.onpointerdown=e=>{
 canvas.focus();if(finished)return;
 if(arena){started=true;canvas.setPointerCapture(e.pointerId);drag=point(e);return}
 const p=point(e);
 const i=controls.findIndex(({g})=>Math.hypot(p.x-g.position.x,p.z-g.position.z)<.93);
 if(i>=0){focus=i;s.rotate(i);reflect()}
};
canvas.onpointermove=e=>{if(arena&&canvas.hasPointerCapture(e.pointerId))drag=point(e)};
canvas.onlostpointercapture=()=>drag=null;
canvas.onkeydown=e=>{
 if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyW','KeyA','KeyS','KeyD','Enter'].includes(e.code))return;
 e.preventDefault();if(e.repeat||finished)return;
 if(arena){started=true;keys.add(e.code);if(e.code==='Space')jump=true;return}
 if(e.code==='Space'||e.code==='Enter'){if(focus<0)focus=0;s.rotate(focus)}
 else focus=focus<0?0:(focus+(['ArrowLeft','ArrowUp'].includes(e.code)?-1:1)+controls.length)%controls.length;
 reflect();
};
window.onkeyup=e=>keys.delete(e.code);window.onblur=()=>{keys.clear();drag=null};
$('#jump').onpointerdown=e=>{e.preventDefault();jump=true;started=true};
$('#restart').onclick=()=>switchGame(arena,level);
$('#next').onclick=()=>switchGame(arena,!arena&&level<2?level+1:0);
$('#mirror').onclick=()=>location.hash='#rosacea';
$('#arena').onclick=()=>location.hash='#vigilia';
$('#full').onclick=()=>{canvas.focus();if(document.fullscreenElement)document.exitFullscreen();else sceneBox.requestFullscreen()};
window.onhashchange=()=>switchGame(location.hash==='#vigilia');
window.onhashchange();
new ResizeObserver(layout).observe(sceneBox);
let last=performance.now(),acc=0;
function animate(now){
 acc+=Math.min(.2,(now-last)/1000);last=now;
 while(acc>=1/60){clock+=1/60;play();acc-=1/60}
 for(const f of updates)f(clock);
 renderer.render(scene,camera);
 requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
})();
