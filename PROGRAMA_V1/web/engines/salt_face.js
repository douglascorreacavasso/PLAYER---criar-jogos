function saltFace(rig,id){
 const T=THREE,head=rig.head;
 head.clear();
 const face=new T.Group();head.add(face);face.scale.setScalar(.001);face.rotation.y=Math.PI;
 const material=(color,roughness=.68,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const skin=material(id?0x985f50:0xd48a63),lip=material(id?0x653834:0xa74640),hair=material(id?0x271b23:0x291924),bronze=material(0xe5aa51,.34,.53);
 const white=material(0xffeed8),dark=material(0x1b1018),iris=material(id?0xa65822:0x206e66);
 function mesh(g,m,x,y,z,p=face){
  const o=new T.Mesh(g,m);p.add(o);o.position.set(x,y,z);return o;
 }
 const ball=new T.SphereGeometry(1,24,16);
 function oval(m,x,y,z,a,b,c,p){
  const o=mesh(ball,m,x,y,z,p);o.scale.set(a,b,c);return o;
 }
 const geo=new T.SphereGeometry(1,64,56),v=geo.attributes.position;
 const weights=[];
 for(let i=0;i<v.count;i++){
  const h=v.getY(i),y=122+h*119,x=v.getX(i)*(92+Math.min(0,h+.1)*24);
  const front=Math.max(0,v.getZ(i));
  const bump=(u,w,a,b)=>Math.exp(-(((Math.abs(x)-u)/a)**2+((y-w)/b)**2));
  const cheek=bump(48,91,24,20)*front;
  const z=v.getZ(i)*105+Math.max(0,-h)*31+front*(9*bump(34,130,28,11)-10*bump(33,111,24,13)+6*bump(0,44,42,39))+cheek*11;
  v.setXYZ(i,x,y,z);weights.push([Math.max(0,(61-y)/60),cheek]);
 }
 geo.computeVertexNormals();mesh(geo,skin,0,0,0);
 const base=v.array.slice();
 oval(skin,0,104,105,10,28,12).rotation.x=-.35;
 oval(skin,0,85,116,13,9,10);
 const nostrils=[],eyes=[],brows=[],corners=[];
 const mouth=oval(dark,0,57,113,24,2,4);
 const lower=oval(lip,0,53,111,19,4,5);
 for(const s of [-1,1]){
  oval(skin,s*88,100,-2,13,25,12);
  oval(lip,s*8,60,112,14,3.8,5).rotation.z=-s*.14;
  corners.push(oval(lip,s*20,57,108,7,2.6,4));
  nostrils.push(oval(skin,s*10,83,115,7,6,8));
  const socket=new T.Group();face.add(socket);socket.position.set(s*33,111,95);socket.rotation.y=s*.27;
  oval(dark,0,1,0,22,10,8,socket);
  oval(white,0,0,1,20,8,8,socket);
  const pupil=new T.Group();socket.add(pupil);
  oval(iris,0,0,8,8,8,2,pupil);oval(dark,0,0,10,4,5,1,pupil);oval(white,2,3,11,1.6,1.6,1,pupil);
  eyes.push({socket,pupil});
  const brow=oval(hair,s*35,133,107,25,id?6:4,4);
  brow.rotation.y=s*.4;brows.push(brow);
  mesh(new T.TorusGeometry(15,2.7,8,28),bronze,s*92,72,4).rotation.y=.65*s;
  for(let j=0;j<6;j++)oval(hair,s*(83+j),148-j*6,33-j*5,11,47-j*3,14).rotation.x=.35;
  for(let j=0;j<12;j++)oval(hair,s*(16+6*j),201-j*2,65-j*2,21,34,26).rotation.z=s*.62;
  if(id)for(let j=0;j<10;j++)oval(hair,s*(6+j*7),23+j*5,88-j*4,12,21,13).rotation.x=-.3;
 }
 if(id){
  oval(hair,0,13,69,44,24,24);
  for(const s of [-1,1])oval(hair,s*15,69,110,17,4,4).rotation.z=-s*.21;
 }
 oval(hair,0,173,-30,104,95,99);
 if(!id)oval(hair,0,230,-95,74,65,67);
 for(let j=0;j<31;j++){
  const a=j*.2;
  oval(hair,96*Math.sin(a),183+10*Math.sin(3*a),85*Math.cos(a)-6,13,28,17);
 }
 mesh(new T.TorusGeometry(100,5,10,64),bronze,0,160,0).rotation.x=Math.PI/2;
 oval(bronze,0,155,102,9,15,5);
 oval(iris,0,155,107,5,10,4);
 let old={};
 return (time,pain,focus,joy,dt,still)=>{
  const eye=blinkCycle({time,actor:id}),emotion=acting({mood:joy-pain,stress:focus,phase:0,sound:0});
  const target=mask3d({pain,focus,joy,blink:still?0:eye.lid});
  for(const k in target)old[k]=still?target[k]:guardBlend({prev:old[k]??target[k],target:target[k],seconds:dt,rate:k==='open'?42:MemoriaSal.aplicacao.resposta}).guard;
  const f=old;
  for(let i=0;i<v.count;i++){
   const [jaw,ch]=weights[i];
   v.setY(i,base[i*3+1]-jaw*f.chin*1000+ch*f.cheek*1000);
   v.setZ(i,base[i*3+2]+ch*f.cheek*700);
  }
  v.needsUpdate=true;geo.computeVertexNormals();
  eyes.forEach(({socket,pupil},i)=>{
   const s=i*2-1;
   socket.scale.y=Math.max(.045,f.open);
   pupil.position.x=eye.look+2*focus;
   brows[i].rotation.z=s*(.08+f.slant);
   brows[i].position.y=134+emotion.brow-3*focus+i*joy*3;
   corners[i].position.y=57+6*f.corner;
   corners[i].rotation.z=s*f.corner*.42;
   nostrils[i].scale.x=7+f.flare*4;
  });
  mouth.scale.y=1+7*f.gap;mouth.position.y=57-4*f.gap;
  lower.position.y=53-10*f.gap;
  head.rotation.set(.06*Math.sin(time*2)+pain*.21,-.12*focus+.08*Math.sin(time),.1*pain-.055*joy);
 };
}
