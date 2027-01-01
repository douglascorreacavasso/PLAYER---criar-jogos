function amberStage(canvas,m){
 const T=THREE,cfg=MemoriaOrla.aplicacao;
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
  const n=256,channels=[[],[],[]];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const grain=rand(),fiber=((x+y)%5)/4;
   const flush=skin?.52+.22*Math.sin(x*.14)*Math.cos(y*.11):0;
   const f=relief9({grain,fiber,flush});
   const a=245*f.tone-(skin&&grain>.991?47:0),h=f.height*255,q=f.rough*255;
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
  const colors=[['#264b69','#ff9b68','#ffe4a4','#29677b'],['#21465a','#82c6ad','#ffe399','#336873'],['#252242','#b76980','#f7bb93','#413c6a']][m];
  [0,.36,.57,1].forEach((u,i)=>gradient.addColorStop(u,colors[i]));
  c.fillStyle=gradient;c.fillRect(0,0,n,n);
  c.fillStyle='#ffefba';c.beginPath();c.ellipse(610,303,85/aspect,85,0,0,7);c.fill();
  if(m===2){c.fillStyle='#523259';c.beginPath();c.ellipse(610+20/aspect,290,79/aspect,79,0,0,7);c.fill()}
  for(let i=0;i<96;i++){c.fillStyle='#fff1d233';c.fillRect(rand()*n,100+rand()*343,5+rand()*95,1+rand()*4)}
  for(let j=0;j<4;j++){
   c.fillStyle=['#9c636960','#79526788','#3e475aaa','#1f3949'][j];c.beginPath();c.moveTo(0,598);
   for(let x=0;x<=1024;x+=5)c.lineTo(x,400+j*50+52*Math.sin(x*.011+j)+21*Math.sin(x*.04+j)+rand()*13);
   c.lineTo(n,599);c.fill();
  }
  for(let j=0;j<1800;j++){
   const x=rand()*n,y=600+rand()*424;
   c.fillStyle=Math.abs(x-609)<rand()*150?'#ffe7aa99':'#ffefd04a';
   c.fillRect(x,y,2+rand()*32,rand()*3);
  }
 });
 sky.colorSpace=T.SRGBColorSpace;return sky}
 const group=p=>{const g=new T.Group();p.add(g);return g};
 function add(p,g,mat,x=0,y=0,z=0){const o=new T.Mesh(g,mat);p.add(o);o.position.set(x,y,z);return o}
 const mat=(color,extra={})=>new T.MeshStandardMaterial({color,...extra});
 const stone=mat(0x636773,{map:fabric.color,bumpMap:fabric.height,bumpScale:.08});
 const gold=mat(0xf3b45d,{metalness:.42,roughness:.37});
 const gem=new T.MeshBasicMaterial({color:0xffdc85});
 const light=new T.DirectionalLight(0xffe5c5,2.05);light.position.set(3,4,4);
 const rim=new T.DirectionalLight(0xffae61,3.2);rim.position.set(-1,2,-4);
 scene.add(light,rim,new T.HemisphereLight(0xd9eeff,0xbe9295,1.52));
 add(scene,new T.CylinderGeometry(5,5.3,.42,72),stone,0,-.22,1);
 for(let j=0;j<3;j++)add(scene,new T.TorusGeometry(2.65+j*.12,.013,6,88),gold).rotation.x=Math.PI/2;
 for(let j=0;j<36;j++){
  const a=j*Math.PI/18;
  add(scene,new T.OctahedronGeometry(.065),gold,2.4*Math.cos(a),0,2.4*Math.sin(a)).scale.y=.17;
 }
 for(const side of [-1,1]){
  const x=side*3.18;
  add(scene,new T.CylinderGeometry(.19,.3,4,10),stone,x,2,-1.5);
  for(const y of [.15,.4,1.92,2.05,3.23])add(scene,new T.CylinderGeometry(.35,.34,.093,10),gold,x,y,-1.5);
  for(let j=0;j<38;j++){
   const o=add(scene,new T.ConeGeometry(.05,.2+rand()*.66,5),j%3?gold:stone,side*(2.48+rand()*1.25),.1,-.32+rand()*1.9);
   o.rotation.z=rand()-.5;
  }
 }
 const shadow=x=>{const o=add(scene,new T.CircleGeometry(x,36),new T.MeshBasicMaterial({color:0x141522,opacity:.46,transparent:true}),0,.016,0);o.rotation.x=-Math.PI/2;o.scale.y=.54;return o};
 const heroes=[0,1].map(id=>{
  const rig=PlayerRig.create(scene,x=>x,id?'hero':'runner',fabric.height);
  rig.root.rotation.y=-2.03;
  rig.root.scale.setScalar(cfg.modelo.altura/1.866*(id?1:.95));
  rig.root.traverse(o=>{
   if(o.material?.roughness===.95){o.material.map=fabric.color;o.material.roughness=cfg.tecido.rugosidade;o.material.color.set(id?0xb24e33:0x178b86)}
  });
  if(!id){
   const staff=group(rig.arms[1].palm);staff.rotation.x=-.8;staff.rotation.z=.52;
   add(staff,new T.CylinderGeometry(.023,.023,1.48,10),gold,0,.11);
   add(staff,new T.TorusGeometry(.125,.016,8,28),gold,0,.9);
   add(staff,new T.OctahedronGeometry(.079),gem,0,.9);
  }
  return {rig,face:amberFace(rig,id,skin),shade:shadow(.47)};
 });
 portrait.layers.set(1);
 for(const o of [light,rim,...scene.children.filter(o=>o.isHemisphereLight)])o.layers.enable(1);
 for(const {rig} of heroes){
  rig.head.traverse(o=>o.layers.enable(1));
  rig.head.parent.children.filter(o=>o.isMesh).forEach(o=>o.layers.enable(1));
 }
 const fish=group(scene),blue=mat([0x164164,0x126664,0x512d66][m],{metalness:.32,roughness:.38,bumpMap:fabric.height,bumpScale:.035,side:T.DoubleSide});
 const pearl=mat(0xe0ae6a,{metalness:.5,side:T.DoubleSide});
 const sphere=new T.SphereGeometry(1,32,20);
 function oval(p,material,x,y,z,w,h,d){const o=add(p,sphere,material,x,y,z);o.scale.set(w,h,d);return o}
 oval(fish,blue,0,0,0,.52,.32,.91);
 oval(fish,pearl,0,-.14,.05,.49,.21,.82);
 const wings=[];
 for(const side of [-1,1]){
  const wing=group(fish);wings.push(wing);
  for(let j=0;j<9;j++){
   const u=j/9;
   const fin=oval(wing,j%4?blue:pearl,side*(.84-u*.42),.05,.43-u*1.35,.86-u*.37,.073,.18);
   fin.rotation.y=side*.36;fin.rotation.z=side*(.18+u*.18);
   oval(wing,gem,side*(1.31-u*.75),.27,.25-u*1.26,.045,.045,.045);
  }
  oval(fish,gold,side*.28,.06,.69,.17,.12,.13);
  oval(fish,gem,side*.29,.067,.765,.105,.09,.085);
  oval(fish,blue,side*.3,.07,.84,.029,.066,.021);
  const horn=add(fish,new T.ConeGeometry(.084,.71,16),pearl,side*.35,.08,1);
  horn.rotation.x=1.22;horn.rotation.z=-side*.18;
 }
 add(fish,new T.TubeGeometry(new T.CatmullRomCurve3([[0,0,-.6],[0,.18,-1.2],[.2,.8,-1.64],[.25,1.4,-1.35]].map(a=>new T.Vector3(...a))),32,.037,8),gold);
 for(let j=0;j<6;j++)add(fish,new T.OctahedronGeometry(.13-j*.009),gem,0,.31,.55-j*.21);
 fish.rotation.y=-.93;
 const shade=shadow(1.08);shade.position.x=1.42;
 const spell=group(scene),halo=new T.MeshBasicMaterial({color:0xffdc7d});
 for(let i=0;i<15;i++)add(spell,new T.OctahedronGeometry(.035+i%3*.02),halo,Math.sin(i*2.4)*.35,Math.cos(i*2.4)*.35,i*.026);
 add(spell,new T.TorusGeometry(.46,.015,6,52),halo);
 const portraitBox=document.querySelector('#portrait');
 return function draw(s,watch,t,phase,dt,still){
  const last=s.last,actor=last?.a,impact=phase<1?Math.sin(Math.PI*Math.max(0,(phase-.55)/.45))**2:0;
  const cast=phase>=.68?0:Math.sin(Math.PI*Math.min(1,phase/.68))**2;
  heroes.forEach(({rig,face,shade},id)=>{
   const active=actor===id&&phase<1,effort=active?cast:0;
   const pain=s.hp[id]===0?.86:last?.hit[id]?impact:0;
   const guard=last?.key===2&&phase<1;
   const pose=duelPose({phase:active?Math.min(1,phase/.71):0,pain,guard:+guard});
   const x=(id?-.73:-1.76)+pose.offset,z=id?.55:-.46;
   rig.root.position.set(x,0,z);shade.position.set(x,.015,z);
   rig.animate(dt,t+id,!still&&active&&last.key===0?2:0,effort,guard);
   rig.hips.rotation.y=pose.twist*.56;
   rig.hips.rotation.x=.26*pose.back-.12*effort;
   rig.arms[1].arm.rotation.x+=.47+pose.wind*.76;
   rig.arms[1].elbow.rotation.x+=.23;
   rig.root.rotation.z=s.hp[id]?0:-1.47;
   face(t,pain,effort,s.status==='won'?1:active&&last.key===3?cast:0,dt,still,active?phase:0,s.hp[1-id]<35?.9:.14);
  });
  if(last?.stop)fish.rotation.x=cast*.32;else fish.rotation.x=0;
  fish.position.set(1.43+(last?.damage?cast*.22:0)-(last?.stop||!s.boss?0:impact*.62),s.boss?1.29+Math.sin(t*2.5)*.12:.28,-.31);
  fish.rotation.z=.11*Math.sin(t*2)+.23*cast;
  wings.forEach((o,i)=>o.rotation.z=(i?1:-1)*(.39*Math.sin(t*3.5)+.29*impact));
  spell.visible=!!last&&phase<.71;
  if(spell.visible){
   const u=Math.min(1,phase/.48);
   spell.position.set(last.key<2?-1.25+u*2.66:-1.21,1.22+Math.sin(u*Math.PI)*.36,.48);
   spell.scale.setScalar(cast*(last.key<2?1:2));spell.rotation.z=phase*7;
   halo.color.set([0xffdb86,actor?0xff8142:0x52e2ff,0xdab4ff,0x8af9a3][last.key]);
  }
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(canvas.width!==Math.floor(w*r.getPixelRatio())||canvas.height!==Math.floor(h*r.getPixelRatio()))r.setSize(w,h,false);
  if(ratio!==w/h){ratio=w/h;scene.background?.dispose();scene.background=makeSky(ratio)}
  const mobile=w/h<1.58,size=Math.max(3.52,(mobile?6:7.84)*h/w),x=mobile?.06:-.11*size*w/h,y=mobile?1.98:1.14;
  camera.position.set(x,y+2.48,9);camera.lookAt(x,y,0);
  Object.assign(camera,{left:-size*w/h/2,right:size*w/h/2,top:size/2,bottom:-size/2,near:.01,far:40});camera.updateProjectionMatrix();
  r.setScissorTest(false);r.setViewport(0,0,w,h);r.render(scene,camera);
  const box=portraitBox,a=box.offsetLeft,b=h-box.offsetTop-box.offsetHeight;
  r.setScissorTest(true);r.setScissor(a,b,box.offsetWidth,box.offsetHeight);r.setViewport(a,b,box.offsetWidth,box.offsetHeight);
  const rig=heroes[watch].rig,target=rig.head.localToWorld(new T.Vector3(0,.123,0));
  const eye=new T.Vector3(watch?.09:-.085,.006,-.654).applyQuaternion(rig.root.quaternion);
  portrait.position.copy(target).add(eye);portrait.lookAt(target);portrait.aspect=box.offsetWidth/box.offsetHeight;portrait.updateProjectionMatrix();
  const bg=scene.background;scene.background=new T.Color(0x213440);
  r.render(scene,portrait);scene.background=bg;
 };
}
