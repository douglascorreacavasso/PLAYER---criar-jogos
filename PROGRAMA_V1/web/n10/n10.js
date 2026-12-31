'use strict';
(async()=>{
const T=THREE,$=q=>document.querySelector(q),canvas=$('#scene'),status=$('#status');
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(45,1,.02,50);
const V=p=>new T.Vector3(p[0],p[2],-p[1]);
const response=async(path)=>{const r=await fetch(path,{cache:'no-store'});if(!r.ok)throw Error('Arquivo ausente: '+path);return r};
const s=await (await response('contract.json')).json();
if(s.schema!=='PLAYER-N10-LAB-1')throw Error('Contrato incompatível');
camera.filmGauge=s.camera.sensorWidthMm;camera.setFocalLength(s.camera.focalLengthMm);
let mode=1,materials=[],environment=null,assets={},counts={textures:0,normal:0,arm:0,geometry:0},initial=V(s.camera.eye),target=V(s.camera.target);
scene.background=new T.Color(0x535658);
function frame(){const r=canvas.getBoundingClientRect();renderer.setSize(Math.round(r.width),Math.round(r.height),false);camera.aspect=r.width/r.height;camera.fov=T.MathUtils.radToDeg(2*Math.atan(s.camera.sensorWidthMm/(2*s.camera.focalLengthMm*camera.aspect)));camera.updateProjectionMatrix();canvas.dataset.camera=JSON.stringify({fov:camera.fov,aspect:camera.aspect,horizontalFov:T.MathUtils.radToDeg(2*Math.atan(s.camera.sensorWidthMm/(2*s.camera.focalLengthMm))),position:camera.position.toArray()});renderer.render(scene,camera);canvas.dataset.level=String(mode);canvas.dataset.ready='true'}
function reset(){camera.position.copy(initial);camera.lookAt(target);frame()}
window.addEventListener('resize',frame);$('#reset').onclick=reset;
const add=(geo,m,p)=>{const o=new T.Mesh(geo,m);o.position.copy(V(p));o.castShadow=true;o.receiveShadow=true;scene.add(o);counts.geometry++;return o};
function boxGeometry(size,r){
 const dim=[size[0],size[2],size[1]],g=new T.BoxGeometry(...dim,6,6,6),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
 const half=dim.map(x=>x/2),core=half.map(x=>x-r),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 for(let i=0;i<p.count;i++){
  const old=[p.getX(i),p.getY(i),p.getZ(i)],on=[n.getX(i),n.getY(i),n.getZ(i)];
  // Cluster vertices at the rounded edges instead of wasting samples on planar faces.
  const raw=old.map((v,k)=>{const t=Math.round((v/half[k]+1)*3);return [-half[k],-half[k]+r*.25,-half[k]+r,0,half[k]-r,half[k]-r*.25,half[k]][Math.max(0,Math.min(6,t))]});
  const joint=raw.map((v,k)=>clamp(v,-core[k],core[k])),d=new T.Vector3(...raw.map((v,k)=>v-joint[k])).normalize();
  p.setXYZ(i,joint[0]+r*d.x,joint[1]+r*d.y,joint[2]+r*d.z);n.setXYZ(i,d.x,d.y,d.z);
  const axis=on.findIndex(v=>Math.abs(v)>.5),axes=[0,1,2].filter(x=>x!==axis);
  uv.setXY(i,raw[axes[0]]/2+.5,raw[axes[1]]/2+.5);
 }
 g.setAttribute('uv1',uv.clone());g.setAttribute('uv2',uv.clone());return g;
}
function base(color,roughness,metalness){return new T.MeshStandardMaterial({color:new T.Color(...color),roughness,metalness})}
const cm=base(s.materials.n1.concrete,.8,0),mm=base(s.materials.n1.metal,.5,.6),polished=base([.33,.34,.35],.22,1),glassBase=base(s.materials.n1.glass,.65,0);
const glassN10=new T.MeshPhysicalMaterial({color:0xf5fbff,transmission:1,thickness:.035,roughness:.075,ior:1.46,metalness:0,side:T.FrontSide,envMapIntensity:.72});
for(const k of ['floor','concrete','plate']){const q=s.geometry[k];const obj=add(boxGeometry(q.size,q.bevel),k==='plate'?mm:cm,q.position);materials.push({obj,kind:k==='plate'?'metal':'concrete'})}
const g=s.geometry.plate,b=s.geometry.bolts;
for(const [x,y] of b.offsets)add(new T.CylinderGeometry(b.radius,b.radius,b.height,6,1),polished,[g.position[0]+x,g.position[1]+y,g.position[2]+g.size[2]/2+b.height/2]);
const r=s.geometry.ring;add(new T.TorusGeometry(r.majorRadius,r.minorRadius,32,96),polished,r.position);
const q=s.geometry.glass,R=q.outerRadius,I=q.innerRadius,H=q.height,B=q.baseThickness;
const pts=[[.0001,.006],[R-.012,.006],[R,.019],[R,H-.014],[R-.008,H],[I+.007,H],[I,H-.014],[I,B+.012],[I-.012,B],[.0001,B],[.0001,.006]].map(v=>new T.Vector2(...v));
const glass=add(new T.LatheGeometry(pts,128),glassBase,q.position);glass.castShadow=false;glass.receiveShadow=true;
function light(l,energy,shadow=false){const a=new T.DirectionalLight(new T.Color(...l.color),energy);a.position.copy(V(l.position));a.target.position.copy(target);scene.add(a,a.target);if(shadow){a.castShadow=true;a.shadow.mapSize.set(1024,1024);a.shadow.camera.left=-3;a.shadow.camera.right=3;a.shadow.camera.top=3;a.shadow.camera.bottom=-3;a.shadow.camera.near=.1;a.shadow.camera.far=12;a.shadow.bias=-.00015;a.shadow.normalBias=.007;a.shadow.radius=5;}return a}
light(s.lighting.key,2.4,true);light(s.lighting.fill,.45);light(s.lighting.rim,.6);
const ambient=new T.HemisphereLight(0xebf4fa,0x60605b,.38);scene.add(ambient);
function setMode(n){if(n===10&&!environment)return;mode=n;for(const item of materials)item.obj.material=n===10?assets[item.kind].material:(item.kind==='concrete'?cm:mm);glass.material=n===10?glassN10:glassBase;scene.environment=n===10?environment:null;ambient.intensity=n===10?.12:.38;$('#n1').setAttribute('aria-pressed',String(n===1));$('#n10').setAttribute('aria-pressed',String(n===10));status.textContent=n===1?'N1 · cor base · geometria e luz iguais':'N10 experimental · 2 materiais PBR fotográficos 2K, HDRI 1K, vidro com espessura e transmissão aproximada';frame()}
$('#n1').onclick=()=>setMode(1);$('#n10').onclick=()=>setMode(10);
let drag=null;canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY};};
canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
canvas.onpointermove=e=>{if(!drag)return;const offset=camera.position.clone().sub(target),o=new T.Spherical().setFromVector3(offset);o.theta-=(e.clientX-drag.x)*.006;o.phi=Math.max(.3,Math.min(1.53,o.phi+(e.clientY-drag.y)*.004));camera.position.copy(new T.Vector3().setFromSpherical(o).add(target));camera.lookAt(target);drag={x:e.clientX,y:e.clientY};frame()};
function decodeRGBE(a){
 let p=0;const line=()=>{let start=p;while(p<a.length&&a[p]!==10&&p-start<4096)p++;if(p>=a.length||a[p]!==10)throw Error('HDR header');return String.fromCharCode(...a.subarray(start,p++)).replace(/\r$/,'')};
 if(!['#?RADIANCE','#?RGBE'].includes(line()))throw Error('HDR format');let format=false,ended=false;
 for(let i=0;i<128;i++){const l=line();if(!l){ended=true;break}if(l==='FORMAT=32-bit_rle_rgbe')format=true}
 if(!ended||!format)throw Error('RGBE format');const m=line().match(/^-Y (\d+) \+X (\d+)$/);if(!m)throw Error('HDR orientation');
 const h=+m[1],w=+m[2];if(w<8||w>2048||h<4||h>1024)throw Error('HDR dimensions');
 const out=new Float32Array(w*h*4),row=new Uint8Array(w*4),byte=()=>{if(p>=a.length)throw Error('HDR truncado');return a[p++]};
 for(let y=0;y<h;y++){
  if(byte()!==2||byte()!==2||((byte()<<8)|byte())!==w)throw Error('HDR scanline');
  for(let c=0;c<4;c++){let x=0;while(x<w){const n=byte();if(n>128){const run=n-128,v=byte();if(x+run>w)throw Error('HDR RLE');row.fill(v,c*w+x,c*w+x+run);x+=run;}else{if(!n||x+n>w)throw Error('HDR RLE');for(let j=0;j<n;j++)row[c*w+x++]=byte()}}}
  for(let x=0;x<w;x++){const e=row[3*w+x],f=e?Math.pow(2,e-136):0,i=((h-1-y)*w+x)*4;for(let c=0;c<3;c++)out[i+c]=row[c*w+x]*f;out[i+3]=1}
 }
 return {w,h,out};
}
async function bytes(entry){const d=await (await response('assets/'+entry.name)).arrayBuffer();if(d.byteLength!==entry.size)throw Error('Tamanho divergente '+entry.name);const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',d)),n=>n.toString(16).padStart(2,'0')).join('');if(sha!==entry.sha256)throw Error('Hash divergente '+entry.name);return new Uint8Array(d)}
async function texture(data,col){const url=URL.createObjectURL(new Blob([data],{type:'image/jpeg'}));try{const img=new Image();img.src=url;await img.decode();if(img.width!==2048||img.height!==2048)throw Error('Resolução não comprovada');const t=new T.Texture(img);t.colorSpace=col?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;counts.textures++;return t}finally{URL.revokeObjectURL(url)}}
reset();
try{
 const m=await (await response('assets/manifest.json')).json();
 if(m.schema!==1||m.license!=='CC0'||m.files.length!==7)throw Error('Manifesto ausente');
 const files=Object.fromEntries(await Promise.all(m.files.map(async e=>[e.name,await bytes(e)])));
 for(const kind of ['concrete','metal']){
  const spec=s.materials[kind],map=await texture(files[spec.diffuse],true),nm=await texture(files[spec.normal],false),arm=await texture(files[spec.arm],false);
  const ao=arm.clone();ao.channel=1;ao.needsUpdate=true;
  assets[kind]={material:new T.MeshStandardMaterial({map,normalMap:nm,normalScale:new T.Vector2(spec.normalStrength,spec.normalStrength),aoMap:ao,aoMapIntensity:.45,roughnessMap:arm,metalnessMap:arm,roughness:1,metalness:1,envMapIntensity:.85})};counts.normal++;counts.arm++;
 }
 const d=decodeRGBE(files['studio.hdr']);const hdr=new T.DataTexture(d.out,d.w,d.h,T.RGBAFormat,T.FloatType);hdr.mapping=T.EquirectangularReflectionMapping;hdr.colorSpace=T.LinearSRGBColorSpace;hdr.needsUpdate=true;
 const pm=new T.PMREMGenerator(renderer);environment=pm.fromEquirectangular(hdr).texture;pm.dispose();hdr.dispose();
 canvas.dataset.stats=JSON.stringify({...counts,textureSize:2048,hdrSize:[d.w,d.h],source:'CC0 photographic maps; verified SHA-256',renderer:'Three.js '+T.REVISION,transmission:'screen-space approximation'});$('#n10').disabled=false;setMode(10);
}catch(e){status.textContent='N1 disponível; N10 não comprovado. Prepare o pacote CC0 pelo n10_prepare.py. '+e.message;canvas.dataset.error=e.message}
})().catch(e=>{document.querySelector('#status').textContent='Falha do render: '+e.message;document.querySelector('#scene').dataset.error=e.message});
