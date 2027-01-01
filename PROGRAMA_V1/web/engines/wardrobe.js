// Preserve the mouth seam, orbital sockets and anchored lower neck when changing proportions.
function shapeHead(p,c){
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=Math.abs(x),sign=Math.sign(x);
  const bell=(a,b,w,h)=>Math.exp(-(((u-a)/w)**2+((y-b)/h)**2));
  const front=THREE.MathUtils.smoothstep(z,-44,6);
  const orbit=bell(32,0,24,21),cheek=bell(49,-34,19,25);
  const jaw=bell(47,-77,23,24),nose=bell(0,-31,15,17);
  const chin=bell(0,-103,33,19);
  const dx=sign*(c.eyes*orbit+c.cheek*cheek)+x*(c.nose*nose+c.jaw*jaw);
  p.setXYZ(i,x+dx*front,y-c.chin*chin*front,z+(c.bridge*nose+.6*c.cheek*cheek)*front);
 }
}
function wardrobe({T,head,tailor,c,mesh,orb,tube,mat,metal,hair,shine,pattern,rand,weave}){
 const jade=c.style==='jade',armor=c.style==='griffin';
 const steel=mat(0x81919b,{roughness:.56,metalness:.49}),leather=mat(0x532d20,{roughness:.76});
 const enamel=mat(jade?0x13b79f:armor?0x274163:0x994025,{roughness:.31,metalness:.16});
 const row=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n));
 const hoop=(x,y,z,r,w,m)=>mesh(head,new T.TorusGeometry(r,w,8,48),m,x,y,z);
 const arc=(y,depth,r,m,dip=0)=>tube(head,row(32,t=>{
  const a=(t-.5)*3.65;
  return [88*Math.sin(a),y-dip*Math.exp(-a*a*4),-75+depth*Math.cos(a)];
 }),r,m);
 if(jade){
  // A high crown of curls, low braids and a hammered diadem.
  for(let j=0;j<78;j++){
   const a=j*2.4,v=rand(),w=14+rand()*13;
   const x=Math.sin(a)*(80-v*32),z=-79+Math.cos(a)*(74-32*v);
   orb(head,j%8?hair:shine,x,64+v*53,z,w,w*1.04,w);
  }
  for(const sign of [-1,1]){
   for(let i=0;i<13;i++){
    const y=47-9*i,x=sign*(77+Math.sin(i*.4)*6);
    orb(head,hair,x,y,-34,13-i*.46,12,-i*.35+14);
    if(i%4===3)orb(head,metal,x,y,-34,13-i*.4,3.1,14-i*.34);
   }
   hoop(sign*76,-52,-23,13,1.6,metal);
   mesh(head,new T.OctahedronGeometry(6),enamel,sign*76,-71,-23).scale.y=1.68;
  }
  arc(58,104,7,metal,14);arc(58,109,3.7,enamel,14);
  for(const sign of [-1,1])arc(58+sign*6,106,1.4,metal,14);
  const gem=mesh(head,new T.OctahedronGeometry(12),metal,0,44,35);gem.scale.y=1.34;
  mesh(head,new T.OctahedronGeometry(9),enamel,0,44,40).scale.y=1.36;
 }else if(armor){
  const cap=mesh(head,new T.SphereGeometry(1,48,24,0,Math.PI*2,0,1.72),steel,0,53,-74);
  cap.scale.set(94,87,108);
  arc(43,105,8,leather);arc(45,110,5,metal);
  tube(head,[[0,39,38],[0,76,32],[0,112,6],[0,136,-47],[0,134,-85]],5.5,metal);
  for(const sign of [-1,1]){
   for(let j=0;j<4;j++){
    const plate=orb(head,j%2?steel:metal,sign*(78+j*3),54+j*11,-25-j*9,10,32,8);
    plate.rotation.z=-sign*.55;
   }
   for(let j=0;j<5;j++)orb(head,steel,sign*76,27-17*j,-28,8,20,18);
  }
 }else if(c.style==='forge'){
  // Cropped coils are batched to avoid individual draw calls.
  const curls=hair.clone();
  curls.bumpMap=weave.bumpMap;curls.bumpScale=.82;
  const locks=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),curls,860);
  const temp=new T.Object3D();
  for(let i=0;i<860;i++){
   const a=i*2.4,b=Math.acos(rand()),h=4+rand()*7;
   temp.position.set(82*Math.cos(a)*Math.sin(b),42+78*Math.cos(b),-75+90*Math.sin(a)*Math.sin(b));
   temp.rotation.set(rand(),rand(),rand());temp.scale.set(h,h*1.15,h);temp.updateMatrix();locks.setMatrixAt(i,temp.matrix);
  }
  head.add(locks);
  hoop(-78,-43,-37,7,1.5,metal);
 }else{
  // The hair is swept back into a bun, with no cloth near the forehead.
  orb(head,hair,0,88,-109,59,49,61);
  for(const sign of [-1,1]){
   for(let j=0;j<23;j++){
    const f=j/22;
    tube(head,[[sign*.3,67+f*10,15],[sign*41,61+f*5,14],[sign*67,39+f*6,2],[sign*(70+f*6),5,-18],[sign*(72+f*6),-42,-43]],1.55,j%3?shine:hair);
   }
   hoop(sign*32,-3,34,22,1.32,metal);
   tube(head,[[sign*54,-3,34],[sign*68,1,8],[sign*76,-8,-51]],1.34,metal);
   orb(head,metal,sign*76,-48,-36,5,6,5);
  }
  tube(head,[[-11,-1,34],[0,4,38],[11,-1,34]],1.38,metal);
 }
 function seam(angle,t0,t1,r,m){
  tube(tailor,row(18,k=>{const t=t0+(t1-t0)*k,v=pattern(angle(t),t);v[2]+=3;return v}),r,m);
 }
 for(const sign of [-1,1]){
  if(jade){
   for(let j=0;j<3;j++)seam(t=>sign*(.56-.49*t+.08*j),.02,.82,2.8,metal);
   for(let j=0;j<6;j++){
    const v=pattern(sign*(.6+j*.095),.29);v[2]+=3;
    orb(tailor,enamel,...v,5,5,5);
   }
  }else if(armor){
   // Each skirt follows the garment's parameterization, including the shoulder slope.
   for(let j=0;j<4;j++){
    const pos=[],idx=[],rim=[];
    for(let r=0;r<=8;r++)for(let h=0;h<=32;h++){
     const f=h/32,v=r/8;
     const a=sign*(.51+f*1.55+.12*v);
     const t=.12+.106*j+v*.113+.046*Math.cos(f*Math.PI);
     const q=pattern(a,t),lift=6+4*v+1.5*Math.sin(f*Math.PI);
     q[0]+=Math.sin(a)*lift;q[1]+=3+v*2;q[2]+=Math.cos(a)*lift;
     pos.push(...q);if(r===8)rim.push([q[0]+Math.sin(a)*1.3,q[1]+.8,q[2]+Math.cos(a)*1.3]);
     const n=r*33+h;
     if(h&&r)idx.push(n-34,n-1,n,n-34,n,n-33);
    }
    const plate=new T.BufferGeometry();
    plate.setAttribute('position',new T.Float32BufferAttribute(pos,3));plate.setIndex(idx);plate.computeVertexNormals();
    const m=steel.clone();m.side=T.DoubleSide;m.bumpMap=weave.bumpMap;m.bumpScale=.12;
    mesh(tailor,plate,m);tube(tailor,rim,1.5,metal);
    orb(tailor,metal,...rim[1],3,3,3);
   }
   for(let j=0;j<6;j++)seam(t=>sign*(.05+j*.047+.24*t),.01,.94,2.5,j%2?steel:leather);
  }else if(c.style==='forge'){
   for(let j=0;j<7;j++)seam(t=>sign*(.74-.56*t+.031*j),.04,.82,3,j===0||j===6?metal:leather);
   for(const t of [.22,.4,.57]){
    const v=pattern(sign*(.82-.56*t),t);v[2]+=7;
    orb(tailor,metal,...v,4,4,4);
   }
  }else{
   for(let j=0;j<7;j++)seam(t=>sign*(.99-.59*t+.028*j),.09,.86,3,j===0||j===6?metal:leather);
   const v=pattern(sign*.8,.46);v[2]+=6;
   orb(tailor,metal,...v,8,8,5);
  }
 }
 const v=pattern(0,.13);v[2]+=5;
 orb(tailor,metal,...v,14,16,6);orb(tailor,enamel,v[0],v[1],v[2]+4,10,12,6);
}
