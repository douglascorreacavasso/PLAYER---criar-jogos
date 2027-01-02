function Terracos19(canvas){
 const T=THREE,B=Vila19,scene=new T.Scene(),cam=new T.OrthographicCamera(-16,16,13,-13,.1,130);
 const renderer=new T.WebGLRenderer({canvas,antialias:true});
 renderer.setPixelRatio(Math.min(1.65,devicePixelRatio));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const sun=new T.DirectionalLight(0xffe0b7,2.25);
 sun.position.set(-18,37,21);scene.add(sun,new T.HemisphereLight(0xffefd9,0x85a7c4,1.92));
 sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.026;
 Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25,near:1,far:94});
 const box=new T.BoxGeometry(),stone=new T.DodecahedronGeometry(),cone=new T.ConeGeometry(1,1,10),tube=new T.CylinderGeometry(1,1,1,14),ball=new T.SphereGeometry(1,14,8);
 const PI=Math.PI,bark=0x743c24,wood=0xae6939,red=0xb14128,gold=0xffba35,navy=0x203c47,cream=0xffebbd,water=0x32bed3,foam=0xb4fdf2;
 const world=new T.Group();scene.add(world);
 const batches=new Map(),dummy=new T.Object3D(),wheels=[],ripples=[],hits=[];
 let seed=135;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const grain=document.createElement('canvas');grain.width=grain.height=256;
 const ctx=grain.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,256,256);
 for(let j=0;j<18500;j++){ctx.fillStyle=j%2?'#51412027':'#91844a24';ctx.fillRect(rand()*256,rand()*256,1+rand()*3,1+rand()*2)}
 const texture=new T.CanvasTexture(grain);texture.anisotropy=4;
 const mat=new T.MeshStandardMaterial({roughness:.87,map:texture});
 function part(geo,col,x,y,z,w,h,d,rz=0,ry=0,rx=0){
  if(!batches.has(geo))batches.set(geo,[]);
  dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,d);dummy.updateMatrix();
  batches.get(geo).push([dummy.matrix.clone(),col]);
 }
 const sea=new T.Mesh(new T.PlaneGeometry(130,130),new T.ShaderMaterial({
  uniforms:{time:{value:0}},vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform float time;
  float hash(vec2 a){return fract(sin(dot(a,vec2(58.29,42.72)))*23891.2);}
  float n(vec2 a){vec2 i=floor(a),b=fract(a);b=b*b*(3.-2.*b);return mix(mix(hash(i),hash(i+vec2(1,0)),b.x),mix(hash(i+vec2(0,1)),hash(i+1.),b.x),b.y);}
  void main(){
   vec2 q=abs(p)-vec2(11.8,9.8);
   float coast=length(max(q,0.)),w=n(p*vec2(.95,5.2)+time*.51),b=n(p*.32);
   vec3 c=mix(vec3(.014,.14,.22),vec3(.09,.5,.48),.38*b+.72*exp(-coast*.32));
   c+=.37*smoothstep(.84,.98,w)+.48*(1.-smoothstep(0.,.31,abs(coast-.8+.26*sin(time*1.45+b*8.)+.3*w)));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`
 }));sea.rotation.x=-PI/2;scene.add(sea);
 const pos=i=>[(i%6-2.5)*4,(Math.floor(i/6)-2)*4];
 const height=a=>1.05+a.h*.95;
 function plant(x,y,z,h,leaf){
  part(tube,bark,x,y+.31*h,z,.115,h*.62,.115);
  for(let j=0;j<3;j++){
   const r=h*(.29-.047*j);part(cone,leaf[j],x,y+h*(.42+.19*j),z,r,h*.56,r,0,rand());
  }
 }
 function house(x,y,z,t,c){
  part(box,0x827965,x,y+.16,z,3.24,.32,2.92);
  for(let i=0;i<5;i++)part(box,i%2?0xbcb4a2:0xa79b83,x-1.25+i*.62,y+.21,z+1.47,.58,.32,.14);
  if(t==='base')return;
  part(box,cream,x,y+1.32,z,2.87,2.02,2.47);
  for(const k of [-1,1]){
   part(box,bark,x+k*1.38,y+1.32,z+1.23,.15,2.1,.15);
   part(box,navy,x+k*.91,y+1.43,z+1.26,.72,.91,.12);
   part(box,0xffd986,x+k*.91,y+1.43,z+1.34,.49,.66,.07);
   part(box,bark,x+k*.91,y+1.43,z+1.4,.065,.7,.06);
   part(box,navy,x+k*1.455,y+1.42,z,.12,.85,1);
   part(box,0xffca68,x+k*1.51,y+1.42,z,.06,.64,.78);
  }
  part(box,bark,x,y+1.08,z+1.28,.85,1.6,.12);part(ball,gold,x+.23,y+1.05,z+1.36,.07,.07,.06);
  if(t==='walls')return;
  for(let i=0;i<6;i++)part(box,wood,x,y+2.35+i*.16,z,2.84-i*.48,.18,2.5);
  for(const k of [-1,1])for(let j=0;j<8;j++)part(box,j%2?c:red,x+k*.81,y+2.8,z-1.32+j*.38,2.04,.17,.4,-k*.54);
  part(box,0x74645d,x+.84,y+3.1,z-.7,.46,1.59,.46);
 }
 const wheelMat=new T.MeshStandardMaterial({color:wood}),rimMat=new T.MeshStandardMaterial({color:0x5e3019});
 const splash=new T.MeshBasicMaterial({color:foam});
 const rim=new T.TorusGeometry(1,.101,8,32);
 function wheel(x,y,z,active){
  const g=new T.Group();world.add(g);g.position.set(x,y+1.28,z+.76);wheels.push({g,active});
  for(const k of [-1,1]){
   const round=new T.Mesh(rim,rimMat);round.position.z=k*.38;g.add(round);
   part(box,bark,x+k*1.32,y+.68,z+.76,.22,1.48,.28);
  }
  for(let j=0;j<10;j++){
   const t=j*PI/5,m=new T.Mesh(box,wheelMat);m.scale.set(.21,.37,.94);m.position.set(Math.cos(t),Math.sin(t),0);m.rotation.z=t;g.add(m);
   if(j<5){const r=new T.Mesh(box,rimMat);r.scale.set(2,.088,.13);r.rotation.z=t;g.add(r)}
  }
  part(tube,active?gold:navy,x,y+1.28,z+.76,.25,1.35,.25,0,0,PI/2);
  part(box,cream,x,y+1.08,z-.78,2.37,1.8,1.31);
  for(const k of [-1,1])part(box,red,x+k*.68,y+2.15,z-.78,1.64,.17,1.7,-k*.46);
 }
 const cursor=new T.Group();scene.add(cursor);
 const border=new T.MeshBasicMaterial({color:0xffe05c,depthTest:true,transparent:true,opacity:.93});
 for(let j=0;j<4;j++){
  const m=new T.Mesh(box,border);m.renderOrder=5;
  m.scale.set(3.91,.08,.12);m.rotation.y=j*PI/2;m.position.set(Math.sin(j*PI/2)*1.89,.07,Math.cos(j*PI/2)*1.89);cursor.add(m);
 }
 let state,angle=0,close=false,focus=0;
 const plane=new T.PlaneGeometry(4,4),clear=new T.MeshBasicMaterial({visible:false,side:T.DoubleSide});
 for(let i=0;i<30;i++){const m=new T.Mesh(plane,clear);m.rotation.x=-PI/2;hits.push(m)}
 function build(s){
  for(const m of world.children)if(m.isInstancedMesh)m.dispose();
  world.clear();batches.clear();wheels.length=0;ripples.length=0;state=s;
  const net=B.network(s),snow=s.id===2;
  const grass=[0x91af52,0xc4a34f,0xdce7de,0x84ad63][s.id];
  s.cells.forEach((a,i)=>{
   seed=325+i*193+s.id*87;
   const [x,z]=pos(i),y=height(a),t=a.t;
   hits[i].position.set(x,y,z);hits[i].updateMatrixWorld();
   part(box,0x715443,x,y/2-.22,z,3.99,y,3.99);
   for(let h=0;h<=a.h;h++){
    part(box,h%2?0x99704c:0x987c61,x,h*.95+.37,z,3.995,.79,3.995);
    for(let j=0;j<6;j++){
     const color=j%2?0x725649:0xb38e68;
     part(box,color,x+j*.65-1.6,h*.95+.43+rand()*.17,z+2,.52,.26,.035);
     part(box,color,x+2,h*.95+.44,z+j*.65-1.6,.034,.33,.54);
    }
   }
   part(box,grass,x,y-.16,z,3.96,.32,3.96);
   for(let j=0;j<62;j++){
    const u=rand()*3.7-1.85,v=rand()*3.7-1.85;
    if(B.isWater(t)&&(Math.abs(u)<.83||Math.abs(v)<.83))continue;
    const col=snow?(j%2?0xc3d6d6:0xf6f5ee):j%2?0xa7bc5a:0x769540;
    part(stone,col,x+u,y+.005,z+v,.05+rand()*.16,.012+rand()*.053,.09);
    if(j<5&&t==='grass')part(ball,j%2?0xffda74:0xfff3de,x+u,y+.09,z+v,.098,.092,.1);
   }
   if(t==='tree')for(const [u,v,h] of [[-.85,-.55,3.75],[.81,-.75,3.12],[.28,.87,2.86]])plant(x+u,y,z+v,h,snow?[0x345650,0x6d9892,0xecfcff]:s.id===1?[0x9b3e1b,0xc25b25,0xe28b28]:[0x214839,0x34683d,0x539654]);
   if(t==='rock')for(let j=0;j<9;j++){
    const r=.42+rand()*.64;part(stone,j%2?0x777875:0xabad9f,x+rand()*2.4-1.2,y+r*.52,z+rand()*2.2-1.1,r,r,r*.88,rand());
   }
   if(t==='home'||t==='walls'||t==='base')house(x,y,z,t,snow?0xe2eae6:0xe46d39);
   if(t==='path')for(let j=0;j<16;j++)part(box,j%2?0xae9b75:0xd4c093,x-1.41+j%4*.94,y+.04,z-1.41+Math.floor(j/4)*.94,.89,.13,.89);
   if(t==='tower'){
    part(tube,0xb59575,x,y+1.86,z,.99,3.74,.99);part(tube,bark,x,y+3.82,z,1.34,.26,1.34);
    part(tube,gold,x,y+4.42,z,.83,1.02,.83);part(cone,0x246265,x,y+5.62,z,1.39,1.42,1.39);
   }
   if(t==='orchard'){
    const wet=net.gardens.has(i);
    for(const u of [-.9,.9])for(const v of [-.92,.92]){
     part(tube,bark,x+u,y+.72,z+v,.105,1.35,.105);
     part(stone,wet?0x53922f:0x9b812d,x+u,y+1.65,z+v,.83,1,.81);
     if(wet)for(let j=0;j<7;j++)part(ball,j%2?gold:0xdb4b1b,x+u+.64*Math.sin(j*3),y+1.82+rand()*.39,z+v+.63*Math.cos(j*3),.167,.19,.167);
    }
   }
   if(B.isWater(t)){
    const wet=net.wet.has(i);
    part(box,0x887966,x,y+.05,z,1.85,.19,1.85);
    part(box,wet?water:0x684a38,x,y+.16,z,1.38,.1,1.38);
    for(const j of B.near(i)){
     const other=s.cells[j];
     if(!B.isWater(other.t)&&(other.t!=='orchard'||a.h<other.h))continue;
     const [a1,b1]=pos(j),dx=(a1-x)/4,dz=(b1-z)/4;
     const flow=wet&&(B.isWater(other.t)?net.wet.has(j):a.h>=other.h);
     const len=other.t==='orchard'&&a.h>=other.h&&a.h===other.h?2.8:2;
     for(let k=0;k<2;k++){
      const width=k?1.24:1.74;
      part(box,k?(flow?water:0x684a38):0x93846b,x+dx*len/2,y+.06+k*.09,z+dz*len/2,dx?len:width,k?.11:.18,dz?len:width);
     }
     if(flow&&a.h>other.h){
      const h=y-height(other);
      part(box,water,x+dx*2.08,y-h/2+.16,z+dz*2.08,dx?.23:1.26,h+.11,dz?.23:1.26);
      for(let q=0;q<7;q++)part(ball,foam,x+dx*2.29+dz*(q-3)*.2,y-h+.2,z+dz*2.29+dx*(q-3)*.2,.2,.16,.2);
      const m=new T.Mesh(box,splash);m.scale.set(dx?.05:.8,.075,dz?.05:.8);m.position.set(x+dx*2.22,y,z+dz*2.22);world.add(m);ripples.push({m,h,y});
     }
    }
    if(t==='spring'){
     for(let j=0;j<6;j++)part(stone,0x627776,x+1.26*Math.sin(j),y+.37,z+1.26*Math.cos(j),.42,.44,.43);
     part(tube,water,x,y+.64,z,.41,.92,.41);part(ball,foam,x,y+1.14,z,.47,.23,.47);
    }
    if(t==='mill')wheel(x,y,z,net.mills.has(i));
   }
  });
  for(const [geo,list] of batches){
   const m=new T.InstancedMesh(geo,mat,list.length);
   list.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,new T.Color(c))});
   m.castShadow=m.receiveShadow=true;world.add(m);
  }
 }
 function draw(t,selected,turn,zoom){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  if(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
  angle=turn*PI/2+.24;close=zoom;focus=selected;
  const [x,z]=pos(focus),y=height(state.cells[focus]);cursor.position.set(x,y+.1,z);
  const u=close?x:0,v=close?z:0,d=close?y+1.1:2.64;
  cam.position.set(u+Math.sin(angle)*26,d+(close?24:38),v+Math.cos(angle)*26);cam.lookAt(u,d,v);
  cam.zoom=close?2.28:1;cam.updateProjectionMatrix();
  sea.material.uniforms.time.value=t;
  wheels.forEach(({g,active})=>g.rotation.z=active?-t*1.5:0);
  ripples.forEach(({m,h,y})=>m.position.y=y+.15-(t*1.8%1)*h);
  renderer.render(scene,cam);
 }
 function pick(e){
  const rect=canvas.getBoundingClientRect(),r=new T.Raycaster();
  r.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},cam);
  return hits.indexOf(r.intersectObjects(hits,false)[0]?.object);
 }
 function at(i){
  const v=hits[i].position.clone().project(cam);return [50*(1+v.x),50*(1-v.y)];
 }
 return {build,draw,pick,at};
}
