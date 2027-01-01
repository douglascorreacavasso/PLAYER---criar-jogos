function valePortrait(canvas){
 const T=THREE,r=new T.WebGLRenderer({canvas,antialias:true,alpha:true}),scene=new T.Scene(),camera=new T.PerspectiveCamera(31,1,1,2000);
 r.setPixelRatio(Math.min(devicePixelRatio,1.7));
 const mat=(color,opt={})=>new T.MeshStandardMaterial({color,...opt});
 const metal=mat(0xf4ba65,{roughness:.34,metalness:.5}),ink=mat(0x261b19);
 function group(parent){const g=new T.Group();parent.add(g);return g}
 function mesh(parent,geo,m,x=0,y=0,z=0){
  const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o;
 }
 const sphere=new T.SphereGeometry(1,36,24);
 function orb(parent,m,x,y,z,a,b,c){
  const o=mesh(parent,sphere,m,x,y,z);o.scale.set(a,b,c);return o;
 }
 function lamp(col,p,x,y,z){const l=new T.DirectionalLight(col,p);l.position.set(x,y,z);scene.add(l)}
 lamp(0xffe2c6,2.13,-4,5,5);lamp(0xc0e4ff,1.22,5,1,3);lamp(0xffb254,3.1,2,4,-4);
 scene.add(new T.HemisphereLight(0xffe8dd,0xc1a1a7,1.02));
 const maps=ValeCloth.map(uri=>{const tex=new T.TextureLoader().load(uri);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(5,2);return tex});
 let seed=1729;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 function tube(p,pts,rad,m){
  const path=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a)));
  return mesh(p,new T.TubeGeometry(path,18,rad,6,false),m);
 }
 function make(id){
  const root=group(scene),head=group(root),eyes=[],brows=[];
  const skin=mat(0xffffff,{vertexColors:true,roughness:.64});
  const hair=mat(id?0x281a13:0x301822),shine=mat(id?0x664833:0x6d372e);
  const weave=mat(id?0x632e35:0x165053,{map:maps[0],roughnessMap:maps[1],bumpMap:maps[2],bumpScale:.9,side:T.DoubleSide});
  const {pos,tri}=ValeMesh[id],g=new T.BufferGeometry(),p=new T.Float32BufferAttribute(pos.map(x=>x/100),3);
  const colors=[],weights=[],tone=new T.Color(id?0xb8724c:0xe8a581);
  g.setIndex(tri);g.setAttribute('position',p);
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=Math.abs(x);
   const gauss=(a,b,w,h)=>Math.exp(-(((u-a)/w)**2+((y-b)/h)**2));
   const front=T.MathUtils.smoothstep(z,-20,6);
   const lid=gauss(32,0,14,6.7)*front,brow=gauss(32,19,24,11)*front;
   const corner=gauss(20,-65,15,9)*front,cheek=gauss(40,-31,22,15)*front;
   const lip=gauss(0,(id?-69:-66)+.007*u*u,21,6.9)*front;
   const shade=1-.33*gauss(32,5,19,10)*front-.34*gauss(7,-40,13,4)*front;
   const grain=.94+.09*rand()-(rand()>.967?.22*cheek:0);
   const beard=id&&z>-8&&y< -55-u*.14&&u<64?.6+.28*rand():1;
   const c=tone.clone().multiplyScalar(grain*shade*beard);
   c.g*=1-.24*cheek;c.b*=1-.15*cheek;
   c.lerp(new T.Color(id?0x713a34:0x9e3841),Math.min(1,lip*1.65));
   colors.push(c.r,c.g,c.b);
   if(lid+brow+corner+cheek>.001)weights.push({i,x,y,z,lid,brow,cheek,corner});
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();mesh(head,g,skin);
  const ivory=mat(0xe8d5c3,{roughness:.38}),iris=mat(id?0x79461a:0x276654),glint=new T.MeshBasicMaterial({color:0xfff7dc});
  for(const sign of [-1,1]){
   const eye=group(head);eye.position.set(32.93*sign,1.25,-.56);eyes.push(eye);
   orb(eye,ivory,0,0,0,12.1,12.1,12.1);
   orb(eye,ink,0,0,10.98,6.1,6.1,1.54);
   orb(eye,iris,0,0,11.38,5.52,5.52,1.3);
   orb(eye,ink,0,0,12.37,3.4,3.4,.66);orb(eye,glint,-1.65,2,12.86,.82,.82,.42);
   const brow=group(head);brows.push(brow);
   for(let j=0;j<12;j++){
    const h=j*.32+rand()*1.3;
    tube(brow,[[sign*(12+rand()*4),14+h,21],[sign*29,18+h,18],[sign*41,20+h,12],[sign*(53+rand()*4),16+h*.28,5]],.36,j%4?hair:shine);
   }
   if(!id){
    mesh(head,new T.TorusGeometry(10,1.35,8,24),metal,77*sign,-42,-46).rotation.y=.57*sign;
    mesh(head,new T.OctahedronGeometry(4),metal,77*sign,-55,-46).scale.y=1.7;
   }
  }
  // Sweep combed locks from the crown around the temples. Merge strands into a single indexed surface.
  const strands=[],indices=[],tints=[];
  function lock(points,width,color){
   const curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)));
   const first=strands.length/3;
   for(let j=0;j<=16;j++){
    const t=j/16,q=curve.getPoint(t),v=curve.getTangent(t),n=q.clone().sub(new T.Vector3(0,13,-68)).normalize();
    const tangent=v.clone().cross(n).normalize(),normal=tangent.clone().cross(v).normalize();
    for(let k=0;k<6;k++){
     const a=k*Math.PI/3,w=width*(1-t**3*.97);
     const b=q.clone().addScaledVector(tangent,w*Math.cos(a)).addScaledVector(normal,w*.47*Math.sin(a));
     strands.push(...b.toArray());tints.push(...color.toArray());
     if(j){const l=first+j*6+k,h=first+j*6+(k+1)%6;indices.push(l-6,h-6,l,h-6,h,l)}
    }
   }
  }
  orb(head,hair,0,35,-84,86,86,93);
  orb(head,hair,0,0,-112,79,90,75);
  if(!id)orb(head,hair,-5,49,-177,60,61,61);
  for(const sign of [-1,1])for(let j=0;j<126;j++){
   const a=j/126,b=a*56,k=rand()*3;
   const shape=[[-16+7*a,72+b*.76,8-b*1.12],[sign*(31+b*.29),86+b*.52,6-b*1.23],[sign*(64+b*.2),64+b*.62,-12-b*1.1],[sign*(76+b*.18),35+b*.3,-29-b*1.37],[sign*(72+b*.12),id?3: -32,-42-b*1.76]];
   for(const pt of shape){pt[0]+=k;pt[2]+=rand()*3}
   lock(shape,1.9+rand()*3,hair.color.clone().lerp(shine.color,rand()**3));
  }
  for(let j=0;j<80;j++){
   const k=j/80,w=rand()*3;
   lock([[-12,101+w,-69],[-14,114+w,-31],[9+k*25,104+w,-5],[42+k*9,85+w,3-k*9],[70,45+w,-21]],2+rand()*3,hair.color.clone().lerp(shine.color,rand()*.6));
  }
  if(!id)for(const sign of [-1,1])for(let j=0;j<22;j++){
   const k=rand()*8;
   lock([[sign*50,72,-5],[sign*(71+k),38,-12],[sign*(65+k),-17,-12],[sign*(70+k),-58,-11],[sign*61,-84,-2]],1+rand()*2,hair.color.clone().lerp(shine.color,rand()*.5));
  }
  for(let j=0;j<92;j++){
   const k=j/92,sgn=j%2?1:-1,offset=rand()*9;
   lock([[-16,78+offset,-5],[-14+k*14,100+offset,-2-46*k],[12+24*k,102+offset,-13-45*k],[47+k*10,85+offset,-15-42*k],[75,37+offset,-38]],1.2+rand()*2,hair.color.clone().lerp(shine.color,rand()*.53));
   lock([[-13,76+offset,9-k*18],[sgn*32,86+offset,6-k*18],[sgn*(61+offset),62,-9-k*14],[sgn*(76+offset),19,-26-k*18],[sgn*76,id?-3:-47,-42-k*18]],.28+rand()*.45,shine.color.clone().multiplyScalar(.42+rand()));
  }
  const hg=new T.BufferGeometry();hg.setIndex(indices);hg.setAttribute('position',new T.Float32BufferAttribute(strands,3));hg.setAttribute('color',new T.Float32BufferAttribute(tints,3));hg.computeVertexNormals();
  const comb=mesh(head,hg,mat(0xffffff,{vertexColors:true,side:T.DoubleSide,roughness:.52}));
  // Pattern-cut tunic with fluted shoulders, raised piping and a standing collar.
  const tailor=group(root);tailor.position.y=-33;
  orb(root,mat(id?0x945e3f:0xd68b65),0,-109,-47,55,54,51);
  const band=mesh(tailor,new T.CylinderGeometry(71,76,17,64,1,true),weave,0,-83,-56);
  band.scale.z=1.06;
  const trim=mesh(tailor,new T.TorusGeometry(71,2.4,8,72),metal,0,-75,-56);
  trim.rotation.x=Math.PI/2;trim.scale.y=1.06;
  const rows=[[-325,228,134],[-208,215,117],[-164,196,102],[-142,171,88],[-134,136,85],[-111,77,78],[-98,72,75],[-79,70,72]];
  const cloth=[],uv=[],idx=[];
  rows.forEach(([y,rx,rz],j)=>{
   for(let k=0;k<=96;k++){
    const a=k*Math.PI/48,f=1+.018*Math.cos(a*22+j*.3)+.008*Math.sin(37*a);
    cloth.push(rx*f*Math.sin(a),y-10*Math.sin(a)**2,rz*f*Math.cos(a)-56);uv.push(k/96,j/7);
    const n=j*97+k;if(j&&k)idx.push(n-98,n-97,n,n-98,n,n-1);
   }
  });
  const coat=new T.BufferGeometry();coat.setIndex(idx);coat.setAttribute('position',new T.Float32BufferAttribute(cloth,3));coat.setAttribute('uv',new T.Float32BufferAttribute(uv,2));coat.computeVertexNormals();mesh(tailor,coat,weave);
  for(const sign of [-1,1]){
   for(let j=0;j<6;j++){
    const x=sign*(24+j*7.2);
    const badge=mesh(tailor,new T.OctahedronGeometry(3.3),metal,x,-84,Math.sqrt(74**2-x*x)*1.06-54);
    badge.scale.y=1.62;
   }
   tube(tailor,[[sign*14,-81,18],[sign*13,-112,23],[sign*32,-142,36],[sign*53,-168,50],[sign*72,-215,62]],2,metal);
   for(let j=0;j<3;j++)tube(tailor,[[sign*76,-126-j*6,2],[sign*115,-144-j*7,9],[sign*151,-157-j*7,6],[sign*188,-178-j*7,-4]],3,metal);
  }
  for(let j=0;j<3;j++)orb(tailor,metal,0,-116-32*j,27+j*16,6,6,4);
  return {root,animate(time,dt,strain,smile,phase,still){
   const blink=still?0:blinkCycle({time,actor:id}).lid;
   const field=faceField({blink,strain,smile});
   const pose=acting9({blink,worry:strain,effort:strain,phase});
   head.rotation.set(.026*Math.sin(time*1.9)+pose.lean*.087,.18+.072*Math.sin(time*1.24)-.28*strain,.034*Math.sin(time*1.7));
   comb.rotation.z=still?0:.008*pose.trail+.003*Math.sin(time*1.65);
   root.position.y=1.55*Math.sin(time*2.43);
   eyes.forEach((o,i)=>{o.rotation.y=-.135+.044*Math.sin(time*1.24);o.rotation.x=.012+strain*.14;brows[i].position.y=field.arch});
   for(const {i,x,y,z,lid,brow,corner,cheek} of weights){
    const closure=field.close*lid;
    p.setXYZ(i,x+Math.sign(x)*corner*smile*2,y+closure*(y>0?-6.8:3.6)+field.arch*brow+corner*field.lift+cheek*field.cheek,z+closure*2.9+cheek*field.cheek*.5);
   }
   p.needsUpdate=true;g.computeVertexNormals();
  }};
 }
 const actors=[make(0),make(1)];
 return (id,t,dt,strain,smile,phase,still)=>{
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  if(canvas.width!==Math.floor(w*r.getPixelRatio())||canvas.height!==Math.floor(h*r.getPixelRatio()))r.setSize(w,h,false);
  camera.aspect=w/h;camera.position.set(0,-13,Math.max(640,415/camera.aspect));camera.lookAt(0,-39,0);camera.updateProjectionMatrix();
  actors.forEach((a,i)=>a.root.visible=i===id);
  actors[id].animate(t,dt,strain,smile,phase,still);r.render(scene,camera);
 };
}
