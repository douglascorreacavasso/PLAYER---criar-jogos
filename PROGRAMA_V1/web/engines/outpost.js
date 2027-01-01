'use strict';
function Outpost(canvas,onChange=()=>{}){
 const T=THREE,renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const cam=new T.PerspectiveCamera(68,1,.035,180),visual=PlayerVisual.create(T,renderer);
 let scene,tools,gun,flash,owned=new Set(),drones,boxes,marker,light,spin;
 let requested='balanced',pack=null,packPromise=null,photoState='idle',photoError='',photoEligible=false,photoBindings=[],photoMaterials=new Map(),photoLights=null,photoGlass=null,photoActive=false,paintCount=0,measure={};
 let detailState='idle',detailError='',detailActive=false,detailProp=null,detailPropKey='',detailPropRefined=false,detailPropWeathered=false,oldProp=[],detailBevel=null,detailPacks=new Map(),detailPromises=new Map();
 let markedBindings=[],markedMaterials=new Map(),markedActive=false,markedHardware=null,markedWasher=null,markedFastenerGeometry=null,markedBevelGeometry=null,weatherBacking=null,weatheredActive=false;
 let c20Contact=null,c20Bevel=null,c20Active=false;
 let scanActive=false,scanState='idle',scanError='',scanPacks=new Map(),scanPromises=new Map(),scanTextures=new Map(),detailPropScan='',toolHemi=null,scanKey=null,scanFill=null;
 const isC20=()=>requested==='n10-contact',isFast=()=>requested==='n10-photographic-fast',isScan=()=>requested==='n10-photographic'||isFast()||isC20(),isWeathered=()=>requested==='n10-weathered'||isScan(),isDetail=()=>requested==='n10-detail'||requested==='n10-refined'||isWeathered(),isRefined=()=>requested==='n10-refined'||isWeathered();
 const isPhoto=()=>requested==='n10'||isDetail();
 const profileKey=()=>renderer.capabilities.maxTextureSize>=4096&&canvas.clientWidth>=700?'4k':'2k';
 const scanPackKey=()=>profileKey()+(isFast()?'-fast':'');
 const own=o=>(owned.add(o),o);
 function restorePhoto(){
  if(!photoActive)return;
  for(const b of markedBindings){b.obj.material=b.original;b.obj.geometry=b.geometry;}
  if(markedWasher)markedWasher.visible=false;if(weatherBacking)weatherBacking.visible=false;if(c20Contact)c20Contact.visible=false;c20Active=false;markedActive=false;weatheredActive=false;scanActive=false;if(toolHemi)toolHemi.intensity=2;if(scanKey)scanKey.visible=false;if(scanFill)scanFill.visible=false;
  for(const b of photoBindings){b.obj.material=b.original;b.obj.geometry=b.geometry;}
  if(detailProp)detailProp.visible=false;for(const o of oldProp)o.visible=true;if(tools)tools.environment=null;detailActive=false;
  if(photoGlass)photoGlass.visible=false;
  if(photoLights){photoLights.hemi.intensity=photoLights.hemiBase;photoLights.sun.intensity=photoLights.sunBase;photoLights.sun.shadow.radius=photoLights.radius;photoLights.sun.shadow.normalBias=photoLights.normalBias;}
  renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.needsUpdate=true;photoActive=false;
 }
 function activatePhoto(){
  if(!pack||!photoEligible||!isPhoto()||!scene)return;
  const variant=profileKey(),extra=isDetail()?detailPacks.get(variant):null,refined=!!extra&&isRefined(),weathered=refined&&isWeathered(),scan=!!extra&&isScan()?scanPacks.get(scanPackKey()):null;
  const scanVariant=scan?(scan.fast?'fast':'full'):'';
  scanActive=!!scan;c20Active=!!scan&&isC20();if(c20Contact)c20Contact.visible=c20Active;
  detailActive=!!extra;
  for(const b of photoBindings){
   if(b.detailOnly&&!extra)continue;
   const k=extra?b.detailKind:b.kind,bevel=!!(extra?.high&&b.bevelEligible),shape=bevel?'bevel':b.shape,key=(extra?variant:'base')+'-'+k+'-'+shape;
   if(bevel&&!detailBevel)detailBevel=own(PlayerN10Detail.bevelUnit(T));
   b.obj.geometry=bevel?detailBevel:b.geometry;
   if(!photoMaterials.has(key))photoMaterials.set(key,own(PlayerN10Game.material(T,extra||pack,k,shape)));
   b.obj.material=photoMaterials.get(key);
  }
  if(extra){
   if(!detailProp||detailPropKey!==variant||detailPropRefined!==refined||detailPropWeathered!==weathered||detailPropScan!==scanVariant){if(detailProp){gun.remove(detailProp);detailProp.visible=false;detailProp.traverse(o=>{for(const value of [o.geometry,o.material,o.material?.map?.isCanvasTexture?o.material.map:null])if(value&&owned.has(value)){value.dispose();owned.delete(value)}});}
    detailProp=PlayerN10Detail.prop(T,extra,own,refined,weathered,scan);detailPropKey=variant;detailPropRefined=refined;detailPropWeathered=weathered;detailPropScan=scanVariant;gun.add(detailProp);}
   for(const o of oldProp)o.visible=false;detailProp.visible=true;tools.environment=pack.target.texture;detailState='active';
  }else{if(detailProp)detailProp.visible=false;for(const o of oldProp)o.visible=true;if(tools)tools.environment=null;}
  if(refined){
   for(const b of markedBindings){
    if(b.c19Only&&!scan)continue;
    const beveled=b.shape==='box',shape=beveled?'bevel':b.shape,key=variant+(scan?(scan.fast?'-scan-fast':'-scan'):weathered?'-weathered':'')+'-'+b.role+'-'+shape+(c20Active?'-c20':'');
    if(beveled&&!markedBevelGeometry)markedBevelGeometry=own(PlayerN10Detail.markedBevel(T));
    if(c20Active&&beveled&&!c20Bevel)c20Bevel=own(PlayerN10C20.metricBevel(markedBevelGeometry));
    if(b.role==='fastener'&&!markedFastenerGeometry)markedFastenerGeometry=own(new T.CylinderGeometry(.43,.5,1,6));
    b.obj.geometry=beveled?(c20Active?c20Bevel:markedBevelGeometry):b.role==='fastener'?markedFastenerGeometry:b.geometry;
    if(!markedMaterials.has(key)){const material=own(scan?(c20Active?PlayerN10C20.roleMaterial(T,pack,scan,b.role,shape):PlayerN10C19.roleMaterial(T,pack,scan,b.role,shape)):PlayerN10Detail.markedMaterial(T,extra,b.role,shape,weathered));if(b.role==='fastener')material.flatShading=true;markedMaterials.set(key,material)}
    b.obj.material=markedMaterials.get(key);
   }
   // Washer faces follow the existing fixture instance transforms. Decoration only.
   if(markedHardware){
    const key=variant+(scan?(scan.fast?'-scan-fast':'-scan'):weathered?'-weathered':'')+'-fastener-tube'+(c20Active?'-c20':'');
    if(!markedWasher){
     const washerGeo=own(new T.CylinderGeometry(.60,.60,.18,8)),matrix=new T.Matrix4(),offset=new T.Matrix4().makeTranslation(0,-.53,0);
     markedWasher=own(new T.InstancedMesh(washerGeo,markedMaterials.get(key),markedHardware.count));
     for(let i=0;i<markedHardware.count;i++){markedHardware.getMatrixAt(i,matrix);matrix.multiply(offset);markedWasher.setMatrixAt(i,matrix)}
     markedWasher.receiveShadow=true;scene.add(markedWasher);
    }
    markedWasher.material=markedMaterials.get(key);markedWasher.visible=true;
   }
   markedActive=true;weatheredActive=weathered&&!scan;if(weatherBacking)weatherBacking.visible=weathered;
   if(scan){scanState='active';toolHemi.intensity=.82;scanKey.visible=true;scanFill.visible=true;}
  }
  if(photoGlass){photoGlass.visible=true;photoGlass.traverse(o=>{if(o.material?.isMeshPhysicalMaterial)o.material.envMapIntensity=.72;});}
  scene.environment=pack.target.texture;
  photoLights.hemi.intensity=c20Active?.70:.78;photoLights.sun.intensity=c20Active?2.18:2.0;
  photoLights.sun.shadow.normalBias=c20Active?.017:photoLights.normalBias;
  renderer.shadowMap.type=T.PCFShadowMap;photoLights.sun.shadow.radius=4;renderer.shadowMap.needsUpdate=true;
  photoActive=true;photoState='active';if(isDetail()&&!extra)requestDetail();if(isScan()&&extra&&!scan)requestScan();onChange();
 }
 function requestScan(){
  if(!isScan()||!pack||!photoEligible)return;
  const key=scanPackKey();if(scanPacks.has(key)){scanState='active';return;}
  scanState='loading';scanError='';
  if(!scanPromises.has(key))scanPromises.set(key,PlayerN10C19.load(T,renderer,profileKey()==='4k',isFast(),scanTextures).then(value=>{scanPacks.set(key,value);scanPromises.delete(key);if(isScan()&&photoEligible)activatePhoto();return value}).catch(error=>{scanPromises.delete(key);scanError=error.message;if(isScan()&&photoEligible){scanState='fallback';onChange();}}));
 }
 function requestDetail(){
  if(!isDetail()||!pack||!photoEligible)return;
  const key=profileKey();if(detailPacks.has(key)){detailState='active';return;}
  detailState='loading';detailError='';
  if(!detailPromises.has(key))detailPromises.set(key,PlayerN10Detail.load(T,renderer,pack,key==='4k').then(value=>{value.maps.blueDark=value.maps.blue;detailPacks.set(key,value);detailPromises.delete(key);if(isDetail()&&photoEligible)activatePhoto();return value;}).catch(error=>{detailPromises.delete(key);detailError=error.message;if(isDetail()&&photoEligible){detailState='fallback';onChange();}}));
 }
 function requestPhoto(){
  if(!isPhoto())return;
  if(!photoEligible){photoState='unsupported';return;}
  if(pack){activatePhoto();return;}
  photoState='loading';photoError='';
  if(!packPromise)packPromise=PlayerN10Game.load(T,renderer).then(value=>{pack=value;packPromise=null;if(isPhoto()&&photoEligible)activatePhoto();return value;}).catch(error=>{packPromise=null;photoError=error.message;if(isPhoto()&&photoEligible){photoState='fallback';onChange();}});
 }
 window.addEventListener('pagehide',event=>{if(!event.persisted){for(const p of detailPacks.values())p.dispose();for(const p of scanPacks.values())p.dispose();if(pack)pack.dispose();}});
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  renderer.setPixelRatio(visual.pixelRatio(devicePixelRatio));renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
 }
 function build(s){
  restorePhoto();for(const item of owned)item.dispose();owned.clear();photoBindings=[];photoMaterials=new Map();photoGlass=null;photoLights=null;photoState='idle';photoError='';detailState='idle';detailError='';detailActive=false;detailProp=null;detailPropKey='';detailBevel=null;oldProp=[];detailPropRefined=false;detailPropWeathered=false;markedBindings=[];markedMaterials=new Map();markedActive=false;markedHardware=null;markedWasher=null;markedFastenerGeometry=null;markedBevelGeometry=null;weatherBacking=null;weatheredActive=false;scanActive=false;scanState='idle';scanError='';detailPropScan='';c20Contact=null;c20Bevel=null;c20Active=false;
  const S=Salvage,k=s.k,theme=S.zones[k][1],mill=theme===2,snow=theme===3;photoEligible=k===13&&mill;
  const profile=PILARES[S.id(k)+'-'+s.m];
  let seed=profile.seed;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pi=Math.PI,sky=[0xb2d5df,0xffbf88,0xc8d0d3,0xc9e2fa][theme];
  scene=new T.Scene();scene.background=new T.Color(sky);scene.fog=new T.FogExp2(sky,mill?.022:.019);
  const cube=own(new T.BoxGeometry()),rock=own(new T.DodecahedronGeometry(1)),tube=own(new T.CylinderGeometry(.5,.5,1,16)),leaf=own(new T.ConeGeometry(1,1,9));
  for(const geo of [cube,rock,tube,leaf])if(geo.attributes.uv&&!geo.attributes.uv2)geo.setAttribute('uv2',geo.attributes.uv.clone());
  const mat=(color,extra={})=>own(new T.MeshStandardMaterial({color,...extra}));
  const neon=(color,extra={})=>own(new T.MeshBasicMaterial({color,...extra}));
  function group(parent,x=0,y=0,z=0){const o=new T.Group();parent.add(o);o.position.set(x,y,z);return o}
  function make(p,g,m,x,y,z,w,h,d){
   const o=new T.Mesh(g,m);o.scale.set(w,h,d);o.position.set(x,y,z);o.castShadow=o.receiveShadow=!m.isMeshBasicMaterial;p.add(o);return o;
  }
  const box=(p,m,...args)=>make(p,cube,m,...args);
  const cyl=(p,m,x,y,z,w,h)=>make(p,tube,m,x,y,z,w,h,w);
  function texture(id,n,panels){
   const raw=atob(RELIEF[id]),c=document.createElement('canvas');c.width=c.height=512;
   const g=c.getContext('2d'),im=g.createImageData(512,512);
   for(let i=0;i<512*512;i++){
    const x=i%512,y=i>>9;
    const v=raw.charCodeAt((x>>2)+128*(y>>2))*.7+raw.charCodeAt((x&127)+128*(y&127))*.46+rand()*26;
    im.data.set([v,v,v,255],4*i);
   }
   g.putImageData(im,0,0);
   if(panels){
    g.lineWidth=6;g.strokeStyle='#131e29bb';g.strokeRect(0,0,512,512);g.lineWidth=2;g.strokeStyle='#effaff77';g.strokeRect(6,6,500,500);
    for(const x of [17,495])for(const y of [17,495]){g.fillStyle='#182432';g.beginPath();g.arc(x,y,6,0,2*pi);g.fill()}
    for(let i=0;i<24;i++){g.fillStyle='#f6f5ed50';g.fillRect(rand()*512,rand()*512,rand()*72,1)}
   }else for(let i=0;i<3500;i++){g.fillStyle=rand()<.5?'#f6f5ed50':'#12171845';g.fillRect(rand()*512,rand()*512,rand()*7,rand()*3)}
   const t=own(new T.CanvasTexture(c));t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(n,n);t.anisotropy=8;return t;
  }
  const floorMap=texture(profile.material,15,mill),plateMap=texture((profile.material+3)%10,1,true);
  const floor=mat([0x8c865b,0xb57748,0x72787e,0xd1e4eb][theme],{map:floorMap,bumpMap:floorMap,bumpScale:.11});
  const metal=mat(0x465664,{metalness:.48,roughness:.39,map:plateMap,bumpMap:plateMap,bumpScale:.04});
  const plate=mat([0x607363,0x9a5330,0x506174,0x8196a4][theme],{map:plateMap,bumpMap:plateMap,bumpScale:.055});
  const rough=(m,kind,n)=>{m.userData.playerRoughness={map:own(PlayerVisual.roughnessTexture(T,kind,n,profile.seed)),original:m.roughness}};
  rough(floor,snow?'snow':mill?'metal':'floor',15);rough(metal,'metal',1);rough(plate,'plate',1);
  PlayerSurface.bind(T,floor,snow?'snow':'floor',15,profile.seed,own);
  PlayerSurface.bind(T,metal,'metal',1,profile.seed+3,own);PlayerSurface.bind(T,plate,'plate',1,profile.seed+7,own);
  const iron=mat(0x19232e,{metalness:.36}),rust=mat(0xd07d36),silver=mat(0xb9cacc,{metalness:.53}),dark=mat(0x101820);
  const mint=neon(0x66ffe3),yellow=neon(0xffcf49),orange=neon(0xff4a26),white=neon(0xfff5ca);
  box(scene,floor,0,-.18,0,150,.36,150);
  const hemi=new T.HemisphereLight(sky,0xb8a590,mill?1.22:1.65);scene.add(hemi);
  const sun=own(new T.DirectionalLight(theme===1?0xffb875:0xffefd4,theme===1?3.2:2.55));
  sun.position.set(-19,theme===1?13:28,-22);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-29,right:29,top:29,bottom:-29,near:.5,far:85});
  sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.034;sun.shadow.bias=-.00025;scene.add(sun);
  photoLights={hemi,sun,hemiBase:hemi.intensity,sunBase:sun.intensity,radius:sun.shadow.radius,normalBias:sun.shadow.normalBias};
  const skybox=own(new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{horizon:{value:new T.Color(sky)},zenith:{value:new T.Color([0x397fae,0x845685,0x62738d,0x4380ae][theme])},sun:{value:sun.position.clone().normalize()}},
   vertexShader:'varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec3 p;uniform vec3 horizon,zenith,sun;void main(){vec3 d=normalize(p);float v=max(0.,dot(d,sun));vec3 c=mix(horizon,zenith,pow(max(0.,d.y),.53))+vec3(1.,.73,.38)*(pow(v,18.)*.34+pow(v,320.)*.8+smoothstep(.9988,.9992,v));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'}));
  // The bundled Three revision names the output transform encodings_fragment.
  if(!T.ShaderChunk.colorspace_fragment)skybox.fragmentShader=skybox.fragmentShader.replace('colorspace_fragment','encodings_fragment');
  const dome=make(scene,own(new T.SphereGeometry(130,36,20)),skybox,0,0,0,1,1,1);dome.castShadow=false;
  const parts=new Map();
  function batch(g,m,x,y,z,w,h,d,ry=0,rz=0,role=''){
   const key=g.uuid+m.uuid+role;
   if(!parts.has(key))parts.set(key,{g,m,role,list:[]});
   const o=new T.Object3D();o.position.set(x,y,z);o.rotation.set(0,ry,rz);o.scale.set(w,h,d);o.updateMatrix();parts.get(key).list.push(o.matrix);
  }
  const badge=document.createElement('canvas');badge.width=512;badge.height=192;
  const ink=badge.getContext('2d');
  ink.fillStyle='#1b2529';ink.fillRect(0,0,512,192);
  ink.strokeStyle='#d1d5c6';ink.lineWidth=5;ink.strokeRect(8,8,496,176);
  ink.fillStyle='#fbc073';ink.fillRect(18,18,36,156);
  ink.fillStyle='#e8edd7';ink.font='bold 104px monospace';ink.fillText(S.id(k),84,110);
  ink.font='bold 30px monospace';ink.fillText('S E T O R    /    R 7',85,157);
  const plaque=mat(0xffffff,{map:own(new T.CanvasTexture(badge))});
  const hills=mat(snow?0x91adb9:theme===1?0x773f44:0x405969,{flatShading:true});
  for(let i=0;i<50;i++){
   const a=i*pi/25,r=55+rand()*18;
   batch(rock,hills,Math.cos(a)*r,-1,Math.sin(a)*r,10+rand()*9,6+rand()*20,13,a,rand()*.5);
  }
  const bark=mat(0x564336),foliage=[0,1,2].map(i=>mat([[0x214737,0x507338,0x88a846],[0x8f3820,0xca5b26,0xf59b38],[0x445565,0x607589,0x758795],[0x234b55,0x426475,0xe9f8ff]][theme][i],{flatShading:true}));
  if(!mill){
   for(let i=0;i<240;i++){
    const x=rand()*84-42,z=rand()*84-42;if(Math.abs(x)<20&&Math.abs(z)<20)continue;
    const h=4+rand()*9;
    batch(tube,bark,x,h*.42,z,.36,h*.86,.36);
    if(snow)for(let j=0;j<5;j++)batch(leaf,foliage[j<3?0:2],x,h*(.38+.13*j),z,2.4-.34*j,h*.47,2.4-.34*j);
    else for(let j=0;j<16;j++)batch(rock,foliage[j%3],x+rand()*4-2,h*.74+rand()*2,z+rand()*4-2,1.4,1.1,1.6,rand()*5,rand());
   }
   for(let j=0;j<18000;j++){
    const x=rand()*50-25,z=rand()*50-25;
    if(Math.min(Math.abs(x%8),8-Math.abs(x%8),Math.abs(z%8),8-Math.abs(z%8))<1.46&&rand()<.96)continue;
    const h=.09+rand()**2*.43;
    batch(leaf,foliage[j%3],x,h*.37,z,.034,h,.035,rand()*6,rand()-.5);
   }
  }else{
   for(let i=-24;i<=24;i+=6){
    for(const sign of [-1,1]){
     batch(cube,metal,i,5,sign*20,.5,10,.5);batch(cube,metal,sign*20,5,i,.5,10,.5);
     batch(cube,plate,i,5,sign*21,5.9,10,.25);batch(cube,plate,sign*21,5,i,.25,10,5.9);
     batch(cube,metal,i,9,sign*10,.45,.5,21,0,0,'roof-beam');
     batch(cube,white,i,8.7,sign*9,.17,.14,4);
    }
    batch(cube,metal,0,8.6,i,41,.45,.4,0,0,'roof-beam');
    for(let j=-19;j<=19;j+=2)batch(cube,iron,j,9.45,i,.18,2.6,.17,0,j%4===1?.77:-.77,'roof-brace');
    if(i%12===0)batch(cube,plate,0,10.5,i,42,.22,5,0,0,photoEligible?'roof-sheet':'');
   }
  }
  for(const sign of [-1,1])for(let i=-18;i<=18;i+=3){
   for(const axis of [0,1]){
    const x=axis?sign*18.7:i,z=axis?i:sign*18.7;
    batch(cube,metal,x,.63,z,.14,1.26,.14);
    batch(cube,mint,x,1.29,z,.13,.085,.13);
    for(const y of [.38,1])batch(cube,iron,x,y,z,axis?.08:3,.09,axis?3:.08);
   }
  }
  const stone=mat(snow?0xc4d6d9:theme===1?0x935038:0x707772,{map:plateMap,bumpMap:plateMap,bumpScale:.11,roughness:.89});
  rough(stone,'stone',1);PlayerSurface.bind(T,stone,'stone',1,profile.seed+13,own);
  const girders=mat(0xb76c37,{metalness:.4});
  const architecture=[],bandBackings=[];
  for(const [x,z,w,h] of s.walls){
   const height=2.35+rand()*1.2;architecture.push([x-w,0,z-h,x+w,height,z+h]);
   const variant=(k+Math.abs(x+z)/8+(x>0?1:0))%3;
   if(!mill&&variant!==0){
    const rows=snow?4:3;
    for(let j=0;j<rows;j++){
     const span=height/rows,y=span*(j+.5),shrink=.016*rand();
     batch(cube,stone,x,y,z,2*w-shrink,span-.035,2*h-shrink);
     for(const sign of [-1,1]){
      for(let b=0;b<4;b++){
       const size=.25+rand()*.34;
       batch(rock,stone,x+sign*(w-.2),y,z+(b-1.5)*h*.46,.26,size,size,0,.09);
       batch(rock,stone,x+(b-1.5)*w*.46,y,z+sign*(h-.2),size,size,.25,0,.09);
      }
     }
    }
    for(let n=0;n<105;n++){
     const sign=n%2?1:-1,v=height-rand()**2*1.85;
     batch(rock,foliage[n%3],x+sign*(w+.04),v,z+(rand()*2-1)*h,.15,.16,.19,rand(),rand());
     batch(rock,foliage[n%3],x+(rand()*2-1)*w,v,z+sign*(h+.04),.21,.16,.13,rand(),rand());
    }
   }else if(mill&&variant===1){
    batch(cube,metal,x,height*.48,z,2*w,height*.96,2*h);
    for(let j=-1;j<=1;j++){
     const r=Math.min(w*.6,h*1.5);
     batch(tube,plate,x+j*w*.64,height+1,z,r,2.1,r);
     for(const y of [.25,1.82])batch(tube,girders,x+j*w*.64,height+y,z,r+.08,.15,r+.08);
    }
    for(const sign of [-1,1]){
     for(let j=0;j<10;j++)batch(cube,girders,x+sign*(w+.09),.2+j*.32,z,.12,.07,.87);
     for(const side of [-1,1])batch(cube,silver,x+sign*(w+.09),1.65,z+side*.42,.1,3.3,.1);
    }
   }else{
   batch(cube,plate,x,height/2,z,w*2,height,h*2);
   for(const a of [-1,1]){
    for(const b of [-1,1])batch(cube,iron,x+a*w,height/2,z+b*h,.16,height+.15,.16);
    for(const y of [.2,height-.19]){
     batch(cube,metal,x,y,z+a*h,w*2,.22,.15);
     batch(cube,metal,x+a*w,y,z,.15,.22,h*2);
    }
    for(let j=-w+.3;j<w;j+=.46)batch(cube,metal,x+j,height/2,z+a*h,.085,height-.5,.085);
    for(let j=-h+.3;j<h;j+=.46)batch(cube,metal,x+a*w,height/2,z+j,.085,height-.5,.085);
    batch(cube,rust,x,height*.64,z+a*(h+.064),w*2,.14,.025);
    batch(cube,rust,x+a*(w+.064),height*.64,z,.025,.14,h*2);
    if(photoEligible){
     bandBackings.push([x,height*.64,z+a*(h+.031),w*2+.025,.179,.055]);
     bandBackings.push([x+a*(w+.031),height*.64,z,.055,.179,h*2+.025]);
    }
    batch(cube,white,x,height-.2,z+a*(h+.08),.52,.058,.022);
   }
   }
   if(mill||variant===0)for(const sign of [-1,1]){
    batch(cube,plaque,x,1.29,z+sign*(h+.095),1.22,.46,.035,sign===1?0:pi);
    batch(cube,plaque,x+sign*(w+.095),1.29,z,1.22,.46,.035,sign*pi/2);
   }
   if(!mill){
    const crown=snow?foliage[2]:foliage[0];
    for(let j=0;j<32;j++){
     const a=j*2.399;
     batch(rock,crown,x+Math.sin(a)*w*.89,height+.08,z+Math.cos(a)*h*.89,.38,.15+.16*rand(),.42,a);
    }
    if(Math.sin(x*3+z+k)>-.45){
     batch(tube,bark,x,height+1.5,z,.45,3.3,.45);
     for(let j=0;j<47;j++){
      const a=j*2.4,r=2.7*Math.sqrt(j/47);
      batch(rock,foliage[j%3],x+r*Math.cos(a),height+4-r*.42+rand()*.62,z+r*Math.sin(a),.9,.55,.94,a,rand());
      for(let n=0;n<6;n++){
       const f=a+n*.23;
       batch(rock,foliage[n%3],x+(r+.45)*Math.cos(f),height+3.8-r*.42+rand(),z+(r+.45)*Math.sin(f),.32,.21,.31,f,rand());
      }
     }
    }
   }
   if(rand()<.5){batch(tube,silver,x,height+.9,z,.05,2,.05);batch(cube,orange,x,height+1.9,z,.1,.16,.1)}
  }
  for(const {g,m,role,list} of parts.values()){
   const o=own(new T.InstancedMesh(g,m,list.length));list.forEach((matrix,i)=>o.setMatrixAt(i,matrix));
   o.castShadow=g!==leaf&&m!==hills&&!m.isMeshBasicMaterial;o.receiveShadow=true;scene.add(o);
   if(photoEligible){
    const markedRole=role||(m===rust?'orange-band':m===girders?(g===tube?'orange-ring':'orange-ladder'):m===silver?'ladder-rail':'');
    if(markedRole)markedBindings.push({obj:o,original:m,geometry:g,role:markedRole,shape:g===tube?'tube':'box',c19Only:markedRole==='roof-sheet'});
   }
  }
  if(photoEligible){
   c20Contact=PlayerN10C20.contactFloor(T,architecture,own);scene.add(c20Contact);
   // C18-only backing seats the already existing orange stripe on the wall;
   // marks remain decorative and use the exact same wall/collision geometry.
   if(bandBackings.length){
    const backmat=mat(0x282b2c,{metalness:.23,roughness:.88});
    weatherBacking=own(new T.InstancedMesh(cube,backmat,bandBackings.length));const o=new T.Object3D();
    bandBackings.forEach(([x,y,z,w,h,d],i)=>{o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix();weatherBacking.setMatrixAt(i,o.matrix)});
    weatherBacking.receiveShadow=true;weatherBacking.castShadow=false;weatherBacking.visible=false;scene.add(weatherBacking);
   }
   // Inspection covers mounted on the existing wall footprint, purely decorative; no new obstacle.
   photoGlass=group(scene);photoGlass.visible=false;
   const glass=own(new T.MeshPhysicalMaterial({color:0xeff9ff,metalness:0,roughness:.09,transmission:.88,thickness:.035,ior:1.46,side:T.FrontSide,envMapIntensity:.72}));
   const backing=mat(0x284350,{roughness:.68}),seal=mat(0x142329,{roughness:.83});
   const nearby=s.walls.filter(([x,z])=>Math.abs(x)===4&&z===12);
   for(const [x,z,w,h] of nearby){const sign=x<0?1:-1,side=x+sign*w;const panelZ=z+.15;
    box(photoGlass,backing,side+sign*.028,1.41,panelZ,.05,1.18,.82);
    for(const dz of [-.43,.43])box(photoGlass,metal,side+sign*.055,1.41,panelZ+dz,.09,1.27,.07);
    for(const dy of [-.62,.62])box(photoGlass,metal,side+sign*.055,1.41+dy,panelZ,.09,.07,.94);
    for(const dz of [-.35,.35])box(photoGlass,seal,side+sign*.068,1.41,panelZ+dz,.025,1.08,.025);
    for(const dy of [-.3,0,.3])box(photoGlass,plate,side+sign*.06,1.41+dy,panelZ,.035,.036,.67);
    const pane=box(photoGlass,glass,side+sign*.095,1.41,panelZ,.034,1.08,.7);pane.castShadow=false;
   }
   // Capture only architecture and the decorative cover. Actor/weapon/gameplay meshes are created below and untouched.
   scene.traverse(o=>{const m=o.material;if(m!==floor&&m!==metal&&m!==plate&&m!==stone&&m!==iron)return;
    if(o.geometry!==cube&&o.geometry!==tube)return;
    const kind=m===floor||m===stone?'concrete':'metal',detailKind=kind==='concrete'?'concrete':m===iron?'blueDark':o.geometry===tube?'metal':'blue';
    photoBindings.push({obj:o,original:m,geometry:o.geometry,kind,detailKind,detailOnly:m===iron,bevelEligible:m===plate&&o.geometry===cube,shape:o.geometry===tube?'tube':'box'});
   });
  }
  const ring=own(new T.RingGeometry(1.96,2.1,64));make(scene,ring,mint,0,.035,16,1,1,1).rotation.x=-pi/2;
  for(const a of [-1,1]){box(scene,metal,a*2,.96,16,.18,1.92,.18);box(scene,mint,a*2,1.8,16,.19,.5,.19)}
  drones=new Map();
  for(const d of s.drones){
   const root=group(scene);
   make(root,rock,iron,0,0,0,.62,.4,.43);
   const eye=make(root,tube,orange,0,0,.4,.33,.16,.33);eye.rotation.x=pi/2;
   for(const a of [-1,1]){
    box(root,silver,a*.56,0,0,.58,.18,.23);
    cyl(root,dark,a*.81,.09,0,.52,.27);cyl(root,orange,a*.81,.2,0,.54,.06);
    box(root,rust,a*.48,.25,-.12,.12,.36,.3);
   }
   const beam=box(root,orange,0,0,0,.024,.024,1);
   drones.set(d,{root,eye,beam});
  }
  boxes=new Map();
  for(let j=0;j<18;j++){
   const o=group(scene);o.visible=false;
   box(o,iron,0,.32,0,1.04,.64,.78);const lid=box(o,rust,0,.64,0,1.08,.18,.81);
   if(photoEligible)markedBindings.push({obj:lid,original:rust,geometry:cube,role:'orange-crate',shape:'box'});
   for(const sign of [-1,1])box(o,metal,sign*.34,.4,0,.11,.76,.85);
   const flag=cyl(o,yellow,0,1.5,0,.055,1.55);
   const gem=make(o,own(new T.OctahedronGeometry(.22)),yellow,0,2.31,0,1,1,1);
   boxes.set(j,{o,flag,gem});
  }
  marker=make(scene,tube,neon(0xffc95d,{transparent:true,opacity:.3,depthWrite:false}),0,5,0,.18,10,.18);
  tools=new T.Scene();gun=group(tools,.32,-.33,-.55);
  box(gun,dark,0,0,0,.22,.19,.72);box(gun,metal,0,.082,-.06,.23,.09,.59);
  for(const a of [-1,1]){
   box(gun,rust,a*.115,.05,-.15,.025,.09,.42);
   box(gun,mint,a*.13,.06,-.15,.008,.023,.26);
   box(gun,iron,a*.069,.19,-.07,.024,.14,.042);
  }
  box(gun,iron,0,.26,-.07,.16,.024,.04);
  box(gun,mint,0,.19,-.09,.009,.009,.009);
  for(let i=0;i<9;i++)box(gun,iron,0,.135,-.4+i*.043,.16,.023,.022);
  box(gun,iron,0,.14,.13,.14,.02,.096);
  for(let j=0;j<6;j++)box(gun,mint,-.05+j*.02,.153,.13,.013,.008,.054);
  for(const a of [-1,1]){
   for(let j=0;j<9;j++)box(gun,dark,a*.13,.018,-.32+j*.038,.018,.042,.016);
   box(gun,silver,a*.102,.122,.025,.014,.018,.31);
  }
  make(gun,tube,metal,0,.03,-.53,.15,.52,.15).rotation.x=pi/2;
  oldProp=gun.children.slice();
  flash=make(gun,rock,white,0,.03,-.88,.12,.12,.28);
  light=new T.PointLight(0xb0ebff,2,3);tools.add(light);toolHemi=new T.HemisphereLight(0xf8fbff,0x807568,2);tools.add(toolHemi);
  scanKey=new T.DirectionalLight(0xfff4dd,1.10);scanKey.position.set(-.65,1.0,.15);scanKey.visible=false;tools.add(scanKey);scanFill=new T.DirectionalLight(0x9cc6f0,.52);scanFill.position.set(.8,.25,-.8);scanFill.visible=false;tools.add(scanFill);
  const detail=PlayerSurface.addDetail(T,scene,architecture,theme,own);
  if(photoEligible&&detail.hardware){markedHardware=detail.hardware;markedBindings.push({obj:markedHardware,original:markedHardware.material,geometry:markedHardware.geometry,role:'fastener',shape:'tube'});}
  visual.reset(scene,sky,theme,architecture,owned,detail);renderer.shadowMap.needsUpdate=true;resize();if(isPhoto())requestPhoto();
 }
 const fixed=new T.PerspectiveCamera(65,1,.025,5);
 function paint(s,moving){
  const started=performance.now(),t=s.tick/30,view=SView(s);
  cam.position.set(s.x,1.56+(moving?.035*Math.sin(t*11):0),s.z);cam.rotation.set(0,-s.yaw,0,'YXZ');
  for(const [d,{root,eye,beam}] of drones){
   root.visible=d.hp>0;root.position.set(d.x,1.57+.08*Math.sin(3*t+d.index),d.z);
   root.rotation.y=Math.atan2(s.x-d.x,s.z-d.z);
   eye.scale.x=eye.scale.z=d.spark?.7:.33;
   const dist=Salvage.distance(s,d);
   beam.visible=!!d.lock&&d.delay<.48&&dist>1.4;
   beam.scale.z=Math.max(.01,dist-1.25);beam.position.z=beam.scale.z*.5;
  }
  let i=0;
  for(const {o,flag,gem} of boxes.values()){
   const b=s.items[i++];o.visible=!!b;if(!b)continue;
   o.position.set(b.x,0,b.z);gem.rotation.y=t*2;
   flag.visible=gem.visible=b===view;
  }
  marker.position.set(view.x,5,view.z);marker.visible=Salvage.distance(s,view)>2;
  visual.update(cam,performance.now());renderer.autoClear=true;renderer.render(scene,cam);
  const worldCalls=renderer.info.render.calls,worldTriangles=renderer.info.render.triangles;
  fixed.aspect=cam.aspect;fixed.updateProjectionMatrix();
  gun.position.x=Math.min(.34,.23*cam.aspect);gun.position.y=-.38+(moving?.012*Math.cos(10*t):0);
  gun.position.z=-.75+s.flash*.021;gun.rotation.x=s.reload?-.65*Math.sin(pi*s.reload/(Salvage.zones[s.k][1]===1?48:35)):0;
  flash.visible=s.flash>0;light.intensity=s.flash?5:1.1;
  renderer.autoClear=false;renderer.clearDepth();renderer.render(tools,fixed);
  measure={paintNumber:++paintCount,cpuSubmitMs:performance.now()-started,worldDrawCalls:worldCalls,worldTriangles,allocatedTextures:renderer.info.memory.textures,camera:[s.x,cam.position.y,s.z],yaw:s.yaw};
 }
 function SView(s){return Salvage.objective(s)||s.exit}
 return {resize,build,paint,setQuality(mode){
  restorePhoto();requested=mode;photoState='idle';photoError='';detailState='idle';detailError='';scanState='idle';scanError='';visual.setMode(isPhoto()?'cinema':mode);if(isPhoto())requestPhoto();resize();onChange();
 },visualStats(){const q=visual.snapshot();return {...q,...measure,mode:requested,n10Status:isPhoto()?photoState:'idle',n10Error:photoError,n10Bindings:photoActive?photoBindings.filter(b=>detailActive||!b.detailOnly).length:0,n10Instances:photoActive?photoBindings.filter(b=>detailActive||!b.detailOnly).reduce((n,b)=>n+(b.obj.isInstancedMesh?b.obj.count:1),0):0,n10Compiled:photoActive?[...photoMaterials.values()].filter(m=>m.userData.n10Compiled).length:0,n10TextureSize:photoActive?2048:0,detailState,detailError,detailResolution:detailActive?(detailPropKey==='4k'?4096:2048):0,detailTexelsPerMeter:detailActive?detailPacks.get(detailPropKey)?.texelsPerMeter:null,detailPropTexelsPerRenderUnit:detailActive?detailPacks.get(detailPropKey)?.propTexelsPerRenderUnit:null,detailParts:detailActive?detailProp.children.length:0,detailAssetCount:detailActive?detailPacks.get(detailPropKey)?.assetNames.length:0,markedActive,weatheredActive,scanActive,scanState,scanError,c20Active,c20ContactCount:c20Active?c20Contact?.count||0:0,c20Compiled:c20Active?[...markedMaterials.values()].filter(m=>m.userData.c20Compiled).length:0,scanCompiled:scanActive?[...markedMaterials.values()].filter(m=>m.userData.c19Compiled).length:0,scanAssetCount:scanActive?scanPacks.get(scanPackKey())?.assetNames.length:0,scanFast:scanActive&&isFast(),scanWidths:scanActive?scanPacks.get(scanPackKey())?.widths:null,scanMetalScalar:scanActive&&isFast()?scanPacks.get(scanPackKey())?.brush.metalWhite:false,scanGpuEstimateBytes:scanActive?scanPacks.get(scanPackKey())?.gpuEstimate:0,scanPropCompiled:scanActive?new Set(detailProp.children.filter(o=>o.material?.userData.c19Compiled).map(o=>o.material)).size:0,scanSources:scanActive?PlayerN10C19.SOURCES:null,scanPropTexelsPerUnit:scanActive?2048/.72:0,weatheredCompiled:weatheredActive?[...markedMaterials.values()].filter(m=>m.userData.weatheredCompiled).length:0,weatheredBackingCount:weatheredActive||scanActive?weatherBacking?.count||0:0,markedRoleCounts:markedActive?markedBindings.filter(b=>scanActive||!b.c19Only).reduce((counts,b)=>(counts[b.role]=(counts[b.role]||0)+(b.obj.isInstancedMesh?b.obj.count:1),counts),{}):{},markedCompiled:markedActive?[...markedMaterials.values()].filter(m=>m.userData.markedCompiled).length:0,markedWasherCount:markedActive?markedWasher?.count||0:0,markedPropTexelsPerUnit:markedActive?{shell:(detailPropKey==='4k'?4096:2048)/.48,rubber:2048/.42}:null,detailBeveled:detailActive&&detailBevel?photoBindings.filter(b=>b.bevelEligible).reduce((n,b)=>n+(b.obj.isInstancedMesh?b.obj.count:1),0):0,n10AssetCount:photoActive?pack.assets.length:0,n10Glass:photoActive&&!!photoGlass?.visible,probe:photoActive?'photographic-hdr':q.probe,environment:photoActive||q.environment};}};
}
