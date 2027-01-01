function panorama(naval,m){
 const T=THREE,$=q=>document.querySelector(q),box=$('#field'),canvas=$('#world');
 const r=new T.WebGLRenderer({canvas,antialias:true}),scene=new T.Scene();
 const cam=new T.OrthographicCamera(-9,9,7,-7,.1,120),v=new T.Vector3(),focus=v.clone();
 r.setPixelRatio(Math.min(devicePixelRatio,1.5));
 scene.background=new T.Color(0xc8d8c7);scene.fog=new T.FogExp2(0xc8d8c7,.012);
 scene.add(new T.HemisphereLight(0xfff8eb,0xa7b4b4,1.65));
 const sun=new T.DirectionalLight(0xffdfab,2.25);sun.position.set(-6,10,5);scene.add(sun);
 let seed=121+m,detail=false,zoom=0,last=0,events=[],began=0,duration=0,previous=[];
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const loc=i=>new T.Vector3((i%6-2.5)*3,0,(Math.floor(i/6)-2)*3);
 const geo=[new T.BoxGeometry(),new T.IcosahedronGeometry(1,0),new T.ConeGeometry(1,1,9),new T.CylinderGeometry(1,1,1,9),new T.ConeGeometry(1,1,4)];
 const batches=geo.map(()=>[]),obj=new T.Object3D();
 function part(kind,c,x,y,z,w,h,d,angle=0){
  obj.position.set(x,y,z);obj.rotation.set(0,angle,0);obj.scale.set(w,h,d);obj.updateMatrix();
  batches[kind].push([obj.matrix.clone(),new T.Color(c)]);
 }
 function pine(x,z,h){
  part(3,0x54362a,x,h*.35,z,.09,h*.7,.09);
  for(let j=0;j<5;j++){
   const w=h*(.26-.037*j);
   part(2,[0x193d32,0x20503d,0x306048,0x3f704d,0x668957][j],x,h*(.33+.13*j),z,w,h*.43,w,j);
  }
 }
 function fort(x,z){
  part(0,0x918775,x,1.25,z,1.85,2.5,1.85);
  part(0,0xbba780,x,2.44,z,2.12,.32,2.12);
  for(let k=-1;k<=1;k++)for(const a of [-1,1]){
   part(0,0xb3a38d,x+k*.8,2.81,z+a*.86,.43,.48,.43);
   part(0,0x3b3229,x+.4*a,1.5,z+.94,.14,.62,.1);
  }
 }
 function house(x,z){
  part(0,0xedd0a1,x,.77,z,2.2,1.54,1.9);
  part(4,0xab492f,x,2.05,z,2.08,1.34,2.08,.785);
  part(0,0x6e4939,x,.56,z+.96,.6,1.15,.1);
  for(const a of [-1,1])part(0,0x37505a,x+.72*a,1,z+.97,.39,.52,.09);
 }
 // Ground texture, trails, shadows and river banks share the same world coordinates.
 const map=document.createElement('canvas');map.width=map.height=1536;
 const ctx=map.getContext('2d');ctx.translate(768,768);ctx.scale(48,48);
 function patch(x,z,w,h,c){
  ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,z,w,h,0,0,Math.PI*2);ctx.fill();
 }
 ctx.fillStyle=naval?'#397f87':'#819151';ctx.fillRect(-16,-16,32,32);
 if(naval)patch(0,-2.6,6.1,5.1,'#c1ae76');
 else for(let i=0;i<30;i++){
  const {x,z}=loc(i);
  for(let j=0;j<38;j++)patch(x+rand()*3-1.5,z+(rand()-.5)*.88,.32,.21,'#c1a57352');
  if(Valley.forest.includes(i)){
   if(m||i!==14){
    pine(x-1,z-1,2.75);pine(x+.98,z-.95,2.12);pine(x-.95,z+1.02,1.55);
   }else{pine(x-1.75,z-1.3,2.5);pine(x+1.75,z-1.4,2)}
  }
  if(Valley.modes[m][2].includes(i)){
   for(let j=0;j<6;j++)part(1,j%2?0x70716a:0x979487,x+rand()*1.4-.7,.38,z+rand()*1.2-.6,.68+rand()*.56,.7+rand()*1.4,.8,j);
  }
 }
 if(!naval&&!m){
  ctx.fillStyle='#447d83';ctx.fillRect(-2.5,-16,2,32);
  for(let i=0;i<14;i++)part(0,i%2?0x90603b:0xb38653,-3.1+i*.25,.03,0,.238,.08,2.25);
  for(const a of [-1,1])for(const b of [-1,1])part(3,0x6a492f,-1.5+1.55*a,.32,1.12*b,.11,.8,.11);
 }
 for(let i=0;i<54000;i++)patch(rand()*32-16,rand()*32-16,rand()*.094,.033,i%2?'#ffe3ad28':'#28371a30');
 for(let i=0;i<170;i++){
  const x=rand()*30-15,z=rand()*30-15;
  if(!naval&&(Math.abs(x)>9.9||Math.abs(z)>8.6))pine(x,z,2+rand()*4);
  if(naval&&Math.hypot(x,z)>7)part(0,0x75acac,x,.02,z,.24+rand(),.026,.052);
 }
 if(!naval){fort(9.9,-4);fort(9.9,4)}
 for(let i=0;i<1600;i++){
  const x=rand()*19-9.5,z=rand()*16-8;
  if(naval||(!m&&Math.abs(x+1.5)<1.1)||Math.abs(z/3-Math.round(z/3))<.17)continue;
  part(2,i%3?0x617734:0xc5b65e,x,.075,z,.054,.12+rand()*.2,.065);
 }
 if(naval){
  for(let i=0;i<11;i++)part(0,0x906341,0,.14,1.65+.36*i,1.96,.28,.34);
  for(const a of [-1,1])for(let j=0;j<3;j++)part(3,0x4e3425,a,.36,2+j*1.55,.093,.9,.093);
  for(let j=0;j<14;j++)pine(rand()*7-3.5,-5+rand(),2+rand()*2);
 }
 for(const [mat] of batches[3])patch(mat.elements[12]+.32,mat.elements[14]-.18,.86,.51,'#1a201b55');
 const tex=new T.CanvasTexture(map);tex.colorSpace=T.SRGBColorSpace;
 const ground=new T.Mesh(new T.PlaneGeometry(32,32),new T.MeshLambertMaterial({map:tex}));
 ground.rotation.x=-Math.PI/2;scene.add(ground);
 function flush(parent){
  batches.forEach((list,i)=>{
   if(!list.length)return;
   const batch=new T.InstancedMesh(geo[i],new T.MeshLambertMaterial({flatShading:true}),list.length);
   list.forEach(([matrix,c],j)=>{batch.setMatrixAt(j,matrix);batch.setColorAt(j,c)});
   parent.add(batch);list.length=0;
  });
 }
 flush(scene);
 const island=new T.Group();scene.add(island);
 const rigs=Array.from({length:naval?2:2+Valley.modes[m][3].length},(_,i)=>{
  const archer=!naval&&(i===0||(m===1&&i>=2&&i!==3));
  const rig=PlayerRig.create(scene,x=>x,archer||naval&&i===0?'runner':i===1?'hero':'guardian',null);
  if(archer){
   const material=new T.MeshStandardMaterial({color:0x91492a});
   const arc=new T.CatmullRomCurve3([-.69,-.34,0,.34,.69].map(y=>new T.Vector3(0,y,.66*y*y)));
   rig.arms[1].palm.add(new T.Mesh(new T.TubeGeometry(arc,16,.033,7),material));
   const cord=new T.Mesh(new T.CylinderGeometry(.009,.009,1.38,6),new T.MeshBasicMaterial({color:0xf6dcac}));
   cord.position.z=.31;rig.arms[1].palm.add(cord);
  }
  const disc=new T.Mesh(new T.CircleGeometry(.6,20),new T.MeshBasicMaterial({color:0x231805,transparent:true,opacity:.45}));
  disc.rotation.x=-Math.PI/2;disc.position.set(.17,.078,-.09);rig.root.add(disc);
  const ring=new T.Mesh(new T.RingGeometry(.56,.69,40),new T.MeshBasicMaterial({color:[0x68ffcd,0x80baff][i]||0xff7342,side:T.DoubleSide}));
  ring.rotation.x=-Math.PI/2;ring.position.y=.085;rig.root.add(ring);
  return {...rig,archer};
 });
 function open(i,s){
  if(!naval)$('#go').hidden=false;
  detail=true;box.classList.add('detail');previous=naval?[]:s.h.concat(s.e).map(u=>!!u.hp);
  focus.copy(naval?v.set(0,.8,.25):loc(i));focus.y=.8;
  if(!naval&&Valley.reach(s,s.h[s.active].p,2).includes(i))focus.lerp(loc(s.h[s.active].p),.43);
  if(naval){
   island.children.forEach(x=>{x.dispose();x.material.dispose()});island.clear();
   const land=s.land[i];
   if(s.owner[i]){house(-2,-1);house(2,-2)}
   if(land===1)for(let j=0;j<6;j++)pine((j%2?1:-1)*(2.9+rand()),rand()*3-2,2.3+rand());
   if(land===3)fort(0,-2);
   if(land===2)for(let j=0;j<10;j++)part(1,0x8a795a,rand()*3-1.5,.34,-3+rand(),1,rand()*2,1,j);
   if(land===0||s.owner[i]){
    part(1,0x704228,3.8,.15,3,.79,.55,1.84);
    part(3,0x5f4931,3.8,1.69,3,.05,3.1,.05);
    part(0,s.owner[i]===2?0xb34235:0xffedbd,4.44,2,3,1.23,1.96,.06);
   }
   flush(island);
  }
 }
 function close(){detail=false;box.classList.remove('detail');events=[];zoom=0}
 const arrow=new T.Group();scene.add(arrow);
 const shaft=new T.Mesh(new T.CylinderGeometry(.035,.035,1.06,8),new T.MeshBasicMaterial({color:0xffedab}));
 shaft.rotation.x=Math.PI/2;arrow.add(shaft);
 const tip=new T.Mesh(new T.ConeGeometry(.105,.29,6),new T.MeshStandardMaterial({color:0x42372b}));
 tip.position.z=.62;tip.rotation.x=Math.PI/2;arrow.add(tip);
 function act(s){
  $('#go').hidden=true;
  events=s.events;began=performance.now();
  duration=0;
  events=events.map(e=>{
   const start=duration,run=(e.route.length-1)*490;
   duration+=run+(e.hit!=null?430:0);
   return {...e,start,run};
  });
 }
 function frame(now,s,motion){
  if(naval&&!detail)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  if(canvas.width!==Math.floor(w*r.getPixelRatio())||canvas.height!==Math.floor(h*r.getPixelRatio()))r.setSize(w,h,false);
  const dt=Math.min(.1,(now-last)/1000);last=now;
  const elapsed=motion?now-began:Infinity,t=motion?now/1000:0;
  zoom=detail?(motion?Math.min(1,zoom+dt*3):1):0;
  const units=naval?[]:s.h.concat(s.e);
  arrow.visible=false;
  rigs.forEach(({root,animate,archer},i)=>{
   const e=events.find(x=>x.id===i);
   root.visible=naval||!!units[i].hp||(elapsed<duration&&previous[i]);
   let speed=0,swing=0;
   if(naval){
    root.position.set(i?1.15:-.45,i?0:.28,i?.95:3.38+Math.sin(t*1.5)*1.32);
    root.rotation.y=i?-1:Math.cos(t*1.5)>0?Math.PI:0;speed=i?0:Math.abs(2.15*Math.cos(t*1.5));
   }else if(e&&elapsed<duration){
    const d=elapsed-e.start,step=Math.max(0,Math.min(e.route.length-1,d/490)),k=Math.floor(step);
    const a=loc(e.route[k]),b=loc(e.route[k+1]??e.hit??e.route[k]);
    const f=fieldAction({phase:step-k,strike:e.hit==null?0:T.MathUtils.clamp((d-e.run)/430,0,1)});
    swing=f.swing;speed=d>=0&&d<e.run?5.8:0;
    if(!a.equals(b))root.rotation.y=Math.atan2(a.x-b.x,a.z-b.z);
    root.position.lerpVectors(a,b,f.distance+swing*(archer?.055:.46));
    if(archer&&swing>.01){
     const t=(d-e.run)/430;
     arrow.visible=true;arrow.position.lerpVectors(a,b,t);arrow.position.y=1.15+.48*swing;
     arrow.lookAt(b.clone().setY(1.15));
    }
    if(d>=0&&d<=e.run+430)focus.lerp(root.position,.36);
   }else{
    root.position.copy(loc(units[i].p));root.rotation.y=i<2?-1.57:1.57;
   }
   animate(dt,t,speed,swing);
  });
  if(events.length&&elapsed>=duration){close();$('#msg').textContent=s.msg}
  const width=18-zoom*(naval?6:8),height=width*h/w;
  cam.left=-width/2;cam.right=width/2;cam.top=height/2;cam.bottom=-height/2;cam.updateProjectionMatrix();
  v.copy(focus).multiplyScalar(zoom);v.y=zoom*.83+(1-zoom)*.85;
  cam.position.copy(v).add(new T.Vector3(zoom*7,20-zoom*9,13.27+zoom*3));cam.lookAt(v);
  r.render(scene,cam);
 }
 return {open,close,act,frame};
}
