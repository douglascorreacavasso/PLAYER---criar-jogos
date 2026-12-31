'use strict';
// Purely visual, fictional prop and material upgrade. No gameplay inputs or simulation logic.
const PlayerN10Detail=(()=>{
const PIN=Object.freeze({
 "blue_diff_2k.jpg": {
  "size": 1518621,
  "sha256": "82855f6297ad07ea7ea4d1c501e6b56ed4c9c758653ca126bda9fd0ebba63c59",
  "resolution": 2048
 },
 "blue_nor_2k.jpg": {
  "size": 948237,
  "sha256": "4cd3069a918cf891295b369b26f47c0a0631c634d0fd1006b6b7412a8f2b3550",
  "resolution": 2048
 },
 "blue_arm_2k.jpg": {
  "size": 1640935,
  "sha256": "64991aa1059eb36d74fb5973dcc55de9153cf277e8f587a5b7939966737a04e4",
  "resolution": 2048
 },
 "blue_diff_4k.jpg": {
  "size": 5753951,
  "sha256": "297bf7902e3b808bfa75629066cd7010a54e0c5c8f8389e1c2cf3b61444d8e76",
  "resolution": 4096
 },
 "blue_nor_4k.jpg": {
  "size": 4223201,
  "sha256": "8fc214ed6506e46ed797bd1bd9ec4a3640697a0f0aa91de25185085f2b899777",
  "resolution": 4096
 },
 "blue_arm_4k.jpg": {
  "size": 6396167,
  "sha256": "558570872361d2ac1605e46a4c1e604153a25fbb11d4b72d8a0ddce27f0b8502",
  "resolution": 4096
 },
 "rubber_diff_2k.jpg": {
  "size": 1685204,
  "sha256": "a14ed9c9b8235a71ce2d7d0d5d0d949a07b8e895d2b78cb3589a6c755bd95215",
  "resolution": 2048
 },
 "rubber_nor_2k.jpg": {
  "size": 2359393,
  "sha256": "27b1e34b797cf4f8ccbfa8fba1736b0ec6d9e0e14522c095b68fe16d483f2aa5",
  "resolution": 2048
 },
 "rubber_arm_2k.jpg": {
  "size": 3011030,
  "sha256": "45e82627303e16525b1c52266608ceb8db1468339fe214d715219468affaa6ef",
  "resolution": 2048
 },
 "concrete_diff_4k.jpg": {
  "size": 9845645,
  "sha256": "4795e896de9488d24542b2330ea5758ed6a0821ecf17ddf33d2642b09a1cbadf",
  "resolution": 4096
 },
 "concrete_nor_4k.jpg": {
  "size": 12557020,
  "sha256": "cc9daa38acc38e9e257aaa25a04861b3d03a52b840540a179d90f156e3885a9f",
  "resolution": 4096
 }
});

function validate(m){
 if(m?.schema!==1||m.license!=='CC0'||!Array.isArray(m.files)||m.files.length!==Object.keys(PIN).length)throw Error('Manifesto de detalhe N10 inválido');
 const seen=new Set();for(const f of m.files){const p=Object.prototype.hasOwnProperty.call(PIN,f.name)?PIN[f.name]:null;
  if(!p||seen.has(f.name)||p.size!==f.size||p.sha256!==f.sha256||p.resolution!==f.resolution)throw Error('Manifesto de detalhe divergente');seen.add(f.name)}
 return m;
}
function selection(high){return Object.keys(PIN).filter(n=>n.startsWith('rubber')||n.startsWith('blue')&&n.endsWith(high?'4k.jpg':'2k.jpg')||high&&n.startsWith('concrete'))}
async function load(T,renderer,base,high){
 const response=await fetch('n10/detail/manifest.json',{cache:'no-store'});if(!response.ok)throw Error('Pacote N10 detalhe separado não instalado');validate(await response.json());
 const allocated=[],files=selection(high),data={};
 async function tex(name,srgb){
  const p=PIN[name],res=await fetch('n10/detail/assets/'+name,{cache:'no-store'});if(!res.ok)throw Error('Mapa de detalhe ausente: '+name);
  const d=await res.arrayBuffer();if(d.byteLength!==p.size)throw Error('Tamanho divergente '+name);
  const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',d)),n=>n.toString(16).padStart(2,'0')).join('');if(sha!==p.sha256)throw Error('SHA divergente '+name);
  const url=URL.createObjectURL(new Blob([d],{type:'image/jpeg'}));try{
   const img=new Image();img.src=url;await img.decode();if(img.width!==p.resolution||img.height!==p.resolution)throw Error('Resolução divergente '+name);
   const t=new T.Texture(img);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;allocated.push(t);data[name]=t;
  }finally{URL.revokeObjectURL(url)}
 }
 try{
  // Sequential decoding limits temporary RAM; all hashes are checked before the quality mode changes.
  for(const name of files)await tex(name,name.includes('_diff_'));
  const resolution=high?'4k':'2k',maps={...base.maps,blue:{map:data['blue_diff_'+resolution+'.jpg'],normal:data['blue_nor_'+resolution+'.jpg'],arm:data['blue_arm_'+resolution+'.jpg'],scaleMeters:2.5},rubber:{map:data['rubber_diff_2k.jpg'],normal:data['rubber_nor_2k.jpg'],arm:data['rubber_arm_2k.jpg'],scaleMeters:2}};
  if(high)maps.concrete={...base.maps.concrete,map:data['concrete_diff_4k.jpg'],normal:data['concrete_nor_4k.jpg'],scaleMeters:2};
  const dims=high?4096:2048;let weatherMask=null;
  return {maps,high,weatherMask(){if(!weatherMask){weatherMask=makeWeatherMask(T);allocated.push(weatherMask)}return weatherMask},assetNames:files,texelsPerMeter:{piso:dims/2,pisoARM:1024,placas:dims/2.5,vigas:dims/2.5,colunas:dims/2.5,cilindrosOxidados:1024},propTexelsPerRenderUnit:{casco:dims/2.5,borracha:1024},dispose(){for(const t of allocated)t.dispose()}};
 }catch(e){for(const t of allocated)t.dispose();throw e}
}
function rounded(T,size,radius,meters){
 const g=new T.BoxGeometry(...size,8,8,8),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,half=size.map(v=>v/2),core=half.map(v=>v-radius);
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 for(let i=0;i<p.count;i++){
  const src=[p.getX(i),p.getY(i),p.getZ(i)],face=[n.getX(i),n.getY(i),n.getZ(i)],raw=src.map((v,j)=>{
   const k=Math.round((v/half[j]+1)*4);return [-half[j],-half[j]+radius*.15,-half[j]+radius*.45,-half[j]+radius,0,half[j]-radius,half[j]-radius*.45,half[j]-radius*.15,half[j]][clamp(k,0,8)];
  });
  const joint=raw.map((v,j)=>clamp(v,-core[j],core[j])),d=new T.Vector3(...raw.map((v,j)=>v-joint[j])).normalize();
  p.setXYZ(i,joint[0]+radius*d.x,joint[1]+radius*d.y,joint[2]+radius*d.z);n.setXYZ(i,d.x,d.y,d.z);
  const axis=face.findIndex(x=>Math.abs(x)>.5),axes=[0,1,2].filter(j=>j!==axis);
  uv.setXY(i,raw[axes[0]]/meters+.38,raw[axes[1]]/meters+.57);
 }
 return g;
}

function bevelUnit(T){
 const r=.008,g=new T.BoxGeometry(1,1,1,3,3,3),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv,face=n.clone();
 const grid=[-.5,-.5+r,.5-r,.5],coords=[0,r,1-r,1],clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 for(let i=0;i<p.count;i++){
  const raw=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>grid[clamp(Math.round((v+.5)*3),0,3)]);
  const joint=raw.map(v=>clamp(v,-.5+r,.5-r)),d=new T.Vector3(...raw.map((v,k)=>v-joint[k])).normalize();
  p.setXYZ(i,joint[0]+r*d.x,joint[1]+r*d.y,joint[2]+r*d.z);n.setXYZ(i,d.x,d.y,d.z);
  uv.setXY(i,coords[clamp(Math.round(uv.getX(i)*3),0,3)],coords[clamp(Math.round(uv.getY(i)*3),0,3)]);
 }
 g.setAttribute('n10FaceNormal',face);return g;
}
// C17: photographic variation reprojection for painted industrial bands and galvanized surfaces.
 // The source channels are the same pinned CC0 maps, not newly inferred scans.
const MARKED=Object.freeze({
 'orange-band':Object.freeze({paint:true,meters:1.0,normal:.58,roughness:.52}),
 'orange-ladder':Object.freeze({paint:true,meters:.8,normal:.53,roughness:.56}),
 'orange-ring':Object.freeze({paint:true,meters:1,normal:.55,roughness:.56}),
 'orange-crate':Object.freeze({paint:true,meters:.85,normal:.57,roughness:.56}),
 'roof-beam':Object.freeze({paint:false,meters:1.3,normal:.45,roughness:.46}),
 'roof-brace':Object.freeze({paint:false,meters:1.0,normal:.42,roughness:.50}),
 'ladder-rail':Object.freeze({paint:false,meters:.7,normal:.36,roughness:.42}),
 'fastener':Object.freeze({paint:false,meters:.22,normal:.24,roughness:.38})
});
// C18: photo-supported, procedural physical-inspired weathering; not a new scan.
// Bake procedural fields once in a 512-square repeatable linear mask. Mipmaps filter them
// at distance; the pinned photographs remain separate and provide fine texture.
// One texture sample replaces 14 hash evaluations per fragment.
function makeWeatherMask(T){
 const n=512,data=new Uint8Array(n*n*4),mix=(a,b,t)=>a+(b-a)*t,mod=(a,b)=>((a%b)+b)%b;
 const hash=(x,y)=>{let h=(Math.imul(x+173,1597334677)^Math.imul(y+907,3812015801))>>>0;h=Math.imul(h^(h>>>16),2246822519)>>>0;return ((h^(h>>>13))>>>0)/4294967295};
 function noise(u,v,sx,sy,seed){
  const x=u*sx,y=v*sy,ix=Math.floor(x),iy=Math.floor(y),a=x-ix,b=y-iy,fx=a*a*(3-2*a),fy=b*b*(3-2*b);
  const h=(j,k)=>hash(mod(j,sx)+seed,mod(k,sy)+seed*3);
  return mix(mix(h(ix,iy),h(ix+1,iy),fx),mix(h(ix,iy+1),h(ix+1,iy+1),fx),fy);
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=(x+.5)/n,v=(y+.5)/n,i=4*(y*n+x);
  data[i]=Math.round(255*noise(u,v,10,10,17));
  data[i+1]=Math.round(255*noise(u,v,18,48,37));
  data[i+2]=Math.round(255*noise(u,v,84,84,67));
  const ix=Math.floor(u*16),sy=v*104,offset=.38*hash(ix,3),d=Math.abs((sy+offset)%1-.5);
  data[i+3]=Math.round(255*Math.max(0,1-d/.13)*(hash(ix,Math.floor(sy))>.64?1:0));
 }
 const t=new T.DataTexture(data,n,n,T.RGBAFormat,T.UnsignedByteType);
 t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.NoColorSpace;t.generateMipmaps=true;
 t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
}
function weathering(shader,paint,roughness,meters,shape,mask){
 shader.uniforms.c18Mask={value:mask};
 const diffuse='#include <map_fragment>',metal='#include <metalnessmap_fragment>',rough='#include <roughnessmap_fragment>';
 const prop=shape==='prop';
 if(!prop){
  shader.vertexShader='varying vec2 c18LocalUv; varying vec2 c18FaceSize;\n'+shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   mat4 c18Matrix=modelMatrix;
   #ifdef USE_INSTANCING
    c18Matrix=modelMatrix*instanceMatrix;
   #endif
   vec3 c18Size=vec3(length(c18Matrix[0].xyz),length(c18Matrix[1].xyz),length(c18Matrix[2].xyz));
   vec3 c18N=abs(`+(shape==='bevel'?'n10FaceNormal':'normal')+`);
   c18FaceSize=c18N.x>.5?c18Size.zy:c18N.y>.5?c18Size.xz:c18Size.xy;
   `+(shape==='tube'?`if(c18N.y<.7)c18FaceSize=vec2(3.14159265*max(c18Size.x,c18Size.z),c18Size.y);`:'')+`
   c18LocalUv=uv;
  `);
 }
 shader.fragmentShader=(prop?'':'varying vec2 c18LocalUv; varying vec2 c18FaceSize;\n')+ 'uniform sampler2D c18Mask;\n'+shader.fragmentShader;
 const edge=prop?'0.0':shape==='tube'?'(1.0-smoothstep(0.002,0.022,min(c18LocalUv.y,1.0-c18LocalUv.y)*c18FaceSize.y))':'(1.0-smoothstep(0.002,0.022,min(min(c18LocalUv.x,1.0-c18LocalUv.x)*c18FaceSize.x,min(c18LocalUv.y,1.0-c18LocalUv.y)*c18FaceSize.y)))';
 const mood=paint?`
   vec3 c18Pigment=vec3(0.62,0.195,0.025)*c18Variation;
   vec3 c18Stain=mix(vec3(0.075,0.036,0.017),vec3(0.22,0.073,0.019),c18Photo);
   c18Pigment=mix(c18Pigment,c18Stain,0.52*c18Corrode);
   vec3 c18Bare=mix(vec3(0.075,0.080,0.084),vec3(0.42,0.43,0.44),c18Photo);
   diffuseColor.rgb=mix(c18Pigment,c18Bare,clamp(c18Wear*0.94+c18Line*0.45,0.,0.92));
 `:`
   vec3 c18Steel=mix(vec3(0.055,0.072,0.088),vec3(0.43,0.48,0.52),clamp(0.12+0.46*c18Macro+0.30*c18Photo,0.,1.));
   vec3 c18Oxide=vec3(0.095,0.073,0.052)*(0.65+0.65*c18Cloud);
   diffuseColor.rgb=mix(c18Steel,c18Oxide,0.40*c18Corrode+0.16*c18Edge);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.46,0.50,0.53),clamp(c18Line*0.55+c18Wear*0.26,0.,0.56));
 `;
 shader.fragmentShader=shader.fragmentShader.replace(diffuse,diffuse+`
   vec2 c18Meters=vMapUv*`+meters.toFixed(5)+`;
   float c18Photo=smoothstep(0.025,0.37,dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722)));
   vec4 c18Fields=texture2D(c18Mask,c18Meters*.5);
   float c18Macro=c18Fields.r, c18Cloud=c18Fields.g, c18Fine=c18Fields.b;
   float c18Footprint=max(fwidth(c18Meters.x),fwidth(c18Meters.y));
   float c18Micro=1.0-smoothstep(0.012,0.045,c18Footprint);
   float c18Edge=`+edge+`;
   float c18Corrode=smoothstep(0.38,0.73,c18Cloud)*smoothstep(0.22,0.75,c18Macro);
   float c18Chips=smoothstep(0.56,0.82,c18Fine)*c18Micro*(0.30+0.70*c18Cloud);
   float c18Wear=max(c18Edge*(0.24+0.76*smoothstep(0.28,0.72,c18Cloud)),c18Chips);
   float c18Line=c18Fields.a*c18Micro;
   float c18Variation=0.64+0.46*c18Macro+0.18*c18Cloud+0.32*c18Photo;
   `+mood);
 shader.fragmentShader=shader.fragmentShader.replace(metal,metal+'\n'+(paint?'metalnessFactor=mix(0.05,0.85,clamp(c18Wear+c18Line*0.4,0.,1.));':'metalnessFactor=clamp(0.82-0.36*c18Corrode,0.42,0.94);'))
  .replace(rough,rough+'\nroughnessFactor=clamp('+roughness.toFixed(3)+'+0.30*(roughnessFactor-0.5)+0.23*(c18Macro-0.5)+0.24*c18Corrode-0.18*c18Wear-0.12*c18Line,0.20,0.89);');
}
function coating(T,m,paint,roughness,key,weathered=false,meters=1,shape='prop',mask=null){
 const before=m.onBeforeCompile,baseKey=m.customProgramCacheKey();
 m.onBeforeCompile=function(shader,renderer){
  before.call(this,shader,renderer);
  const diffuse='#include <map_fragment>',metal='#include <metalnessmap_fragment>',rough='#include <roughnessmap_fragment>';
  if(![diffuse,metal,rough].every(x=>shader.fragmentShader.includes(x)))throw Error('C17 shader contract unavailable');
  if(weathered){weathering(shader,paint,roughness,meters,shape,mask);m.userData.markedCompiled=true;m.userData.weatheredCompiled=true;return;}
  const pigment=paint?`
    // Reproject the actual photographic luminance variation into an industrial safety-orange coating.
    float c17Wear=smoothstep(0.30,0.67,c17Luma)*0.53;
    vec3 c17Coating=vec3(0.58,0.205,0.034)*mix(0.52,1.30,smoothstep(0.035,0.39,c17Luma));
    diffuseColor.rgb=mix(c17Coating,vec3(0.26,0.27,0.28),c17Wear);
   `:`
    float c17Wear=0.0;
    diffuseColor.rgb=mix(vec3(0.12,0.14,0.16),vec3(0.57,0.60,0.63),smoothstep(0.03,0.52,c17Luma));
   `;
  shader.fragmentShader=shader.fragmentShader.replace(diffuse,diffuse+'\nfloat c17Luma=dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));\n'+pigment)
   .replace(metal,metal+'\n'+(paint?'metalnessFactor=mix(0.08,0.78,c17Wear);':'metalnessFactor=mix(0.62,0.93,metalnessFactor);'))
   .replace(rough,rough+'\nroughnessFactor=clamp('+roughness.toFixed(3)+'+0.32*(roughnessFactor-0.5)+0.10*c17Wear,0.20,0.86);');
  m.userData.markedCompiled=true;
 };
 m.customProgramCacheKey=()=>baseKey+(weathered?'-C18-':'-C17-')+key;
 m.userData.markedCompiled=false;
 return m;
}
function markedMaterial(T,extra,role,shape,weathered=false){
 const recipe=MARKED[role];if(!recipe)throw Error('C17 material not whitelisted');
 const scan=extra.maps.blue;
 const m=PlayerN10Game.material(T,{maps:{coating:{...scan,scaleMeters:recipe.meters}}},'coating',shape);
 m.normalScale.set(recipe.normal*(weathered?1.32:1),recipe.normal*(weathered?1.32:1));m.envMapIntensity=recipe.paint?.84:.95;m.aoMapIntensity=.24;
 m.userData.markedRole=role;
 return coating(T,m,recipe.paint,recipe.roughness,role+'-'+shape,weathered,recipe.meters,shape,weathered?extra.weatherMask():null);
}
// C17 low-cost geometric bevel: 6 face quads, 12 edge quads, 8 corner triangles.
 // Tangent UV selection stays metric; the old 108-triangle C16 grid remains unchanged.
function markedBevel(T){
 const r=.012,h=.5,q=h-r,pos=[],norm=[],uv=[],face=[];
 const axis=(i,s)=>[0,1,2].map(j=>i===j?s:0);
 const add=(vs,ns,f)=>{
  const cross=new T.Vector3(...vs[1]).sub(new T.Vector3(...vs[0])).cross(new T.Vector3(...vs[2]).sub(new T.Vector3(...vs[0])));
  const avg=new T.Vector3(...ns[0]).add(new T.Vector3(...ns[1])).add(new T.Vector3(...ns[2]));
  const order=cross.dot(avg)>0?[0,1,2]:[0,2,1],ax=f.findIndex(x=>Math.abs(x)>.5),axes=[0,1,2].filter(j=>j!==ax);
  for(const k of order){pos.push(...vs[k]);norm.push(...ns[k]);uv.push(vs[k][axes[0]]+.5,vs[k][axes[1]]+.5);face.push(...f)}
 };
 const quad=(vs,ns,f)=>{add([vs[0],vs[1],vs[2]],[ns[0],ns[1],ns[2]],f);add([vs[0],vs[2],vs[3]],[ns[0],ns[2],ns[3]],f)};
 for(let a=0;a<3;a++)for(const sign of [-1,1]){
  const f=axis(a,sign),others=[0,1,2].filter(i=>i!==a),vs=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>{
   const v=[0,0,0];v[a]=sign*h;v[others[0]]=s*q;v[others[1]]=t*q;return v;
  });quad(vs,[f,f,f,f],f);
 }
 for(let a=0;a<3;a++)for(let b=a+1;b<3;b++)for(const s of [-1,1])for(const t of [-1,1]){
  const c=3-a-b,f=axis(a,s),g=axis(b,t),v=(side,end)=>{
   const k=[0,0,0];k[a]=s*(side===0?h:q);k[b]=t*(side===1?h:q);k[c]=end*q;return k;
  };
  quad([v(0,-1),v(0,1),v(1,1),v(1,-1)],[f,f,g,g],f);
 }
 for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
  const f=axis(0,x),g=axis(1,y),j=axis(2,z);
  add([[x*h,y*q,z*q],[x*q,y*h,z*q],[x*q,y*q,z*h]],[f,g,j],f);
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geometry.setAttribute('normal',new T.Float32BufferAttribute(norm,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geometry.setAttribute('n10FaceNormal',new T.Float32BufferAttribute(face,3));geometry.computeBoundingSphere();return geometry;
}
function prop(T,extra,own,refined=false,weathered=false,scan=null){
 const group=new T.Group(),photo=(kind,tint=0xffffff)=>{
  const a=extra.maps[kind];return own(new T.MeshStandardMaterial({color:tint,map:a.map,normalMap:a.normal,normalScale:new T.Vector2(.7,.7),roughnessMap:a.arm,metalnessMap:a.arm,aoMap:a.arm,aoMapIntensity:.32,roughness:1,metalness:1,envMapIntensity:.8}));
 };
 const shell=scan?own(PlayerN10C19.propMaterial(T,scan,false)):photo('blue',refined?0xf2f6f8:0xe0e9ee),soft=photo('rubber',0xd4dfdf),steel=scan?own(PlayerN10C19.propMaterial(T,scan,true)):refined?coating(T,photo('blue'),false,weathered?.42:.34,'cosmetic-shell-inlay',weathered,.48,'prop',weathered?extra.weatherMask():null):own(new T.MeshPhysicalMaterial({color:0xb0bec7,metalness:1,roughness:.25,clearcoat:.22,envMapIntensity:1.0})),dark=own(new T.MeshStandardMaterial({color:0x1a2027,metalness:.08,roughness:.38})),glow=own(new T.MeshStandardMaterial({color:0x43d9d1,emissive:0x44eee0,emissiveIntensity:1.4,metalness:.15,roughness:.24})),cover=own(new T.MeshPhysicalMaterial({color:0xa6e5ee,clearcoat:1,clearcoatRoughness:.07,roughness:.21,metalness:.12,transparent:true,opacity:.26,depthWrite:false,envMapIntensity:.9}));
 if(refined&&!scan){shell.normalScale.set(.48,.48);shell.envMapIntensity=1.02;soft.normalScale.set(.38,.38);steel.normalScale.set(.32,.32);steel.envMapIntensity=1.08;}
 if(weathered&&!scan){coating(T,shell,false,.46,'cosmetic-external-shell',true,.48,'prop',extra.weatherMask());shell.normalScale.set(.78,.78);shell.envMapIntensity=.82;steel.normalScale.set(.66,.66);steel.envMapIntensity=.88;}
 function add(mat,size,r,pos,meters=2.5){const scale=scan?(mat===soft?.79:.72):refined?(mat===soft?.42:.48):meters;const o=new T.Mesh(own(rounded(T,size,r,scale)),mat);o.position.set(...pos);group.add(o);return o}
 // Abstract rounded sci-fi shell: decorative contours, a colored inlay and a status graphic.
 // It deliberately contains no functioning mechanism, real-world weapon design, or altered gameplay.
 add(soft,[.254,.205,.64],.04,[0,-.007,0],2);
 add(shell,[.238,.118,.56],.026,[0,.067,-.006]);
 add(shell,[.225,.17,.20],.035,[0,-.004,-.275]);
 add(steel,[.247,.045,.48],.018,[0,.106,.005]);
 add(dark,[.174,.019,.28],.008,[0,.133,.006]);
 const c=document.createElement('canvas');c.width=refined?1024:512;c.height=refined?512:256;const x=c.getContext('2d');if(refined)x.scale(2,2);x.fillStyle='#102b36';x.fillRect(0,0,512,256);x.strokeStyle='#75e6dc';x.lineWidth=4;x.strokeRect(12,12,488,232);x.font='bold 68px sans-serif';x.fillStyle='#b2fff5';x.fillText('PLAYER',39,101);x.font='30px sans-serif';x.fillStyle='#67bdb8';x.fillText('N10   /   SURFACE',39,165);x.fillStyle='#4af1dd';for(let i=0;i<7;i++)x.fillRect(40+i*62,187,48,13);
 const tex=own(new T.CanvasTexture(c));tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 const display=new T.Mesh(own(new T.PlaneGeometry(.153,.238)),own(new T.MeshBasicMaterial({map:tex,toneMapped:false})));display.rotation.x=-Math.PI/2;display.position.set(0,.145,.006);group.add(display);
 add(cover,[.166,.015,.25],.006,[0,.153,.006]);
 for(const a of [-1,1]){
  add(shell,[.023,.112,.42],.010,[a*.116,.015,.02]);
  add(glow,[.008,.015,.33],.003,[a*.129,.039,.035]);
  add(steel,[.016,.023,.36],.007,[a*.128,-.045,.03]);
  for(let j=0;j<4;j++)add(dark,[.012,.024,.035],.004,[a*.129,.010,.14+j*.047]);
 }
 return group;
}
return {PIN,MARKED,makeWeatherMask,validate,selection,load,rounded,bevelUnit,markedBevel,prop,markedMaterial};
})();
if(typeof module==='object')module.exports=PlayerN10Detail;
