function frontier(canvas,s){
 const T=THREE,scene=new T.Scene(),cam=new T.OrthographicCamera(-12,12,5.6,-5.6,.1,90);
 const r=new T.WebGLRenderer({canvas,antialias:true});
 r.setPixelRatio(Math.min(1.6,devicePixelRatio));
 cam.position.set(12,24,25);cam.lookAt(12,0,7);cam.updateMatrixWorld();
 scene.add(new T.HemisphereLight(0xfff6dd,0x8195a7,1.84));
 const sun=new T.DirectionalLight(0xffde9f,2.15);sun.position.set(4,17,14);sun.target.position.set(12,0,7);scene.add(sun,sun.target);
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
 Object.assign(sun.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:.1,far:48});
 sun.shadow.normalBias=.038;sun.shadow.bias=-.0005;
 let seed=142+s.m;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const geo=[new T.BoxGeometry(),new T.DodecahedronGeometry(1),new T.ConeGeometry(1,1,10),new T.CylinderGeometry(1,1,1,12),new T.ConeGeometry(1,1,4)];
 const batches=geo.map(()=>[]),obj=new T.Object3D();
 function part(kind,c,x,y,z,w,h,d,angle=0){
  obj.position.set(x,y,z);obj.rotation.set(0,angle,0);obj.scale.set(w,h,d);obj.updateMatrix();
  batches[kind].push([obj.matrix.clone(),new T.Color(c)]);
 }
 function flush(parent){
  batches.forEach((list,i)=>{
   if(!list.length)return;
   const batch=new T.InstancedMesh(geo[i],new T.MeshLambertMaterial(),list.length);
   list.forEach(([matrix,c],j)=>{batch.setMatrixAt(j,matrix);batch.setColorAt(j,c)});
   batch.castShadow=batch.receiveShadow=true;parent.add(batch);list.length=0;
  });
 }
 const map=document.createElement('canvas');map.width=1728;map.height=1008;
 const c=map.getContext('2d');c.scale(72,72);
 function patch(x,z,w,h,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,z,w,h,0,0,Math.PI*2);c.fill();
 }
 const g=s.g,B=Fronts;
 c.fillStyle=[['#508973','#669771','#557d76'],['#87904c','#b48b55','#84816c'],['#899a4e','#93864b','#af8146']][g][s.m];c.fillRect(0,0,24,14);
 for(let j=0;j<1450;j++)patch(rand()*24,rand()*14,rand()*.6,.27,j%2?'#44281919':'#f2ea9419');
 const stone=0x9b9283;
 function road(x,z,u,v,w,col){
  c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,z);c.lineTo(u,v);c.stroke();
 }
 function pine(x,z,h){
  patch(x+.22,z,.52,.35,'#1e241e66');
  part(3,0x684522,x,.29*h,z,.085,h*.58,.085);
  for(let j=0;j<4;j++){
   const w=h*(.32-.055*j);
   part(2,(g===2&&s.m===2?[0x733523,0xb05323,0xd87726,0xf6b43d]:[0x154739,0x286248,0x478258,0x86a756])[j],x,h*(.36+j*.16),z,w,h*.54,w,j);
  }
 }
 function keep(x,z,col){
  for(let j=0;j<5;j++)part(3,j%2?stone:0xb1a48b,x,.21+j*.4,z,1,.414,1,j*.24);
  for(const a of [-.55,0,.55])part(0,0x463b36,x+Math.sin(a),1.03,z+Math.cos(a),.13,.42,.095,a);
  for(let i=0;i<6;i++)part(0,0xcbb99c,x+.84*Math.sin(i*Math.PI/3),2,z+.84*Math.cos(i*Math.PI/3),.48,.62,.48,i);
  part(3,col,x,1.42,z,1.08,.37,1.08);
  part(0,0x543d30,x,2.61,z,.09,2.88,.09);part(0,col,x+.53,3.68,z,1.08,.63,.1);
 }
 function house(x,z){
  part(0,0xefd2a3,x,.63,z,1.84,1.26,1.72);
  for(let j=0;j<7;j++){
   const w=1.76-j*.237;
   part(4,j%2?0xa34d2a:0xb75935,x,1.76+j*.098,z,w,1.28-j*.17,w,.785);
  }
  for(const sign of [-1,1]){
   part(0,0x503322,x+sign*.79,.61,z+.89,.105,1.22,.1);
   part(0,0x426370,x+sign*.51,.73,z+.89,.32,.4,.05);
   part(0,0xdeb675,x+sign*.51,.73,z+.94,.047,.42,.05);
  }
  part(0,0x633e2d,x,.45,z+.87,.49,.9,.08);
  part(0,0x62452d,x+.58,1.98,z,.28,.83,.32);
 }
 if(!g){
  for(let i=0;i<280;i++){
   const z=rand()*14;
   patch(12+Math.sin(z)*.24,z,1.14,.37,'#2b727c');
   patch(11.25+rand()*1.5,z,.12,.023,'#b6e1d2');
  }
  for(const x of [4,15,20])road(x,4,x,10,1.52,'#aa996e');
  for(const z of [4,10]){
   road(0,z,24,z,2.85,'#8a7859');road(0,z,24,z,2.55,'#cfbc8b');
   for(let i=0;i<11;i++)part(0,i%2?0xa16a3a:0xc68c4d,10.5+i*.3,.018,z,.287,.04,2.84);
   for(const t of [-1,1])for(const k of [-1,1])part(3,0x6d472d,12+k*1.58,.31,z+t*1.4,.12,.64,.12);
  }
  for(const x of [1.35,22.65]){
   road(x,4,x,10,1.82,'#cfbc8b');keep(x,7,x<10?0x147e84:0xbe382e);
   part(1,x<10?0x6fe4db:0xfb775d,x,2.63,7,.66,1,.66);
  }
 }else if(g===1){
  for(const p of B.cells){
   const [x,z]=B.xy(p);
   c.beginPath();for(let j=0;j<6;j++)c.lineTo(x+1.55*Math.sin(j*Math.PI/3),z+1.55*Math.cos(j*Math.PI/3));c.closePath();
   c.fillStyle=s.cover.includes(p)?'#4a784a':s.rocks.includes(p)?'#685b48':'#ffe6ab45';c.fill();
   c.strokeStyle='#f7e1a28c';c.lineWidth=.05;c.stroke();
   if(s.rocks.includes(p))for(let j=0;j<5;j++)part(1,j%2?0x6c675c:stone,x+rand()-.5,.46,z+rand()-.5,.68,.65+rand(),.71,j);
   if(s.cover.includes(p)){pine(x-.82,z-.56,1.52);pine(x+.83,z-.39,1.17)}
  }
 }else{
  road(0,7,24,7,3.52,'#aa774d');road(0,7,24,7,3.14,'#d2a66b');
  for(let i=0;i<12;i++)road(1,9.57+i*.21,8,9.57+i*.21,.19,i%2?'#ab762f':'#efc556');
  for(let i=0;i<7;i++)house(1.45+(i%4)*2.64,i<4?2.72:13.25);
  for(const z of [4.86,9.14])keep(4.35,z,0x407486);
  for(let i=0;i<7;i++)part(0,0x744124,4.36,.69,5.48+i*.5,.24,1.38,.46);
  for(const y of [.27,1.1])part(0,0xb98343,4.21,y,7,.47,.16,3.57);
 }
 for(let i=0;i<510;i++){
  const x=rand()*24,z=rand()*14;
  if(g===0&&((z>1.4&&z<12.6)||Math.abs(x-7)<1.4||Math.abs(x-17)<1.4)||g===1&&x>1.38&&x<23||g===2&&(x<10||z>4.5&&z<10.5))continue;
  if(g===2&&z<5&&x<15.7)continue;
  const h=z<3?1.6+rand()*1.5:.65+rand()*.84;
  if(i%5)pine(x,z,h);else part(1,stone,x,.18,z,.42,.38,.37,i);
 }
 for(let i=0;i<67000;i++)patch(rand()*24,rand()*14,rand()*.057,.027,i%3?'#513b2825':'#fff5c535');
 flush(scene);
 const tex=new T.CanvasTexture(map);tex.colorSpace=T.SRGBColorSpace;
 const ground=new T.Mesh(new T.PlaneGeometry(24,14),new T.MeshBasicMaterial({map:tex}));
 ground.rotation.x=-Math.PI/2;ground.position.set(12,0,7);scene.add(ground);
 const shadowPlane=new T.Mesh(ground.geometry,new T.ShadowMaterial({opacity:.31,color:0x0e1924}));
 shadowPlane.rotation.copy(ground.rotation);shadowPlane.position.copy(ground.position);shadowPlane.position.y=.012;
 shadowPlane.receiveShadow=true;scene.add(shadowPlane);
 const pool=[],shots=[];
 const bowMaterial=new T.MeshStandardMaterial({color:0xbb793b});
 function sprite(role,team){
  const tower=role==='tower';
  const rig=tower?{root:new T.Group()}:PlayerRig.create(scene,x=>x,role==='worker'?'runner':team?'guardian':role==='archer'?'runner':'hero',null);
  if(tower){keep(0,0,team?0xb13225:0x126e83);flush(rig.root);scene.add(rig.root)}
  const disk=new T.Mesh(new T.CircleGeometry(.58,24),new T.MeshBasicMaterial({color:0x241910,transparent:true,opacity:.38}));
  disk.rotation.x=-Math.PI/2;disk.position.y=.061;rig.root.add(disk);
  const ring=new T.Mesh(new T.RingGeometry(.51,.63,32),new T.MeshBasicMaterial({color:team?0xff7651:0x61eadb}));
  ring.rotation.x=-Math.PI/2;ring.position.y=.073;rig.root.add(ring);
  const bar=new T.Mesh(geo[0],new T.MeshBasicMaterial({color:team?0xe64b33:0x37e1d5}));scene.add(bar);
  const shade=new T.Mesh(geo[0],new T.MeshBasicMaterial({color:0x192932}));scene.add(shade);
  if(role==='archer'){
   const arc=new T.CatmullRomCurve3([-.78,-.4,0,.4,.78].map(y=>new T.Vector3(0,y,.65*y*y)));
   rig.arms[1].palm.add(new T.Mesh(new T.TubeGeometry(arc,18,.04,6),bowMaterial));
  }
  if(role==='hero'){
   const plume=new T.Mesh(geo[1],new T.MeshLambertMaterial({color:0xffc755}));
   plume.scale.set(.056,.17,.24);plume.position.set(0,.27,.08);rig.head.add(plume);
  }
  return {...rig,role,team,ring,bar,shade};
 }
 const aim=new T.Mesh(new T.RingGeometry(.78,.87,48),new T.MeshBasicMaterial({color:0xffe69b}));
 aim.rotation.x=-Math.PI/2;scene.add(aim);
 function draw(state,dt){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  if(canvas.width!==Math.floor(w*r.getPixelRatio())||canvas.height!==Math.floor(h*r.getPixelRatio()))r.setSize(w,h,false);
  for(const item of pool)item.used=false;
  const actors=state.units.slice();
  if(g===2)for(let j=0;j<state.workers;j++){
   const farm=j<state.farm,phase=state.time*1.45+j;
   actors.push({id:-1-j,team:0,role:'worker',x:(farm?6.65:12.7)+Math.sin(phase)*2.26,z:farm?10+j*.3:2+j*.33,hp:1,max:1,dir:Math.sign(Math.cos(phase)),speed:3.2,swing:0});
  }
  for(const u of actors){
   if(!u.hp)continue;
   let item=pool.find(a=>a.actor===u);
   if(!item)item=pool.find(a=>!a.used&&a.team===u.team&&a.role===u.role&&!actors.includes(a.actor));
   if(!item){item=sprite(u.role,u.team);pool.push(item)}
   const {root,bar,shade,ring}=item;
   if(item.actor!==u)root.position.set(u.x,0,u.z);
   item.used=true;item.actor=u;
   const scale=!g&&u.role==='tower'?.74:u.role==='worker'?.72:u.role==='hero'?1.43:g===1?1.18:u.role==='tower'?1:.94;
   root.scale.setScalar(scale);
   let speed=u.speed||0;
   if(g===1&&u.route?.length){
    const [x,z]=u.route[0],d=Math.hypot(x-root.position.x,z-root.position.z);
    root.position.lerp(new T.Vector3(x,0,z),Math.min(1,dt*10/(d||1)));speed=6;
    root.rotation.y=Math.atan2(root.position.x-x,root.position.z-z);
    if(d<.04)u.route.shift();
   }else{
    root.position.set(u.x,0,!g&&u.role==="tower"?(u.z===4?2.13:11.87):u.z);
    root.rotation.y=u.role==='tower'?0:-u.dir*Math.PI/2;
   }
   ring.visible=u.role!=='worker';ring.material.color.set(state.active===u||u.role==='hero'&&!u.team?0xffdc72:u.team?0xff7451:u.acted?0x647375:0x51e6e3);
   item.animate?.(dt,state.time,speed,Math.sin(Math.PI*u.swing/.34)**2);
   shade.position.copy(root.position);shade.position.y=u.role==='tower'?(!g&&u.z===4?1.98:3.4):2.18*scale;
   bar.position.copy(shade.position);bar.position.z+=.09;
   shade.scale.set(1.22,.15,.12);bar.scale.set(1.18*u.hp/u.max,.13,.11);
  }
  for(const a of pool){a.root.visible=a.used;a.shade.visible=a.bar.visible=a.used&&a.role!=='worker'}
  aim.visible=g!==1;
  if(g!==1)aim.position.set(...(g===0?[state.hero.goal[0],.08,state.hero.goal[1]]:[state.order,.08,7]));
  while(shots.length<state.fx.length){
   const bolt=new T.Mesh(geo[1],new T.MeshBasicMaterial());shots.push(bolt);scene.add(bolt);
  }
  shots.forEach((bolt,i)=>{
   const f=state.fx[i];bolt.visible=!!f;if(!f)return;
   const t=f.age/.34;bolt.scale.setScalar(.15+.22*t);bolt.material.color.set(f.team?0xff6030:0xffe89e);
   bolt.position.set(f.x+(f.u-f.x)*t,1+1.1*Math.sin(t*Math.PI),f.z+(f.v-f.z)*t);
  });
  r.render(scene,cam);
 }
 return draw;
}
