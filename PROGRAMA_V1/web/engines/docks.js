'use strict';
function docks(canvas){
 const T=THREE,P=EstudoCais.parametros_experimentais;
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
 renderer.setPixelRatio(Math.min(1.65,devicePixelRatio));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(33,1,.1,40);
 const mat=o=>new T.MeshStandardMaterial(o),keep=x=>x;
 const geo=new T.SphereGeometry(1,28,18);
 function mesh(parent,g,m,x,y,z,w=1,h=w,d=w){
  const o=new T.Mesh(g,m);parent.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);o.receiveShadow=o.castShadow=true;return o;
 }
 const oval=(p,m,...xyz)=>mesh(p,geo,m,...xyz);
 function fabric(base){
  const n=P.trama,arrays=[0,1,2].map(()=>new Uint8Array(n*n*4));
  const tile=Array.from({length:1024},(_,i)=>textile({x:i%32,y:i>>5,base}));
  for(let i=0;i<n*n;i++){
   const {tone,r,g,b,rough}=tile[(i%32)+32*((i/n|0)%32)];
   const v=tone-12+Math.round(10*Math.sin(i/n*.32+Math.sin(i%n*.032)));
   arrays[0].set([v,v,v,255],4*i);arrays[1].set([r,g,b,255],4*i);arrays[2].set([rough,rough,rough,255],4*i);
  }
  const [map,normalMap,roughnessMap]=arrays.map(a=>{
   const t=new T.DataTexture(a,n,n);t.generateMipmaps=true;t.minFilter=T.LinearMipMapLinearFilter;t.magFilter=T.LinearFilter;
   t.anisotropy=Math.min(P.anisotropia,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t;
  });
  map.colorSpace=T.SRGBColorSpace;
  return {map,normalMap,normalScale:new T.Vector2(.45,.45),roughnessMap,roughness:1};
 }
 const cloth=fabric(P.tecido),hide=fabric(P.couro),sole=mat({color:0x19171a,roughness:P.borracha});
 const ivory=mat({...cloth,color:0xffeed1}),coal=mat({...cloth,color:0x182032});
 const cube=new T.BoxGeometry(),steel=mat({...Forja.surface(keep,3),color:0x989499,metalness:.43});
 const ground=mat({...Forja.surface(keep,2,9,7),color:0x716660});
 const dock=new T.Group(),gym=new T.Group();scene.add(dock,gym);
 mesh(dock,cube,ground,5,-.1,4.5,24,.2,15);
 for(let x=-6;x<17;x+=2){
  mesh(dock,cube,steel,x,.41,-2.2,.055,.82,.055);
  mesh(dock,cube,mat({color:0xd5983e}),x,.002,-1.52,1.3,.003,.044);
 }
 for(const y of [.4,.82])mesh(dock,cube,steel,5,y,-2.2,24,.037,.037);
 mesh(gym,cube,mat({...Forja.surface(keep,2,4,6),color:0x505260}),0,-.1,5,13,.2,15);
 for(const x of [-2.65,2.65])mesh(gym,cube,coal,x,.75,-1.68,.18,1.5,.18);
 for(let j=0;j<4;j++)mesh(gym,cube,j%2?ivory:mat({color:0x962829}),0,.32+j*.32,-1.65,5.4,.037,.036);
 const sun=new T.DirectionalLight(0xffdfbc,2.5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
 Object.assign(sun.shadow.camera,{left:-5,right:5,top:4,bottom:-4});sun.shadow.normalBias=.006;
 const rim=new T.DirectionalLight(0xff9f53,3.4);rim.position.set(2,3,-4);
 scene.add(sun,sun.target,rim,new T.HemisphereLight(0xe2f1ff,0xb2827a,1.42));
 function fighter(style){
  const rig=PlayerRig.create(scene,keep,'runner',cloth.map),{root,hips,legs,arms,head}=rig,chest=hips.children[0];
  root.traverse(o=>{if(o.isMesh)o.visible=false});
  const skin=mat({color:[0x995132,0xb97048,0x673927][style],roughness:.61});
  const jersey=mat({...cloth,color:[0x06858a,0xc53d2a,0xe29a29][style]}),glove=mat({...hide,color:[0x106fa1,0xb8241c,0x452d38][style]});
  root.scale.set(...[[1,.98,1],[1.09,1.03,1.1],[.94,.94,.96]][style]);
  function form(p,m,levels){
   const pts=levels.map(([y,r])=>new T.Vector2(r,y));
   return mesh(p,new T.LatheGeometry(pts,40),m,0,0,0);
  }
  const torso=form(chest,jersey,[[-.06,.19],[.05,.18],[.12,.17],[.14,.183],[.17,.175],[.29,.202],[.4,.245],[.48,.226],[.55,.157],[.57,.08]]);
  torso.scale.z=.69;
  form(chest,ivory,[[.537,.169],[.553,.146]]).scale.z=.71;
  form(chest,jersey,[[.547,.153],[.558,.111],[.573,.1]]).scale.z=.8;
  oval(chest,skin,0,.582,-.001,.068,.138,.063);
  form(chest,ivory,[[.014,.194],[.068,.188]]).scale.z=.75;
  for(const f of [-1,1]){
   for(let j=0;j<2;j++){
    const path=new T.CatmullRomCurve3([[.07,.18],[.18,.18],[.3,.21],[.4,.244],[.49,.216]].map(([y,w])=>new T.Vector3(f*w,y,(j?-.024:.006))));
    mesh(chest,new T.TubeGeometry(path,20,.006,6,false),ivory,0,0,0);
   }
   oval(head,skin,f*.092,.097,.006,.02,.038,.021);
  }
  head.position.set(0,.644,-.025);
  oval(head,skin,0,.106,0,.094,.129,.108);
  oval(head,skin,0,.039,-.017,.084,.077,.09);
  oval(head,skin,0,.083,-.104,.018,.033,.024);
  oval(head,skin,0,.017,-.069,.061,.049,.046);
  oval(head,sole,0,.038,-.11,.031,.004,.007);
  oval(head,skin,0,.026,-.109,.036,.009,.007);
  oval(head,skin,0,-.009,-.051,.061,.028,.043);
  oval(head,glove,0,.171,.008,.108,.086,.126);
  oval(head,jersey,0,.153,-.026,.11,.029,.104);
  for(const f of [-1,1]){
   oval(head,glove,f*.091,.103,.015,.029,.084,.067);
   oval(head,sole,f*.035,.107,-.099,.023,.006,.007);
   oval(head,sole,f*.037,.121,-.099,.029,.006,.008).rotation.z=f*.19;
  }
  for(const {arm,elbow,palm} of arms){
   oval(arm,skin,0,-.165,0,.076,.212,.078);
   oval(arm,jersey,0,-.025,0,.102,.117,.116);
   oval(elbow,skin,0,-.014,0,.061,.078,.062);
   form(elbow,skin,[[-.28,.043],[-.19,.049],[-.102,.068],[-.066,.068],[0,.06]]);
   oval(arm,skin,0,-.19,-.038,.059,.107,.05);
   form(elbow,ivory,[[-.28,.056],[-.176,.068]]);
   oval(palm,glove,0,-.074,0,.092,.127,.103);
   oval(palm,glove,-.052,-.052,-.065,.05,.064,.043);
   form(palm,glove,[[-.044,.079],[.023,.07]]);
  }
  for(const {thigh,shin,boot} of legs){
   oval(thigh,skin,0,-.25,0,.092,.249,.102);
   form(thigh,coal,[[-.34,.114],[-.27,.115],[-.15,.122],[.028,.108]]);
   form(thigh,jersey,[[-.345,.116],[-.306,.117]]);
   oval(shin,skin,0,-.017,0,.072,.084,.079);
   form(shin,skin,[[-.39,.046],[-.292,.055],[-.18,.077],[-.124,.079],[-.057,.067],[0,.069]]);
   oval(shin,skin,0,-.168,.035,.065,.118,.063);
   form(shin,ivory,[[-.47,.057],[-.26,.068]]);
   for(let i=0;i<2;i++)form(shin,jersey,[[-.31+i*.025,.07],[-.298+i*.025,.07]]);
   oval(boot,glove,0,-.05,-.074,.074,.053,.151);
   oval(boot,sole,0,-.094,-.072,.076,.022,.155);
   oval(boot,glove,0,-.004,-.007,.075,.085,.088);
   oval(boot,glove,0,-.024,-.087,.065,.046,.079);
   for(const sign of [-1,1])for(let i=0;i<3;i++)oval(boot,ivory,sign*.067,-.044,-.058-i*.021,.006,.03,.006).rotation.x=.4;
   for(let j=0;j<4;j++)oval(boot,ivory,0,.044-j*.009,-.041-j*.025,.052,.006,.008);
  }
  return {...rig,chest,blend:0};
 }
 const pool=[0,1,2].map(fighter);
 return (s,dt,t,paint)=>{
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(canvas._w!==w||canvas._h!==h){canvas._w=w;canvas._h=h;cam.aspect=w/h;cam.updateProjectionMatrix();renderer.setSize(w,h,false)}
  gym.visible=!!s.i;dock.visible=!s.i;
  pool.forEach(r=>r.root.visible=false);
  const cast=[s.p,...s.foes];
  for(const a of cast){
   const r=pool[a.style],act=a.action;
   r.root.visible=true;r.root.position.set(a.x,0,a.z);r.root.rotation.y=-a.dir*Math.PI/2;
   const q=boxing({...(act||{tick:0,wind:1,recover:1}),prev:r.blend,target:+a.guard,rate:P.guarda,seconds:dt});
   r.blend=q.guard;
   const ext=q.extension,wind=act&&act.tick<act.wind?Math.sin(Math.PI*act.tick/act.wind):0;
   const hurt=a.stun/7;
   r.hips.position.y=.938+.009*Math.sin(t*4)-.05*q.guard-.045*wind;
   r.hips.position.z=.093*hurt-.105*ext+.045*wind;
   r.chest.rotation.x=-.085+.26*hurt-.13*ext;
   r.chest.rotation.y=(act?.strong?-1:1)*(-.27-.47*wind+.94*ext);
   r.head.rotation.y=-r.chest.rotation.y*.86;
   r.head.rotation.x=-.19+hurt*.25;
   r.arms.forEach(({arm,elbow},j)=>{
    const active=j===(act?.strong?0:1);
    arm.rotation.x=active?q.shoulder-.31*wind:.69+q.guard*.35;
    elbow.rotation.x=active?q.elbow:1.99+.42*q.guard;
    arm.rotation.z=(j?1:-1)*(.15+.29*wind);
   });
   r.legs.forEach(({thigh,shin,boot},j)=>{
    const pace=Math.min(1,(a.speed||0)/1.5);
    const k=stride({cycle:a.walk/.84+j*.5,pace,height:r.hips.position.y-.115,offset:(j?-.186:.186)*(1-pace)});
    thigh.rotation.x=k.hip;shin.rotation.x=k.knee;boot.rotation.x=k.ankle;
   });
  }
  const xs=cast.map(a=>a.x),mid=(Math.max(...xs)+Math.min(...xs))/2;
  const distance=Math.max(s.time?(h<500?5.25:4.65):5.2,(Math.max(...xs)-Math.min(...xs)+(cam.aspect<.8?1.12:1.5))*1.84/cam.aspect);
  cam.position.set(mid,1.41+(s.i?0:.76),distance+Math.max(...cast.map(a=>a.z)));cam.lookAt(mid,s.time?.98:.77,0);
  sun.position.set(mid-3,5,3);sun.target.position.x=mid;
  renderer.render(scene,cam);
  if(paint)paint(({x,y,z})=>{
   const v=new T.Vector3(x,y,z).project(cam);
   return [(v.x+1)*w/2,(1-v.y)*h/2];
  });
 };
}
