function amberFace(rig,id,maps){
 const T=THREE,head=rig.head;
 head.clear();
 const face=new T.Group();head.add(face);face.scale.setScalar(.001);face.rotation.y=Math.PI;
 const material=(color,roughness=.68,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const skin=material(id?0x9d5641:0xe69875),lip=material(id?0x653834:0xa74640),hair=material(id?0x241821:0x542122),bronze=material(0xe5aa51,.34,.53);
 Object.assign(skin,{map:maps.color,bumpMap:maps.height,bumpScale:.065,roughnessMap:maps.rough,roughness:1});
 const accent=material(id?0x493132:0x9f4527);
 const white=material(0xffeed8),dark=material(0x1b1018),iris=material(id?0xa65822:0x206e66);
 function mesh(g,m,x,y,z,p=face){
  const o=new T.Mesh(g,m);p.add(o);o.position.set(x,y,z);return o;
 }
 const ball=new T.SphereGeometry(1,24,16);
 function oval(m,x,y,z,a,b,c,p){
  const o=mesh(ball,m,x,y,z,p);o.scale.set(a,b,c);return o;
 }
 const geo=new T.SphereGeometry(1,112,96),v=geo.attributes.position;
 const weights=[];
 for(let i=0;i<v.count;i++){
  const h=v.getY(i),y=122+h*119,x=v.getX(i)*(id?94+Math.min(0,h)*13:90+Math.min(0,h+.1)*23);
  const front=Math.max(0,v.getZ(i));
  const bump=(u,w,a,b)=>Math.exp(-(((Math.abs(x)-u)/a)**2+((y-w)/b)**2));
  const cheek=bump(48,91,24,20)*front;
  const z=v.getZ(i)*105+Math.max(0,-h)*31+front*(9*bump(34,130,28,11)-10*bump(33,111,24,13)+6*bump(0,44,42,39))+cheek*11
   +front*(16*bump(0,105,11,31)+25*bump(0,86,13,12)+10*bump(11,83,8,7)-4*bump(0,73,7,6)+5*bump(0,33,22,14));
  v.setXYZ(i,x,y,z);weights.push([Math.max(0,(61-y)/60),cheek]);
 }
 geo.computeVertexNormals();mesh(geo,skin,0,0,0);
 const base=v.array.slice();
 const locks=new T.Group();face.add(locks);
 // A tapered sweep through control points in local millimetres.
 function strand(points,r,m,parent=locks,thin=.62){
  const curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)));
  const g=new T.TubeGeometry(curve,15,1,6,false),pos=g.attributes.position;
  for(let i=0;i<pos.count;i++){
   const t=Math.floor(i/7)/15,q=curve.getPointAt(t),w=r*(.13+Math.sin((t+.29)*2.43)**.64)*(1-t*.75);
   pos.setXYZ(i,q.x+(pos.getX(i)-q.x)*w,q.y+(pos.getY(i)-q.y)*w,q.z+(pos.getZ(i)-q.z)*w*thin);
  }
  pos.needsUpdate=true;g.computeVertexNormals();return mesh(g,m,0,0,0,parent);
 }
 const nostrils=[],eyes=[],brows=[],corners=[];
 const mouth=oval(dark,0,57,113,24,2,4);
 const lower=oval(lip,0,53,111,19,4,5);
 for(const s of [-1,1]){
  oval(skin,s*88,100,-2,13,25,12);
  oval(lip,s*8,60,112,14,3.8,5).rotation.z=-s*.14;
  corners.push(oval(lip,s*20,57,108,7,2.6,4));
  nostrils.push(oval(dark,s*9,82,124,3.8,1.7,3));
  const socket=new T.Group();face.add(socket);socket.position.set(s*33,111,95);socket.rotation.y=s*.27;
  oval(dark,0,1,0,21,8.6,8,socket);
  oval(white,0,0,1,19,7,8,socket);
  const pupil=new T.Group();socket.add(pupil);
  oval(iris,0,0,8,7,7,2,pupil);oval(dark,0,0,10,4,5,1,pupil);oval(white,2,3,11,1.6,1.6,1,pupil);
  eyes.push({socket,pupil});
  strand([[-21,0,3],[-10,7,6],[4,8,6],[20,0,4]],1.55,dark,socket);
  const brow=new T.Group();face.add(brow);brow.position.set(s*35,133,107);
  strand([[-20*s,0,0],[-9*s,2,2],[8*s,5,0],[25*s,0,-6]],id?5.5:4.2,hair,brow);
  brow.rotation.y=s*.4;brows.push(brow);
  mesh(new T.TorusGeometry(15,2.7,8,28),bronze,s*92,72,4).rotation.y=.65*s;
  for(let j=0;j<14;j++){
   const x=74+j*1.6;
   strand([[s*49,216,44-j*3],[s*x,169,62-j*6],[s*(x+5),112,56-j*6],[s*(x+10),id?88+j*2:22+j*4,48-j*6]],9,j%5?hair:accent);
  }
  if(id)for(let j=0;j<14;j++){
   const x=5+j*5;
   strand([[s*x,32+j*2,99-j*2],[s*x,13+j*3,82-j*2],[s*x*.94,4+j*3,69-j*2]],6,j%4?hair:accent,face);
  }
 }
 oval(hair,0,172,-36,101,94,99);
 if(!id)oval(hair,-12,217,-101,73,71,68);
 for(let j=0;j<40;j++){
  const u=j/39,s=j<17?-1:1,k=s<0?1-j/17:(j-17)/22;
  const y=(id?173:149)+k*39;
  strand([[-20+u*37,242,12-j%4*4],[-18+s*k*43,237-k*27,71],[-15+s*(32+37*k),y+33,102-k*26],[s*(64+k*29),y-9,92-k*42],[s*(80+k*20),y-32,48-k*21]],j%3?10:6,j%4?hair:accent);
 }
 for(let j=0;j<28;j++){
  const s=j%2?1:-1,k=j/28;
  strand([[s*6,228,45],[s*(22+33*k),208,106-k*26],[s*(67+k*15),186-k*18,89-k*18],[s*90,130+k*27,57-k*18]],1.35,j%3?accent:bronze);
 }
 if(!id)for(let j=0;j<5;j++)oval(bronze,-66+j*6,156+j*3,80+j*4,2.5,3,2);
 let old={};
 return (time,pain,focus,joy,dt,still,phase,worry)=>{
  const eye=blinkCycle({time,actor:id}),emotion=acting({mood:joy-pain,stress:focus,phase:0,sound:0});
  const target=mask3d({pain,focus,joy,blink:still?0:eye.lid});
  const second=acting9({blink:still?0:eye.lid,worry,effort:focus,phase});
  target.open=(target.open+second.upper)*.5;
  target.arch=second.brow;
  locks.rotation.z=still?0:second.sway*.41+.008*Math.sin(time*2.6);
  for(const k in target)old[k]=still?target[k]:guardBlend({prev:old[k]??target[k],target:target[k],seconds:dt,rate:k==='open'?42:MemoriaOrla.aplicacao.resposta}).guard;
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
   pupil.position.x=eye.look+3*focus-2*worry;
   brows[i].rotation.z=s*(.03+f.slant-f.arch*.58);
   brows[i].position.y=134+emotion.brow-3*focus+i*joy*3;
   corners[i].position.y=57+6*f.corner;
   corners[i].rotation.z=s*f.corner*.42;
   nostrils[i].scale.x=3.6+f.flare*1.5;
  });
  mouth.scale.y=1+7*f.gap;mouth.position.y=57-4*f.gap;
  lower.position.y=53-10*f.gap;
  head.rotation.set(.06*Math.sin(time*2)+pain*.21,-.12*focus+.2*worry+.08*Math.sin(time),.1*pain-.055*joy);
 };
}
