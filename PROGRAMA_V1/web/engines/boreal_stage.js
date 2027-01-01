function borealStage(canvas,m){
 const T=THREE,cfg=MemoriaVigilia.aplicacao;
 const r=new T.WebGLRenderer({canvas,antialias:true});
 r.setPixelRatio(Math.min(devicePixelRatio,1.35));
 const scene=new T.Scene(),camera=new T.OrthographicCamera(),portrait=new T.PerspectiveCamera(32,1,.01,4);
 let seed=125;
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 function texture(size,draw){
  const c=document.createElement('canvas');c.width=c.height=size;
  draw(c.getContext('2d'),size);
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t;
 }
 function surface(skin){
  const n=skin?384:256,channels=[[],[],[]];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const grain=rand(),fiber=((x+y)%5)/4;
   const flush=skin?.52+.22*Math.sin(x*.14)*Math.cos(y*.11):0;
   const f=relief9({grain,fiber,flush});
   const a=246*f.tone-(skin&&grain>.993?33:0),h=f.height*255,q=f.rough*255;
   channels[0].push(a,a*(1-f.red),a*(1-f.red*1.2),255);
   channels[1].push(h,h,h,255);channels[2].push(q,q,q,255);
  }
  const [color,height,rough]=channels.map(data=>texture(n,c=>c.putImageData(new ImageData(new Uint8ClampedArray(data),n,n),0,0)));
  return {color,height,rough};
 }
 const skin=surface(true),fabric=surface(false);
 let ratio=0;
 function makeSky(aspect){const sky=texture(1024,(c,n)=>{
  const gradient=c.createLinearGradient(0,0,0,n);
  const colors=[['#08132b','#276582','#52afac'],['#151931','#3c447b','#9899df'],['#110f29','#70376a','#e49c93']][m];
  [0,.53,1].forEach((u,i)=>gradient.addColorStop(u,colors[i]));
  c.fillStyle=gradient;c.fillRect(0,0,n,n);
  for(let x=0;x<n;x++){
   const y=244+85*Math.sin(x*.009)+49*Math.sin(x*.015);
   const glow=c.createLinearGradient(x,y-260,x,y+24);
   glow.addColorStop(0,'#59e5b900');glow.addColorStop(.92,m===2?'#ffc895':'#66f8d0');glow.addColorStop(1,'#68ffda00');
   c.fillStyle=glow;c.globalAlpha=.24+rand()*.24;c.fillRect(x,y-260,1,284);
  }
  c.globalAlpha=1;c.fillStyle='#d7f4ff';
  for(let j=0;j<720;j++)c.fillRect(rand()*n,rand()*590,rand()*2,rand()*3);
  for(let j=0;j<4;j++){
   c.fillStyle=['#62859999','#466384','#293853','#17253e'][j];c.beginPath();c.moveTo(0,n);
   for(let x=0;x<=1024;x+=8)c.lineTo(x,440+j*78+90*Math.sin(x*.012+j)+45*Math.sin(x*.033)+rand()*37);
   c.lineTo(n,n);c.fill();
  }
 });
 sky.colorSpace=T.SRGBColorSpace;return sky}
 const group=p=>{const g=new T.Group();p.add(g);return g};
 function add(p,g,mat,x=0,y=0,z=0){const o=new T.Mesh(g,mat);p.add(o);o.position.set(x,y,z);return o}
 const mat=(color,extra={})=>new T.MeshStandardMaterial({color,...extra});
 const stone=mat(0x253d59,{map:fabric.color,bumpMap:fabric.height,bumpScale:.08});
 const gold=mat(0xf3b45d,{metalness:.42,roughness:.37});
 const gem=new T.MeshBasicMaterial({color:0xffdc85});
 const light=new T.DirectionalLight(0xffe5c5,2.05);light.position.set(3,4,4);
 const rim=new T.DirectionalLight(0x9fe6ff,2.1);rim.position.set(-1,2,-4);
 scene.add(light,rim,new T.HemisphereLight(0xd9eeff,0xbe9295,1.52));
 const cyan=new T.MeshBasicMaterial({color:0x7efaea}),danger=new T.MeshBasicMaterial({color:0xff805d});
 const tower=group(scene);tower.position.set(0,1.8,-2.5);
 const crystal=add(tower,new T.OctahedronGeometry(.83),mat(0x36acde,{metalness:.45,roughness:.2,emissive:0x164692}));crystal.scale.y=1.43;
 const arcs=[];
 for(let i=0;i<4;i++){
  const ring=add(tower,new T.TorusGeometry(1.05+i*.145,i===2?.051:.019,8,64),i===0?cyan:gold);
  ring.rotation.y=i*.33;arcs.push(ring);
  for(let k=0;k<8;k++){
   const a=k*Math.PI/4;
   add(ring,new T.OctahedronGeometry(i===2?.127:.06),i===2?gem:gold,Math.cos(a)*(1.05+i*.145),Math.sin(a)*(1.05+i*.145),0);
  }
 }
 for(const side of [-1,1])for(let i=0;i<12;i++){
  const h=rand()*3.1+.55;
  const o=add(scene,new T.CylinderGeometry(.09,.35,h+3,5),i%4?stone:gold,side*(2.15+rand()*2.65),h/2-1.88,-3.7+rand()*.91);
  o.rotation.z=-side*.24;
  add(scene,new T.OctahedronGeometry(.13),cyan,o.position.x+side*(h+3)*.12,h-.21,o.position.z);
 }
 const pads=[0,1,2].map(i=>{
  const g=group(scene);g.position.set((i-1)*2.45,0,.9);
  add(g,new T.CylinderGeometry(1.34,1.06,.63,8),stone,0,-.33);
  add(g,new T.CylinderGeometry(1.26,1.34,.08,8),gold,0,-.31);
  const rings=[1.05,1.17].map(rad=>{
   const o=add(g,new T.TorusGeometry(rad,.039,8,48),cyan);o.rotation.x=Math.PI/2;return o;
  });
  const sigil=add(g,new T.RingGeometry(.7,.77,6),gold,0,.015);sigil.rotation.x=-Math.PI/2;
  return {rings,sigil};
 });
 const flakes=new T.BufferGeometry();
 flakes.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:1200},()=>rand()*12-6),3));
 const snow=new T.Points(flakes,new T.PointsMaterial({size:.023,color:0xdaf6ff,transparent:true,opacity:.7}));scene.add(snow);
 const shadow=x=>{const o=add(scene,new T.CircleGeometry(x,36),new T.MeshBasicMaterial({color:0x141522,opacity:.46,transparent:true}),0,.016,0);o.rotation.x=-Math.PI/2;o.scale.y=.54;return o};
 const heroes=[0,1].map(id=>{
  const rig=PlayerRig.create(scene,x=>x,id?'hero':'runner',fabric.height);
  rig.root.rotation.y=-2.03;
  rig.root.scale.setScalar(cfg.modelo.altura/1.866*(id?1:.95));
  rig.root.traverse(o=>{
   if(o.material?.roughness===.95){o.material.map=fabric.color;o.material.roughness=cfg.tecido.rugosidade;o.material.color.set(id?0x92364d:0x1a6377)}
  });
  if(!id){
   const staff=group(rig.arms[1].palm);staff.rotation.x=-.8;staff.rotation.z=.52;
   add(staff,new T.CylinderGeometry(.023,.023,1.48,10),gold,0,.11);
   add(staff,new T.TorusGeometry(.125,.016,8,28),gold,0,.9);
   add(staff,new T.OctahedronGeometry(.079),gem,0,.9);
  }
  return {rig,face:borealFace(rig,id,skin),shade:shadow(.47)};
 });
 portrait.layers.set(1);
 for(const o of [light,rim,...scene.children.filter(o=>o.isHemisphereLight)])o.layers.enable(1);
 for(const {rig} of heroes){
  rig.head.traverse(o=>o.layers.enable(1));
  rig.head.parent.children.filter(o=>o.isMesh).forEach(o=>o.layers.enable(1));
 }
 const spells=heroes.map(()=>add(scene,new T.IcosahedronGeometry(.16,1),gem));
 const line=new T.Vector3();
 const bgColor=new T.Color(0x192939);
 return function draw(s,watch,t,dt,still){
  if(m!==s.m){m=s.m;ratio=0} const safe=Boreal.safe(s);
  crystal.rotation.y=t*.91;
  tower.position.y=1.54+.1*Math.sin(t*1.8);
  tower.scale.setScalar(s.state==='won'?.16:1);
  snow.position.y=1-t%3;
  arcs.forEach((o,i)=>{o.rotation.x=.6*Math.sin(t+i);o.rotation.z=t*(i%2?.41:-.51)});
  pads.forEach(({rings,sigil},i)=>{
   rings.forEach(o=>o.material=i===safe?cyan:danger);
   sigil.material=i===safe?cyan:danger;
   sigil.scale.setScalar(i===safe?1:.2+s.progress);
  });
  heroes.forEach(({rig,face,shade},id)=>{
   const a=s.h[id],moving=Math.abs(a.to-a.x)>.01;
   const phase=1-Math.max(a.cast,a.aid)/.76,focus=Math.sin(Math.PI*phase)**2;
   const pain=a.hp?a.pain/.78:1,pose=duelPose({phase,pain,guard:+(a.aid>0)});
   const x=(a.x-1)*2.45+(id?.39:-.39),z=id?1.06:.68;
   rig.root.position.set(x,0,z+pose.back*.19);shade.position.set(x,.02,z);
   rig.root.rotation.y=moving?(a.to>a.x?-1.57:1.57):Math.atan2(x,3.5);
   rig.animate(dt,t+id,moving&&!still?5.1:0,focus,a.aid>0);
   rig.hips.rotation.y=pose.twist*.61;
   rig.hips.rotation.x=pose.back*.33-focus*.11;
   rig.arms[1].arm.rotation.x+=.36+pose.wind*.86;
   rig.arms[1].elbow.rotation.x+=.28;
   rig.root.rotation.z=a.hp?0:-1.44;
   const alarm=s.state==='live'?Boreal.advice(s,id).warn:.04;
   face(t,pain,focus,s.state==='won'?1:a.aid/.76,dt,still,phase,alarm);
   const o=spells[id];o.visible=focus>.01;
   o.material=a.aid?cyan:gem;
   o.position.set(x,1.36,z).lerp(line.set(0,1.78,-2.5),a.aid?0:phase);
   o.scale.setScalar(focus*(a.aid?2:1.1));
  });
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(canvas.width!==Math.floor(w*r.getPixelRatio())||canvas.height!==Math.floor(h*r.getPixelRatio()))r.setSize(w,h,false);
  if(ratio!==w/h){ratio=w/h;scene.background?.dispose();scene.background=makeSky(ratio)}
  const mobile=w/h<1.58,size=Math.max(5.88,(mobile?8:10.6)*h/w),x=mobile?.06:-.11*size*w/h,y=mobile?2.51:1.6;
  camera.position.set(x,y+5.4,9);camera.lookAt(x,y,0);
  Object.assign(camera,{left:-size*w/h/2,right:size*w/h/2,top:size/2,bottom:-size/2,near:.01,far:40});camera.updateProjectionMatrix();
  r.setScissorTest(false);r.setViewport(0,0,w,h);r.render(scene,camera);
  const box=document.querySelector('#portrait'),a=box.offsetLeft,b=h-box.offsetTop-box.offsetHeight;
  r.setScissorTest(true);r.setScissor(a,b,box.offsetWidth,box.offsetHeight);r.setViewport(a,b,box.offsetWidth,box.offsetHeight);
  const rig=heroes[watch].rig,target=rig.head.localToWorld(new T.Vector3(0,.123,0));
  const eye=new T.Vector3(watch?.09:-.085,.006,-.586).applyQuaternion(rig.root.quaternion);
  portrait.position.copy(target).add(eye);portrait.lookAt(target);portrait.aspect=box.offsetWidth/box.offsetHeight;portrait.updateProjectionMatrix();
  const bg=scene.background;scene.background=bgColor;
  r.render(scene,portrait);scene.background=bg;
 };
}
