function farmView(canvas,s){
 const T=THREE,scene=new T.Scene(),cam=new T.OrthographicCamera(-15,15,8.8,-8.8,.1,90);
 const r=new T.WebGLRenderer({canvas,antialias:true});
 r.setPixelRatio(Math.min(1.6,devicePixelRatio));
 cam.position.set(13.5,27,27);cam.lookAt(13.5,0,9);cam.updateMatrixWorld();
 scene.add(new T.HemisphereLight(0xfff6dd,0x8195a7,1.84));
 const exposure=1.25+MemoriaSafra.aplicacao.luz.ratio;
 const sun=new T.DirectionalLight(0xffe3b7,exposure);sun.position.set(4,17,14);sun.target.position.set(13.5,0,9);scene.add(sun,sun.target);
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
 const map=document.createElement('canvas');map.width=1944;map.height=1296;
 const c=map.getContext('2d');c.scale(72,72);
 function patch(x,z,w,h,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,z,w,h,0,0,Math.PI*2);c.fill();
 }
 const world=new T.Group();scene.add(world);
 const teal=0x237071,cream=0xffedce,brick=0xbe5935,ink=0x34424b,brass=0xe5a442;
 const box=(col,x,y,z,w,h,d)=>part(0,col,x,y,z,w,h,d);
 const disk=(col,x,y,z,r,h)=>part(3,col,x,y,z,r,h,r);
 const cobble=(x,z,w,d)=>box(0xd9cdaf,x,.055,z,w,.11,d);
 function tree(x,z,h,pink=false){
  disk(0x66412d,x,.32*h,z,.068,h*.64);
  const tone=pink?[0xaa5348,0xe88461,0xf7b378]:s.m===2?[0x255d50,0x447953,0x94ac56]:[0x326544,0x66a24c,0xb5c851];
  for(let j=0;j<5;j++){
   const a=j*2.4,r=h*(j===4?.31:.27);
   part(1,tone[j===4?2:j%2],x+.21*Math.cos(a),h*(.58+j*.076),z+.23*Math.sin(a),r,r*1.04,r,a);
  }
 }
 function lamp(x,z){
  disk(ink,x,.49,z,.032,.94);disk(brass,x,.98,z,.105,.2);disk(ink,x,1.1,z,.14,.06);
 }
 const B=Garden15,bed=i=>[6+5*(i%4),7+4*Math.floor(i/4)],wood=0x925635,dark=0x503229;
 const group=()=>{const h=new T.Group();scene.add(h);return h};
 const oval=(col,x,y,z,a,b,d)=>part(1,col,x,y,z,a,b,d);
 function tilt(color,x,y,z,w,h,d,angle){
  box(color,x,y,z,w,h,d);
  const a=batches[0].at(-1)[0];obj.rotation.z=angle;obj.updateMatrix();a.copy(obj.matrix);
 }
 c.fillStyle=['#91ae54','#b6ad55','#849e43'][s.m];c.fillRect(0,0,27,18);
 for(let i=0;i<1200;i++)patch(rand()*27,rand()*18,.55,.28,i%2?'#e1c96928':'#465c2225');
 for(let i=0;i<4;i++)for(let j=0;j<330;j++)patch(3+rand()*21,5+i*4+rand()*.42-.21,.44,.39,'#ddb47766');
 for(let i=0;i<5;i++)for(let j=0;j<180;j++)patch(3.5+i*5+rand()*.4-.2,5+rand()*12,.41,.38,'#cba16b66');
 for(let i=0;i<53000;i++)patch(rand()*27,rand()*18,.06*rand(),.025,i%2?'#422a182e':'#ffecb63a');
 const texture=new T.CanvasTexture(map);texture.colorSpace=T.SRGBColorSpace;
 const ground=new T.Mesh(new T.PlaneGeometry(27,18),new T.MeshBasicMaterial({map:texture}));
 ground.rotation.x=-Math.PI/2;ground.position.set(13.5,0,9);scene.add(ground);
 const shade=new T.Mesh(ground.geometry,new T.ShadowMaterial({opacity:.32,color:0x273321}));
 shade.rotation.copy(ground.rotation);shade.position.set(13.5,.008,9);shade.receiveShadow=true;scene.add(shade);
 scene.background=new T.Color(0x647e43);
 box(0x76502f,13.5,-.46,9,27,.88,18);
 for(let i=0;i<89;i++){
  const a=rand()*30-1.5,z=rand()*1.5-1.4;
  tree(a,z,1.6+rand()*2.6,i%8===0);
 }
 for(const x of [1.25,25.8]){
  for(let j=0;j<6;j++)tree(x+rand()-.5,2+j*2.78,2.1+rand()*1.7,j%3===1);
  for(let j=0;j<17;j++)box(wood,x<10?2.55:24.45,.45,j+.5,.14,.94,.14);
  for(const y of [.31,.69])box(0xc2905b,x<10?2.55:24.45,y,8.5,.11,.15,16.3);
 }
 for(let i=0;i<170;i++){
  const x=rand()<.5?rand()*2.7:24.3+rand()*2.7,z=rand()*18;
  disk(0x537130,x,.15,z,.025,.35);oval([0xffce53,0xfff4c4,0xe67b4b][i%3],x,.34,z,.092,.096,.092);
 }
 // Plank barn and tiled gable.
 box(0x9d382a,7.5,1.42,2.25,5.8,2.84,3.08);
 for(let j=0;j<27;j++)box(j%2?0xbb4d31:0xad452a,4.68+j*.216,1.41,3.81,.201,2.8,.08);
 for(let i=0;i<12;i++)box(0xb4462b,7.5,2.86+i*.12,2.25,5.8-i*.47,.135,3.1);
 for(const sign of [-1,1]){
  for(let j=0;j<16;j++)tilt(j%2?0x364d50:0x425859,7.5+sign*(.08+j*.211),4.48-j*.107,2.25,.28,.17,3.88,-sign*.47);
  tilt(cream,7.5+sign*1.64,3.65,4.23,3.75,.15,.11,-sign*.47);
  box(cream,7.5+sign*2.83,1.47,3.91,.15,2.88,.17);
  box(dark,7.5+sign*.55,1.13,3.91,1.08,2.23,.13);
  tilt(cream,7.5,1.17,4.02,2.98,.115,.12,sign*.77);
  box(cream,7.5+sign*1.16,1.16,4.01,.13,2.33,.12);
  box(cream,7.5+sign*1.96,1.56,3.89,.88,.96,.09);
  box(0x294750,7.5+sign*1.96,1.56,3.96,.71,.78,.07);
  box(cream,7.5+sign*1.96,1.56,4.02,.065,.8,.04);
 }
 box(cream,7.5,2.41,3.96,2.53,.17,.17);box(cream,7.5,2.83,3.92,5.85,.14,.11);
 box(ink,7.5,3.42,3.87,.69,.57,.11);
 for(let i=0;i<5;i++)box(cream,7.5,3.18+i*.12,3.96,.65,.054,.05);
 for(let j=0;j<5;j++){
  const x=10.96+(j%3)*.96,y=.42+Math.floor(j/3)*.85;
  box(0xe4a23f,x,y,3.13,.94,.84,1.22);
  for(const offset of [-.29,.29])box(wood,x+offset,y,3.13,.05,.85,1.23);
 }
 for(let i=0;i<20;i++)box(wood,13.6+i*.39,.37,1.11,.13,.74,.12);
 box(0xc79a69,17.3,.48,1.11,7.92,.16,.11);
 for(let i=0;i<4;i++)tree(14.1+2*i,1.65,1.89+rand()*.74,true);
 // Mill and well.
 disk(cream,21.86,1.8,2.41,1.12,3.6);part(2,brick,21.86,4.15,2.41,1.53,1.78,1.53);
 disk(wood,21.86,3.46,2.41,1.23,.24);box(dark,21.86,.8,3.52,.74,1.6,.14);
 for(let i=0;i<10;i++)disk(i%2?wood:0xc88c52,18.74,.07+i*.099,3.43,.81,.11);
 disk(0x428897,18.74,1.08,3.43,.74,.07);
 for(const y of [.18,.78])disk(ink,18.74,y,3.43,.845,.083);
 flush(scene);
 const mill=group();mill.position.set(21.86,3.45,3.99);
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2;
  tilt(wood,Math.cos(a)*1.23,Math.sin(a)*1.23,0,2.55,.14,.13,a);
  tilt(cream,Math.cos(a)*1.58,Math.sin(a)*1.58,.022,1.66,.48,.09,a);
  for(let k=0;k<5;k++)tilt(0xad7341,Math.cos(a)*(1+k*.33),Math.sin(a)*(1+k*.33),.09,.05,.5,.047,a);
 }
 oval(brass,0,0,.12,.29,.29,.28);flush(mill);
 const hens=Array.from({length:3},(_,j)=>{
  const h=group(),tone=j===0?0xc98036:cream;
  oval(tone,0,.36,0,.32,.26,.23);oval(tone,.23,.57,0,.16,.19,.15);
  oval(0xbd3424,.23,.75,0,.09,.086,.09);oval(brass,.4,.57,0,.1,.06,.068);
  for(const a of [-1,1]){
   disk(brass,0,.13,a*.086,.023,.26);
   oval(ink,.279,.6,a*.134,.022,.022,.022);
   oval(j?0xe9c6a1:wood,-.07,.4,a*.18,.21,.135,.089);
  }
  tilt(dark,-.31,.51,0,.29,.14,.12,-.89);flush(h);return h;
 });
 const farmer=group(),limbs=[];
 disk(0x366784,0,.9,0,.27,.65);oval(0x79432d,0,1.42,0,.23,.269,.23);
 disk(0xeeb654,0,1.58,0,.462,.071);disk(0xde9943,0,1.69,0,.278,.22);disk(0x894431,0,1.63,0,.29,.063);
 for(const a of [-1,1]){
  oval(ink,a*.092,1.44,.209,.02,.03,.025);
  box(0x293d50,a*.122,.91,.209,.075,.55,.09);
 }
 flush(farmer);
 for(let j=0;j<4;j++){
  const limb=new T.Group();farmer.add(limb);limbs.push(limb);
  limb.position.set((j%2?1:-1)*(j>1?.298:.135),j>1?1.13:.65,0);
  disk(j>1?0xd2a45b:ink,0,-.26,0,.094,.53);
  oval(j>1?0x82472c:dark,0,-.54,.052,.107,.107,j>1?.108:.18);flush(limb);
 }
 farmer.position.set(3.5,0,5);
 const beds=Array.from({length:12},(_,i)=>{const g=group(),[x,z]=bed(i);g.position.set(x,0,z);return g});
 function crop(b,i){
  const g=beds[i],key=[b.k,b.age,b.wet].join('/');
  if(g.name===key)return;
  g.name=key;
  g.children.forEach(o=>{o.dispose();o.material.dispose()});g.clear();
  seed=185+i*421;
  const soil=b.wet?0x58352b:0x98613f;
  box(soil,0,.115,0,3.94,.23,2.84);
  for(const a of [-1,1]){
   box(0xb47e4d,0,.18,a*1.46,4.18,.36,.139);
   box(0xa56c41,a*2.02,.18,0,.136,.36,2.88);
   for(const v of [-1,1])box(wood,a*1.96,.24,v*1.43,.22,.48,.22);
  }
  for(let j=0;j<4;j++)box(b.wet?0x704533:0xb97d50,j*.93-1.41,.239,0,.69,.083,2.68);
  for(let j=0;j<125;j++)oval(j%2?soil:0x825134,rand()*3.74-1.87,.277,rand()*2.63-1.31,.064,.033,.051);
  if(b.k>=0)for(let j=0;j<12;j++){
   const x=j%4*.93-1.41,z=Math.floor(j/4)*.88-.87,k=b.k,t=b.age/B.cycles[k],h=.21+t*(k===2?1.18:.55);
   disk(0x44692f,x,.28+h*.5,z,.035,h);
   if(k===2&&t>.2)disk(wood,x-.14,.89,z,.035,1.36);
   for(let l=0;l<(k===2?9:6);l++){
    const a=l*2.4+j,f=.14+t*.13;
    part(1,[0x2b6431,0x559535,0x82b947][l%3],x+f*.61*Math.sin(a),.31+h*(.55+.05*l),z+f*.61*Math.cos(a),f*.51,f*(k===1?1.07:.49),f,a);
   }
   if(B.ready(b)){
    if(k===2)for(let l=0;l<4;l++)oval(l===2?0xff7834:0xd63823,x+.24*Math.cos(l*1.7),.78+.15*l,z+.21*Math.sin(l*1.7),.155,.15,.155);
    else oval(k?0xff8325:0xcc2044,x,.4,z,k?.158:.232,k?.265:.19,k?.158:.232);
   }
  }
  flush(g);
 }
 const drops=new Float32Array(540*3),lines=new T.BufferGeometry();
 const pos=new T.BufferAttribute(drops,3);lines.setAttribute('position',pos);
 const rain=new T.LineSegments(lines,new T.LineBasicMaterial({color:0xcdf2ff,transparent:true,opacity:.58}));
 rain.frustumCulled=false;scene.add(rain);
 let route=[],work=0,previous=0;
 function update(state,target){
  state.beds.forEach(crop);rain.visible=B.today(state)==='R';
  sun.intensity=exposure*(rain.visible?.63:B.today(state)==='H'?1.19:1);
  sun.position.x=4+state.day*.68;
  if(target===undefined){route=[];work=0;farmer.position.set(3.5,0,5);return}
  const [x,z]=bed(target);
  // Leave the current row on the nearest aisle before approaching a new bed.
  const a=farmer.position,aisle=3.5+5*Math.round((a.x-3.5)/5);
  route=Math.abs(z-2-a.z)<.01?[[x,z-2]]:[[aisle,a.z],[aisle,z-2],[x,z-2]];work=0;
 }
 function draw(t,still){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  if(canvas.width!==Math.floor(w*r.getPixelRatio())||canvas.height!==Math.floor(h*r.getPixelRatio()))r.setSize(w,h,false);
  const dt=Math.min(.12,t-previous);previous=t;
  if(still&&route.length){const [x,z]=route.at(-1);farmer.position.set(x,0,z);route=[]}
  if(route.length){
   const [x,z]=route[0],a=farmer.position,d=Math.hypot(x-a.x,z-a.z);
   farmer.rotation.y=Math.atan2(x-a.x,z-a.z);
   a.lerp(new T.Vector3(x,0,z),Math.min(1,dt*10/(d||1)));
   if(d<=dt*10){route.shift();if(!route.length)work=.68}
  }else farmer.rotation.y=0;
  work=Math.max(0,work-dt);
  const bend=Math.sin(work/.68*Math.PI);
  farmer.rotation.x=.58*bend;
  limbs.forEach((l,j)=>l.rotation.x=route.length?.66*Math.sin(t*16+(j===0||j===3?0:Math.PI)):-bend*.59);
  mill.rotation.z=t*.68;
  hens.forEach((o,j)=>{
   const a=t*.8+j*2.06;
   o.position.set(15.82+1.55*Math.sin(a),.026+.04*Math.abs(Math.sin(t*6+j)),3.46+.61*Math.cos(a));
   o.rotation.y=Math.atan2(.61*Math.sin(a),1.55*Math.cos(a));o.rotation.z=-.2*Math.max(0,Math.sin(t*3+j));
  });
  if(rain.visible){
   for(let j=0;j<270;j++){
    const y=7-(t*10+j*.63)%7,x=j*7.37%30-1.5,z=j*4.71%21;
    pos.setXYZ(j*2,x,y,z);pos.setXYZ(j*2+1,x-.1,y-.46,z);
   }
   pos.needsUpdate=true;
  }
  r.render(scene,cam);
 }
 return {draw,update};
}
