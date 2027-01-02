function Costa17(canvas){
 const T=THREE,scene=new T.Scene(),cam=new T.PerspectiveCamera(52,1,.25,2500);
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
 const PI=Math.PI,group=(parent=scene)=>{const g=new T.Group();parent.add(g);return g};
 const plane=group(),world=group(),sun=new T.DirectionalLight(0xffe0b8,2.25);
 sun.position.set(-130,150,65);scene.add(sun,new T.HemisphereLight(0xfff4de,0x83b8c7,1.85));
 const mats=new Map();
 function mat(col){
  if(typeof col==='object')return col;
  if(!mats.has(col))mats.set(col,new T.MeshStandardMaterial({color:col,roughness:.49,metalness:.14}));
  return mats.get(col);
 }
 function mesh(parent,geo,col,x=0,y=0,z=0){
  const m=new T.Mesh(geo,mat(col));parent.add(m);m.position.set(x,y,z);return m;
 }
 const sphere=new T.SphereGeometry(1,24,16),cube=new T.BoxGeometry();
 function oval(g,c,x,y,z,a,b,l){const m=mesh(g,sphere,c,x,y,z);m.scale.set(a,b,l);return m}
 function box(g,c,x,y,z,a,b,l){const m=mesh(g,cube,c,x,y,z);m.scale.set(a,b,l);return m}
 function rod(g,col,a,b,r){
  const v=new T.Vector3(...b),u=new T.Vector3(...a),p=v.clone().lerp(u,.5);
  const m=mesh(g,new T.CylinderGeometry(r,r,u.distanceTo(v),8),col,...p.toArray());
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize());return m;
 }
 const red=0xd93c15,gold=0xffab26,cream=0xfff3d8,navy=0x142d42,metal=0x82909a;
 const glass=new T.MeshPhongMaterial({color:0x204455,specular:0xfce8bb,shininess:35});
 // Longitudinal fuselage sections, with a rising tail and painted side stripes.
 function shell(g,profiles){
  const pts=[],idx=[],geo=new T.BufferGeometry(),n=32;
  for(const [z,h,w,r] of profiles)for(let j=0;j<n;j++){
   const t=2*PI*j/n;pts.push(w*Math.cos(t),h+r*Math.sin(t),z);
  }
  for(let i=0;i<profiles.length-1;i++)for(let j=0;j<n;j++){
   const a=i*n+j,b=i*n+(j+1)%n;
   idx.push(a,b,a+n,b,b+n,a+n);
   geo.addGroup(idx.length-6,6,j===0||j===15?2:j===31||j===16?3:j<16?0:1);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(idx);geo.computeVertexNormals();
  const body=new T.Mesh(geo,[cream,red,gold,navy].map(mat));g.add(body);
 }
 shell(plane,[[-3.7,0,.01,.01],[-3.4,0,.61,.63],[-2.4,0,.73,.74],[-1,0,.83,.81],[.75,0,.82,.79],[1.6,.03,.65,.67],[4.45,.28,.19,.24],[4.91,.31,.01,.01]]);
 oval(plane,glass,0,.58,-.42,.77,.75,1.62);
 oval(plane,cream,0,.57,.44,.72,.66,.98);
 const prop=group(plane);prop.position.z=-3.78;
 oval(prop,navy,0,0,0,.22,1.62,.07);oval(prop,gold,0,0,0,.24,.24,.3);
 const controls=[];
 for(const k of [-1,1]){
  const wing=group(plane);wing.position.set(0,1.2,-.42);wing.rotation.z=.04*k;
  box(wing,cream,k*2.85,0,0,5.7,.17,1.72);
  oval(wing,cream,k*2.85,0,-.855,3.08,.09,.22);
  for(const [x,w,c] of [[4.38,.12,navy],[4.61,.23,gold],[5.36,.91,red]])box(wing,c,k*x,.003,0,w,.18,1.735);
  oval(wing,red,k*5.77,0,0,.44,.1,.87);
  for(let j=1;j<9;j++)box(wing,0xc9bda6,k*j*.51,.086,-.14,.012,.009,1.4);
  const flap=group(wing);flap.position.set(3.96*k,0,.84);box(flap,red,0,0,.17,3.38,.13,.33);controls.push(flap);
  for(const z of [-1.01,.18])rod(plane,navy,[.65*k,-.42,.2],[3.8*k,1.34,z],.052);
  rod(plane,cream,[k*.68,.34,-1.29],[k*.53,1.24,-.86],.055);
  for(const z of [-1.5,.96])rod(plane,metal,[.57*k,-.36,z],[1.21*k,-1.47,z],.085);
  oval(plane,navy,1.21*k,-1.65,-.22,.34,.35,3.21);
  oval(plane,cream,1.21*k,-1.56,-.22,.35,.31,3.19);
  oval(plane,red,1.21*k,-1.5,-.22,.36,.21,3.19);
  box(plane,navy,1.21*k,-1.29,-.16,.19,.045,3.3);
  oval(plane,red,1.05*k,.4,3.91,1.32,.086,.66);
  box(plane,cream,1.69*k,.47,3.91,.18,.03,.89);
 }
 for(const z of [-1.5,.96])rod(plane,metal,[-1.2,-1.47,z],[1.2,-1.47,z],.065);
 oval(plane,red,0,1.03,4.09,.105,1.21,.63).rotation.x=.29;
 box(plane,cream,0,1.61,4.25,.213,.18,.96);
 box(plane,gold,0,1.41,4.21,.215,.11,1.08);
 const sky=mesh(scene,new T.SphereGeometry(1900,32,16),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{top:{value:new T.Color()},rim:{value:new T.Color()}},
  vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 v;uniform vec3 top,rim;void main(){vec3 p=normalize(v);
   float a=max(0.,dot(p,normalize(vec3(-.42,.21,-1.))));
   gl_FragColor=vec4(mix(rim,top,smoothstep(-.04,.44,p.y))+vec3(1.,.63,.24)*(pow(a,48.)*.55+smoothstep(.9989,.9992,a)*3.),1.);
   #include <colorspace_fragment>
  }`}));
 const sea=mesh(scene,new T.PlaneGeometry(3000,3600),new T.ShaderMaterial({
  uniforms:{time:{value:0},haze:{value:new T.Color()}},
  vertexShader:'varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}',
  fragmentShader:`varying vec3 v;uniform float time;uniform vec3 haze;
  float hash(vec2 p){return fract(sin(dot(p,vec2(21.31,61.73)))*12345.67);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
  void main(){vec3 dir=normalize(v-cameraPosition);vec2 p=v.xz;
   float d=length(v-cameraPosition);
   vec2 offset=p-vec2(cameraPosition.x,cameraPosition.z-16.);
   offset-=vec2(.85,-.44)*(cameraPosition.y-5.);
   float shade=min(length(offset/vec2(6.,1.1)),length(offset/vec2(.95,4.)));
   float beacon=min(length((p-vec2(144.,-225.))/vec2(23.,9.)),min(length((p-vec2(-112.,-790.))/vec2(23.,9.)),length((p-vec2(144.,-1320.))/vec2(23.,9.))));
   float a=noise(p*.024)+.42*noise(p*.072);
   float w=noise(p*vec2(.18,1.25)+vec2(a,time*.45))*.7+noise(p*vec2(.06,.49)-time*.3)*.3;
   float light=pow(max(0.,1.-abs(dir.x+.38)),8.);
   vec3 water=mix(vec3(.009,.095,.165),vec3(.02,.47,.49),a*.7);
   water+=vec3(.11,.21,.25)*(w-.43)+vec3(1.,.77,.45)*light*(.19+smoothstep(.64,.94,w)*1.6);
   water*=.7+.3*smoothstep(.3,1.3,min(shade,beacon));
   gl_FragColor=vec4(mix(water,haze,smoothstep(60.,980.,d)),1.);
   #include <colorspace_fragment>
  }`}));
 sea.rotation.x=-PI/2;
 let seed=99;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const land=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
 const trees=[],clouds=[];
 for(let k of [-1,1])for(let i=0;i<17;i++){
  const cx=k*(228+rand()*68),cz=90-i*140,rx=76+rand()*34,rz=94+rand()*70,h=36+rand()*98;
  const geo=new T.PlaneGeometry(2,2,30,30),pos=geo.attributes.position,colors=[];
  for(let j=0;j<pos.count;j++){
   const u=pos.getX(j),v=pos.getY(j),x=cx+u*rx,z=cz+v*rz;
   const y=h*(.91-Math.hypot(u,v)+.076*Math.sin(8*u+4*v)+.066*Math.cos(13*v)+rand()*.063);
   pos.setXYZ(j,x,y,z);
   const col=new T.Color(y<4?0xedd4a2:y>77?0x768182:y>48?0x355848:0x558151).multiplyScalar(.74+.42*rand());
   colors.push(...col.toArray());
   if(y>6&&y<68&&rand()<.27)trees.push([x,y,z,4+rand()*8]);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();mesh(world,geo,land);
  mesh(world,new T.ConeGeometry(190,220+rand()*280,9),0x536772,k*(510+rand()*110),5,cz);
 }
 const dummy=new T.Object3D();
 function instances(items,geo,col){
  const batch=new T.InstancedMesh(geo,new T.MeshLambertMaterial({color:col}),items.length);
  items.forEach(([x,y,z,h],i)=>{dummy.position.set(x,y,z);dummy.scale.set(h*.32,h,h*.32);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix)});
  world.add(batch);
 }
 instances(trees,new T.ConeGeometry(1,1,6),0x204f40);
 for(let j=0;j<23;j++){
  const x=rand()*1200-600,z=-rand()*2400,y=168+rand()*130;
  for(let n=0;n<5;n++)clouds.push(oval(world,0xfff2df,x+rand()*140,y+rand()*20,z,30+rand()*80,11+rand()*28,44));
 }
 for(const z of [-215,-780,-1310]){
  const x=z===-780?-128:128;
  oval(world,0x726755,x,-2,z,22,10,24);
  for(let i=0;i<5;i++)mesh(world,new T.CylinderGeometry(6-i*.55,6.55-i*.55,7,14),i%2?red:cream,x,10+i*7,z);
  mesh(world,new T.CylinderGeometry(5,5,1,16),navy,x,42,z);
  mesh(world,new T.CylinderGeometry(3,3,5,12),new T.MeshBasicMaterial({color:0xffe48d}),x,45,z);
  mesh(world,new T.ConeGeometry(5,5,12),red,x,50,z);
 }
 const rings=group(),rim=sky.material.uniforms.rim.value;
 function setup(s){
  const tint=[0xffebcd,0xffc087,0xe1d3d0][s.id];
  scene.fog=new T.FogExp2(tint,[.0022,.0026,.0033][s.id]);rim.set(tint);
  sky.material.uniforms.top.value.set([0x448bce,0x7d799f,0x385a80][s.id]);
  sea.material.uniforms.haze.value.set(tint);sun.color.set([0xffdfbb,0xffc07a,0xd7e0ff][s.id]);
  rings.traverse(o=>{if(o.geometry)o.geometry.dispose()});rings.clear();
  for(const a of s.gates){
   const g=group(rings);g.position.set(a.x,a.y,-a.z);
   for(let i=0;i<12;i++){
    const arc=mesh(g,new T.TorusGeometry(s.radius,.78,8,12,PI/6),i%3?gold:cream);
    arc.rotation.z=i*PI/6;
   }
   for(const k of [-1,1])box(g,red,k*(s.radius+2),0,0,5,1.6,1.6);
  }
 }
 function draw(s){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  if(cam.aspect!==w/h||canvas.width!==Math.floor(w*renderer.getPixelRatio())){
   renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
  }
  plane.position.set(s.x,s.y,-s.z);plane.rotation.set(s.pitch*.23,-s.bank*.23,-s.bank*.56,'YXZ');
  controls.forEach((m,i)=>m.rotation.x=s.bank*(i?1:-1)*.3);prop.rotation.z=s.time*43;
  cam.position.copy(plane.position);const dist=cam.aspect<1.15?21:16;
  cam.position.y+=dist*.31;cam.position.z+=dist;
  cam.rotation.set(-.165,0,-s.bank*.046);sky.position.copy(cam.position);
  sea.position.z=-s.z;sea.material.uniforms.time.value=s.time;
  rings.children.forEach((g,i)=>{g.visible=i>=s.n&&i<=s.n+2;g.rotation.z=s.time*.25});
  renderer.render(scene,cam);
 }
 return {setup,draw};
}
