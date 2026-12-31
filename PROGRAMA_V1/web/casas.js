'use strict';
(async()=>{
const A=Order,T=THREE,$=q=>document.querySelector(q),canvas=$('canvas'),select=$('select');
await Forja.ready;
const renderer=new T.WebGLRenderer({canvas,antialias:true});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const cam=new T.OrthographicCamera(-9,9,7,-7,.1,100),ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0);
const pi=Math.PI,xy=i=>(i-2.5)*2.06;
let house=0,frozen=false;
let s,b,phase,role=0,inspection=false,angle=.45,drag=null,removing=false,ref,scene,actors,kit,tiles,props,effects,spot,clock=0,last=0,progress=0,acc=0;
const env=new Set(),units=new Set(),keep=o=>(env.add(o),o),take=o=>(units.add(o),o);
function clean(pool){for(const x of pool)x.dispose();pool.clear()}
const text=(id,t)=>$(id).textContent=t;
const button=(parent,name,fn)=>{const o=document.createElement('button');o.textContent=name;o.onclick=fn;$(parent).append(o);return o};
function camera(){
 const aspect=canvas.clientWidth/canvas.clientHeight;
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
 const h=inspection?1.52:Math.max(6.48,7.45/aspect);
 Object.assign(cam,{top:h,bottom:-h,left:-h*aspect,right:h*aspect});
 if(inspection){cam.position.set(7*Math.sin(angle),2.15,-7*Math.cos(angle));cam.lookAt(0,1.06,0)}
 else{cam.position.set(0,17,13);cam.lookAt(0,.51,0)}
 cam.updateProjectionMatrix();cam.updateMatrixWorld();
}
function environment(){
 clean(env);scene=new T.Scene();scene.background=new T.Color(0x101724);
 const terrain=A.places[s.k][1],season=[0x71889d,0x7b995f,0xa47e5e][terrain],level=s.k%3;
 const mat=(color,params={})=>keep(new T.MeshStandardMaterial({color,...params}));
 const basic=(color,opacity=1)=>keep(new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1}));
 kit=Atelier.kit(keep);
 const stone=Forja.surface(keep,0,2,1),earth=Forja.surface(keep,terrain,1.5),bronze=mat(0xe8b870,{...kit.steel,metalness:.32}),rock=mat(0x6c8290,stone);
 const plinth=mat(0x2c3640,kit.steel),gold=basic(0xfad183),dark=mat(0x2d303c),trim=mat(0xad8654,{metalness:.39,roughness:.42});
 const cube=keep(new T.BoxGeometry()),round=keep(new T.CylinderGeometry(1,1,1,36)),gem=keep(new T.OctahedronGeometry(1));
 function add(g,m,x,y,z,a,h=a,d=a){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(a,h,d);o.castShadow=o.receiveShadow=!m.isMeshBasicMaterial;scene.add(o);return o;
 }
 const box=(...args)=>add(cube,...args);
 const light=keep(new T.DirectionalLight([0xffd6a0,0xfff0bf,0xffcfad][terrain],2.65));light.position.set(-6,11,-7);light.castShadow=true;
 Object.assign(light.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:.3,far:38});light.shadow.normalBias=.014;light.shadow.bias=-.00035;
 light.shadow.mapSize.set(2048,2048);scene.add(light,new T.HemisphereLight(0xc9e8ff,0x99816d,1.55));
 const key=new T.DirectionalLight(0xffe4bb,1.12);key.position.set(3,4,-9);scene.add(key);
 const back=new T.DirectionalLight(0x93dcff,1.23);back.position.set(1,2,6);scene.add(back);
 box(rock,0,-.58,0,28,.6,28);
 box(plinth,0,-.28,0,13.4,.5,13.4);
 const ground=mat(terrain===1?0xcddaac:0xc3c9d3,earth);
 const panel=keep(new T.PlaneGeometry(2.025,2.025)),overlay=basic(0x15bbb6,.14),danger=basic(0xff4428,.27);
 tiles=[];
 for(let z=0;z<6;z++)for(let x=0;x<6;x++){
  const tile=add(panel,ground,xy(x),0,xy(z),1);tile.rotation.x=-pi/2;tile.rotation.z=(x*7+z*5+s.k)%4*pi/2;
  const tint=add(panel,z>=4?overlay:danger,xy(x),.01,xy(z),.99);tint.rotation.x=-pi/2;
  tint.userData={x,z,overlay,danger};tiles.push(tint);
 }
 const flora=[0x426348,0x657635,0x84a555,0xb97940].map(c=>mat(c));
 const bush=keep(new T.IcosahedronGeometry(1,1));
 const sceneTint=[0x287e8b,0x46756f,0x8f4333,0x734a87,0x738633,0x37629e,0xa45a28,0x926142,0x9a3a45][s.k];
 const silk=mat(sceneTint,{map:kit.weave,side:T.DoubleSide});
 for(const a of [-1,1]){
  for(const j of [-1,1]){
   const x=a*6.5,z=j*6.5;
   for(const [y,r,h,m] of [[.08,.67,.26,plinth],[.27,.54,.12,bronze],[.62,.45,.65,rock],[1,.55,.13,bronze],[1.21,.42,.32,dark]])add(round,m,x,y,z,r,h,r);
   add(gem,gold,x,1.58,z,.21,.46,.21);
   const fire=new T.PointLight(0xffae43,4.1,4.6);fire.position.set(x,1.78,z);scene.add(fire);
  }
  for(const r of [6.21,6.44]){
   box(trim,a*r,.037,0,.06,.07,12.9);box(trim,0,.037,a*r,12.9,.07,.06);
  }
  for(let i=-5;i<=5;i++){
   box(bronze,a*6.34,.05,i,.13,.06,.13).rotation.y=pi/4;
   box(bronze,i,.05,a*6.34,.13,.06,.13).rotation.y=pi/4;
  }
  for(let i=-4;i<=4;i++){
   box(rock,a*8.5,.1,i*2,2.5,.8,1.97);
   if(terrain===1||i%2===0){
    for(let j=0;j<9;j++)add(bush,flora[(j+level)%4],a*(7.65+.72*Math.sin(i*23+j)),.5+.47*Math.cos(j*4+i),i*2+Math.cos(j*7),.52,.86,.63);
   }else{
    add(round,rock,a*7.95,1.03,i*2,.52,2.15,.52);add(round,bronze,a*7.95,2.12,i*2,.66,.18,.66);
   }
  }
  box(rock,0,.2,a*8.5,14,1,2.5);
  for(const x of [-4,0,4]){
   box(plinth,x,.76,a*7.68,2.3,.14,.6);
   box(silk,x,.84,a*7.6,1.7,.06,.62);
   box(trim,x,.89,a*7.6,.43,.055,.43).rotation.y=.78;
  }
 }
 // Fine leaf clusters break up the silhouette of the arena border.
 const leaf=keep(new T.OctahedronGeometry(1)),branches=[];
 for(const a of [-1,1])for(let i=-4;i<=4;i++)if(terrain===1||i%2===0){
  for(let j=0;j<9;j++)for(let n=0;n<33;n++){
   const q=n*2.4,r=Math.sqrt(n/33),v=new T.Object3D();
   v.position.set(a*(7.65+.72*Math.sin(i*23+j))+.54*r*Math.cos(q),.5+.47*Math.cos(j*4+i)+.85*Math.sqrt(1-r*r),i*2+Math.cos(j*7)+.62*r*Math.sin(q));
   v.rotation.set(q,j,q*.6);v.scale.set(.13,.046,.2);v.updateMatrix();branches.push(v.matrix);
  }
 }
 const leaves=keep(new T.InstancedMesh(leaf,mat(0xffffff),branches.length));
 branches.forEach((m,i)=>{leaves.setMatrixAt(i,m);leaves.setColorAt(i,flora[(i+level)%4].color)});
 leaves.receiveShadow=true;scene.add(leaves);
 const disk=keep(new T.RingGeometry(.545,.604,40));
 props={disk,sides:[basic(0x48fbe0),basic(0xff684d)],orb:gem,bolt:basic(0xffcc64)};
 effects=[];
 for(let i=0;i<10;i++){const o=add(gem,props.bolt,0,0,0,.1);o.visible=false;effects.push(o)}
 spot=add(round,mat(0x8394a3,stone),0,-.13,0,1.56,.32,1.56);
}
function rebuild(){
 drag=null;
 for(const a of actors||[]){a.rig.root.removeFromParent();a.ring.removeFromParent()}
 clean(units);$('#labels').replaceChildren();camera();spot.visible=inspection;
 effects.forEach(o=>o.visible=false);
 const list=inspection?[{role,team:house,x:2.5,y:2.5}]:b.units;
 actors=list.map((u,i)=>{
  const rig=Atelier.create(scene,take,kit,u.role,u.team,inspection?1:i+s.k);
  rig.root.position.set(xy(u.x),.015,xy(u.y));rig.root.rotation.y=u.team&&!inspection?pi:0;
  const ring=new T.Mesh(props.disk,props.sides[u.team]);scene.add(ring);ring.rotation.x=-pi/2;ring.visible=!inspection;
  const tag=document.createElement('span');tag.hidden=inspection;
  tag.textContent=(s.m===1&&i===0?'♛ ':'')+['G','L','O','B'][u.role]+' '+(u.level||1);
  const hp=document.createElement('i');hp.style.background=u.team?'#ff745a':'#55efd8';tag.append(hp);$('#labels').append(tag);
  return {rig,ring,tag,hp,from:rig.root.position.clone(),bearing:rig.root.rotation.y};
 });
 update();
}
function update(){
 const planning=phase==='plan';
 $('#motions').hidden=!inspection;
 $('#go').disabled=inspection||planning&&!s.army.length;
 text('#go',({plan:'Combater',fight:'Acelerar',won:s.wave===2?'Nova partida':'Próxima onda',lost:'Reorganizar'})[phase]);
 $('#remove').disabled=$('#hint').disabled=!planning||inspection;
 $('#remove').classList.toggle('on',removing);
 $('#inspect').disabled=phase==='fight';text('#inspect',inspection?'Ver arena':'Inspecionar');
 text('#score',inspection?'Arraste para girar':A.cost(s.army)+' / '+s.budget+' moedas usadas');
 text('#turn',inspection?A.roles[role][0]+' · '+Atelier.profiles[role][0].toFixed(2)+' m':'Onda '+(s.wave+1)+' / 3');
 text('#info',A.roles[role][4]);text('#story',A.places[s.k][phase==='won'&&s.wave===2?3:2]);
 text('#status',inspection?'Demonstração de ataque · selecione outra classe abaixo.':phase==='fight'?'Combate automático · turno '+b.turn:phase==='lost'?'Derrota. Reorganize a equipe ou experimente uma sugestão.':phase==='won'?s.wave===2?'Vitória nas três ondas.':'Vitória. Mais uma moeda na próxima onda.':removing?'Toque na unidade que deseja dispensar.':'Escolha uma classe e toque na fileira azul. Cada casa comporta uma unidade.');
 [...$('#shop').children].forEach((o,i)=>{o.classList.toggle('on',role===i&&!removing);o.disabled=!inspection&&!planning});
 for(const tile of tiles){
  const {x,z,overlay,danger}=tile.userData;
  tile.material=planning?overlay:danger;
  tile.visible=!inspection&&(planning?z>=4:s.m===2&&b.turn>=3&&Math.min(x,z,5-x,5-z)<(b.turn>=8?2:1));
 }
}
let fast=false;
function plan(){phase='plan';progress=1;removing=false;fast=false;b=A.battle(s);rebuild()}
function load(){
 const a=/^#07\.0([1-9])\/([012])$/.exec(location.hash);
 s=A.setup(a?+a[1]-1:0,a?+a[2]:0);ref='07.0'+(s.k+1);inspection=false;select.value=s.k;
 text('#ref',ref+'　/　BATALHA AUTOMÁTICA');text('h1',A.places[s.k][0]);
 text('#rule',['Elimine o outro exército em três ondas.','Mantenha viva a primeira unidade recrutada, marcada com a coroa.','A borda causa 10 de dano a partir do terceiro turno. A tempestade avança no oitavo.'][s.m]);
 $('#campaign').href='campanhas.html#'+ref+'/'+s.m;
 [...$('nav').children].forEach((o,i)=>o.classList.toggle('on',s.m===i));
 environment();plan();
}
function frame(now){
 const dt=Math.min(.18,(now-last)/1000);last=now;if(!inspection||!frozen)clock+=dt;
 if(phase==='fight'){
  if(progress>=1){
   if(b.end){
    phase=b.end==='vitória'?'won':'lost';
    if(phase==='won'&&s.wave===2)try{localStorage.setItem('r7.medal.'+ref+'-'+s.m,'1')}catch{}
    update();
   }else{
    actors.forEach(a=>a.from.copy(a.rig.root.position));A.step(b);progress=0;update();
   }
  }
  progress=Math.min(1,progress+dt*(fast?4:1.14));
 }
 const p=progress*progress*(3-2*progress);
 for(let i=0;i<actors.length;i++){
  const a=actors[i],o=a.rig.root,u=b.units[i];
  if(inspection){
   const cycle=clock%3.4,motion=$('#motion').selectedIndex;
   const walking=motion===1||motion===0&&cycle<1.2;
   const attack=motion===2?clock%1.48:motion===0&&cycle>=1.6&&cycle<2.7?(cycle-1.6)/1.1:-1;
   const defend=motion===3?Math.sin(clock*2.7)**2:0;
   if(!frozen||!a.started)a.rig.pose(dt,clock,walking?1.8:0,attack,defend);
   a.started=true;
   continue;
  }
  const visible=u.hp>0||progress<.85&&b.events.some(e=>e.to===i);
  a.tag.hidden=!visible;a.ring.visible=o.visible=visible;if(!visible)continue;
  const event=b.events.find(e=>e.from===i),v=event&&b.units[event.to];
  const dx=xy(u.x)-a.from.x,dz=xy(u.y)-a.from.z;
  o.position.set(a.from.x+dx*p,.013,a.from.z+dz*p);
  if(v||dx||dz)a.bearing=v?Math.atan2(u.x-v.x,u.y-v.y):Math.atan2(-dx,-dz);
  const diff=a.bearing-o.rotation.y;o.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*Math.min(1,dt*14);
  const hit=b.events.some(e=>e.to===i)&&progress>.45?Math.sin((progress-.45)*pi/.55):0;
  a.rig.pose(dt,clock+i*.19,progress<1?Math.hypot(dx,dz)*1.14:0,event?progress:-1,hit);
  a.ring.position.set(o.position.x,.031,o.position.z);
  const q=o.position.clone();q.y=2.21;q.project(cam);
  a.tag.style.left=(q.x+1)*50+'%';a.tag.style.top=(1-q.y)*50+'%';a.hp.style.width=u.hp/u.max*100+'%';
 }
 effects.forEach((fx,i)=>{
  const e=b.events[i];fx.visible=!!e&&!inspection&&progress>.25&&progress<.76;
  if(fx.visible){
   const t=(progress-.25)/.51;
   fx.position.lerpVectors(actors[e.from].rig.root.position,actors[e.to].rig.root.position,t);
   fx.position.y=1.05+.58*Math.sin(pi*t);fx.scale.setScalar(.08+.12*t);fx.rotation.y=clock*8;
  }
 });
 renderer.render(scene,cam);requestAnimationFrame(frame);
}
A.places.forEach(([label],k)=>select.add(new Option('07.0'+(k+1)+' · '+label,k)));
select.onchange=()=>location.hash='07.0'+(+select.value+1)+'/'+s.m;
A.modes.forEach((m,i)=>button('nav',m,()=>location.hash=ref+'/'+i));
A.roles.forEach(([label,hp,atk,range],i)=>{
 const o=button('#shop',label,()=>{role=i;removing=false;if(inspection)rebuild();else update()});
 const stats=document.createElement('em');stats.textContent=hp+' PV · '+atk+' ATQ · '+range+(range===1?' casa':' casas');o.append(stats);
});
$('#go').onclick=()=>{
 if(phase==='fight'){fast=!fast;text('#go',fast?'Normal':'Acelerar');return}
 if(phase==='lost'){plan();return}
 if(phase==='won'){
  if(s.wave===2){load();return}
  const team=s.army;s=A.setup(s.k,s.m,s.wave+1);s.army=team;plan();return;
 }
 phase='fight';progress=1;removing=false;update();
};
$('#hint').onclick=()=>{s.army=FORMACOES[ref+'-'+s.m+'-'+s.wave].map(u=>({...u}));plan();text('#status','Formação testada. Ajuste as posições ou inicie a batalha.')};
$('#inspect').onclick=()=>{inspection=!inspection;angle=.48;frozen=false;text('#freeze','Pausar');rebuild()};
$('#freeze').onclick=()=>{frozen=!frozen;text('#freeze',frozen?'Retomar':'Pausar')};
$('#team').onclick=()=>{house=1-house;rebuild()};
$('#motion').onchange=()=>{frozen=false;text('#freeze','Pausar')};
$('#reset').onclick=load;$('#remove').onclick=()=>{removing=!removing;update()};
canvas.onpointerdown=e=>{
 if(inspection){drag=e.clientX;canvas.setPointerCapture(e.pointerId);return}
 if(phase!=='plan')return;
 const r=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.left)*2/r.width-1,1-2*(e.clientY-r.top)/r.height),cam);
 const q=ray.ray.intersectPlane(plane,new T.Vector3());if(!q)return;
 const x=Math.round(q.x/2.06+2.5),z=Math.round(q.z/2.06+2.5),pos=x+z*6;
 if(x<0||x>5||z<4||z>5)return;
 if(removing)s.army=s.army.filter(u=>u.pos!==pos);
 else if(!A.recruit(s,pos,role)){text('#status','Limite de moedas, unidades ou nível atingido.');return}
 plan();
};
canvas.onpointermove=e=>{if(drag===null||!inspection)return;angle+=(e.clientX-drag)*.014;drag=e.clientX;camera()};
canvas.onlostpointercapture=()=>drag=null;
window.onresize=camera;window.onhashchange=load;load();requestAnimationFrame(frame);
})();
