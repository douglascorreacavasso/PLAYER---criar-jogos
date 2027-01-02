function Ilhas48(canvas){
 const T=THREE,scene=new T.Scene(),camera=new T.OrthographicCamera(-24,24,16,-16,.1,150);
 const renderer=new T.WebGLRenderer({canvas,antialias:true});
 renderer.setPixelRatio(Math.min(1.65,devicePixelRatio));renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 camera.position.set(0,40,34);camera.lookAt(0,0,0);
 scene.add(new T.HemisphereLight(0xfff5d8,0x93bbcc,1.8));
 const sun=new T.DirectionalLight(0xffe6bf,2.45);
 sun.position.set(-24,40,14);scene.add(sun);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);
 Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30,far:95});
 sun.shadow.normalBias=.035;
 const PI=Math.PI,cream=0xffe9bb,red=0xd64926,slate=0x204355,wood=0x92522f,gold=0xffb130;
 const colors=[0xc83c26,0xffae20,0x299572,0x555198];
 let seed=248;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const points=[[-15,-12],[15,-12],[-15,12],[15,12]];
 const box=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,18,10),stone=new T.DodecahedronGeometry(1,0);
 const cone=new T.ConeGeometry(1,1,9),tube=new T.CylinderGeometry(1,1,1,14);
 const parts=new Map(),tmp=new T.Object3D();
 function piece(geo,color,x,y,z,w,h,d,rot=0){
  if(!parts.has(geo))parts.set(geo,[]);
  tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(0,rot,0);tmp.updateMatrix();
  parts.get(geo).push([tmp.matrix.clone(),color]);
 }
 function pine(x,y,z,h){
  piece(tube,wood,x,y+h*.29,z,.09,h*.58,.09);
  for(let i=0;i<3;i++)piece(cone,[0x255742,0x347355,0x538753][i],x,y+h*(.48+i*.19),z,h*(.26-i*.047),h*.57,h*(.26-i*.047));
 }
 function house(x,z,c,angle=0){
  const local=(a,b,h,w,d,y,col)=>piece(box,col,x+a*Math.cos(angle)+b*Math.sin(angle),y,z-a*Math.sin(angle)+b*Math.cos(angle),w,h,d,angle);
  local(0,0,1.45,2.35,1.85,1.35,cream);
  local(0,.94,.98,.46,.08,1.13,wood);
  for(const k of [-1,1])local(k*.75,.94,.5,.47,.09,1.45,slate);
  for(let i=0;i<6;i++)local(0,0,.16,2.75-i*.08,2.3-i*.34,2.07+i*.145,c);
  local(.75,-.23,.82,.32,.32,2.72,cream);
 }
 const ocean=makeOcean();
 function makeOcean(){
  const shader=new T.ShaderMaterial({
   uniforms:{time:{value:0},weather:{value:0}},
   vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
   fragmentShader:`varying vec3 p;uniform float time,weather;
   float hash(vec2 p){return fract(sin(dot(p,vec2(17.39,54.1)))*12731.2);}
   float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
   void main(){
    vec2 v=p.xz;
    float n=noise(v*.55+time*.08);
    float coast=min(length(v)-4.,length((abs(v)-vec2(15.,12.))*vec2(.82,1.))-5.)+.42*n;
    float wave=noise(v*vec2(1.4,6.)+vec2(n,time*.95))*.67+noise(v*vec2(.8,4.)-time*.66)*.33;
    vec3 c=mix(vec3(.013,.20,.29),vec3(.035,.54,.48),.55*n+.8*(1.-smoothstep(0.,3.,coast)));
    c+=.11*(wave-.44)+.35*smoothstep(.82,.98,wave);
    c*=1.-weather*.25;
    c+=vec3(.43,.42,.31)*(1.-smoothstep(.0,.34,abs(coast+.12*sin(time*1.8+n*8.))));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
  });
  const m=new T.Mesh(new T.PlaneGeometry(120,120),shader);m.rotation.x=-PI/2;scene.add(m);return shader;
 }
 for(const [i,[x,z]] of [...points,[0,0]].entries()){
  const a=i===4?4.15:6.2,b=i===4?4.15:5.1;
  piece(tube,0xeac48a,x,.03,z,a,.65,b);piece(tube,0x94ab54,x,.4,z,a-.48,.54,b-.53);
  for(let j=0;j<180;j++){
   const t=rand()*PI*2,r=Math.sqrt(rand())*.86;
   piece(stone,rand()<.48?0x7e9b49:0xb4bb60,x+r*(a-.4)*Math.cos(t),.67,z+r*(b-.3)*Math.sin(t),.08+rand()*.18,.018,.08+rand()*.12);
  }
  for(let j=0;j<24;j++){
   const t=rand()*PI*2,r=.16+rand()*.46;
   piece(stone,rand()<.5?0xb9ac90:0x897f6b,x+a*Math.cos(t),.13,z+b*Math.sin(t),r,r*.8,r*.86);
  }
  if(i===0){
   for(let j=0;j<3;j++)house(x+(j-1)*3,z-1,j===1?slate:red,.14);
   house(x-1,z+1.5,red,-.18);
  }else if(i===1){
   for(let j=0;j<5;j++)piece(tube,j%2?red:cream,x,1.2+j,z,1.22-j*.1,1,1.22-j*.1);
   piece(tube,slate,x,5.8,z,1.24,.2,1.24);piece(tube,gold,x,6.43,z,.76,1.08,.76);
   for(let j=0;j<6;j++)piece(tube,slate,x+.78*Math.cos(j*PI/3),6.43,z+.78*Math.sin(j*PI/3),.06,1.16,.06);
   piece(cone,red,x,7.49,z,1.16,1.2,1.16);house(x+2.5,z+1,red);
  }else if(i===2){
   house(x-2.7,z,wood);
   for(let j=0;j<9;j++){
    const u=x-.45+j%3*1.65,v=z-2.2+Math.floor(j/3)*1.9;
    piece(tube,wood,u,1.2,v,.12,1,.12);piece(stone,0x61903b,u,2,v,.88,.94,.86);
    for(let k=0;k<5;k++)piece(sphere,0xff9b1c,u+.62*Math.cos(k*2),2.36,v+.58*Math.sin(k*2),.16,.17,.16);
   }
  }else if(i===3){
   for(let j=0;j<3;j++){
    const u=x+2.15*(j-1),h=j===1?6.5:4;
    piece(cone,0x687b70,u,.62+h/2,z,2.7,h,2.72);
    piece(cone,0xe0dfc5,u,.62+h*.88,z,.67,h*.25,.67);
   }
   house(x,z+2.6,red);
  }else{
   house(0,-.6,slate);house(-1.6,1,red);house(1.6,1,red);
   piece(box,cream,0,2.5,-1,1.2,3.65,1.2);piece(cone,slate,0,5,-1,1.2,1.45,1.2);
   piece(sphere,gold,0,3.65,-.39,.41,.41,.06);
  }
  if(i<4){
   for(let j=0;j<15;j++){
    const t=rand()*PI*2;if(Math.cos(t)*x+Math.sin(t)*z< -10)continue;
    pine(x+4.76*Math.cos(t),.65,z+3.46*Math.sin(t),1.3+rand()*2.2);
   }
   const len=Math.hypot(x,z),u=x/len,v=z/len,angle=Math.atan2(u,v);
   for(const [start,end] of [[2.7,5.65],[len-7.45,len-4.36]]){
    for(let q=start;q<end;q+=.32)piece(box,0xbc8148,u*q,.67,v*q,2.6,.23,.30,angle);
    for(const k of [-1,1])for(let q=start;q<end;q+=1.12)piece(tube,wood,u*q+k*v*1.14,.49,v*q-k*u*1.14,.11,1.14,.11);
   }
  }
 }
 for(const [geo,list] of parts){
  const m=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.88}),list.length);
  list.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,new T.Color(c))});
  m.castShadow=m.receiveShadow=true;scene.add(m);
 }
 const boats=[],traces=[];
 for(const [i,[x,z]] of points.entries()){
  const len=Math.hypot(x,z),u=x/len,v=z/len;
  const trace=new T.Group();scene.add(trace);traces.push(trace);
  for(let j=0;j<8;j++){
   const d=6+j*.79,m=new T.Mesh(new T.SphereGeometry(.13,8,6),new T.MeshBasicMaterial({color:0xfff1b6}));
   m.position.set(u*d,.12,v*d);trace.add(m);
  }
  for(let j=0;j<2;j++){
   const boat=new T.Group();scene.add(boat);boats.push(boat);
   function add(geo,col,a,b,c,w,h,l){
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:col}));m.scale.set(w,h,l);m.position.set(a,b,c);m.castShadow=true;boat.add(m);return m;
   }
   add(sphere,slate,0,.24,0,.77,.44,1.56);
   add(sphere,cream,0,.44,0,.77,.36,1.53);
   add(box,cream,0,.87,.07,1.15,.56,1.86);
   add(box,slate,0,.99,.08,1.17,.22,1.87);
   add(box,colors[i],0,1.23,.05,1.33,.19,2.01);
   add(tube,slate,0,1.57,-.39,.18,.6,.18);
   add(tube,gold,0,1.81,-.39,.19,.13,.19);
   for(let k of [-1,1])add(sphere,0xbde8dd,.68*k,.03,-1.36,.12,.07,1.09).rotation.y=-k*.29;
  }
 }
 function draw(s,time,selected,zoom,progress){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  if(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
  camera.zoom=zoom?1.66:1;
  const [a,b]=points[selected];camera.position.set(zoom?a*.61:0,40,34+(zoom?b*.68:0));camera.updateProjectionMatrix();
  ocean.uniforms.time.value=time;ocean.uniforms.weather.value=+Frota48.rough(s);
  points.forEach(([x,z],i)=>{
   traces[i].visible=!!s.assigned[i];
   for(let j=0;j<2;j++){
    const boat=boats[2*i+j];boat.visible=j<s.assigned[i];if(!boat.visible)continue;
    const len=Math.hypot(x,z),u=x/len,v=z/len;
    const d=progress===null?9.1+.48*Math.sin(time+i):10.4-progress*3.52;
    const offset=s.assigned[i]===2?j*1.95-.975:0;
    boat.position.set(d*u+v*offset,.055*Math.sin(time*2+i+j),d*v-u*offset);
    boat.rotation.set(.035*Math.sin(time*2+i),Math.atan2(-u,-v),.045*Math.cos(time+i));
   }
  });
  renderer.render(scene,camera);
 }
 return {draw};
}
