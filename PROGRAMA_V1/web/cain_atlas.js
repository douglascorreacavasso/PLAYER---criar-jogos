'use strict';
(()=>{
const $=q=>document.querySelector(q),T=THREE,canvas=$('canvas'),ref=$('#ref'),stage=$('#stage');
const catalog=window.ATLAS_LOCAL||[],keys=new Set(),PI=Math.PI;
let mode=0,current,vision,recipe,game,renderer,frame,url,serial=0;
const rgb=v=>new T.Color(...v.map(x=>x/255)).convertSRGBToLinear();
function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
function texture(v,r,floor,rand){
 const c=document.createElement('canvas'),n=c.width=c.height=512;
 const ctx=c.getContext('2d'),im=ctx.createImageData(n,n);
 const rows=floor?4:Math.max(5,Math.min(12,Math.round(215/r.period))),height=n/rows;
 const width=n/(floor?4:5),base=v.tones[1];
 const variations=Array.from({length:rows*5},()=>rand()*35-15);
 const sample=(x,y)=>v.L[(y%v.h)*v.w+x%v.w];
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const j=Math.floor(y/height),u=x+(j%2)*width*.5,i=Math.floor(u/width)%5;
  const dx=u%width,dy=y%height,d=Math.min(dx,width-dx,dy,height-dy);
  // Resample local contrast at two scales, stripping silhouettes and HUD.
  const a=(x+31*i+53*j)%v.w,b=(y+17*j+9*i)%v.h;
  const micro=sample(a,b)-sample(a+2,b+1),grain=sample(a>>1,b>>1)-sample((a>>1)+4,(b>>1)+1);
  const noise=(rand()-.5)*18+Math.max(-35,Math.min(35,micro*.68+grain*.38));
  let joint=d<1.4+rand()*1.4?-56:d<4?12:0;
  if(r.forest)joint=8*Math.sin(x*.12)*Math.sin(y*.18);
  if(r.material==='wood')joint=(dy<2?-45:14*Math.sin(y*.71+Math.sin(x*.12)));
  if(r.material==='metal')joint=d<2?-40:Math.sin(y*2)*6;
  const z=variations[j*5+i]+noise+joint+8*Math.sin(x*.13+Math.sin(y*.2));
  for(let k=0;k<3;k++)im.data[4*(y*n+x)+k]=base[k]*.75+75+z;
  im.data[4*(y*n+x)+3]=255;
 }
 Pillars.relief(im);ctx.putImageData(im,0,0);
 const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=Pillars.active?.aniso??4;
 if(floor)map.repeat.set(18,18);
 return map;
}
function build(r,v){
 const rand=random(r.seed),scene=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.06,135);
 const mist=rgb(v.tones[2]).lerp(new T.Color(0x66809a),.55);
 scene.background=rgb(v.tones[0]);scene.fog=new T.FogExp2(mist,.036);
 const group=(parent=scene)=>{const o=new T.Group();parent.add(o);return o};
 const staticGeo=group(),mats=[],geo=[],maps=[];
 const keep=g=>(geo.push(g),g),cube=keep(new T.BoxGeometry()),cyl=keep(new T.CylinderGeometry(1,1,1,12)),ball=keep(new T.SphereGeometry(1,16,12)),rock=keep(new T.DodecahedronGeometry(1));
 function mat(color,props={}){
  const m=new T.MeshStandardMaterial({color,...props});mats.push(m);return m;
 }
 const wall=texture(v,r,false,rand),floor=texture(v,r,true,rand);maps.push(wall,floor);
 const stone=mat(0xa0a7ac,{map:wall,bumpMap:wall,bumpScale:Pillars.active?.bump??.13,roughness:Pillars.active?.rough??.55});
 const trim=mat(0xd2d0c4,{map:wall,bumpMap:wall,bumpScale:.1});
 const black=mat(0x252830,{metalness:.58,roughness:.36}),bronze=mat(0xa97b49,{metalness:.62});
 const steel=mat(0x778291,{metalness:.65,roughness:.43,bumpMap:wall,bumpScale:.024}),cloth=mat(0x333738,{map:wall,bumpMap:wall,bumpScale:.02}),dark=mat(0x202932);
 const wet=mat(0x808588,{map:floor,bumpMap:floor,bumpScale:.095,roughness:.34,metalness:.14});
 const gold=mat(0xffbd54,{emissive:0xff8714,emissiveIntensity:2.4});
 const blue=mat(0x87ded6,{emissive:0x4bdccf,emissiveIntensity:1.6});
 const batches=new Map(),tmp=new T.Object3D();
 function mesh(g,m,x,y,z,w,h,d,p=staticGeo,rot=0){
  const o=p===staticGeo?tmp:new T.Mesh(g,m);
  o.scale.set(w,h,d);o.position.set(x,y,z);o.rotation.set(0,0,rot);
  if(p===staticGeo){
   const key=g.id+'-'+m.id;
   if(!batches.has(key))batches.set(key,{g,m,matrices:[]});
   o.updateMatrix();batches.get(key).matrices.push(o.matrix.clone());
  }else{p.add(o);o.castShadow=true;o.receiveShadow=true}
  return o;
 }
 const box=(...a)=>mesh(cube,...a),column=(m,x,y,z,w,h)=>mesh(cyl,m,x,y,z,w,h,w);
 scene.add(new T.HemisphereLight(0xe2efff,0x776457,1.17));
 const moon=new T.DirectionalLight(0xd6ecff,2.05);moon.position.set(-9,17,6);moon.castShadow=true;
 Object.assign(moon.shadow.camera,{left:-15,right:15,top:16,bottom:-16,near:.5,far:55});
 moon.shadow.mapSize.set(1024,1024);moon.shadow.bias=-.0004;moon.shadow.normalBias=.025;scene.add(moon);
 box(wet,20,-.15,-20,100,.3,100);
 const gate=2.32+v.span*1.8,high=3.6+v.horizon*1.3;
 function arch(cx,y,z,rad,thick,material){
  for(const side of [-1,1]){
   const point=t=>[cx+side*rad*(1-t*t),y+rad*(1.95*t-.55*t*t)];
   for(let j=0;j<16;j++){
    const [a,b]=point(j/16),[c,d]=point((j+1)/16);
    box(material,(a+c)/2,(b+d)/2,z,Math.hypot(c-a,d-b)+.045,thick,thick*1.25,staticGeo,Math.atan2(d-b,c-a));
   }
  }
 }
 const bark=mat(0x493725,{map:wall}),leaf=mat(0x426344,{map:wall}),tip=mat(0x75824d,{map:wall});
 const crown=keep(new T.ConeGeometry(1,1,9));
 function pine(x,z,h){
  column(bark,x,h*.3,z,h*.036,h*.6);
  for(let j=0;j<5;j++){
   const w=h*(.21-.031*j);
   mesh(crown,j===4?tip:leaf,x,h*(.35+.14*j),z,w,h*.42,w);
  }
 }
 // The image skyline determines the height of background landmarks.
 for(let i=0;i<24;i++){
  const band=v.skyline[i],x=(i-11.5)*4.4,z=-63-band.contrast*.14,h=6+band.height*22;
  if(r.forest)pine(x,z,h);
  else{
   box(stone,x,h/2,z,4.5,h,5);
   box(trim,x,h,z,4.7,.4,5.2);
   if(r.cathedral)mesh(crown,black,x,h+2.7,z,3,5.5,3);
  }
 }
 if(r.cathedral){
 // Masonry follows the pointed opening. The space under it is traversable.
 for(const s of [-1,1]){
  for(let i=0;i<4;i++){
   const x=s*(gate+2+i*4);
   for(let k=0;k<4;k++)box(stone,x,2+k*4,0,4,4,1);
   if(r.cathedral){
    for(let t=0;t<2;t++){
     const cx=x+(t-.5)*1.22;
     box(black,cx,5.5,.56,.85,4,.13);
     for(let b=-1;b<=1;b++)box(trim,cx+b*.29,5.5,.67,.046,4,.1);
     arch(cx,7.5,.64,.49,.15,trim);
    }
   }
   const X=x+s*1.94;
   for(let j=0;j<5;j++)box(stone,X,j*3+1.5,.72,1.05-j*.1,3,1.66-j*.19);
   for(const y of [.22,3.25,8.7,12.2])box(trim,X,y,.75,1.28,.23,1.82);
   for(let j=0;j<3;j++)column(trim,X+(j-1)*.23,5,1.5,.106,10);
   box(trim,x,8.7,.55,4,.23,.4);
  }
  for(let j=0;j<5;j++){
   const x=s*(gate+.18+j*.22);
   column(j%2?stone:trim,x,high/2,.51+j*.15,.21,high);
   for(const y of [.15,.36,high-.23,high])column(trim,x,y,.51+j*.15,.31,.15);
   if(r.cathedral)arch(0,high,.51+j*.15,Math.abs(x),.32,j%2?stone:trim);
  }
  for(let i=0;i<16;i++){
   const inset=r.cathedral?gate*((i+.5)/16)**2:0;
   box(stone,s*(gate-inset/2),high+gate*(1.95*(i+.5)/16-.55*((i+.5)/16)**2),0,inset+.1,.38,1);
  }
  for(let i=0;i<5;i++){
   box(stone,s*10,1.1,2+i*3,1,2.2,3);
   box(trim,s*10,2.28,2+i*3,1.26,.2,3);
  }
 }
 box(stone,0,12,0,gate*2,8,1);
 }else{
  for(let i=0;i<24;i++){
   const x=(i-11.5)*1.65;
   if(Math.abs(x)<gate)continue;
   const band=v.skyline[i],h=2.1+band.height*8;
   if(r.forest){
    pine(x,-.75,h);mesh(rock,stone,x,.34,0,1.12,1.08,1.14);
   }else{
    box(stone,x,h/2,-.7,1.65,h,1.45);
    for(let y=1;y<h-.6;y+=1.2)box(band.contrast>28?gold:black,x,y,.05,.84,.7,.12);
    box(trim,x,h,-.7,1.68,.2,1.53);
   }
  }
  for(const s of [-1,1])for(let i=0;i<8;i++){
   if(r.forest)pine(s*10,i*1.7,4+v.skyline[i].height*4);
   else box(stone,s*10,1,i*1.7,1,2,1.7);
  }
 }
 // The CAIN route extends away from the courtyard.
 const cell=5,world=([x,y])=>[(x-1)*cell,-(y-1)*cell-2.5];
 r.grid.forEach((row,j)=>row.forEach((solid,i)=>{
  if(!solid||j===0)return;
  const [x,z]=world([i,j]),h=3.2+rand()*2;
  if(r.forest){
   box(stone,x,.72,z,cell,1.44,cell);
   for(const dx of [-1,1])for(const dz of [-1,1])pine(x+dx,z+dz,h*1.7);
   return;
  }
  box(stone,x,h/2,z,cell,h,cell);
  box(trim,x,h,z,5.08,.18,5.08);
  for(const a of [-2.3,2.3])for(const b of [-2.3,2.3])column(trim,x+a,h/2,z+b,.29,h);
 }));
 const path=r.route.map(world);
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i], [u,w]=path[i-1];
  for(let k=0;k<3;k++)mesh(rock,blue,x+(u-x)*k/3,.055,z+(w-z)*k/3,.09,.04,.09);
 }
 const fx=Math.max(-1.4,Math.min(2,(v.light[0]-.5)*6)),fz=4+v.light[1]*2.5;
 const fire=new T.PointLight(0xff862e,62,13,2);fire.position.set(fx,.9,fz);scene.add(fire);
 const sparks=group();
 const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=128;
 const gc=glowCanvas.getContext('2d'),gradient=gc.createRadialGradient(64,64,0,64,64,64);
 gradient.addColorStop(0,'#ffefba');gradient.addColorStop(.23,'#ff9029aa');gradient.addColorStop(.7,'#ee490924');gradient.addColorStop(1,'#cf341100');
 gc.fillStyle=gradient;gc.fillRect(0,0,128,128);
 const glowTex=new T.CanvasTexture(glowCanvas);maps.push(glowTex);
 function glow(x,y,z,w,h,opacity){
  const material=new T.SpriteMaterial({map:glowTex,blending:T.AdditiveBlending,depthWrite:false,opacity});
  mats.push(material);const sprite=new T.Sprite(material);scene.add(sprite);
  sprite.position.set(x,y,z);sprite.scale.set(w,h,1);return sprite;
 }
 const preset=window.MOTRIZ_RECIPE;
 const halo=glow(fx,.82,fz,3.6,3.9,preset.halo);
 const hearth=PlayerHearth.create();
 const vaporCanvas=document.createElement('canvas');
 vaporCanvas.width=vaporCanvas.height=128;
 const mistCtx=vaporCanvas.getContext('2d');
 const smokeRand=random(612);
 for(let i=0;i<190;i++){
  const a=smokeRand()*PI*2,d=smokeRand()*42;
  const x=64+d*Math.cos(a),y=64+d*Math.sin(a),rad=5+smokeRand()*17;
  const grad=mistCtx.createRadialGradient(x,y,0,x,y,rad);
  grad.addColorStop(0,'rgba(255,255,255,.31)');grad.addColorStop(1,'rgba(255,255,255,0)');
  mistCtx.fillStyle=grad;mistCtx.fillRect(x-rad,y-rad,rad*2,rad*2);
 }
 const vaporMap=new T.CanvasTexture(vaporCanvas);maps.push(vaporMap);
 const smoke=Array.from({length:24},(_,i)=>{
  const sprite=glow(fx,.5,fz,1,1,0);
  sprite.material.blending=T.NormalBlending;sprite.material.map=vaporMap;sprite.material.toneMapped=false;
  sprite.material.color.setHex(i%2?0x687381:0xddeafa);
  return sprite;
 });
 const iceMat=mat(0x83dbff,{transparent:true,opacity:.82,roughness:.12});
 const iceShard=mesh(rock,iceMat,fx,.39,fz+.33,.1,.1,.1,scene);
 const waterMat=mat(0x8edbff,{transparent:true,opacity:.72});
 const puddle=mesh(cyl,waterMat,fx,.022,fz+.15,.1,.018,.1,scene);
 const droplets=Array.from({length:16},()=>mesh(ball,waterMat,fx,.45,fz,.04,.08,.04,scene));
 let toss=0,kind='',notice=0;

 const flames=[MotrizFlame.source(scene,mats,fx,.18,fz,1.09,0,preset)];
 const charcoal=mat(0x341b10,{map:wall,bumpMap:wall,bumpScale:.04,emissive:0x391307});
 for(let j=0;j<15;j++){
  const a=j*2.4;
  mesh(rock,charcoal,fx+Math.cos(a)*.41,.15,fz+Math.sin(a)*.41,.22,.14,.18);
 }
 for(let j=0;j<9;j++){
  const log=mesh(cyl,charcoal,fx+Math.cos(j*2.4)*.27,.37,fz+Math.sin(j*2.4)*.27,.083,1.46,.083,scene);
  log.rotation.z=.96;log.rotation.y=j*2.4;
 }
 if(r.cathedral)for(let j=0;j<5;j++){
  const z=-1.1-j*1.8;
  box(stone,0,7.95,z,6.2,.6,1.83);
  if(r.cathedral)arch(0,high,z,gate,.24,stone);
 }
 for(const a of [-1,1]){
  box(bronze,a*2.3,2.45,-.6,.1,.9,.15);
  const tx=a*2.3;
  for(let k=0;k<3;k++)column(bronze,tx,2.75+k*.062,-.6,.115+k*.041,.065);
  flames.push(MotrizFlame.source(scene,mats,tx,2.85,-.6,.47,3+a,preset));
  glow(tx,3.06,-.54,1.6,2,preset.halo);
  const torch=new T.PointLight(0xff912e,5.6,5,2);torch.position.set(tx,3.12,-.6);scene.add(torch);
 }

 for(let i=0;i<22;i++){
  const a=i*PI/11;
  mesh(rock,stone,fx+Math.cos(a)*.85,.1,fz+Math.sin(a)*.85,.24,.18,.2);
  mesh(rock,gold,fx+rand()*.7-.35,.2,fz+rand()*.7-.35,.11,.4+rand()*.5,.11,sparks);
 }
 for(let i=0;i<130;i++){
  const x=rand()*18-9,z=rand()*12;
  if(Math.abs(x)<2&&z<4)continue;
  const scale=rand()**3*.23+.025;
  mesh(rock,i%3?stone:trim,x,0,z,scale,.55*scale,scale*.78);
 }
 const goal=path.at(-1),marks=(r.mode===1?[.22,.51,.79]:[]).map(t=>path[Math.floor(t*(path.length-1))]);
 const pickups=marks.map(([x,z])=>mesh(rock,gold,x,1,z,.48,.65,.48,scene));
 mesh(cyl,blue,goal[0],1.3,goal[1],.38,2.6,.38);
 for(const {g,m,matrices} of batches.values()){
  const set=new T.InstancedMesh(g,m,matrices.length);
  matrices.forEach((x,i)=>set.setMatrixAt(i,x));
  set.castShadow=set.receiveShadow=true;staticGeo.add(set);
 }
 const hero=PlayerRig.create(scene,keep,'knight',wall),foe=PlayerRig.create(scene,keep,'guardian',wall);
 foe.root.position.set(0,0,-1.9);foe.root.rotation.y=PI;foe.root.visible=r.combat;
 const pos=hero.root.position;
 const spawn=new T.Vector3(-2.1,0,7.65);pos.copy(spawn);
 let yaw=-.025,pitch=.035,clock=0,stamina=100,hp=100,enemy=3,active=false,rest=false,attack=0,cool=0,lock=false,end='',deaths=0,elapsed=0;
 const distance=(x,z)=>Math.hypot(pos.x-x,pos.z-z);
 function allowed(x,z){
  if(z>12.8||x< -9.1)return false;
  if(z>=.5)return x<=9.1;
  if(z>-.5)return Math.abs(x)<gate-.35;
  const j=Math.floor(-z/cell),i=Math.round(x/cell)+1;
  return r.grid[j+1]?.[i]===0;
 }
 function move(x,z){
  const free=(x,z)=>[-.29,.29].every(a=>[-.29,.29].every(b=>allowed(x+a,z+b)));
  if(free(pos.x+x,pos.z))pos.x+=x;
  if(free(pos.x,pos.z+z))pos.z+=z;
 }
 const target=new T.Vector3();
 function pour(item){
  if(end)return;
  if(distance(fx,fz)>4){notice=2;return}
  if(toss>0)return;
  toss=.58;kind=item;
 }
 function step(dt){
  clock+=dt;
  if(end)return;
  if(keys.size||elapsed>0)elapsed+=dt;
  const e=foe.root.position,range=distance(e.x,e.z);
  if(lock&&foe.root.visible)yaw=Math.atan2(pos.x-e.x,pos.z-e.z);
  const forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
  const side=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
  yaw+=dt*1.95*(Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight')));
  const running=keys.has('ShiftLeft')&&stamina>2&&!!(forward||side);
  const beforeX=pos.x,beforeZ=pos.z;
  const speed=dt*(running?6.4:3.8)/Math.max(1,Math.hypot(side,forward));
  move((side*Math.cos(yaw)-forward*Math.sin(yaw))*speed,(-forward*Math.cos(yaw)-side*Math.sin(yaw))*speed);
  hero.root.rotation.y=yaw;

  attack=Math.max(0,attack-dt);cool=Math.max(0,cool-dt);
  const defend=keys.has('KeyF')&&stamina>1;
  stamina=Math.max(0,Math.min(100,stamina+dt*(running?-16:defend?-5:18)));
  if(keys.has('Space')&&attack===0&&!defend&&stamina>=20){
   attack=.56;stamina-=20;
   if(foe.root.visible&&range<2.65&&((pos.x-e.x)*Math.sin(yaw)+(pos.z-e.z)*Math.cos(yaw))>0){
    if(--enemy===0){foe.root.visible=false;lock=false}
   }
  }
  hero.animate(dt,clock,Math.hypot(pos.x-beforeX,pos.z-beforeZ)/(dt||1),Math.sin(attack/.56*PI),defend);
  foe.animate(dt,clock,active&&range>1.52?1.5:0,cool>.8?Math.sin((1.15-cool)/.35*PI):0);
  if(toss>0){toss=Math.max(0,toss-dt);if(!toss)hearth.add(kind)}
  notice=Math.max(0,notice-dt);hearth.step(dt);
  const t=1-toss/.58;
  const px=pos.x+(fx-pos.x)*t,pz=pos.z+(fz-pos.z)*t,py=1.28-t+.95*Math.sin(t*PI);
  droplets.forEach((d,i)=>{
   d.visible=toss>0&&kind==='water';d.position.set(px+.14*Math.sin(i),py+.13*Math.cos(i*2),pz+.08*Math.cos(i));
  });
  puddle.visible=hearth.water>.005;
  puddle.scale.set(1.4*Math.sqrt(hearth.water),.018,1.21*Math.sqrt(hearth.water));
  const throwing=kind==='ice'&&toss>0;
  iceShard.visible=throwing||hearth.ice>.001;
  iceShard.position.set(throwing?px:fx,throwing?py:.34,throwing?pz:fz+.25);
  iceShard.scale.setScalar(.33*(throwing?1:Math.cbrt(hearth.ice)));
  if(!hearth.lit)rest=false;
  if(hearth.lit&&distance(fx,fz)<1.7){rest=true;hp=stamina=100}
  if(foe.root.visible){
   if(pos.z<2.4||enemy<3)active=true;
   if(active){
    foe.root.rotation.y=Math.atan2(e.x-pos.x,e.z-pos.z);
    if(range>1.52){
     const nx=e.x+(pos.x-e.x)/range*dt*1.5,nz=e.z+(pos.z-e.z)/range*dt*1.5;
     if(allowed(nx,nz))e.set(nx,0,nz);
    }else if(!cool){hp-=defend?4:26;cool=1.15}

    if(hp<=0){
     deaths++;pos.copy(spawn);if(rest)pos.set(fx-.9,0,fz);
     hp=stamina=100;enemy=3;e.set(0,0,-1.9);active=lock=false;
    }
   }
  }
  pickups.forEach(o=>{o.rotation.y=clock*2;if(distance(o.position.x,o.position.z)<1.4)o.visible=false});
  const missing=pickups.filter(o=>o.visible).length;
  if(distance(...goal)<1.6&&!missing&&!foe.root.visible)end='Travessia completa';
  if(r.mode===2&&elapsed>r.route.length*2.6+20)end='Tempo esgotado';
  smoke.forEach((o,i)=>{
   const u=(clock*(.27+.003*i)+i*.618)%1;
   o.position.set(fx+Math.sin(clock+i)*u*.44+.43*u,.33+u*3.25,fz+Math.cos(i)*.35);
   o.scale.setScalar(.93+u*1.42);o.material.rotation=i+clock*.24;
   o.material.opacity=(i%2?hearth.smoke:hearth.steam)*.37*Math.sin(u*PI);
  });
  sparks.visible=hearth.lit;halo.material.opacity=preset.halo*hearth.intensity;
  charcoal.emissiveIntensity=hearth.heat;
  fire.intensity=hearth.intensity*preset.illuminance*(1+.073*Math.sin(clock*7)+.052*Math.sin(clock*13));
  flames.forEach((update,i)=>update(clock,i?1:hearth.intensity));
  sparks.children.forEach((o,i)=>{
   const t=(clock*(.9+i*.029)+i*.413)%1;
   o.position.y=.16+t*2.6;o.scale.set(.018*(1-t),.04*(1-t),.018*(1-t));
   o.position.x=fx+Math.sin(i*5+clock*3)*.39*(1-t);
  });
  let arm=5.02;
  for(let d=.2;d<=5.02;d+=.15)if(!allowed(pos.x+Math.sin(yaw)*d,pos.z+Math.cos(yaw)*d)){arm=d-.15;break}
  camera.position.set(pos.x+Math.sin(yaw)*arm,1.58+arm*(.12+pitch),pos.z+Math.cos(yaw)*arm);
  target.set(pos.x-Math.sin(yaw)*5,2.48-pitch*5,pos.z-Math.cos(yaw)*5);
  const offset=arm*.26;
  const sx=Math.cos(yaw)*offset,sz=-Math.sin(yaw)*offset;
  if(allowed(camera.position.x+sx,camera.position.z+sz)){
   camera.position.x+=sx;camera.position.z+=sz;target.x+=sx*.36;target.z+=sz*.36;
  }
  camera.lookAt(target);camera.setViewOffset(1000,1000,Math.round((v.center-.5)*54),0,1000,1000);hero.root.visible=arm>1.1;
  if(end==='Travessia completa')Pillars.finish();
  const hud='Vida '+hp+'  ·  Vigor '+Math.ceil(stamina)+(r.combat?'  ·  Guardião '+enemy+'/3  ·  Retornos '+deaths:r.mode===1?'  ·  Selos '+(3-missing)+'/3':'')+(r.mode===2?'  ·  '+Math.ceil(r.route.length*2.6+20-elapsed)+' s':'');
  const hint=end||(notice?'Aproxime-se da fogueira para lançar.':hearth.ice>.01?'O gelo está derretendo.':!hearth.lit?(foe.root.visible?'Fogueira apagada. Derrote o guardião sem repouso.':'Fogueira apagada. Siga as marcas turquesa.'):'')||(foe.root.visible?(rest?'Ponto de repouso ativo. Derrote o guardião.':'Aproxime-se do fogo e enfrente o guardião.'):missing?'Recolha os três selos e alcance o farol.':'Siga as marcas turquesa até o farol.');
  if($('#hud').textContent!==hud)$('#hud').textContent=hud;
  if($('#hint').textContent!==hint)$('#hint').textContent=hint;
  $('#hint').style.left='auto';$('#hint').style.right='10px';
 }
 return {step,scene,camera,pour,turn:(x,y)=>{yaw-=x*.006;pitch=Math.max(-.35,Math.min(.65,pitch+y*.003))},
  focus:()=>lock=!lock,dispose:()=>{staticGeo.children.forEach(o=>o.dispose());[...geo,...mats,...maps].forEach(o=>o.dispose())}};
}
let last,acc;
function resize(){
 if(!game)return;
 const w=stage.clientWidth,h=stage.clientHeight;
 renderer.setSize(w,h,false);game.camera.aspect=w/h;game.camera.updateProjectionMatrix();
}
function draw(now){
 acc+=Math.min(.16,(now-last)/1000);last=now;
 while(acc>=1/60){game.step(1/60);acc-=1/60}
 renderer.render(game.scene,game.camera);frame=requestAnimationFrame(draw);
}
function compare(){
 // Both frames are sampled at the same resolution. This is a luminance
 // edge comparison of the whole view, not a segmented object silhouette.
 const view=CainVision.analyse(canvas);
 const edgeSet=v=>{
  const set=new Set();
  for(let y=1;y<v.h;y++)for(let x=1;x<v.w;x++){
   const i=y*v.w+x;
   if(Math.hypot(v.L[i]-v.L[i-1],v.L[i]-v.L[i-v.w])>24)set.add(i);
  }
  return set;
 };
 const a=edgeSet(vision),b=edgeSet(view);
 let intersection=0;
 for(const pixel of a)if(b.has(pixel))intersection++;
 const union=a.size+b.size-intersection;
 const edgeIoU=union?intersection/union:null;
 const lumaMAE=view.L.reduce((sum,l,i)=>sum+Math.abs(vision.L[i]-l),0)/view.L.length;
 recipe.comparison={edgeIoU,lumaMAE,resolution:[192,144],threshold:24,approved:false};
 $('#compare').textContent='Sobreposição de bordas (IoU) '+(union?(edgeIoU*100).toFixed(1)+'%':'indefinida')+' · erro médio de brilho '+lumaMAE.toFixed(1)+'/255. Quadros normalizados em 192 × 144. Não é nota de qualidade.';
}
function start(){
 if(!vision)return;
 cancelAnimationFrame(frame);keys.clear();game?.dispose();game=null;
 try{
  Pillars.mount(current.id+'-'+mode);
  recipe=CainVision.design(vision,current,mode);recipe.motriz=window.MOTRIZ_RECIPE;
  const r=recipe,v=vision;
  $('#title').textContent=(r.cathedral?'Vigília das Cinzas':'Travessia · '+r.id)+' / '+['Passagem','Os três selos','Última luz'][mode];
  $('#stats').textContent=v.width+' × '+v.height+' px · contraste local '+v.edge.toFixed(1)+' · centro quente em '+Math.round(v.light[0]*100)+'%, '+Math.round(v.light[1]*100)+'%.';
  $('#info').textContent=(r.cathedral?'Pórtico ogival. ':r.forest?'Bosque de coníferas. ':'Pátio modular. ')+r.calls+' candidatos avaliados. Percurso de '+(r.route.length-1)+' trechos. '+(r.combat?'Combate e repouso. ':'Exploração. ')+(current.id!=='01.01'?'Adaptação espacial experimental. As regras completas da ficha não foram implementadas.':'');
  $('#knowledge').textContent=r.memory.id+' · '+r.memory.detail;
  if(!renderer){
   renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
   renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
   renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;
  }
  game=build(r,v);resize();game.step(0);last=performance.now();acc=0;draw(last);compare();canvas.focus({preventScroll:true});
 }catch(e){$('#hud').textContent=e.message;console.error(e)}
}
window.ATLAS_PIXELS={};
async function pixels(item){
 if(location.protocol!=='file:'||item.image.startsWith('blob:'))return item.image;
 if(!ATLAS_PIXELS[item.id])await new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='atlas_local/'+item.id+'.js';
  script.onload=()=>{script.remove();resolve()};
  script.onerror=()=>reject(Error('Dados locais ausentes.'));
  document.head.append(script);
 });
 return ATLAS_PIXELS[item.id];
}
async function load(item){
 const id=++serial;current=item;vision=null;cancelAnimationFrame(frame);
 $('#source').textContent=item.id+' · '+item.genre;
 $('#brief').textContent=[item.scene,...item.rules].join(' ');
 $('#hud').textContent='Analisando…';
 try{const src=await pixels(item);if(serial!==id)return;ref.src=src;await ref.decode();if(serial!==id)return;vision=CainVision.analyse(ref);start()}
 catch(e){if(id===serial)$('#hud').textContent='Falha ao analisar a imagem. '+e.message}
}
catalog.forEach((f,i)=>$('#refs').add(new Option(f.id+' · '+(f.title.includes('não confirmado')?f.genre:f.title),i)));
$('#refs').onchange=e=>load(catalog[e.target.value]);
$('#upload').onchange=e=>{
 const file=e.target.files[0];if(!file)return;
 if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(file);
 $('#refs').selectedIndex=-1;
 load({id:'Livre',genre:'Imagem avulsa',image:url,scene:'Sem ficha',rules:[]});
};
document.querySelectorAll('[data-mode]').forEach(btn=>btn.onclick=()=>{
 $('.active').classList.remove('active');btn.classList.add('active');mode=+btn.dataset.mode;start();
});
$('#restart').onclick=start;
$('#full').onclick=()=>{canvas.focus();if(document.fullscreenElement)document.exitFullscreen();else stage.requestFullscreen()};
$('#save').onclick=()=>{
 if(!recipe||!game)return;
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(recipe,null,2)],{type:'application/json'}));
 link.download='CAIN-'+recipe.id+'-'+mode+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);canvas.focus();
};
$('#water').onclick=()=>{game?.pour('water');canvas.focus()};
$('#ice').onclick=()=>{game?.pour('ice');canvas.focus()};
canvas.onkeydown=e=>{if(!e.repeat&&['KeyE','KeyG'].includes(e.code))game?.pour(e.code==='KeyE'?'water':'ice');if(e.code==='KeyQ'&&!e.repeat)game?.focus();if(e.code!=='Tab'){e.preventDefault();keys.add(e.code)}};
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>keys.clear());canvas.onblur=()=>keys.clear();
let drag;
canvas.onpointerdown=e=>{canvas.focus();canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]};
canvas.onpointermove=e=>{if(drag&&canvas.hasPointerCapture(e.pointerId)){game?.turn(e.clientX-drag[0],e.clientY-drag[1]);drag=[e.clientX,e.clientY]}};
canvas.onlostpointercapture=()=>drag=null;
for(const [id,code] of [['walk','KeyW'],['hit','Space'],['block','KeyF']]){
 const o=$('#'+id);o.onpointerdown=e=>{e.preventDefault();o.setPointerCapture(e.pointerId);keys.add(code)};o.onlostpointercapture=()=>keys.delete(code);
}
new ResizeObserver(resize).observe(stage);
function initial(){
 const [id,m]=location.hash.slice(1).split('/');
 const i=Math.max(0,catalog.findIndex(item=>item.id===id));
 mode=['1','2'].includes(m)?Number(m):0;
 $('#refs').value=i;
 document.querySelectorAll('[data-mode]').forEach(btn=>btn.classList.toggle('active',+btn.dataset.mode===mode));
 load(catalog[i]);
}
if(catalog.length)initial();
else{$('#refs').hidden=true;$('#hud').textContent='Use uma imagem local para começar.';ref.hidden=true;$('#upload').addEventListener('change',()=>ref.hidden=false)}
})();
