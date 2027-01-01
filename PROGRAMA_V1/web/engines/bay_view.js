function bayView(canvas,s){
 const T=THREE,scene=new T.Scene(),cam=new T.OrthographicCamera(-15,15,8.8,-8.8,.1,90);
 const r=new T.WebGLRenderer({canvas,antialias:true});
 r.setPixelRatio(Math.min(1.6,devicePixelRatio));
 cam.position.set(13.5,27,27);cam.lookAt(13.5,0,9);cam.updateMatrixWorld();
 scene.add(new T.HemisphereLight(0xfff6dd,0x8195a7,1.84));
 const exposure=1.25+MemoriaAlameda.aplicacao.luz.ratio;
 const sun=new T.DirectionalLight(0xffde9f,exposure);sun.position.set(4,17,14);sun.target.position.set(13.5,0,9);scene.add(sun,sun.target);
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
 const B=Bay14,center=i=>[1.5+B.col(i)*3,1.5+B.row(i)*3];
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
 function roof(x,y,z,w,d,col){
  for(let j=0;j<10;j++){
   const f=1-j*.094;
   box(j%2?col:col===teal?0x205255:0x91402c,x,y+.065*j,z,w*f,.095,d*f);
  }
  box(cream,x+.49,y+.47,z-.26,.2,.73,.24);
  box(ink,x+.49,y+.85,z-.26,.27,.094,.29);
 }
 function windows(x,y,z,w,d){
  for(const sign of [-1,1]){
   for(let j=-1;j<=1;j++){
    box(ink,x+j*.55,y,z+sign*d/2,.3,.43,.049);
    box(0x96c6c1,x+j*.55,y+.025,z+sign*(d/2+.026),.245,.33,.03);
    box(cream,x+j*.55,y-.2,z+sign*(d/2+.04),.39,.06,.11);
   }
   for(const k of [-1,1])box(ink,x+sign*w/2,y,z+.41*k,.06,.42,.37);
  }
 }
 function structure(x,z,k,i){
  cobble(x,z,2.76,2.74);
  if(k===1){
   const floors=i%3===0?2:1,color=[0xf3ce8c,0xe7a087,0xadc9b5,0xffe8c5][i%4];
   box(color,x,.16+.48*floors,z,1.92,.96*floors,1.68);
   for(let j=0;j<floors;j++){
    windows(x,.68+.93*j,z,1.92,1.68);box(cream,x,1.07+j*.93,z,2.04,.12,1.79);
   }
   box(0x63392b,x,.55,z+.9,.4,.84,.12);
   roof(x,.22+.96*floors,z,2.3,2.04,i%3?brick:teal);
   for(const a of [-1,1])box(0x4d8145,x+a*.85,.28,z+1.12,.87,.31,.27);
   tree(x-1.1,z-.81,1.15);
  }else if(k===2){
   box(0xf3c66a,x,1,z-.21,2.22,1.8,1.71);windows(x,1.46,z-.21,2.22,1.71);
   box(teal,x,.59,z+.66,1.92,.8,.09);
   box(cream,x,1.96,z-.21,2.42,.18,1.93);
   box(0x607c78,x,2.08,z-.21,2.19,.12,1.71);
   for(let j=-4;j<=4;j++){
    const q=x+j*.26,col=j%2?0xd74833:cream;
    box(col,q,1.1,z+.87,.26,.11,.75);box(col,q,.97,z+1.22,.26,.23,.07);
   }
   for(let j=0;j<3;j++)box([brass,0xa22c20,0x639e32][j],x-.62+j*.62,.3,z+.99,.52,.27,.32);
  }else if(k===3){
   for(const a of [-1,1])for(const b of [-1,1])box(ink,x+.45*a,1.06,z+.45*b,.15,1.97,.15);
   disk(ink,x,1.74,z,1,.18);disk(0x58a4b5,x,2.21,z,.89,.88);
   for(const h of [1.89,2.52])disk(cream,x,h,z,.93,.105);
   part(2,0x206480,x,2.95,z,1.07,.66,1.07);
   disk(cream,x,3.31,z,.085,.25);lamp(x+1.14,z+1.1);
  }else if(k===4){
   box(0x89ac52,x,.15,z,2.58,.13,2.58);
   disk(cream,x,.23,z,.79,.16);disk(0x4aabba,x,.325,z,.67,.05);disk(cream,x,.55,z,.13,.51);disk(0x9bdce3,x,.85,z,.29,.11);
   for(const a of [-1,1])for(const b of [-1,1])tree(x+.96*a,z+.91*b,1.12+rand()*.58,a===b);
  }else{
   box(0xe1ab65,x,1,z-.18,2.42,1.94,1.79);windows(x,1.41,z-.18,2.42,1.79);
   box(0x345453,x,.74,z+.75,.65,1.25,.14);
   for(let j=-2;j<=2;j++)if(j)disk(cream,x+j*.52,.95,z+.88,.095,1.74);
   box(cream,x,1.89,z+.81,2.52,.21,.67);roof(x,2.06,z,2.72,2.24,teal);
   disk(cream,x,2.74,z,.54,.69);part(2,teal,x,3.43,z,.73,.85,.73);disk(brass,x,3.98,z,.06,.44);
   box(0xe85e3c,x+.26,4.09,z,.5,.26,.04);
  }
 }
 const tex=new T.CanvasTexture(map);tex.colorSpace=T.SRGBColorSpace;
 const ground=new T.Mesh(new T.PlaneGeometry(27,18),new T.MeshBasicMaterial({map:tex}));
 ground.rotation.x=-Math.PI/2;ground.position.set(13.5,0,9);scene.add(ground);
 const shadow=new T.Mesh(ground.geometry,new T.ShadowMaterial({opacity:.29,color:0x182a3a}));
 shadow.rotation.copy(ground.rotation);shadow.position.set(13.5,.016,9);shadow.receiveShadow=true;scene.add(shadow);
 scene.background=new T.Color(0x337d90);
 const waves=[];
 for(let j=0;j<114;j++){
  const ripple=new T.Mesh(geo[0],new T.MeshBasicMaterial({color:j%2?0x6eaeb3:0x86bfbe}));
  ripple.position.set(j%4?15.18+rand()*2.61:rand()*29,.026,j%4?rand()*18:18.18+rand()*1.1);
  ripple.scale.set(.08+rand()*.43,.011,.028);scene.add(ripple);waves.push(ripple);
 }
 const cars=[0xffc452,0xbd3226,0x217997,cream].map(col=>{
  const g=new T.Group();scene.add(g);box(col,0,.16,0,.68,.24,.34);box(0xbad2d4,.02,.32,0,.38,.14,.31);box(col,.02,.4,0,.31,.06,.32);
  for(const a of [-1,1])for(const b of [-1,1])box(0x26303a,a*.21,.1,b*.177,.145,.15,.07);
  flush(g);return g;
 });
 const ferry=new T.Group();scene.add(ferry);
 part(1,0x67392c,0,.11,0,.45,.19,.99);
 box(cream,0,.28,0,.68,.22,1.24);box(teal,0,.44,.14,.53,.24,.6);
 box(cream,0,.61,.14,.62,.1,.72);disk(brass,0,.83,.29,.09,.44);
 flush(ferry);
 const walkers=Array.from({length:6},(_,i)=>{
  const g=new T.Group();scene.add(g);
  disk([brick,teal,brass][i%3],0,.18,0,.069,.18);
  part(1,i%2?0xa26442:0xe8ad74,0,.31,0,.063,.075,.063);
  disk(ink,0,.37,0,.067,.054);
  flush(g);
  const legs=[-1,1].map(sign=>{
   const leg=new T.Mesh(geo[0],new T.MeshLambertMaterial({color:ink}));
   leg.scale.set(.04,.13,.038);leg.position.set(0,.075,.036*sign);g.add(leg);return leg;
  });
  return {g,legs};
 });
 const drops=new Float32Array(6*320);
 const rainGeometry=new T.BufferGeometry();
 const lines=new T.BufferAttribute(drops,3);rainGeometry.setAttribute('position',lines);
 const rain=new T.LineSegments(rainGeometry,new T.LineBasicMaterial({color:0xc8ecf8,transparent:true,opacity:.56}));
 rain.frustumCulled=false;scene.add(rain);
 let paths=[],walkable=false;
 function update(state,info){
  world.children.forEach(o=>{o.dispose();o.material.dispose()});world.clear();
  seed=422+s.m;
  rain.visible=s.m===2&&state.state==='play';
  rainGeometry.setDrawRange(0,Math.min(320,info.rain*22)*2);
  sun.intensity=exposure*(rain.visible?.81:1);
  c.fillStyle=['#9ab868','#b5b467','#82ad78'][s.m];c.fillRect(0,0,27,18);
  c.fillStyle='#d8be88';c.fillRect(14.8,0,3.4,18);
  c.fillStyle='#337d90';c.fillRect(15,0,3,18);
  for(let j=0;j<25000;j++){
   const x=rand()*27,z=rand()*18;
   patch(x,z,.08*rand(),.04,j%2?'#26482820':'#fffaca35');
  }
  for(const i of B.cells){
   seed=2124+17*i+83*s.m;
   const [x,z]=center(i),k=state.map[i];
   if(info.excess&&k===1){
    disk(0x7ab3bb,x,.127,z,1.49,.023);
   }
   if(k===0){
    const bridge=B.river(i);
    const links=B.near[i].filter(j=>state.map[j]===0);
    const road=info.roads[i]?0x565e63:0x845346;
    const strip=(w,h,dx,dz)=>{
     box(bridge?0xb69469:0xccbfaa,x+dx,.049,z+dz,w+.39,.091,h+.39);
     box(road,x+dx,.102,z+dz,w,.034,h);
    };
    strip(1.55,1.55,0,0);
    for(const j of links){
     const dx=B.col(j)-B.col(i),dz=B.row(j)-B.row(i);
     strip(dx?1.49:1.55,dz?1.49:1.55,.755*dx,.755*dz);
     for(const f of [.6,1.23])box(0xffecb1,x+dx*f,.131,z+dz*f,dx?.34:.055,.019,dz?.34:.055);
    }
    if(bridge)for(const a of [-1,1]){
     box(teal,x,.47,z+a*.91,3,.09,.1);
     for(let j=-2;j<=2;j++)box(cream,x+j*.66,.27,z+a*.91,.1,.5,.14);
    }
    else if(i%2)lamp(x-.86,z+.85);
    if(links.length>2)for(const v of [-1,1])for(let a=-3;a<=3;a++)box(cream,x+v*1.21,.13,z+a*.194,.37,.017,.108);
   }else if(k>0)structure(x,z,k,i);
   else if(!B.river(i)){
    c.strokeStyle='rgba(255,250,194,.43)';c.lineWidth=.025;c.strokeRect(x-1.46,z-1.46,2.92,2.92);
    for(let j=0;j<(i%5===0?6:2);j++)tree(x+rand()*2.25-1.12,z+rand()*2.1-1.05,.76+rand()*1.35,(i+j)%9===0);
    for(let j=0;j<7;j++)part(1,j%2?0xf8dc84:0x679348,x+rand()*2-1,.1,z+rand()*2-1,.084,.11,.084);
   }
  }
  for(let j=0;j<90;j++){
   const x=rand()*30-1.5;
   if(x>14.55&&x<18.3)continue;
   part(1,j%2?0x4b825c:0x7d986c,x,.03,-.51,.87,.31+rand()*1.12,.62);
  }
  tex.needsUpdate=true;flush(world);
  walkable=[27,28,29,30,31].every(i=>info.roads[i]);
  paths=Object.values(info.roads).filter(p=>p.length>=3).sort((a,b)=>b.length-a.length);
 }
 function draw(t){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  if(canvas.width!==Math.floor(w*r.getPixelRatio())||canvas.height!==Math.floor(h*r.getPixelRatio()))r.setSize(w,h,false);
  if(rain.visible){
   for(let i=0;i<320;i++){
    const x=(i*7.73)%30-1.5,h=8-((t*8.4+i*3.73)%8),z=i*5.37%21;
    lines.setXYZ(i*2,x,h,z);lines.setXYZ(i*2+1,x-.07,h-.32,z);
   }
   lines.needsUpdate=true;
  }
  ferry.position.set(16.43,.04,2.95+1.88*Math.sin(t*.45));
  ferry.rotation.y=Math.PI*(.5+.5*Math.tanh(7*Math.cos(t*.45)));
  walkers.forEach(({g,legs},j)=>{
   g.visible=walkable;
   const u=t*.43+j*2.9;
   g.position.set(7+4.76*Math.sin(u),.1,j%2?11.38:9.62);
   legs.forEach((l,i)=>l.rotation.z=(i?1:-1)*.61*Math.sin(u*22));
  });
  waves.forEach((o,j)=>o.scale.x=.24+.17*Math.sin(j+t*1.3));
  cars.forEach((o,i)=>{
   const route=paths[i%paths.length];o.visible=!!route&&i<paths.length;
   if(!o.visible)return;
   const n=route.length-1,f=(t*.72+i*.91)%(n*2),j=Math.floor(f),rev=f>=n;
   const [x,z]=center(route[rev?2*n-j:j]),[a,b]=center(route[rev?2*n-j-1:j+1]);
   o.position.set(x+(a-x)*(f-j)+(b-z)*.107,.13,z+(b-z)*(f-j)-(a-x)*.107);
   o.rotation.y=Math.atan2(z-b,a-x);
  });
  r.render(scene,cam);
 }
 return {draw,update};
}
