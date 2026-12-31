'use strict';
(async()=>{
await Forja.ready;
const $=q=>document.querySelector(q),T=THREE,V=Veil,canvas=$('canvas'),select=$('select'),modes=[...document.querySelectorAll('nav button')];
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const cam=new T.OrthographicCamera(-12.3,12.3,8.7857,-8.7857,.1,100);
cam.position.set(0,29,19);cam.lookAt(0,.32,0);cam.updateMatrixWorld();
const ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0);
const X=i=>(i%11-5)*2,Z=i=>(Math.floor(i/11)-4)*2;
let scene,s,history=[],aim=false,alive=new Set(),actors,lights,exit,objective,hints,cones,clock=0,until=0,last=0,frame;
const keep=x=>{alive.add(x);return x};
function mesh(g,m,x,y,z){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);scene.add(o);o.castShadow=o.receiveShadow=true;return o;
}
function materialMap(profile){
 const c=document.createElement('canvas');c.width=c.height=256;
 const ctx=c.getContext('2d'),im=ctx.createImageData(256,256),data=atob(RELIEF[profile.material]);
 for(let i=0;i<65536;i++){
  const x=i%256,y=i>>8,l=data.charCodeAt((x%128)+128*(y%128));
  const border=Math.min(x,255-x,y,255-y);
  const bevel=border<6?-46:border<9?32:0;
  const val=157+(l-128)*profile.detail+bevel+6*Math.sin(.7*y);
  im.data.set([val,val,val,255],i*4);
 }
 ctx.putImageData(im,0,0);
 ctx.strokeStyle='#101b2780';ctx.lineWidth=3;ctx.strokeRect(6,6,244,244);
 ctx.fillStyle='#17202b';for(const x of [15,241])for(const y of [15,241]){ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fill()}
 for(let i=0;i<8;i++)ctx.fillRect(25+5*i,234,3,6);
 ctx.strokeStyle='#e5f1fd85';ctx.lineWidth=1;
 for(let j=0;j<26;j++){
  const x=(j*1531)%240,y=(j*j*311)%239;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+2+j%12,y-3);ctx.stroke();
 }
 const t=keep(new T.CanvasTexture(c));t.anisotropy=4;return t;
}
function build(){
 for(const item of alive)item.dispose();alive.clear();
 scene=new T.Scene();scene.background=new T.Color(0x081521);
 const p=PILARES['04.0'+(s.k+1)+'-'+s.m],tex=materialMap(p),wardrobe=Atelier.kit(keep),paving=Forja.surface(keep,2);
 const key=new T.DirectionalLight(0xffe3b7,2.15);key.position.set(-7,16,-8);key.castShadow=true;
 key.shadow.mapSize.set(1536,1536);Object.assign(key.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:45});
 key.shadow.normalBias=.024;key.shadow.bias=-.00025;scene.add(key);keep(key);
 scene.add(new T.HemisphereLight(0xc3e8ff,0x594957,1.55));
 const cube=keep(new T.BoxGeometry()),plane=keep(new T.PlaneGeometry(1.92,1.92));
 function box(x,y,z,w,h,d,m){const o=mesh(cube,m,x,y,z);o.scale.set(w,h,d);return o}
 const mat=(color,more={})=>keep(new T.MeshStandardMaterial({color,...more}));
 const neon=(color,opacity=1)=>keep(new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1}));
 const dark=mat(0x101d29),alloy=mat(0x536675,{metalness:.52,roughness:.42});
 const accent=mat(V.scenes[s.k][3],{map:tex,bumpMap:tex,bumpScale:.055});
 const base=new T.Color(V.scenes[s.k][3]);
 const tile=[.7,.83,.97].map(f=>mat(base.clone().lerp(new T.Color(0x567588),.44).multiplyScalar(f),{...paving,roughness:p.rough}));
 const aqua=neon(0x63ffe0),gold=neon(0xffc35d),red=neon(0xff5746),blue=neon(0xa99bff),amber=neon(0xfeb756);
 const danger=neon(0xf93825,.37),shadow=mat(0x252343,{map:tex}),line=neon(0xa6fff7,.65);
 const ring=keep(new T.RingGeometry(.67,.73,40)),pip=keep(new T.RingGeometry(.27,.33,24));
 function flat(g,m,x,y,z){
  const o=mesh(g,m,x,y,z);o.rotation.x=-Math.PI/2;o.castShadow=o.receiveShadow=false;return o;
 }
 box(0,-.53,0,22.4,.59,18.4,dark);
 for(const side of [-1,1]){
  box(side*11.13,-.08,0,.24,.42,18.4,alloy);
  box(0,-.08,side*9.13,22,.42,.24,alloy);
  for(let j=-4;j<=4;j+=2)box(side*11.13,.15,j*2,.09,.04,1,aqua);
 }
 // Props stay on blocked cells, below the sight line to the row behind.
 const leaves=[mat(0x255648),mat(0x588956),mat(0x8faa59)],wood=mat(0x965531),frost=mat(0xd1e7f3);
 const leaf=keep(new T.IcosahedronGeometry(1,1)),pipe=keep(new T.CylinderGeometry(.135,.135,1.97,12));
 const dial=keep(new T.TorusGeometry(.49,.08,8,24)),roof=keep(new T.ConeGeometry(1.26,.58,4));
 const foliage=[];
 function prop(i,x,z){
  const top=1.26;
  switch(s.k){
   case 0:{
    box(x,top,z,1.75,.18,1.65,wood);
    box(x,top+.1,z,1.54,.1,1.48,dark);
    for(let j=0;j<11;j++){
     const a=i+j*2.39,r=.58*Math.sqrt(j/11);
     const bush=mesh(leaf,leaves[(i+j)%3],x+Math.cos(a)*r,top+.24+(1-r)*.38,z+Math.sin(a)*r);
     bush.scale.set(.39,.32,.36);bush.rotation.y=a;
     for(let n=0;n<22;n++){
      const phi=n*2.39996,h=n/22,l=Math.sqrt(1-h*h);
      const leafPose=new T.Object3D();
      leafPose.position.copy(bush.position);
      leafPose.position.x+=.39*l*Math.cos(phi);leafPose.position.z+=.36*l*Math.sin(phi);leafPose.position.y+=.32*h;
      leafPose.rotation.set(h*.85,phi+i,phi*.5);
      leafPose.scale.set(.068,.12,.024);leafPose.updateMatrix();
      foliage.push(leafPose.matrix);
     }
    }
    break;
   }
   case 1:
    box(x,top,z,1.62,.18,1.3,dark);
    box(x,top+.11,z,1.41,.05,1.1,aqua);
    for(let j=0;j<3;j++)box(x-.22,top+.15,z-.28+j*.26,.74-j*.09,.025,.09,alloy);
    break;
   case 2:
    for(const a of [-1,1])mesh(pipe,alloy,x+a*.31,top+.13,z).rotation.x=Math.PI/2;
    mesh(dial,red,x,top+.39,z).rotation.x=Math.PI/2;
    box(x,top+.39,z,.98,.07,.08,red);box(x,top+.39,z,.08,.07,.98,red);break;
   case 3:
    for(let j=0;j<5;j++){
     box(x,top+.05,z-.64+j*.32,1.61,.2,.25,dark);
     box(x-.52,top+.16,z-.64+j*.32,.42,.04,.065,j%2?aqua:amber);
    }break;
   case 4:
    mesh(roof,accent,x,top+.28,z).rotation.y=Math.PI/4;
    box(x,top+.6,z,.28,.19,.28,amber);break;
   case 5:
    for(let j=0;j<7;j++)box(x-.72+j*.24,top,z,.21,.17,1.65,wood);
    mesh(dial,gold,x,top+.14,z).rotation.x=Math.PI/2;break;
   case 6:
    mesh(roof,frost,x,top+.24,z).rotation.y=Math.PI/4;
    box(x,top+.15,z,1.94,.14,1.94,frost);break;
   case 7:
    for(let j=0;j<6;j++)box(x-.64+j*.26,top,z,.12,.03,1.53,j%2?dark:amber).rotation.y=.22;
    box(x,top+.19,z,.72,.3,.68,dark);box(x,top+.36,z,.5,.08,.43,red);
  }
 }
 const shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=128;
 const paint=shadeCanvas.getContext('2d');
 const gradient=paint.createLinearGradient(0,0,0,128);
 gradient.addColorStop(0,'rgba(0,7,18,.77)');gradient.addColorStop(.22,'rgba(0,7,18,.42)');gradient.addColorStop(1,'rgba(0,7,18,0)');
 paint.fillStyle=gradient;paint.fillRect(0,0,128,128);
 const shade=keep(new T.MeshBasicMaterial({map:keep(new T.CanvasTexture(shadeCanvas)),transparent:true,depthWrite:false}));
 const edge=keep(new T.PlaneGeometry(1.99,.63));
 const trim=neon(0xffce85);
 cones=[];hints=[];
 for(let i=0;i<99;i++){
  const x=X(i),z=Z(i),v=s.cells[i];
  box(x,-.12,z,1.98,.24,1.98,v==='s'?shadow:tile[(i*17+i%7)%3]);
  if(v!=='#'){
   for(let j=0;j<4;j++){
    const d=[-11,1,11,-1][j];
    if(s.cells[i+d]!=='#'||Math.abs(X(i+d)-x)>2)continue;
    const a=j*Math.PI/2;
    const o=flat(edge,shade,x+.68*Math.sin(a),.014,z-.68*Math.cos(a));
    o.rotation.z=-a;
   }
  }
  if(v==='#'){
   box(x,.54,z,1.97,1.08,1.97,dark);box(x,1.09,z,1.94,.13,1.94,alloy);
   box(x,1.18,z,1.77,.12,1.78,accent);
   for(const sign of [-1,1]){
    box(x+.86*sign,1.26,z,.065,.052,1.78,dark);
    box(x+.86*sign,1.3,z+.55,.065,.025,.4,trim);
   }
   for(const a of [-1,1]){
    box(x+.75*a,.55,z+.99,.16,1.05,.08,alloy);
    box(x,.82,z+a*1,.9,.06,.03,i%3===0?amber:aqua);
   }
   if((i+s.k)%3!==0)prop(i,x,z);
   else for(let b=-2;b<=2;b++)box(x,1.25,z+b*.18,1.05,.04,.09,dark);
  }
  if(v==='s')for(let j=-2;j<=2;j++)box(x,.022,z+j*.27,1.3,.022,.038,blue).rotation.y=-.35;
  if(v==='~')for(let j=-4;j<=4;j++)box(x,.025,z+j*.2,1.65,.045,.1,j===4||j===-4?gold:alloy);
  cones.push(flat(plane,danger,x,.057,z));hints.push(flat(pip,line,x,.073,z));
 }
 if(foliage.length){
  const crown=keep(new T.InstancedMesh(keep(new T.OctahedronGeometry(1)),mat(0xffffff,{roughness:.9}),foliage.length));
  foliage.forEach((matrix,i)=>{
   crown.setMatrixAt(i,matrix);
   crown.setColorAt(i,new T.Color([0x266048,0x569457,0x9ab656,0x498345][(i*7+i%3)%4]));
  });
  crown.receiveShadow=true;scene.add(crown);
 }
 exit=flat(ring,aqua,X(s.exit),.11,Z(s.exit));
 for(const sign of [-1,1]){
  box(X(s.exit)+sign*.8,.75,Z(s.exit)-.7,.19,1.5,.22,dark);
  box(X(s.exit)+sign*.8,.85,Z(s.exit)-.57,.08,1.15,.06,aqua);
 }
 objective=mesh(keep(new T.OctahedronGeometry(.55)),mat(0xffce61,{emissive:0xac5210,flatShading:true}),0,1,0);
 lights=[new T.PointLight(0xffb332,4,4),new T.PointLight(0x29fde4,4,4)];
 scene.add(...lights);lights[1].position.set(X(s.exit),1.7,Z(s.exit));
 const arrow=keep(new T.ConeGeometry(.22,.52,3));
 actors=['runner','guardian','guardian','knight'].map((role,i)=>{
  const rig=Atelier.create(scene,keep,wardrobe,[3,0,1,2][i],i===1||i===2,i+s.k);
  const lamp=new T.PointLight(i===0?0x46ffe4:i===3?0xffcd62:0xff6547,2.4,2.7);
  lamp.position.set(.15,1.53,.52);rig.root.add(lamp);
  rig.root.scale.multiplyScalar(i===3?.94:1.07);
  rig.root.traverse(o=>{if(o.isMesh)o.castShadow=true});
  const mark=flat(ring,i===0?aqua:i===3?gold:red,0,.09,0);
  const tip=mesh(arrow,i===0?aqua:i===3?gold:red,0,0,0);
  tip.rotation.z=Math.PI;
  const heading=mesh(arrow,red,0,0,0);heading.visible=i===1||i===2;
  return {rig,mark,tip,heading};
 });
}
function refresh(snap=false){
 const pos=[s.pos,...s.guards.map(g=>g.pos),s.partner];
 actors.forEach(({rig,mark,tip,heading},i)=>{
  const n=pos[i],visible=n!==null&&(i!==3||n!==s.pos);
  mark.visible=tip.visible=rig.root.visible=visible;
  if(!visible)return;
  mark.position.set(X(n),.09,Z(n));
  if(snap||i===3&&rig.root.position.length()===0)rig.root.position.set(X(n),0,Z(n));
  const g=s.guards[i-1];
  if(g){
   rig.root.rotation.y=Math.atan2(g.face[0],g.face[1]);
   heading.position.set(X(n)+g.face[0]*.83,.2,Z(n)+g.face[1]*.83);
   heading.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(g.face[0],0,g.face[1]));
  }
  else if(!snap)rig.root.rotation.y=Math.atan2(X(n)-rig.root.position.x,Z(n)-rig.root.position.z);
 });
 for(let i=0;i<99;i++){
  const floor=s.cells[i]!=='#';
  cones[i].visible=floor&&s.cells[i]!=='s'&&s.guards.some(g=>V.seen(s,g,i));
  hints[i].visible=!s.end&&floor&&(aim?V.dist(i,s.pos)>0&&V.dist(i,s.pos)<=4&&V.clearThrow(s,i):V.dist(i,s.pos)===1);
 }
 const n=s.points[s.collected]??s.exit;
 objective.position.set(X(n),1,Z(n));lights[0].position.set(X(n),1.4,Z(n));
 $('#turn').textContent='Turno '+s.turn+' / '+s.limit;
 $('#count').textContent=V.modes[s.m]+' '+s.collected+'/'+s.points.length;
 $('#alert').textContent='Alerta '+Math.max(...s.guards.map(g=>g.alert))+'%';
 $('#undo').disabled=!history.length;$('#wait').disabled=!!s.end;
 $('#lure').disabled=!!s.end||!s.decoys;$('#lure').classList.toggle('on',aim);
 $('#lure').textContent=aim?'Cancelar':'Isca × '+s.decoys;
 $('#end').hidden=!s.end;
 $('#end').textContent=s.end==='vitória'?'Extração concluída':s.end==='tempo'?'Turnos esgotados':'Patrulha em contato';
 $('#story').textContent=V.scenes[s.k][s.end==='vitória'?2:1];
 $('#note').textContent=s.end?s.end==='vitória'?'Você ganhou uma provisão na campanha.':'Recue um turno para tentar outra rota.':aim?'Escolha um círculo para lançar a isca.':s.note|| (s.collected===s.points.length?'Siga para o portão verde.':s.cells[s.pos]==='s'?'Você está na sombra.':s.guards.some(g=>g.memory)?'Uma patrulha está investigando.':'Siga o losango dourado.');
 if(s.end==='vitória')try{localStorage.setItem('r7.medal.04.0'+(s.k+1)+'-'+s.m,1)}catch{}
 until=performance.now()+550;cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);
}
function draw(t){
 const dt=Math.min(.08,(t-last)/1000);last=t;clock+=dt;
 for(const {rig,mark,tip} of actors){
  if(!mark.visible)continue;
  const a=rig.root.position,b=mark.position;
  const len=Math.hypot(b.x-a.x,b.z-a.z),step=Math.min(1,dt*9/(len||1));
  a.x+=(b.x-a.x)*step;a.z+=(b.z-a.z)*step;
  if(t>=until)a.set(b.x,0,b.z);
  rig.pose(dt,clock,len>.05?3.7:0);tip.position.set(a.x,2.38,a.z);
 }
 objective.rotation.y=clock*2;renderer.render(scene,cam);
 if(t<until)frame=requestAnimationFrame(draw);
}
function act(i,lure=false){
 const n=V.action(s,i,lure);if(!n)return;
 history.push(s);s=n;aim=false;refresh();
}
function load(){
 const a=/^#04\.0([1-8])\/([012])$/.exec(location.hash),k=a?+a[1]-1:0,m=a?+a[2]:0;
 s=V.create(k,m);history=[];aim=false;
 select.value=k;modes.forEach((b,i)=>b.classList.toggle('on',m===i));
 $('#campaign').href='campanhas.html#04.0'+(k+1)+'/'+m;
 $('#chapter').textContent='04.0'+(k+1)+'　 /　 FURTIVIDADE';
 $('h1').textContent=V.scenes[k][0];
 $('#task').textContent=['Recupere o arquivo dourado e chegue ao portão verde.','Encontre a testemunha e leve-a ao abrigo dourado. Depois vá ao portão.','Desligue os três relés em sequência para reduzir a visão dos guardas e saia.'][m];
 $('#rule').textContent='Contato ou alerta de 100% encerram a missão. Um vigia ganha 54 pontos ao ver você, 16 ao ouvir ruído e perde 24 ao perder o rastro.';
 build();refresh(true);
}
V.scenes.forEach(([name],k)=>select.add(new Option('04.0'+(k+1)+' · '+name,k)));
modes.forEach((b,i)=>b.onclick=()=>location.hash='04.0'+(s.k+1)+'/'+i);
select.onchange=()=>{location.hash='04.0'+(+select.value+1)+'/'+s.m;select.blur()};
$('#lure').onclick=()=>{aim=!aim;refresh()};
$('#wait').onclick=()=>act(s.pos);
$('#reset').onclick=load;
$('#undo').onclick=()=>{if(history.length){s=history.pop();aim=false;refresh(true)}};
canvas.onclick=e=>{
 const b=canvas.getBoundingClientRect();
 ray.setFromCamera(new T.Vector2(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height),cam);
 const point=ray.ray.intersectPlane(ground,new T.Vector3());
 if(!point)return;
 const x=Math.round(point.x/2)+5,y=Math.round(point.z/2)+4;
 if(x>=0&&x<11&&y>=0&&y<9)act(x+y*11,aim);
};
window.onkeydown=e=>{
 if(e.target===select||e.ctrlKey||e.altKey||e.metaKey)return;
 const d={ArrowRight:1,ArrowLeft:-1,ArrowUp:-11,ArrowDown:11,KeyW:-11,KeyA:-1,KeyS:11,KeyD:1,Space:0}[e.code];
 if(d!==undefined){e.preventDefault();if(!e.repeat)act(s.pos+d)}
 if(e.code==='Escape'){aim=false;refresh()}
};
window.onhashchange=load;load();
})();
