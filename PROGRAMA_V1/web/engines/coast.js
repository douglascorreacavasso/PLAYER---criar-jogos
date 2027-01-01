'use strict';
function coast(canvas){
 const T=THREE,view=new T.WebGLRenderer({canvas,antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(61,1,.08,180);
 view.setPixelRatio(Math.min(1.45,devicePixelRatio));
 scene.background=new T.Color(0xffdfb3);scene.fog=new T.FogExp2(0xf4cfaa,.014);
 const sun=new T.DirectionalLight(0xffe5bf,2.35);sun.position.set(8,12,-5);
 scene.add(sun,new T.HemisphereLight(0xd4eaff,0xbd9667,1.66));
 const sky=new T.Mesh(new T.SphereGeometry(130,32,16),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 ray;void main(){vec3 v=normalize(ray);float d=distance(v,normalize(vec3(.36,.21,-1.)));vec3 c=mix(vec3(1.,.84,.66),vec3(.20,.50,.69),smoothstep(.0,.69,v.y));gl_FragColor=vec4(mix(c,vec3(1.,.96,.8),1.-smoothstep(.059,.063,d)),1.);}'
 }));scene.add(sky);
 const keep=x=>x,box=new T.BoxGeometry(),stone=new T.DodecahedronGeometry(1,0),ball=new T.SphereGeometry(1,16,10);
 const mat=(color,params={})=>new T.MeshStandardMaterial({color,...params});
 function fit(p,g,m,x,y,z,w=1,h=w,d=w){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(w,h,d);p.add(o);return o;
 }
 const cylinder=(r,h)=>new T.CylinderGeometry(r,r,h,80);
 const sand=mat(0xd5b579),rock=mat(0x99836b,{flatShading:true,...Forja.surface(keep,2)});
 fit(scene,cylinder(31,1),sand,0,-.55,0);
 fit(scene,cylinder(28,.12),mat(0x8eaf67,Forja.surface(keep,Island.cfg.piso.material,18,18)),0,-.06,0);
 fit(scene,cylinder(115,.1),mat(0x258b95),0,-.72,0);
 function scatter(geo,material,count,fn){
  const batch=new T.InstancedMesh(geo,material,count),obj=new T.Object3D();
  for(let i=0;i<count;i++){fn(obj,i);obj.updateMatrix();batch.setMatrixAt(i,obj.matrix)}
  scene.add(batch);
 }
 let seed=21;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 scatter(stone,rock,52,o=>{const t=rand()*6.28,r=50+rand()*22;o.position.set(Math.sin(t)*r,-3,Math.cos(t)*r);o.scale.set(6+rand()*6,4+rand()*13,8);o.rotation.y=t});
 scatter(box,mat(0x9fdfd9),240,o=>{const t=rand()*6.28,r=31+rand()*18;o.position.set(Math.sin(t)*r,-.648,Math.cos(t)*r);o.scale.set(rand()*2,.01,.055);o.rotation.y=t});
 const trees=Array.from({length:60},()=>{const t=rand()*6.28,r=26.8+rand()*3.7;return [Math.cos(t)*r,Math.sin(t)*r,.6+rand()*.9]});
 scatter(new T.CylinderGeometry(.13,.23,4,7),mat(0x735338),60,(o,i)=>{const [x,z,v]=trees[i];o.position.set(x,1.9*v,z);o.scale.setScalar(v)});
 for(let j=0;j<3;j++)scatter(new T.ConeGeometry(1.6-j*.28,2.9,8),mat([0x255746,0x377456,0x65935b][j]),60,(o,i)=>{const [x,z,v]=trees[i];o.position.set(x,(3+j)*v,z);o.scale.setScalar(v)});
 scatter(new T.ConeGeometry(.09,.32,4),mat(0x8ba356),1250,o=>{const t=rand()*6.28,r=Math.sqrt(rand())*27;o.position.set(Math.cos(t)*r,.08,Math.sin(t)*r);o.rotation.z=rand()-.5;o.scale.setScalar(rand()+.4)});
 for(let j=0;j<3;j++)scatter(stone,mat([0x385c36,0x54793d,0x809b4a][j]),60,(o,i)=>{
  const [x,z,v]=trees[i];o.position.set(x+Math.cos(i+j)*v,(2.7+j*.53)*v,z+Math.sin(i+j)*v);
  o.scale.set(v*1.34,v*1.1,v*1.32);o.rotation.y=i;
 });
 const shade=document.createElement('canvas');shade.width=shade.height=128;
 const ctx=shade.getContext('2d'),fade=ctx.createRadialGradient(64,64,2,64,64,63);fade.addColorStop(0,'#050c08fd');fade.addColorStop(1,'#141d1d00');ctx.fillStyle=fade;ctx.fillRect(0,0,128,128);
 const shadow=new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false});
 const plane=new T.PlaneGeometry();
 const blob=(p,w)=>{const o=fit(p,plane,shadow,0,.025,0,w,w,1);o.rotation.x=-Math.PI/2;return o};
 scatter(plane,shadow,60,(o,i)=>{
  const [x,z,v]=trees[i];o.position.set(x-.43,.027,z+.63);o.rotation.x=-Math.PI/2;o.scale.set(6*v,6*v,1);
 });
 const covers=Array.from({length:11},(_,i)=>{
  const group=new T.Group();scene.add(group);blob(group,6.5);
  fit(group,stone,rock,0,.6,0,1.5,1.48,1.37).rotation.y=i;
  fit(group,stone,rock,.58,.38,.49,.78,.86,.82);
  return group;
 });
 const white=mat(0xffffe8),red=mat(0xd34725),gold=mat(0xf4b348),gun=mat(0x273643),teal=mat(0x08989b);
 const packs=Array.from({length:6},()=>{
  const g=new T.Group();scene.add(g);blob(g,2);
  fit(g,box,mat(0x168562),0,.42,0,1,.75,1);
  fit(g,box,white,0,.81,0,.17,.04,.68);fit(g,box,white,0,.815,0,.68,.04,.17);
  fit(g,box,new T.MeshBasicMaterial({color:0xb0ffcf,transparent:true,opacity:.62}),0,1.5,0,.055,2,.055);
  return g;
 });
 const wall=fit(scene,new T.CylinderGeometry(1,1,8,96,1,true),new T.MeshBasicMaterial({color:0x81cbff,transparent:true,opacity:.18,side:T.DoubleSide,depthWrite:false}),0,4,0);
 const border=fit(scene,new T.RingGeometry(.987,1,100),new T.MeshBasicMaterial({color:0xa6eeff,side:T.DoubleSide}),0,.05,0);border.rotation.x=-Math.PI/2;
 const steel=Forja.surface(keep,3);
 const pilots=Array.from({length:10},(_,i)=>{
  const r=PlayerRig.create(scene,keep,'runner',steel.map);
  r.root.scale.setScalar(Island.cfg.modelo.altura/1.92);
  const seen=new Set();
  r.root.traverse(o=>{
   if(!o.isMesh||seen.has(o.material))return;
   const m=o.material;seen.add(m);
   if(m.color.getHex()===0x168885){m.color.set(i?[0xb24d35,0x7d3848,0x995331][i%3]:0x087379);m.roughness=Island.cfg.tecido}
   if(m.metalness>.6){Object.assign(m,steel);m.metalness=.3;m.bumpMap=null}
  });
  const coat=i?red:teal;
  fit(r.head,ball,coat,0,.168,0,.12,.112,.134);
  fit(r.hips,box,coat,0,.34,.165,.37,.43,.18);
  fit(r.hips,box,gold,0,.38,.262,.32,.06,.04);
  fit(r.hips,box,gun,.23,.5,-.46,.12,.145,.66);
  fit(r.hips,box,gold,.23,.5,-.78,.09,.09,.16);
  r.shadow=blob(scene,2.8);
  if(i)fit(r.root,new T.OctahedronGeometry(.11),new T.MeshBasicMaterial({color:0xff724c}),0,2.23,0);
  return r;
 });
 const wing=new T.Group();scene.add(wing);
 for(const f of [-1,1]){
  const panel=fit(wing,box,teal,f*1.38,2.88,0,2.88,.11,1.03);panel.rotation.z=-f*.14;
  fit(wing,box,gold,f*2.66,2.72,0,.3,.18,1.1);
  fit(wing,box,gun,f*.49,2.16,0,.05,2,.05).rotation.z=-f*.32;
 }
 fit(wing,box,white,0,3.09,0,.46,.14,1.31);
 for(const f of [-1,1]){
  for(let i=1;i<=4;i++)fit(wing,box,i===4?gold:gun,f*i*.55,3.08-i*.077,0,.043,.135,1.05).rotation.z=-f*.14;
  fit(wing,box,gun,f*.29,1.93,0,.36,.064,.08);
 }
 const bullets=[],allied=new T.MeshBasicMaterial({color:0xa1f8ff}),hostile=new T.MeshBasicMaterial({color:0xff803b});
 let w,h;
 return function draw(s,dt){
  if(w!==canvas.clientWidth||h!==canvas.clientHeight){
   w=canvas.clientWidth;h=canvas.clientHeight;view.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
  }
  const p=s.p,alt=16*(s.air/180)**1.2;
  covers.forEach((o,i)=>o.position.set(s.cover[i].x,0,s.cover[i].z));
  packs.forEach((o,i)=>{const a=s.loot[i];o.visible=!!a&&!a.used;if(a)o.position.set(a.x,0,a.z)});
  wall.scale.set(s.radius,1,s.radius);border.scale.set(s.radius,s.radius,1);
  for(const a of s.actors){
   const r=pilots[a.id];r.root.visible=r.shadow.visible=a.hp>0;if(!a.hp)continue;
   r.root.position.set(a.x,a.id?0:alt,a.z);r.root.rotation.y=-a.dir;r.shadow.position.set(a.x-.14,.03,a.z+.16);
   const air=!a.id&&s.air>0;
   r.animate(dt,s.t/60,a.speed,0,false,air);
   if(!air){
    r.hips.position.y=Math.min(.96,r.hips.position.y);
    r.legs.forEach(({thigh,shin,boot},i)=>{
     const q=stride({cycle:a.walk/.99+i*.5,pace:Math.min(1,a.speed/3),height:r.hips.position.y-.115,offset:0});
     thigh.rotation.x=q.hip;shin.rotation.x=q.knee;boot.rotation.x=q.ankle;
    });
   }
   r.arms.forEach(({arm,elbow},i)=>{arm.rotation.x=air?2.62:i?1.11:1.37;elbow.rotation.x=air?.18:i?.84:.48});
  }
  wing.visible=!!s.air;wing.position.copy(pilots[0].root.position);wing.rotation.y=-s.yaw;
  while(bullets.length<s.shots.length)bullets.push(fit(scene,box,hostile,0,0,0,.086,.086,.78));
  bullets.forEach((o,i)=>{const b=s.shots[i];o.visible=!!b;if(b){o.material=b.owner?hostile:allied;o.position.set(b.x,1.42,b.z);o.rotation.y=Math.atan2(b.vx,b.vz)}});
  const dx=Math.sin(s.yaw),dz=-Math.cos(s.yaw),dist=5+alt*(.34+Math.max(0,.85-cam.aspect)*.61);
  cam.position.set(p.x-dx*dist,alt+3.24+alt*.32,p.z-dz*dist);
  cam.lookAt(p.x+dx*3,1.08+alt*.64,p.z+dz*3);
  for(const o of covers){
   const v=o.position.clone().sub(pilots[0].root.position),behind=v.x*dx+v.z*dz;
   o.visible=!!alt||!(behind<0&&behind>-dist&&Math.abs(v.x*dz-v.z*dx)<1.35);
  }
  sky.position.copy(cam.position);view.render(scene,cam);
 };
}
