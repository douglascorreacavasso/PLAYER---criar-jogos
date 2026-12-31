'use strict';
function court(canvas){
 const T=THREE,renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(35,1,.1,45),keep=o=>o;
 const kit=Atelier.kit(keep),pool=[],mat=(params)=>new T.MeshStandardMaterial(params);
 const links=document.createElement('canvas');links.width=links.height=256;
 const ctx=links.getContext('2d');ctx.fillStyle='#242834';ctx.fillRect(0,0,256,256);
 for(let y=0;y<=256;y+=8)for(let x=-8;x<=256;x+=16){
  const xx=x+(y%16?8:0);
  ctx.beginPath();ctx.ellipse(xx,y,6,4,y%16?.53:-.53,0,Math.PI*2);
  ctx.lineWidth=2.6;ctx.strokeStyle='#767778';ctx.stroke();
  ctx.beginPath();ctx.arc(xx,y,5,3.6,5.3);ctx.lineWidth=1;ctx.strokeStyle='#ded8be';ctx.stroke();
 }
 const mail=new T.CanvasTexture(links);mail.anisotropy=8;
 const floor=mat({...Forja.surface(keep,0,5,3),color:0xb8bbc4});
 const granite=mat({...Forja.surface(keep,1,1,2),color:0xa8a6a4});
 const lip=mat({...Forja.surface(keep,2,2,1),color:0xb6a68a});
 const trim=mat({...kit.steel,color:0xe8aa52,metalness:.32});
 const box=new T.BoxGeometry();
 function mesh(g,m,x,y,z){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);o.receiveShadow=true;scene.add(o);return o;
 }
 function slab(m,x,y,z,w,h,d){const o=mesh(box,m,x,y,z);o.scale.set(w,h,d);return o}
 slab(floor,0,-.13,0,13,.26,6.6);
 for(let i=-6;i<=6;i++){
  slab(granite,i,.16,-2.9,.985,.32,.52);
  slab(lip,i,.355,-2.9,.99,.075,.57);
  for(const z of [-1.99,1.99])slab(trim,i,.003,z,.97,.006,.019);
 }
 for(const x of [-5.6,-3.6,3.6,5.6]){
  const h=Math.abs(x)>4?4.7:2.96;
  mesh(new T.CylinderGeometry(.24,.31,h,12),granite,x,h/2,-2.87);
  for(const y of [.48,.67,h-.26,h])slab(lip,x,y,-2.87,.78,.16,.78);
  for(const y of [.8,h-.4])mesh(new T.CylinderGeometry(.31,.31,.064,16),trim,x,y,-2.87);
  const torch=new T.PointLight(0xff8a44,2.6,2.6);torch.position.set(x,1.62,-2.25);scene.add(torch);
  // Pierced brass lantern, inset glass and a wall bracket.
  slab(trim,x,1.35,-2.5,.07,.055,.37);
  mesh(new T.CylinderGeometry(.083,.072,.31,8),new T.MeshBasicMaterial({color:0xffdd98}),x,1.6,-2.36);
  for(const y of [1.42,1.78])mesh(new T.CylinderGeometry(.116,.115,.046,8),trim,x,y,-2.36);
  mesh(new T.ConeGeometry(.145,.145,8),trim,x,1.87,-2.36);
  for(let j=0;j<6;j++)slab(trim,x+.092*Math.sin(j*Math.PI/3),1.6,-2.36+.092*Math.cos(j*Math.PI/3),.014,.36,.014);

 }
 const ring=mesh(new T.RingGeometry(.49,.51,64),new T.MeshBasicMaterial({color:0x6afbea}),0,.01,0);
 ring.rotation.x=-Math.PI/2;
 const sun=new T.DirectionalLight(0xffe5bf,2.45);
 sun.position.set(-4,6,3);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
 Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5});sun.shadow.normalBias=.009;
 const rim=new T.DirectionalLight(0x92ceff,2.8);rim.position.set(1,3,-4);
 scene.add(sun,rim,new T.HemisphereLight(0xfffaff,0xad927f,1.65));
 function get(role,side){
  let r=pool.find(r=>!r.root.visible&&r.role===role&&r.side===side);
  if(!r){
   r=Atelier.create(scene,keep,kit,role,side,role);Object.assign(r,{role,side});pool.push(r);
   r.root.traverse(o=>{
    if(!o.isMesh||o.material.color.getHex()!==0x121922)return;
    Object.assign(o.material,{map:mail,bumpMap:mail,bumpScale:.006,metalness:.42,roughness:.54});
    o.material.color.set(0x8a969d);
   });
   r.warning=mesh(new T.RingGeometry(.43,.49,48),new T.MeshBasicMaterial({color:0xff6337}),0,.012,0);
   r.warning.rotation.x=-Math.PI/2;
  }
  r.root.visible=true;return r;
 }
 return function draw(s,dt,t){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(cam.aspect!==w/h||canvas._w!==w){canvas._w=w;cam.aspect=w/h;cam.updateProjectionMatrix();renderer.setSize(w,h,false)}
  rim.color.set(s.group?0xffaf56:0x92ceff);sun.color.set(s.group?0xffdfa6:0xd2e6ff);
  for(const r of pool)r.root.visible=r.warning.visible=false;
  const cast=[s.p,...s.foes];
  for(const a of cast){
   const enemy=a!==s.p,r=get(a.role,+enemy);
   const phase=a.wind?.52*(1-a.wind/(enemy?a.total:10)):a.swing>0?1-.48*a.swing/12:-1;
   r.pose(dt,t,a.speed,phase,a.hurt/16);
   r.root.position.set(a.x,0,a.z);r.root.rotation.y=a.yaw+Math.PI;
   if(!enemy){
    ring.position.set(a.x,.012,a.z);ring.material.color.set(s.guard>=0?0xffd763:0x6afbea);
    if(s.guard>=0){r.arms[0].arm.rotation.x+=.48;r.hips.position.y-=.05}
    if(s.dash)r.hips.position.y-=.14*Math.sin(Math.PI*s.dash/13);
   }else if(a.wind){
    r.warning.visible=true;r.warning.position.set(a.x,.012,a.z);
    r.warning.material.color.set(a.wind<=10?0xffed95:0xff5730);
    r.warning.scale.setScalar(1+a.wind/a.total);
   }
   const pace=Math.min(1,a.speed/1.9);
   r.hips.position.y=Math.min(r.hips.position.y,.977-.025*pace);
   r.legs.forEach(({thigh,shin,boot},j)=>{
    const q=stride({cycle:a.walk*(a.dir||1)+j*.5,pace,height:r.hips.position.y-.115,offset:(j?-.095:.095)*(1-pace)});
    thigh.rotation.x=q.hip;shin.rotation.x=q.knee;boot.rotation.x=q.ankle;
   });
  }
  const xs=cast.map(a=>a.x),zs=cast.map(a=>a.z),mid=(Math.max(...xs)+Math.min(...xs))/2;
  const z=Math.max(...zs),focus=(z+Math.min(...zs))/2;
  const d=Math.max(s.time?4.9:5.8,(Math.max(...xs)-Math.min(...xs)+2.1)*1.84/cam.aspect);
  cam.position.set(mid,2.02+d*.105,z+d);cam.lookAt(mid,s.time?.99:.76,focus);
  renderer.render(scene,cam);
 };
}
