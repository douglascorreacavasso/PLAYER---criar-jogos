function Bosque18(canvas){
 const T=THREE,B=Trilha18,scene=new T.Scene(),cam=new T.OrthographicCamera(-18,18,12,-12,.1,110);
 const renderer=new T.WebGLRenderer({canvas,antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 cam.position.set(0,34,25);cam.lookAt(0,0,0);
 const sun=new T.DirectionalLight(0xffdeb0,2.35);sun.position.set(-19,36,17);scene.add(sun,new T.HemisphereLight(0xffefcf,0x73959c,1.7));
 sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
 Object.assign(sun.shadow.camera,{left:-27,right:27,top:27,bottom:-27,near:.2,far:89});sun.shadow.normalBias=.028;
 let seed=831;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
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
 const edges=[[0,1],[0,2],[0,3],[0,4],[0,5],[8,6],[8,7]];
 function nearTrail(x,z){
  return edges.some(([a,b])=>{
   const [,u,v]=B.sites[a],[,w,h]=B.sites[b],dx=w-u,dz=h-v;
   const t=Math.min(1,Math.max(0,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)));
   return Math.hypot(x-u-t*dx,z-v-t*dz)<1.65;
  });
 }
 const tex=document.createElement('canvas');tex.width=1536;tex.height=1280;
 const c=tex.getContext('2d');c.scale(32,32);c.translate(24,20);
 c.fillStyle='#738e4b';c.fillRect(-24,-20,48,40);
 for(let i=0;i<6500;i++){
  c.fillStyle=['#a9ab5048','#385d3744','#62834266','#c1ab6050'][i%4];
  c.beginPath();c.arc(rand()*48-24,rand()*40-20,.1+rand()*.59,0,7);c.fill();
 }
 for(const [a,b] of edges){
  const [,x,z]=B.sites[a],[,u,v]=B.sites[b];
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
  if((x>-10&&x<-2&&z>-7&&z<1)||Math.abs(x-5.5)<2.6||nearTrail(x,z)||B.sites.some(([,a,b])=>Math.hypot(x-a,z-b)<3.55)||trunks.some(([a,b])=>Math.hypot(x-a,z-b)<1.86))continue;
  const h=2.1+rand()*3.75;
  trunks.push([x,z]);put(null,tube,bark,x,h*.23,z,.16,h*.56,.16);
  const palette=rand()<.18?[0x9c4826,0xc3652d,0xe5983e]:rand()<.5?[0x234638,0x356547,0x648347]:[0x163d38,0x205447,0x317258];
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
  put(null,tube,wood,-14,y,z,.32,3.3,.32,PI/2);
  put(null,tube,0xe4b979,-12.34,y,z,.25,.04,.25,PI/2);
 }
 for(let j=0;j<12;j++){
  const r=.35+rand()*.92;put(null,rock,j%2?stone:0xb9b4a7,-16.34+rand()*1.17,.49,6.3+rand()*2,r,r,r,rand());
 }
 for(let j=0;j<48;j++){
  const x=rand()*2.4-1.1,z=-9+rand()*1.65,h=.6+rand()*1.15;
  put(null,tube,0x86913c,x,h/2,z,.055,h,.055);put(null,ball,0xeccd82,x,h,z,.097,.35,.097);
 }
 function crate(g,x,z){
  put(g,box,0xb17136,x,.6,z,1.5,1.2,1.32);
  for(let k of [-1,1])put(g,box,bark,x+k*.48,.6,z,.12,1.25,1.36);
  put(g,box,0xffe8a4,x,.68,z+.665,.56,.43,.05);
 }
 const ration=group(),cache=group();crate(ration,1.8,7.55);crate(cache,13.9,-7);crate(cache,13.4,-8.55);
 const bridge=group();
 for(let i=0;i<12;i++)put(bridge,box,i%2?0x956136:0xba7948,3.1+i*.44,.22,0,.404,.33,2.49);
 for(const k of [-1,1]){
  for(let i=0;i<4;i++)put(bridge,tube,bark,3.2+i*1.55,.57,1.12*k,.11,1.36,.11);
  put(bridge,tube,wood,5.5,1.15,k*1.12,.085,4.95,.085,PI/2);
 }
 const tent=group(),signal=group();
 for(const k of [-1,1]){
  put(tent,box,k===1?0xb14a21:0xcd692c,-6+k*.87,1.17,-3.68,.16,2.96,3.36,k*.66);
  put(tent,tube,bark,-6+k*.87,1.17,-1.98,.097,3.18,.097,k*.66);
 }
 put(tent,tube,bark,-6,2.34,-3.68,.11,4,.11,0,0,PI/2);
 put(signal,tube,wood,13,2.51,7,.13,5,.13);
 put(signal,box,0xde3e1a,14.16,4.3,7,2.3,1.35,.09);
 put(signal,box,0xffefd5,14.16,4.3,7,1.98,.27,.11);
 const fire=group(),smoke=group(),flames=[];
 for(let i=0;i<10;i++)put(null,rock,stone,-8.65+Math.sin(i*.628)*.89,.2,.04+Math.cos(i*.628)*.89,.32,.27,.29);
 for(let j=0;j<4;j++)put(null,tube,bark,-8.65,.31,.04,.14,1.63,.14,PI/2,j*1.31);
 const glow=new T.PointLight(0xff8534,15,6);fire.add(glow);glow.position.set(-8.65,1.2,.04);
 for(let i=0;i<9;i++)flames.push(put(fire,cone,new T.MeshBasicMaterial({color:[0xff6524,0xffae28,0xffe888][i%3]}),-8.65+.39*Math.cos(i*2.4),.8,.04+.39*Math.sin(i*2.4),.32,1,.32));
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
 const axe=group(arms[1]);put(axe,tube,wood,0,-.62,.24,.049,.9,.049,0,0,1.24);put(axe,box,stone,0,-.47,.66,.14,.38,.23);
 ranger.scale.setScalar(1.25);
 let prev=false,steam=-10;
 function draw(s,t,route,p,zoom){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  if(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
  const f=p*(route.length-1),i=Math.floor(f),[,x,z]=B.sites[route[i]],[,u,v]=B.sites[route[i+1]??route[i]];
  const a=x+(u-x)*(f-i),b=z+(v-z)*(f-i),walk=p<1&&route.length>1;
  const phase=Math.sin(17*t);
  ranger.position.set(a,(a>3&&a<8?.42:0)+(walk?.07*Math.abs(phase):0),b);
  ranger.rotation.y=walk?Math.atan2(u-x,v-z):.29;
  legs.forEach((m,j)=>{m.rotation.x=walk?phase*(j?.68:-.68):0;arms[j].rotation.x=-m.rotation.x*.72-.16});
  cam.zoom=zoom?2.76:1;cam.position.set(zoom?a:0,zoom?26:34,(zoom?34:25)+(zoom?b:0));cam.lookAt(zoom?a:0,zoom?1:0,zoom?b:0);cam.updateProjectionMatrix();
  const has=i=>s.made.includes(i);
  axe.visible=has(0);cape.visible=has(1);tent.visible=has(2);fire.visible=has(3);bridge.visible=has(4);signal.visible=has(5);
  ration.visible=!s.taken.includes(3);cache.visible=!s.taken.includes(4);
  if(prev&&!fire.visible&&s.msg.includes('apagou'))steam=t;
  prev=fire.visible;smoke.visible=prev||t-steam<2.6;
  smoke.children.forEach((m,i)=>{const y=(t*.55+i/9)%1;m.position.set(-8.65+y*.97,1.27+3*y,.04+Math.sin(i)*.27);m.scale.setScalar(.16+.47*y);m.material.opacity=(1-y)*.29});
  flames.forEach((m,j)=>{m.scale.y=1.2+.53*Math.sin(j+t*7);m.position.y=.33+m.scale.y*.5;m.rotation.z=.22*Math.sin(t*5+j)});
  glow.intensity=18+2*Math.sin(t*5);rain.visible=B.rain(s);rain.position.y=-(t*9%12);
  sun.intensity=rain.visible?1.16:2.35;stream.material.uniforms.t.value=t;
  renderer.render(scene,cam);
 }
 return {draw};
}
