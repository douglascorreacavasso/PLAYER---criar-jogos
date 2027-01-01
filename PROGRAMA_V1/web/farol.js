'use strict';
(async()=>{
 await Forja.ready;
 const T=THREE,$=v=>document.querySelector(v),canvas=$('canvas'),mode=$('select');
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true}),scene=new T.Scene(),camera=new T.PerspectiveCamera(64,1,.04,140);
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));scene.add(camera);
 scene.fog=new T.FogExp2(0xf5c79f,.021);
 const key=new T.DirectionalLight(0xffcf99,2.4);key.position.set(9,7,-4);scene.add(key,new T.HemisphereLight(0xffeeeb,0x7495af,1.55));
 const material=(color,opts={})=>new T.MeshStandardMaterial({color,...opts});
 const metal=material(0x485260,{...Forja.surface(x=>x,3),metalness:.38}),stone=material(0x928979,Forja.surface(x=>x,2,4,3));
 const enamel=Forja.surface(x=>x,2,2,1);
 const red=material(0xb64228,enamel),brass=material(0xcf8c3f),white=material(0xe9e4cf,enamel),light=new T.MeshBasicMaterial({color:0xffebac});
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,20,12);
 function mesh(p,g,m,x,y,z,a=1,b=a,c=a){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(a,b,c);p.add(o);return o}
 const box=(p,m,...args)=>mesh(p,cube,m,...args);
 const tube=(p,m,x,y,z,r,h,top=1)=>mesh(p,new T.CylinderGeometry(r*top,r,h,24),m,x,y,z);
 const sea=mesh(scene,new T.PlaneGeometry(200,200,90,90),material(0x386270,{flatShading:true,roughness:.41}),0,-1.7,-25);
 sea.rotation.x=-Math.PI/2;
 const pos=sea.geometry.attributes.position;
 for(let i=0;i<pos.count;i++)pos.setZ(i,.19*Math.sin(i*41)+.1*Math.cos(i*.34));
 const rock=material(0x615761,{...Forja.surface(x=>x,1,3,2),flatShading:true});
 for(let i=0;i<35;i++){
  const peak=mesh(scene,new T.IcosahedronGeometry(1,1),rock,Math.sin(i*31)*55,-3,-44-i%6,5+i%6,3+i%9,6);
  peak.rotation.z=Math.sin(i*3)*.7;
 }
 const mist=new T.MeshBasicMaterial({color:0xffdca3,transparent:true,opacity:.42});
 const foam=Array.from({length:64},(_,i)=>mesh(scene,ball,mist,Math.sin(i*3.7)*6+5,-1.45,-6-i*.48,.22+.49*Math.sin(i)**2,.013,.056));

 mesh(scene,ball,light,16,10,-68,4);
 box(scene,stone,0,-.4,0,11,.8,7);
 for(const x of [-5,5]){
  for(const z of [-3,-1,1,3])box(scene,metal,x,.55,z,.13,1.1,.13);
  for(const y of [.55,1.1])box(scene,brass,x,y,0,.08,.07,7);
  box(scene,brass,x*.91,.01,0,.09,.012,7);
 }
 for(let x=-5;x<=5;x+=2)box(scene,metal,x,.38,-3.4,.09,.76,.09);
 box(scene,metal,0,.76,-3.4,10,.06,.07);
 const tower=new T.Group();scene.add(tower);tower.position.set(9,-2,-18);
 tube(tower,stone,0,1,0,4,2,.68);
 for(let i=0;i<5;i++)tube(tower,i%2?red:white,0,2.95+i*1.9,0,1.96-i*.16,1.9,1-.16/(1.96-i*.16));
 tube(tower,metal,0,11.6,0,1.65,.25);tube(tower,light,0,12.5,0,.9,1.65);
 for(let i=0;i<8;i++)tube(tower,metal,Math.sin(i*.785),12.5,Math.cos(i*.785),.06,1.75);
 tube(tower,red,0,13.8,0,1.52,1,.05);
 for(const y of [2.2,4.1,6,7.9,9.8]){
  const r=1.96-(y-2.2)*.084;
  box(tower,metal,0,y+.62,r-.04,.42,.76,.12);
  box(tower,light,0,y+.62,r+.025,.28,.62,.035);
  box(tower,metal,0,y+.62,r+.05,.04,.62,.03);
 }
 for(let i=0;i<16;i++)tube(tower,metal,Math.sin(i*Math.PI/8)*1.56,12,Math.cos(i*Math.PI/8)*1.56,.027,.76);
 mesh(tower,new T.TorusGeometry(1.56,.04,8,40),metal,0,12.38,0).rotation.x=Math.PI/2;
 const gun=new T.Group();camera.add(gun);
 box(gun,metal,0,0,0,.18,.19,.58);box(gun,brass,0,.08,-.16,.16,.08,.28);
 box(gun,metal,0,.14,-.14,.08,.06,.15);box(gun,light,0,.14,-.06,.04,.02,.01);
 for(let i=0;i<6;i++)box(gun,red,0,.03,.02+i*.04,.19,.11,.014);
 const grip=material(0x222a33,{...Forja.surface(x=>x,0),roughness:.75});
 for(const d of [-1,1]){
  box(gun,grip,d*.083,.084,.094,.033,.065,.27);
  box(gun,brass,d*.083,.119,.094,.017,.008,.26);
  for(let i=0;i<5;i++)mesh(gun,ball,metal,d*.083,.125,.19-i*.047,.006);
 }
 const sight=mesh(gun,new T.TorusGeometry(.042,.009,10,32),metal,0,.176,-.11);
 box(gun,red,0,.146,-.11,.006,.026,.01);
 for(let i=0;i<8;i++)box(gun,grip,0,.104,.22-i*.033,.108,.018,.016);
 const trail=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),new T.LineBasicMaterial({color:0xffdda0,transparent:true}));
 camera.add(trail);
 let tracer=0;
 const bots=Array.from({length:4},()=>{
  const g=new T.Group();scene.add(g);
  mesh(g,ball,red,0,0,0,.63,.52,.52);mesh(g,ball,metal,0,0,.32,.44,.36,.32);mesh(g,ball,light,0,0,.57,.22);
  for(const f of [-1,1]){
   box(g,metal,f*.66,0,0,.62,.14,.2);tube(g,brass,f*.95,.08,0,.28,.23);
   tube(g,metal,f*.95,.22,0,.43,.045);
  }
  return g;
 });
 let s,run=false,keys=new Set(),mx=0,mz=0,ax=0,ay=0,shot=false,acc=0;
 Farol.modes.forEach((v,i)=>mode.add(new Option(v,i)));
 function stop(title,label){
  dirty=true;
  run=false;keys.clear();mx=mz=ax=ay=acc=0;shot=false;
  $('#brief').hidden=false;$('footer').hidden=true;$('h1').textContent=title;$('#start').textContent=label;$('#pause').hidden=true;
 }
 function load(){
  const m=Number(location.hash.split('/')[1]);s=Farol.start([1,2].includes(m)?m:0);mode.value=s.m;
  $('#campaign').href='campanhas.html#WEB-003/'+s.m;
  $('p').textContent='Proteja o sinal para guiar os barcos de volta. Intercepte '+s.goal+' drones antes que cinco atravessem o cais. '+['Cada disparo consome uma carga.','A tempestade acelera os drones.','Acerte o núcleo com apenas 18 disparos.'][s.m];
  stop('Farol de Sal','Iniciar');
 }
 let dirty=true;onhashchange=load;load();mode.onchange=()=>location.hash='WEB-003/'+mode.value;
 $('#start').onclick=()=>{if(s.end)load();run=true;$('#brief').hidden=true;$('footer').hidden=false;$('#pause').hidden=false;$('#start').blur()};
 function pause(){if(run)stop('Pausa','Continuar')}
 $('#pause').onclick=pause;$('.pl-options').addEventListener('click',pause);window.onblur=pause;
 window.onkeydown=e=>{if(e.code==='Escape')pause();if(!run||e.target===mode)return;if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();keys.add(e.code);if(e.code==='Space')shot=true};
 window.onkeyup=e=>keys.delete(e.code);
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);if(e.pointerType==='mouse')shot=true};
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){ax+=e.movementX*.004;ay-=e.movementY*.004}};
 const pad=$('#move');
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);pad.onpointermove(e)};
 pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId)){const r=pad.getBoundingClientRect();mx=(e.clientX-r.x-r.width/2)/25;mz=(e.clientY-r.y-r.height/2)/25}};
 pad.onlostpointercapture=()=>{mx=mz=0};
 $('#fire').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);shot=true;keys.add('fire')};
 $('#fire').onlostpointercapture=()=>keys.delete('fire');
 $('#reload').onclick=()=>{if(run&&!s.reload&&s.ammo<9)s.reload=62};
 let last=performance.now(),w,h;
 function frame(now){
  const dt=Math.min(.15,(now-last)/1000);last=now;
  if(w!==innerWidth||h!==innerHeight){w=innerWidth;h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true}
  if(run){
   acc+=dt;dirty=true;
   const held=k=>+keys.has(k);
   while(acc>=1/60&&!s.end){
    Farol.step(s,{x:mx+held('KeyD')-held('KeyA'),z:mz+held('KeyS')-held('KeyW'),yaw:ax+.019*(held('ArrowRight')-held('ArrowLeft')),pitch:ay+.017*(held('ArrowUp')-held('ArrowDown')),fire:shot||held('fire')||held('Space'),reload:held('KeyR')});
    ax=ay=0;shot=false;acc-=1/60;
    if(s.wait===(s.m===2?23:11))tracer=6;else if(tracer)tracer--;
    if(s.hit)Palco.burst(w/2,h/2,58);
   }
   if(s.end){
    if(s.life>0&&s.kills===s.goal)try{localStorage.setItem('r7.medal.WEB-003-'+s.m,'1')}catch{}
    stop(s.end,'Jogar de novo');
   }
  }
  if(dirty){
   if(Palco.motion){
    foam.forEach((o,i)=>{o.position.y=-1.5+.11*Math.cos(s.t*.046+i);o.scale.x=.36+.25*Math.sin(i+s.t*.024)});
    for(let i=0;i<pos.count;i++)pos.setZ(i,.17*Math.sin(i*41+s.t*.021)+.11*Math.cos(i*.34+s.t*.017));
    pos.needsUpdate=true;
   }
   camera.position.set(s.x,1.6,s.z);camera.rotation.set(s.pitch,-s.yaw,0,'YXZ');
   gun.position.set(Math.min(.26,.25*w/h),-.27,-.62+(Palco.motion?s.wait*.002:0));
   gun.rotation.x=s.reload?-.6:0;trail.visible=!!tracer&&Palco.motion&&run;
   trail.material.opacity=tracer/7;
   const points=trail.geometry.attributes.position;
   points.setXYZ(0,gun.position.x,-.18,-1);points.setXYZ(1,0,0,-16);points.needsUpdate=true;
   gun.visible=run;$('#aim').hidden=!run;
   bots.forEach((g,i)=>{const a=s.enemies[i];g.visible=!!a;if(a){g.position.set(a.x,a.y,a.z);g.lookAt(camera.position);g.rotation.z=.16*Math.sin(s.t*.032+a.n)}});
   $('#hud').textContent=s.kills+'/'+s.goal+'  ·  '+s.life+' vidas  ·  '+(s.m===2?18-s.shots:s.ammo)+' cargas';
   $('#status').textContent=run?(s.reload?'Recarregando…':s.impact?'Sinal atingido':''):'';
   $('#aim').style.borderColor=s.wait?'#ffba74':'white';
   renderer.render(scene,camera);dirty=false;
  }
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
})().catch(e=>{document.querySelector('h1').textContent='Verifique o WebGL';console.error(e)});
