function coast(canvas,s){
 const T=THREE,scene=new T.Scene(),cam=new T.OrthographicCamera(-12,12,6.5,-6.5,.1,90);
 const r=new T.WebGLRenderer({canvas,antialias:true});
 r.setPixelRatio(Math.min(1.6,devicePixelRatio));
 cam.position.set(12,24,26);cam.lookAt(12,0,8);cam.updateMatrixWorld();
 scene.add(new T.HemisphereLight(0xfff6dd,0x8195a7,1.84));
 const sun=new T.DirectionalLight(0xffde9f,2.15);sun.position.set(-6,9,3);scene.add(sun);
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
   parent.add(batch);list.length=0;
  });
 }
 const map=document.createElement('canvas');map.width=1728;map.height=1152;
 const c=map.getContext('2d');c.scale(72,72);
 function patch(x,z,w,h,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,z,w,h,0,0,Math.PI*2);c.fill();
 }
 const tide=x=>13.88+Math.sin(x*1.55)*.24+Math.sin(x*.57)*.36;
 const sea=c.createLinearGradient(0,13,0,16);
 sea.addColorStop(0,'#83c3b7');sea.addColorStop(1,'#1b6176');
 c.fillStyle=sea;c.fillRect(0,0,24,16);
 for(const [dy,color] of [[.42,'#dce9c5'],[.33,'#e7c990'],[0,['#829156','#7b927b','#a38759'][s.m]]]){
  c.beginPath();c.moveTo(0,0);for(let x=0;x<=24.1;x+=.05)c.lineTo(x,tide(x)+dy+rand()*.13);
  c.lineTo(24,0);c.fillStyle=color;c.fill();
 }
 for(let i=0;i<1500;i++)patch(rand()*24,rand()*13,.18+rand()*.44,.18+rand()*.37,i%2?'#43532e18':'#f9d17717');
 for(const [w,color] of [[1.92,'#605f3955'],[1.68,'#a07d50'],[1.53,'#d6ad73'],[1.18,'#edc98a']]){
  c.beginPath();c.lineWidth=w;c.lineJoin='round';c.strokeStyle=color;
  s.path.forEach(([x,z])=>c.lineTo(x,z));c.stroke();
 }
 for(let i=0;i<64000;i++){
  const x=rand()*24,z=rand()*16;
  if(z>14.4)patch(x,z,rand()*.19,.013,'#edfff52a');
  else patch(x,z,.055*rand(),.027,i%3?'#3c372622':'#fff2ce40');
 }
 for(let i=1;i<s.length-1;i+=3){
  const [x,z]=Beacon.point(s,i),[a,b]=Beacon.point(s,i+.2);
  c.save();c.translate(x,z);c.rotate(Math.atan2(b-z,a-x));c.strokeStyle='#96643b';c.lineWidth=.095;
  c.beginPath();c.moveTo(-.14,-.28);c.lineTo(.13,0);c.lineTo(-.14,.28);c.stroke();c.restore();
 }
 const safe=(x,z)=>s.sites.every(p=>Beacon.dist([x,z],p)>1.52)&&s.path.slice(1).every(([a,b],j)=>{
  const [u,v]=s.path[j];
  return Math.hypot(Math.max(0,Math.min(a,u)-x,x-Math.max(a,u)),Math.max(0,Math.min(b,v)-z,z-Math.max(b,v)))>1.47;
 });
 for(let i=0;i<490;i++){
  const x=rand()*24,z=rand()*13.6;
  if(!safe(x,z))continue;
  const h=(.75+rand()*1.04)*(z<3?1.7:1);
  patch(x+.22,z,.57,.35,'#28352259');
  if(i%4===0){part(1,0x878478,x,.16,z,.52,.34,.41,i);continue}
  part(3,0x64472e,x,h*.28,z,.084,.6*h,.084);
  for(let j=0;j<4;j++){
   const w=h*(.33-j*.061);
   part(2,(s.m===2?[0x63382b,0xa44b24,0xcd7629,0xe4b347]:[0x173f37,0x255642,0x3c7450,0x80a461])[j],x,h*(.36+j*.17),z,w,h*.54,w,i+j);
  }
 }
 const [x,z]=s.path.at(-1);
 patch(x+.45,z,1.4,.94,'#59433277');
 for(let i=0;i<8;i++){
  const w=1.09-i*.069;
  part(3,i%4<2?0xf6dab2:0xaf4931,x,.27+i*.54,z,w,.55,w);
 }
 for(const [y,w,h,col] of [[.22,1.26,.42,0x514c43],[4.36,1,.26,0x343839],[5,.56,1.1,0xffc456],[5.55,.95,.19,0x263940]])part(3,col,x,y,z,w,h,w);
 part(2,0x843b33,x,6,z,1,.94,1);
 for(let i=0;i<6;i++)part(3,0x62422a,x+.58*Math.sin(i*1.047),5,z+.58*Math.cos(i*1.047),.042,1.12,.042);
 part(0,0x412d26,x,.72,z+1,.66,1.12,.12);
 for(const [a,b] of s.sites){
  patch(a+.22,b,1.13,.93,'#3139286b');
  part(3,0x65533e,a,.16,b,1,.32,1);
  part(3,0xc9ac78,a,.32,b,.93,.11,.93);
 }
 flush(scene);
 const tex=new T.CanvasTexture(map);tex.colorSpace=T.SRGBColorSpace;
 const ground=new T.Mesh(new T.PlaneGeometry(24,16.5),new T.MeshBasicMaterial({map:tex}));
 ground.rotation.x=-Math.PI/2;ground.position.set(12,0,8);ground.scale.y=16/16.5;scene.add(ground);scene.background=new T.Color(0x225c68);
 const marker=new T.Mesh(new T.RingGeometry(.983,1,100),new T.MeshBasicMaterial({color:0xfff3ab,side:T.DoubleSide}));
 marker.rotation.x=-Math.PI/2;scene.add(marker);
 const towers=s.sites.map(([a,b])=>{
  const group=new T.Group();group.position.set(a,0,b);scene.add(group);return group;
 });
 function refresh(state,index,preview){
  towers.forEach((group,i)=>{
   const t=state.towers[i],key=t?t.k+'-'+t.level:'';
   if(group.name===key)return;
   group.name=key;group.children.forEach(o=>{o.dispose();o.material.dispose()});group.clear();
   if(!t)return;
   const h=1.2+t.level*.26;
   for(let j=0;j<6;j++)part(3,j%2?0x958678:0xbca78e,0,.37+h*j/6,0,.71,h/6+.025,.71,j*.13);
   const col=[0xaa4926,0x2489ac,0x54366d][t.k];
   part(3,col,0,h+.36,0,.91,.39,.91);
   for(let j=0;j<t.level;j++)part(3,0xf7cc71,0,.55+j*.28,0,.74,.095,.74);
   if(!t.k){
    part(0,0x5c351d,0,h+.78,0,1.98,.21,.26);
    part(0,0x463428,0,h+.75,0,.25,.3,1.68);
    part(1,0xf4be4e,0,h+.86,0,.31,.25,.31);
   }else if(t.k===1){
    for(let j=-1;j<=1;j++)part(2,0x9de9ee,j*.41,h+.98,0,.31,j?1:1.74,.32);
   }else{
    part(3,0x393340,0,h+.97,0,.56,.96,.56);
    part(3,0xe0aa5b,0,h+1.38,0,.6,.15,.6);
    part(3,0x211924,0,h+1.47,0,.44,.06,.44);
   }
   flush(group);
  });
  const [a,b]=state.sites[index];marker.position.set(a,.09,b);marker.scale.setScalar(state.towers[index]?Beacon.range(state.towers[index]):preview);
 }
 const pool=[],projectiles=[];
 function unit(){
  const rig=PlayerRig.create(scene,o=>o,'guardian',null);
  const shade=new T.Mesh(new T.CircleGeometry(.48,18),new T.MeshBasicMaterial({color:0x291e16,transparent:true,opacity:.45}));
  shade.rotation.x=-Math.PI/2;shade.position.y=.06;rig.root.add(shade);
  const bar=new T.Mesh(geo[0],new T.MeshBasicMaterial({color:0xffcf76}));scene.add(bar);
  return {...rig,bar};
 }
 function draw(state,dt){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  if(canvas.width!==Math.floor(w*r.getPixelRatio())||canvas.height!==Math.floor(h*r.getPixelRatio()))r.setSize(w,h,false);
  while(pool.length<state.foes.length)pool.push(unit());
  pool.forEach(({root,animate,bar},i)=>{
   const e=state.foes[i];bar.visible=root.visible=!!e;if(!e)return;
   const [a,b]=e.pos,[u,v]=Beacon.point(state,e.d+.08),size=e.boss?1.46:e.heavy?1.13:.88;
   root.scale.setScalar(size);root.position.set(a,0,b);root.rotation.y=Math.atan2(a-u,b-v);
   animate(dt,state.time,e.v);
   bar.position.set(a,size*2.12,b);bar.scale.set(.96*e.hp/e.max,.1,.098);bar.material.color.set(e.slow?0x8ef9ff:0xbd362a);
  });
  while(projectiles.length<state.shots.length){
   const mesh=new T.Mesh(geo[1],new T.MeshBasicMaterial({transparent:true}));scene.add(mesh);projectiles.push(mesh);
  }
  projectiles.forEach((p,i)=>{
   const a=state.shots[i];p.visible=!!a;if(!a)return;
   const f=Math.min(1,a.age/a.span),fade=Math.max(0,(a.age-a.span)/.21);
   p.material.color.set([0xffd34e,0x8deaff,0xff8c35][a.k]);p.material.opacity=1-fade;
   p.position.set(a.origin[0]*(1-f)+a.end[0]*f,2.4-1.5*f+(a.k===2?3:.35)*mortar({phase:f,radius:0}).height,a.origin[1]*(1-f)+a.end[1]*f);
   p.scale.setScalar(.17+fade*[.29,1.38,1.86][a.k]);
  });
  r.render(scene,cam);
 }
 return {draw,refresh,screen:([a,b])=>[a/24,.5+(b-8)*.8/13]};
}
