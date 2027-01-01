(()=>{
 const T=THREE,$=q=>document.querySelector(q),cfg=MemoriaSal.aplicacao,canvas=$('canvas');
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.4));
 const scene=new T.Scene(),camera=new T.OrthographicCamera(),portrait=new T.PerspectiveCamera(32,1,.01,5);
 scene.background=new T.Color(0x183447);scene.fog=new T.FogExp2(0x28465b,.048);
 const m=+(location.hash.match(/WEB-008\/([012])$/)?.[1]||0);
 let s=Lunar.create(m),paused=false,watch=0,stamp='',time=0;
 Lunar.modes.forEach(([title],i)=>$('select').add(new Option(title,i,i===m,i===m)));
 $('select').onchange=e=>{location.hash='WEB-008/'+e.target.value;location.reload()};
 const light=new T.DirectionalLight(0xffdcbc,2.3);light.position.set(3,5,4);scene.add(light,new T.HemisphereLight(0xe8f4ff,0xb79183,1.45));
 const rim=new T.DirectionalLight(0x89dbff,2);rim.position.set(-3,3,-5);scene.add(rim);
 let seed=23;
 const random=()=>((seed=seed*16807%2147483647)/2147483647);
 const tile=document.createElement('canvas');tile.width=tile.height=256;
 const ctx=tile.getContext('2d');
 ctx.fillStyle='#9da4a8';ctx.fillRect(0,0,256,256);
 for(let j=0;j<28000;j++){
  ctx.fillStyle=random()<.5?'#fff3':'#13202a44';ctx.fillRect(random()*256,random()*256,random()*6,random()*3);
 }
 const tex=new T.CanvasTexture(tile);tex.wrapS=tex.wrapT=T.RepeatWrapping;
 const stone=new T.MeshStandardMaterial({color:0x475964,map:tex,bumpMap:tex,bumpScale:.045});
 const gold=new T.MeshStandardMaterial({color:0xc6995e,metalness:.35,roughness:.4});
 const glow=new T.MeshBasicMaterial({color:[0xffdc9c,0xb6f0cd,0xeeacb5][m]});
 function add(g,mat,x,y,z){
  const o=new T.Mesh(g,mat);o.position.set(x,y,z);scene.add(o);return o;
 }
 const box=new T.BoxGeometry();
 function block(x,y,z,w,h,d,mat=stone){const o=add(box,mat,x,y,z);o.scale.set(w,h,d);return o}
 for(let j=0;j<10;j++)for(let i=-9;i<=6;i++)block(i*1.01+j%2*.5,-.11,3-j,1,.2,.99);
 for(const radius of [2.1,2.16,2.6])add(new T.TorusGeometry(radius,.014,6,96),gold,0,0,0).rotation.x=Math.PI/2;
 add(new T.SphereGeometry(.79,48,32),glow,0,.72,-4);
 for(let i=0;i<3;i++)add(new T.TorusGeometry(.92+i*.12,.012,6,60),i===0?glow:gold,0,.72,-4);
 for(const side of [-1,1]){
  for(let j=0;j<4;j++){
   const x=side*(1.8+j*.96);
   block(x,1,-3,.46,3+random()*3,.6);
   for(const y of [.24,.44,1.8,2.05])block(x,y,-3,.58,.1,.71,gold);
  }
  for(let j=0;j<18;j++){
   const crystal=add(new T.OctahedronGeometry(1),j%4?stone:glow,side*(1.5+random()*2),.14,-1-random()*1.4);
   crystal.scale.set(.13,.2+random()*(m===1?1.2:.63),.13);crystal.rotation.z=side*random();
  }
 }
 const points=new T.BufferGeometry();
 points.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:600},()=>random()*9-4.5),3));
 const dust=new T.Points(points,new T.PointsMaterial({color:0xffdc9e,size:.019}));scene.add(dust);
 const flash=new T.PointLight(0xffad57,0,3);flash.position.set(0,1.3,1);scene.add(flash);
 const fighters=['hero','guardian'].map((role,id)=>{
  const rig=PlayerRig.create(scene,x=>x,role,tex);
  rig.root.scale.setScalar((id?1.09:1)*cfg.modelo.altura/1.866);
  rig.root.rotation.y=id?2.01:-2.01;
  rig.root.traverse(o=>{if(o.material?.roughness===.95)o.material.roughness=cfg.tecido.rugosidade});
  const shadow=add(new T.CircleGeometry(.54,40),new T.MeshBasicMaterial({color:0x08141c,transparent:true,opacity:.56}),0,.013,0);shadow.rotation.x=-Math.PI/2;shadow.scale.y=.57;
  return {rig,face:saltFace(rig,id),shadow};
 });
 function draw(dt){
  const still=!Palco.motion,t=still?0:time;
  flash.intensity=still?0:Math.max(s.pain,s.hit)*2.4;
  dust.position.y=Math.sin(t*.52)*.35;
  fighters.forEach(({rig,face,shadow},id)=>{
   const pain=id?s.hit:s.pain,guard=+(!id&&s.guard>0);
   const phase=id?(s.recovery>0?.67+.33*(1-s.recovery/.32):s.status==='fight'?Math.min(1,Math.max(0,1-s.clock/.74)*.67):0):s.action?1-s.action/s.duration:0;
   const pose=duelPose({pain,phase,guard});
   const joy=+(['loot','won'].includes(s.status)?!id:s.status==='lost'&&id===1);
   const focus=Math.min(1,pose.wind+pose.reach+guard*.74+(s.status==='fight'?.24:0));
   rig.animate(still?0:dt,t,0,pose.reach,guard);
   const dir=id?-1:1;
   rig.arms[1].palm.children.at(-1).scale.y=1+(id?s.level-1:s.power/9)*.12;
   rig.arms[0].palm.children.at(-1).scale.setScalar(1+(id?s.level-1:s.armor/6)*.085);
   rig.root.position.x=shadow.position.x=dir*(-.97+pose.offset);
   rig.hips.rotation.y=pose.twist*.69;
   rig.hips.rotation.x=pose.back*.29-pose.reach*.17;
   rig.legs[1].thigh.rotation.x+=pose.reach*.28;
   rig.arms[1].arm.rotation.x+=.45+pose.wind*1.48-pose.reach*1.27;
   rig.arms[1].elbow.rotation.x+=.44-pose.reach*.71;
   rig.arms[1].arm.rotation.z=.117+.17+pose.wind*.36;
   rig.arms[0].arm.rotation.x+=.36;
   face(t,pain,focus,joy,dt,still);
  });
  const w=canvas.clientWidth,h=canvas.clientHeight,small=w/h<1.45;
  if(renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
  const size=Math.max(3.45,(small?4.45:6.1)*h/w),x=small?0:-.105*size*w/h,y=small?1.65:1;
  camera.position.set(x,y+2.55,8);camera.lookAt(x,y,0);
  Object.assign(camera,{left:-size*w/h/2,right:size*w/h/2,top:size/2,bottom:-size/2,near:.01,far:40});camera.updateProjectionMatrix();
  renderer.setViewport(0,0,w,h);renderer.setScissorTest(false);renderer.render(scene,camera);
  const box=$('#portrait'),a=box.offsetLeft,b=h-box.offsetTop-box.offsetHeight;
  renderer.setScissorTest(true);renderer.setScissor(a,b,box.offsetWidth,box.offsetHeight);renderer.setViewport(a,b,box.offsetWidth,box.offsetHeight);
  const rig=fighters[watch].rig,target=rig.head.localToWorld(new T.Vector3(0,.123,0));
  const eye=new T.Vector3(watch?.115:-.115,.009,-.63).applyQuaternion(rig.root.quaternion);
  portrait.position.copy(target).add(eye);portrait.lookAt(target);portrait.aspect=box.offsetWidth/box.offsetHeight;portrait.updateProjectionMatrix();
  renderer.render(scene,portrait);
 }
 function input(i){
  if(paused)return;
  if(['lost','won'].includes(s.status))s=Lunar.create(m);
  else Lunar.play(s,i);
  ui();
 }
 function ui(){
  const state=paused?'pause':s.status;
  if(stamp!==state){
   stamp=state;
   const labels={ready:['Entrar na arena'],fight:['1 · Corte','2 · Defesa','3 · Golpe forte'],loot:['Espada +9','Armadura +6','Cura +45'],won:['Jogar de novo'],lost:['Tentar de novo'],pause:['Continuar']};
   $('nav').replaceChildren();
   labels[state].forEach((l,i)=>{const b=document.createElement('button');b.textContent=l;b.onclick=()=>paused?pause():input(i);$('nav').append(b)});
   if(state==='won')try{localStorage.setItem('r7.medal.WEB-008-'+m,'1')}catch{}
  }
  const text=(sel,v)=>{if($(sel).textContent!==v)$(sel).textContent=v};
  text('#msg',paused?'Pausa · Use 1, 2 e 3 ou toque nos botões.':s.message);
  text('#bag','Lacre '+s.level+'/3　 ·　 Espada +'+s.power+'　 ·　 Armadura +'+s.armor);
  text('#warning',state==='fight'?'Ataque em '+s.clock.toFixed(1)+' s':Lunar.modes[m][0]);
  $('#warning').classList.toggle('danger',state==='fight'&&s.clock<.72);
  document.querySelectorAll('progress').forEach((el,i)=>{
   el.max=i===2?s.max:100;el.value=[s.hp,s.energy,s.foe][i];
   el.previousElementSibling.textContent=Math.floor(el.value);
  });
 }
 function pause(){paused=!paused;$('#pause').textContent=paused?'Retomar':'Pausa';ui()}
 $('#pause').onclick=pause;$('#reset').onclick=()=>{s=Lunar.create(m);if(paused)pause();ui()};
 $('#switch').onclick=()=>{watch=1-watch;$('#portrait span').textContent=watch?'VIGIA':'ÍRIA';$('#switch').textContent=watch?'Ver Íria':'Ver rival'};
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused&&s.status==='fight')pause()});
 onkeydown=e=>{if(e.repeat||$('dialog[open]'))return;if(e.key==='p')pause();if(/^[123]$/.test(e.key))$('nav').children[e.key-1]?.click()};
 let last=performance.now(),acc=0;
 function frame(now){
  const dt=Math.min(.15,(now-last)/1000);last=now;
  if(!paused&&!$('dialog[open]')){
   acc+=dt;time+=dt;
   while(acc>=cfg.passo){Lunar.tick(s,cfg.passo);acc-=cfg.passo}
   ui();draw(dt);
  }
  requestAnimationFrame(frame);
 }
 ui();requestAnimationFrame(frame);
})();
