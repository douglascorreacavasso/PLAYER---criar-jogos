function borealFace(rig,id,maps){
 const T=THREE,head=rig.head;
 head.clear();
 const face=new T.Group();head.add(face);face.scale.setScalar(.001);face.rotation.y=Math.PI;
 const material=(color,roughness=.68,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const skin=material(id?0x9d5840:0xeb9b74),lip=material(id?0x653834:0xa74640),hair=material(id?0x251e25:0x281c26),bronze=material(0xe5aa51,.34,.53);
 Object.assign(skin,{map:maps.color,bumpMap:maps.height,bumpScale:.044,roughnessMap:maps.rough,roughness:1});
 const accent=material(id?0x665354:0x644546);
 const white=material(0xffeed8),dark=material(0x1b1018),iris=material(id?0xa65822:0x206e66);
 function mesh(g,m,x,y,z,p=face){
  const o=new T.Mesh(g,m);p.add(o);o.position.set(x,y,z);return o;
 }
 const ball=new T.SphereGeometry(1,24,16);
 function oval(m,x,y,z,a,b,c,p){
  const o=mesh(ball,m,x,y,z,p);o.scale.set(a,b,c);return o;
 }
 const geo=new T.SphereGeometry(1,112,96),v=geo.attributes.position;
 const weights=[],tones=[];
 for(let i=0;i<v.count;i++){
  const h=v.getY(i),y=122+h*119,x=v.getX(i)*(id?94+Math.min(0,h)*13:90+Math.min(0,h+.1)*23);
  const front=Math.max(0,v.getZ(i));
  const bump=(u,w,a,b)=>Math.exp(-(((Math.abs(x)-u)/a)**2+((y-w)/b)**2));
  const cheek=bump(48,91,24,20)*front;
  const z=v.getZ(i)*105+Math.max(0,-h)*31+front*(9*bump(34,130,28,11)-10*bump(33,111,24,13)+6*bump(0,44,42,39))+cheek*11
   +front*(16*bump(0,105,11,31)+25*bump(0,86,13,12)+10*bump(11,83,8,7)-4*bump(0,73,7,6)+5*bump(0,33,22,14));
  const warmth=cheek*.16+front*bump(0,85,17,12)*.09;
  const shadow=front*(.22*bump(34,119,25,9)+.14*bump(0,72,15,4)+.13*bump(33,100,21,5));
  tones.push(1-shadow*.62,1-shadow-warmth,1-shadow-warmth*.75);
  v.setXYZ(i,x,y,z);weights.push([Math.max(0,(61-y)/60),cheek]);
 }
 skin.vertexColors=true;geo.setAttribute("color",new T.Float32BufferAttribute(tones,3));geo.computeVertexNormals();mesh(geo,skin,0,0,0);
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
 // Two rows of vertices along each contour. UVs remain in eye space during closure.
 function ribbon(parent,mat){
  const g=new T.BufferGeometry(),n=32,idx=[];
  const pos=new T.Float32BufferAttribute(new Float32Array((n+1)*6),3),uv=new T.Float32BufferAttribute(new Float32Array((n+1)*4),2);
  for(let i=0;i<n*2;i+=2)idx.push(i,i+2,i+1,i+1,i+2,i+3);
  g.setAttribute('position',pos);g.setAttribute('uv',uv);g.setIndex(idx);
  mesh(g,mat,0,0,0,parent).frustumCulled=false;
  return fn=>{
   for(let i=0;i<=n;i++)for(let row=0;row<2;row++){
    const u=i*2/n-1,[x,y,z]=fn(u,row);
    pos.setXYZ(i*2+row,x,y,z);uv.setXY(i*2+row,.5+x/44,.5+y/44);
   }
   pos.needsUpdate=uv.needsUpdate=true;g.computeVertexNormals();
  };
 }
 const c=document.createElement('canvas');c.width=c.height=256;
 const ctx=c.getContext('2d');ctx.fillStyle='#f4e4d5';ctx.fillRect(0,0,256,256);
 const radial=ctx.createRadialGradient(128,128,13,128,128,42);
 radial.addColorStop(0,id?'#d59c4b':'#b9a664');radial.addColorStop(.7,id?'#81401b':'#307778');radial.addColorStop(1,'#15212e');
 function disc(x,y,r,col){ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
 disc(128,128,42,radial);
 for(let j=0;j<110;j++){
  const a=j*2.4;ctx.strokeStyle=j%3?'#28191b77':'#fce39c99';ctx.beginPath();ctx.moveTo(128+17*Math.cos(a),128+17*Math.sin(a));ctx.lineTo(128+38*Math.cos(a+.037),128+38*Math.sin(a+.037));ctx.stroke();
 }
 disc(128,128,19,'#15121d');disc(141,111,8,'white');disc(119,139,3,'#f9e3c5');
 const ocular=new T.CanvasTexture(c);ocular.colorSpace=T.SRGBColorSpace;
 const enamel=new T.MeshStandardMaterial({map:ocular,roughness:.28});
 const eyes=[],brows=[],nostrils=[];
 const inside=ribbon(face,dark),upper=ribbon(face,lip),lower=ribbon(face,lip);
 for(const s of [-1,1]){
  oval(skin,s*88,100,-2,13,25,12);
  nostrils.push(oval(dark,s*9,81,128,3.8,1.7,3));
  const socket=new T.Group();face.add(socket);socket.position.set(s*33,111,98);socket.rotation.y=s*.27;
  eyes.push([ribbon(socket,enamel),ribbon(socket,dark),ribbon(socket,lip)]);
  const brow=new T.Group();face.add(brow);brow.position.set(s*35,133,107);
  strand([[-20*s,0,0],[-9*s,2,2],[8*s,5,0],[25*s,0,-6]],id?4.6:3.5,hair,brow);
  brow.rotation.y=s*.4;brows.push(brow);
  mesh(new T.TorusGeometry(15,2.7,8,28),bronze,s*92,72,4).rotation.y=.65*s;
  for(let j=0;j<14;j++){
   const x=74+j*1.6;
   strand([[s*49,216,44-j*3],[s*x,169,62-j*6],[s*(x+5),112,56-j*6],[s*(x+10),id?88+j*2:22+j*4,48-j*6]],9,j%5?hair:accent);
  }
  if(id)for(let j=0;j<23;j++){
   const x=2+j*3.12;
   strand([[s*x,37+j*1.5,107-j*1.37],[s*x,17+j*1.6,90-j*1.18],[s*x*.94,5+j*1.82,72-j*1.18]],6,j%4?hair:accent,face);
  }
 }
 oval(hair,0,172,-25,101,98,101);
 if(!id)oval(hair,-12,217,-101,73,71,68);
 for(let j=0;j<40;j++){
  const u=j/39,s=j<17?-1:1,k=s<0?1-j/17:(j-17)/22;
  const y=(id?168:144)+k*39;
  strand([[-20+u*37,242,12-j%4*4],[-18+s*k*43,237-k*27,71],[-15+s*(32+37*k),y+33,102-k*26],[s*(64+k*29),y-9,92-k*42],[s*(80+k*20),y-32,48-k*21]],j%3?10:6,j%4?hair:accent);
 }
 for(let j=0;j<72;j++){
  const s=j%2?1:-1,k=j/72;
  strand([[s*6,228,45],[s*(22+33*k),208,106-k*26],[s*(67+k*15),186-k*18,89-k*18],[s*90,130+k*27,57-k*18]],.66,j%9?accent:bronze);
 }
 if(!id)for(let j=0;j<5;j++)oval(bronze,-66+j*6,156+j*3,80+j*4,2.5,3,2);
 let old={};
 return (time,pain,focus,joy,dt,still,phase,worry)=>{
  const eye=blinkCycle({time,actor:id}),emotion=acting({mood:joy-pain,stress:focus,phase:0,sound:0});
  const target=mask3d({pain,focus,joy,blink:still?0:eye.lid});
  const second=acting9({blink:still?0:eye.lid,worry,effort:focus,phase});
  Object.assign(target,mimic({blink:still?0:eye.lid,pain,alarm:worry,joy}));
  target.open=(target.open+second.upper)*.5;
  target.arch=second.brow;
  locks.rotation.z=still?0:second.sway*.41+.008*Math.sin(time*2.6);
  for(const k in target)old[k]=still?target[k]:guardBlend({prev:old[k]??target[k],target:target[k],seconds:dt,rate:['top','bottom'].includes(k)?55:MemoriaVigilia.aplicacao.resposta}).guard;
  const f=old;
  for(let i=0;i<v.count;i++){
   const [jaw,ch]=weights[i];
   v.setY(i,base[i*3+1]-jaw*f.chin*1000+ch*f.cheek*1000);
   v.setZ(i,base[i*3+2]+ch*f.cheek*700);
  }
  v.needsUpdate=true;geo.computeVertexNormals();
  ocular.offset.y=-.032;ocular.offset.x=-(eye.look+2*focus-2*worry)/44;
  eyes.forEach(([eyeWhite,lash,crease],i)=>{
   const sign=i*2-1;
   const edge=(u,row,kind)=>{
    const curve=1-u*u;
    const top=curve*f.top+sign*u*1.1;
    const y=kind===0?(row?top:sign*u*1.1-curve*f.bottom*1.55):kind===1?top+row*(.65+curve):top+curve*(3+f.fold+row*.6);
    return [17*u,y,9.7-4*u*u-.016*y*y+kind*.5];
   };
   eyeWhite((u,r)=>edge(u,r,0));lash((u,r)=>edge(u,r,1));crease((u,r)=>edge(u,r,2));
   brows[i].rotation.z=sign*(.03+f.slant-f.arch*.025);
   brows[i].position.y=132+emotion.brow-3*focus+i*joy*3+f.arch;
   nostrils[i].scale.x=3.6+f.flare*1.5;
  });
  const line=u=>57+f.lift*u*u-.9*Math.cos(2*Math.PI*u);
  const point=(u,y,z)=>[u*(24+f.tension*2),y,114-12*u*u+z];
  inside((u,r)=>point(u,line(u)+(r?0:-f.part*(1-u*u)),0));
  upper((u,r)=>point(u,line(u)+r*(1-u*u)*(4.4+2*Math.sin(Math.PI*u)**2),1.7-r));
  lower((u,r)=>point(u,line(u)-(f.part+(r?0:5.4))*(1-u*u),.4+1.3*r));
  head.rotation.set(.06*Math.sin(time*2)+pain*.21,-.12*focus+.2*worry+.08*Math.sin(time),.1*pain-.055*joy);
 };
}
