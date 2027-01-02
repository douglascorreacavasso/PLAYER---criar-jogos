function Bosque18(canvas,id=0){
 const T=THREE,B=Trilha18,scene=new T.Scene(),cam=new T.OrthographicCamera(-18,18,12,-12,.1,110);
 const renderer=new T.WebGLRenderer({canvas,antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 cam.position.set(0,34,25);cam.lookAt(0,0,0);
 const sun=new T.DirectionalLight(0xffdeb0,2.35);sun.position.set(-19,36,17);scene.add(sun,new T.HemisphereLight(0xffefcf,0x73959c,1.7));
 sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
 Object.assign(sun.shadow.camera,{left:-27,right:27,top:27,bottom:-27,near:.2,far:89});sun.shadow.normalBias=.028;
 let seed=831+id*1023;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const PI=Math.PI,wood=0x734027,bark=0x4c3425,cloth=0xf0a32b,dark=0x172c34,stone=0x88847b;
 const box=new T.BoxGeometry(),rock=new T.DodecahedronGeometry(),ball=new T.SphereGeometry(1,18,12),cone=new T.ConeGeometry(1,1,10),tube=new T.CylinderGeometry(1,1,1,12);
 const batches=new Map(),dummy=new T.Object3D(),materials=new Map();
 function group(parent=scene){const g=new T.Group();parent.add(g);return g}
 function put(g,geo,col,x,y,z,w,h,d,rz=0,ry=0,rx=0){
  if(!g){
   if(!batches.has(geo))batches.set(geo,[]);
   dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,d);dummy.updateMatrix();
   batches.get(geo).push([dummy.matrix.clone(),col]);return;
  }
  if(!materials.has(col))materials.set(col,typeof col==='object'?col:new T.MeshStandardMaterial({color:col,roughness:.82}));
  const m=new T.Mesh(geo,materials.get(col));g.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.set(rx,ry,rz);m.castShadow=m.receiveShadow=true;return m;
 }
 const edges=B.edges,sites=B.layout(id);
 function nearTrail(x,z){
  return edges.some(([a,b])=>{
   const [,u,v]=sites[a],[,w,h]=sites[b],dx=w-u,dz=h-v;
   const t=Math.min(1,Math.max(0,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)));
   return Math.hypot(x-u-t*dx,z-v-t*dz)<1.65;
  });
 }
 const tex=document.createElement('canvas');tex.width=1536;tex.height=1280;
 const c=tex.getContext('2d');c.scale(32,32);c.translate(24,20);
 c.fillStyle=['#738e4b','#518965','#cfdeea','#bc7045','#456e39'][id];c.fillRect(-24,-20,48,40);
 for(let i=0;i<(id===2||id===3?950:6500);i++){
  c.fillStyle=['#a9ab5048','#385d3744','#62834266','#c1ab6050'][i%4];
  c.beginPath();c.arc(rand()*48-24,rand()*40-20,.1+rand()*.59,0,7);c.fill();
 }
 for(const [a,b] of edges){
  const [,x,z]=sites[a],[,u,v]=sites[b];
  c.lineCap='round';
  for(let j=0;j<3;j++){
   c.lineWidth=2.4-j*.57;c.strokeStyle=['#96753980','#be9456','#d5ac73'][j];
   c.beginPath();c.moveTo(x,z);c.lineTo(u,v);c.stroke();
  }
 }
 for(let i=0;i<170000;i++){
  c.fillStyle=i%2?'#f7e69a39':'#251d1830';c.fillRect(rand()*48-24,rand()*40-20,rand()*.12,.05);
 }
 const texture=new T.CanvasTexture(tex);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 const floor=new T.Mesh(new T.PlaneGeometry(48,40),new T.MeshStandardMaterial({map:texture}));floor.rotation.x=-PI/2;floor.receiveShadow=true;scene.add(floor);
 const stream=new T.Mesh(new T.PlaneGeometry(4.1,42),new T.ShaderMaterial({
  uniforms:{t:{value:0}},
  vertexShader:'varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform float t;
   void main(){float x=p.x,y=p.y*75.+t*2.;
    float w=sin(y+sin(25.*x)+cos(y*.31+x*7.))*cos(x*17.+y*.62);
    float b=abs(x-.5)*2.;
    vec3 a=mix(vec3(.012,.17,.21),vec3(.11,.51,.45),b*b+.15*w);
    a+=.38*smoothstep(.76,1.,w)+.36*smoothstep(.87,1.,b+.04*w);
    gl_FragColor=vec4(a,1.);
    #include <colorspace_fragment>
   }`
 }));stream.rotation.x=-PI/2;stream.position.set(5.5,.035,0);scene.add(stream);
 for(let i=0;i<180;i++){
  const z=rand()*36-18;if(Math.abs(z)<1.65)continue;
  const r=.15+rand()*.59;
  put(null,rock,[stone,0x5b655c,0xb6a687][i%3],5.5+(i%2?1:-1)*(1.88+rand()*.46),.02,z,r,r*.78,r*1.18,rand());
 }
 const trunks=[];
 for(let i=0;i<1600;i++){
  const x=rand()*42-21,z=rand()*36-18;
  if(id===3&&rand()<.52)continue;
  if((x>-10&&x<-2&&z>-10&&z<7)||Math.abs(x-5.5)<2.6||nearTrail(x,z)||nearTrail(x,z-1.5)||sites.some(([,a,b])=>Math.hypot(x-a,z-b)<3.55)||trunks.some(([a,b])=>Math.hypot(x-a,z-b)<1.86))continue;
  const h=2.1+rand()*3.75;
  trunks.push([x,z]);put(null,tube,bark,x,h*.23,z,.16,h*.56,.16);
  if(id===3){
   put(null,rock,0x933f2b,x,.58,z,1.04,h*.39,1.06);
   put(null,rock,0xd58442,x,1+h*.19,z,.76,h*.25,.8);
   continue;
  }
  const palette=id===2?[0x335959,0xa7c2bf,0xeaf6ff]:id===3?[0x723e26,0xb35330,0xdb8f3e]:rand()<.18?[0x9c4826,0xc3652d,0xe5983e]:rand()<.5?[0x234638,0x356547,0x648347]:[0x163d38,0x205447,0x317258];
  for(let j=0;j<3;j++){
   const r=h*(.26-.043*j);
   put(null,cone,palette[j],x,h*(.45+j*.19),z,r,h*.56,r,0,rand());
  }
 }
 for(let i=0;i<1450;i++){
  const x=rand()*38-19,z=rand()*32-16;
  if(Math.abs(x-5.5)<2||nearTrail(x,z))continue;
  const r=.055+rand()*.17;
  put(null,rock,[0xffcb52,0x819841,0xb9bd66,0x366741,0x577834][i%5],x,.07,z,r,r*.95,r,rand());
 }
 // Gatherable sites, with empty space on the trail for the ranger.
 for(let j=0;j<7;j++){
  const y=.32+.52*Math.floor(j/3),z=-9.35+j%3*.53;
  put(null,tube,wood,sites[1][1],y,sites[1][2]+Math.sign(sites[1][2])*(z+10.9),.32,3.3,.32,PI/2);
  put(null,tube,0xe4b979,sites[1][1]+1.66,y,sites[1][2]+Math.sign(sites[1][2])*(z+10.9),.25,.04,.25,PI/2);
 }
 for(let j=0;j<12;j++){
  const r=.35+rand()*.92;put(null,rock,j%2?stone:0xb9b4a7,sites[2][1]+(sites[2][1]<-6?-1:1)*(1.94+rand()*.69),.49,sites[2][2]+rand()*1.36-.68,r,r,r,rand());
 }
 for(let j=0;j<48;j++){
  const x=sites[3][1]+rand()*2.4-1.1,z=sites[3][2]+Math.sign(sites[3][2])*(1.1+rand()*1.6),h=.6+rand()*1.15;
  put(null,tube,0x86913c,x,h/2,z,.055,h,.055);put(null,ball,0xeccd82,x,h,z,.097,.35,.097);
 }
 function crate(g,x,z){
  put(g,box,0xb17136,x,.6,z,1.5,1.2,1.32);
  for(let k of [-1,1])put(g,box,bark,x+k*.48,.6,z,.12,1.25,1.36);
  put(g,box,0xffe8a4,x,.68,z+.665,.56,.43,.05);
 }
 const ration=group(),cache=group();crate(ration,sites[4][1],sites[4][2]*1.27);crate(cache,13.9,sites[6][2]);crate(cache,13.4,sites[6][2]*1.23);
 const bridge=group(),ruins=group();
 for(const k of [-1,1]){
  const x=5.5+k*2.15;
  for(const side of [-1,1])put(ruins,tube,bark,x,.58,side*1.03,.115,1.39,.115);
  put(ruins,box,wood,x,.19,0,.89,.33,2.22);
  put(ruins,box,wood,x-k*.63,.16,-.52,.72,.19,.99,k*.34);
  put(ruins,box,0xe59833,x,1.04,0,.15,.32,2.04);
 }

 for(let i=0;i<12;i++)put(bridge,box,i%2?0x956136:0xba7948,3.1+i*.44,.22,0,.404,.33,2.49);
 for(const k of [-1,1]){
  for(let i=0;i<4;i++)put(bridge,tube,bark,3.2+i*1.55,.57,1.12*k,.11,1.36,.11);
  put(bridge,tube,wood,5.5,1.15,k*1.12,.085,4.95,.085,PI/2);
 }
 const base=group(),walls=group(),tent=group(),signal=group(),rig=group(),tower=group();
 for(let i=0;i<6;i++)put(base,box,i%2?stone:0xa89a85,-6,.29,-4.75-i*.66,4.32,.59,.65);
 put(base,box,wood,-6,.21,-4.21,1.58,.4,.53);
 for(let j=0;j<10;j++){
  const col=j%2?0x99522c:0xae6737,y=.72+j*.255;
  for(const k of [-1,1]){
   put(walls,box,col,-6+1.93*k,y,-6.4,.24,.25,4.05);
   put(walls,box,col,-6+1.27*k,y,-4.6,1.46,.25,.24);
  }
  put(walls,box,col,-6,y,-8.19,4.05,.25,.23);
 }
 put(walls,box,bark,-6,1.84,-4.55,1.13,2.6,.22);
 put(walls,ball,0xffcc60,-5.66,1.55,-4.38,.09,.09,.09);
 for(const k of [-1,1]){
  put(walls,box,dark,-6+1.28*k,1.98,-4.44,1,1.15,.12);
  for(const x of [-.2,.2])for(const y of [-.23,.23])put(walls,box,new T.MeshBasicMaterial({color:0xffda86}),-6+1.28*k+x,1.98+y,-4.36,.34,.4,.055);
  for(let n=0;n<11;n++)put(tent,box,n%2?0x9b3724:0xc15330,-6+k*1.12,3.88,-4.36-n*.411,2.84,.18,.435,-k*.58);
 }
 for(let i=0;i<6;i++)put(tent,box,wood,-6,3.19+i*.22,-4.58,4-i*.62,.23,.18);
 put(tent,box,stone,-4.81,4,-7.4,.68,2.38,.74);
 put(tent,box,dark,-4.81,5.19,-7.4,.8,.22,.86);
 // Copper outcrop, working drill and stone lookout.
 for(let j=0;j<9;j++){
  const x=14.6+rand()*1.55,z=rand()*2-1;
  put(null,rock,0x605858,x,.46,z,.91,.81,.86);
  put(null,rock,0xf0964f,x,1.14,z,.44,.32,.4);
 }
 rig.position.set(sites[2][1],0,sites[2][2]*1.31);
 put(rig,box,dark,0,.29,0,2.53,.5,1.4);
 for(const k of [-1,1])put(rig,box,cloth,k*.91,1.53,0,.23,2.63,.25);
 put(rig,box,0xcf5b21,0,2.85,0,2.4,.56,1.15);
 const bit=put(rig,cone,0x90989d,0,1.41,0,.42,1.86,.42,PI);
 const wheel=put(rig,box,cloth,0,2.85,.67,1.31,.22,.25);
 tower.position.set(13.8,0,sites[7][2]);
 put(tower,tube,stone,0,2.16,0,1.09,4.3,1.09);
 put(tower,tube,dark,0,4.35,0,1.35,.26,1.35);
 put(tower,tube,new T.MeshBasicMaterial({color:0xffde73}),0,5.05,0,.81,1.17,.81);
 put(tower,cone,0xb43a15,0,6.12,0,1.35,1.18,1.35);
 put(signal,tube,wood,13.65,2.51,sites[7][2],.13,5,.13);
 put(signal,box,0xde3e1a,14.8,4.3,sites[7][2],2.3,1.35,.09);
 put(signal,box,0xffefd5,14.8,4.3,sites[7][2],1.98,.27,.11);
 const fire=group(),smoke=group(),flames=[];
 for(let i=0;i<10;i++)put(null,rock,stone,-6+Math.sin(i*.628)*.89,.2,4.65+Math.cos(i*.628)*.89,.32,.27,.29);
 for(let j=0;j<4;j++)put(null,tube,bark,-6,.31,4.65,.14,1.63,.14,PI/2,j*1.31);
 const glow=new T.PointLight(0xff8534,15,6);fire.add(glow);glow.position.set(-6,1.2,4.65);
 for(let i=0;i<9;i++)flames.push(put(fire,cone,new T.MeshBasicMaterial({color:[0xff6524,0xffae28,0xffe888][i%3]}),-6+.39*Math.cos(i*2.4),.8,4.65+.39*Math.sin(i*2.4),.32,1,.32));
 for(let j=0;j<9;j++)put(smoke,ball,new T.MeshBasicMaterial({transparent:true,opacity:.22,color:0xbab4a1,depthWrite:false}),0,0,0,1,1,1).castShadow=false;
 for(const [geo,list] of batches){
  const m=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.92}),list.length);
  list.forEach(([matrix,col],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,new T.Color(col))});
  m.castShadow=m.receiveShadow=true;scene.add(m);
 }
 const rain=group(),drops=new Float32Array(320*6);
 for(let i=0;i<drops.length;i+=6){
  drops[i]=rand()*42-21;drops[i+1]=rand()*29;drops[i+2]=rand()*33-16;
  drops[i+3]=drops[i]+.11;drops[i+4]=drops[i+1]-.66;drops[i+5]=drops[i+2];
 }
 const lines=new T.BufferGeometry();lines.setAttribute('position',new T.BufferAttribute(drops,3));
 rain.add(new T.LineSegments(lines,new T.LineBasicMaterial({color:0xc1e0e2,transparent:true,opacity:.5})));
 const ranger=group(),legs=[],arms=[],skin=0x914726;
 for(const k of [-1,1]){
  const hip=group(ranger);hip.position.set(k*.156,1,0);legs.push(hip);
  put(hip,ball,dark,0,-.42,0,.152,.53,.168);put(hip,box,bark,0,-.89,.045,.28,.22,.43);
  const arm=group(ranger);arm.position.set(k*.35,1.57,0);arms.push(arm);
  put(arm,ball,cloth,k*.05,-.28,0,.136,.395,.154);put(arm,ball,skin,k*.06,-.67,0,.112,.151,.12);
 }
 put(ranger,ball,cloth,0,1.34,0,.39,.54,.277);
 put(ranger,box,bark,0,1.39,-.3,.63,.69,.32);
 put(ranger,tube,skin,0,1.82,0,.125,.23,.125);
 put(ranger,ball,skin,0,2.03,.06,.235,.286,.232);
 put(ranger,ball,0x392725,0,2.13,-.03,.26,.235,.235);
 for(const k of [-1,1])put(ranger,ball,dark,k*.09,2.05,.271,.023,.026,.017);
 put(ranger,tube,0xc95924,0,2.22,.04,.34,.06,.34);
 put(ranger,ball,0xd26028,0,2.26,.04,.256,.142,.26);
 put(ranger,ball,skin,0,1.995,.289,.045,.052,.054);
 put(ranger,ball,0x532719,0,1.932,.265,.065,.013,.019);
 put(ranger,box,bark,0,1.34,.266,.026,.6,.023);
 for(const k of [-1,1]){
  put(ranger,ball,skin,k*.235,2.01,.045,.044,.069,.041);
  put(ranger,box,0x915127,k*.234,1.55,.192,.059,.42,.053,k*.16);
  put(ranger,box,0xc3781b,k*.17,1.24,.236,.135,.13,.039);
  put(ranger,box,0xffc862,k*.17,1.295,.256,.135,.035,.022);
 }
 put(ranger,tube,0x23464c,0,1.766,0,.232,.081,.217);
 const cape=put(ranger,cone,0x204f64,0,1.35,-.26,.53,.98,.24);
 const pick=group(arms[1]);
 put(pick,tube,wood,0,-.64,.2,.044,.92,.044,0,0,1.25);
 put(pick,box,0xabbcc2,0,-.5,.64,.13,.58,.095);
 const axe=group(arms[1]);put(axe,tube,wood,0,-.62,.24,.049,.9,.049,0,0,1.24);put(axe,box,stone,0,-.47,.66,.14,.38,.23);
 ranger.scale.setScalar(1.25);
 let prev=false,steam=-10;
 function draw(s,t,route,p,zoom){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  if(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
  const f=p*(route.length-1),i=Math.floor(f),[,x,z]=sites[route[i]],[,u,v]=sites[route[i+1]??route[i]];
  const a=x+(u-x)*(f-i),b=z+(v-z)*(f-i),walk=p<1&&route.length>1;
  const phase=Math.sin(17*t);
  ranger.position.set(a,(a>3&&a<8?.42:0)+(walk?.07*Math.abs(phase):0),b);
  ranger.rotation.y=walk?Math.atan2(u-x,v-z):.29;
  legs.forEach((m,j)=>{m.rotation.x=walk?phase*(j?.68:-.68):0;arms[j].rotation.x=-m.rotation.x*.72-.16});
  cam.zoom=zoom?2.76:1;cam.position.set(zoom?a:0,zoom?26:34,(zoom?34:25)+(zoom?b:0));cam.lookAt(zoom?a:0,zoom?1:0,zoom?b:0);cam.updateProjectionMatrix();
  const has=i=>s.made.includes(i);
  pick.visible=has(12)&&(!has(5)||s.pos===2||s.pos===9);axe.visible=has(5)&&!pick.visible;cape.visible=has(6);base.visible=has(14);walls.visible=has(15);
  tent.visible=has(7);fire.visible=has(8);bridge.visible=has(9);ruins.visible=!bridge.visible;signal.visible=has(10)&&!has(16);
  rig.visible=has(13);tower.visible=has(16);wheel.rotation.z=t*4;bit.position.y=1.4+.32*Math.sin(t*5);
  ration.visible=!s.taken.includes(3);cache.visible=!s.taken.includes(4);
  if(prev&&!fire.visible&&s.msg.includes('apagou'))steam=t;
  prev=fire.visible;smoke.visible=prev||t-steam<2.6;
  smoke.children.forEach((m,i)=>{const y=(t*.55+i/9)%1;m.position.set(-6+y*.97,1.27+3*y,4.65+Math.sin(i)*.27);m.scale.setScalar(.16+.47*y);m.material.opacity=(1-y)*.29});
  flames.forEach((m,j)=>{m.scale.y=1.2+.53*Math.sin(j+t*7);m.position.y=.33+m.scale.y*.5;m.rotation.z=.22*Math.sin(t*5+j)});
  glow.intensity=18+2*Math.sin(t*5);rain.visible=B.rain(s);rain.position.y=-(t*9%12);
  sun.intensity=rain.visible?1.16:2.35;stream.material.uniforms.t.value=t;
  renderer.render(scene,cam);
 }
 function project(i){
  const [,x,z]=sites[i],v=new T.Vector3(x,.25,z).project(cam);
  return [(v.x+1)*50,(1-v.y)*50];
 }
 function dispose(){
  scene.traverse(m=>{m.geometry?.dispose();m.material?.dispose();if(m.isInstancedMesh)m.dispose()});
  texture.dispose();sun.shadow.dispose();renderer.dispose();
 }
 return {draw,project,dispose};
}
