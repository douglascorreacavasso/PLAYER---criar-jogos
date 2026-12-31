'use strict';
const PlayerN10Game=(()=>{
const PIN=Object.freeze({
 "concrete_diff.jpg": {
  "size": 2559056,
  "sha256": "8662d6f8f1c40277a507fa259cd79392346e598de68add790b4102170092e34d"
 },
 "concrete_nor.jpg": {
  "size": 3100672,
  "sha256": "7fef61132d948d0e6476824289a21f8aa76a7930e2647ece0a0279d6972550f3"
 },
 "concrete_arm.jpg": {
  "size": 2994585,
  "sha256": "a4912ae65c15d2f3a873e66b161bd5b5235cb3429eede8d3f4a4724513188bd1"
 },
 "metal_diff.jpg": {
  "size": 2604239,
  "sha256": "2bf77bbcf18c862bf1e1501d1953ce9d511e80df6305b46e2f38b788bd37b581"
 },
 "metal_nor.jpg": {
  "size": 565185,
  "sha256": "1da6ddb0f455d53636754b3b629942e6aec2f77fafaf6a53cee102ec107854c1"
 },
 "metal_arm.jpg": {
  "size": 4445975,
  "sha256": "7224eb8f7563ba0822fc882dff8d287049929a5cb17299f08004b1a3c3fe9e55"
 },
 "studio.hdr": {
  "size": 1589468,
  "sha256": "45ecf08f0d6e3f11ccfa70c5b34f478833940a4784d6ccb5842938e90e6e66ac"
 }
});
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

function physicalScale(size,normal,kind='box',meters=2){
 const [x,y,z]=size;if(![x,y,z,...normal,meters].every(Number.isFinite)||Math.min(x,y,z,meters)<=0)throw Error('Dimensions');
 if(kind==='tube'&&Math.abs(normal[1])<.7)return [Math.PI*Math.max(x,z)/meters,y/meters];
 if(Math.abs(normal[0])>.5)return [z/meters,y/meters];
 if(Math.abs(normal[1])>.5)return [x/meters,z/meters];
 return [x/meters,y/meters];
}
function validate(m){
 if(m?.schema!==1||m.license!=='CC0'||!Array.isArray(m.files)||m.files.length!==Object.keys(PIN).length)throw Error('Manifesto N10 não verificado');
 const seen=new Set();
 for(const f of m.files){const p=Object.prototype.hasOwnProperty.call(PIN,f.name)?PIN[f.name]:null;if(!p||seen.has(f.name)||p.size!==f.size||p.sha256!==f.sha256)throw Error('Manifesto N10 divergente');seen.add(f.name)}
 return m.files;
}
async function get(name){const p=Object.prototype.hasOwnProperty.call(PIN,name)?PIN[name]:null;if(!p)throw Error('Arquivo N10 desconhecido');const r=await fetch('n10/assets/'+name,{cache:'no-store'});if(!r.ok)throw Error('Pacote N10 incompleto: '+name);const d=await r.arrayBuffer();if(d.byteLength!==p.size)throw Error('Tamanho N10 divergente: '+name);
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',d)),n=>n.toString(16).padStart(2,'0')).join('');if(sha!==p.sha256)throw Error('Hash N10 divergente: '+name);return new Uint8Array(d);
}
async function imageTexture(T,renderer,data,srgb){
 const url=URL.createObjectURL(new Blob([data],{type:'image/jpeg'}));try{
  const img=new Image();img.src=url;await img.decode();if(img.width!==2048||img.height!==2048)throw Error('Mapa N10 fora de 2K');
  const tex=new T.Texture(img);tex.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());tex.needsUpdate=true;return tex;
 }finally{URL.revokeObjectURL(url)}
}
async function load(T,renderer){
 if(!renderer.capabilities.isWebGL2||renderer.capabilities.maxTextureSize<2048||!globalThis.crypto?.subtle)throw Error('WebGL2/2K/verificação SHA indisponível; Cinema preservado');
 const r=await fetch('n10/assets/manifest.json',{cache:'no-store'});if(!r.ok)throw Error('Prepare o pacote fotográfico N10');
 const list=validate(await r.json()),d=Object.fromEntries(await Promise.all(list.map(async f=>[f.name,await get(f.name)])));
 const maps={},allocated=[];let target=null,hdr=null,pm=null;
 try{
 for(const kind of ['concrete','metal']){
  const map=await imageTexture(T,renderer,d[kind+'_diff.jpg'],true);allocated.push(map);
  const normal=await imageTexture(T,renderer,d[kind+'_nor.jpg'],false);allocated.push(normal);
  const arm=await imageTexture(T,renderer,d[kind+'_arm.jpg'],false);allocated.push(arm);
  arm.channel=0;maps[kind]={map,normal,arm};
 }
 const h=decodeRGBE(d['studio.hdr']);if(h.w!==1024||h.h!==512)throw Error('HDRI fora de 1K');
 hdr=new T.DataTexture(h.out,h.w,h.h,T.RGBAFormat,T.FloatType);hdr.mapping=T.EquirectangularReflectionMapping;hdr.colorSpace=T.LinearSRGBColorSpace;hdr.needsUpdate=true;
 pm=new T.PMREMGenerator(renderer);target=pm.fromEquirectangular(hdr);
 return {maps,target,assets:list.map(x=>x.name),dispose(){target.dispose();for(const t of allocated)t.dispose()}};
 }catch(e){target?.dispose();for(const t of allocated)t.dispose();throw e}finally{pm?.dispose();hdr?.dispose()}
}
function material(T,pack,kind,shape){
 const p=pack.maps[kind],meters=p.scaleMeters||2,m=new T.MeshStandardMaterial({color:kind==='blueDark'?0x98a6b2:0xffffff,map:p.map,normalMap:p.normal,normalScale:new T.Vector2(kind==='concrete'?.68:.7,kind==='concrete'?.68:.7),roughnessMap:p.arm,metalnessMap:p.arm,aoMap:p.arm,aoMapIntensity:.42,roughness:1,metalness:1,envMapIntensity:kind==='concrete'?.55:.72});
 m.userData.n10Kind=kind;m.userData.n10Compiled=false;
 // Native cube/cylinder UVs scaled by the actual world-space instance dimensions.
 // Both regular floor meshes and instanced, nonuniformly scaled architecture use the same metric rule.
 m.onBeforeCompile=shader=>{
  const injection=`
  mat4 playerN10World=modelMatrix;
  #ifdef USE_INSTANCING
   playerN10World=modelMatrix*instanceMatrix;
  #endif
  vec3 playerN10Size=vec3(length(playerN10World[0].xyz),length(playerN10World[1].xyz),length(playerN10World[2].xyz));
  vec3 playerN10N=abs(`+(shape==='bevel'?'n10FaceNormal':'normal')+`);
  vec2 playerN10Repeat;vec2 playerN10Origin;
  if(playerN10N.x>.5){playerN10Repeat=playerN10Size.zy*.5;playerN10Origin=playerN10World[3].zy*.5;}
  else if(playerN10N.y>.5){playerN10Repeat=playerN10Size.xz*.5;playerN10Origin=playerN10World[3].xz*.5;}
  else{playerN10Repeat=playerN10Size.xy*.5;playerN10Origin=playerN10World[3].xy*.5;}
  `+(shape==='tube'?`if(playerN10N.y<.7){playerN10Repeat=vec2(3.14159265*max(playerN10Size.x,playerN10Size.z),playerN10Size.y)*.5;playerN10Origin=playerN10World[3].xy*.5;}`:'')+`
  playerN10Repeat *= `+(2/meters).toFixed(8)+`; playerN10Origin *= `+(2/meters).toFixed(8)+`;
  #ifdef USE_MAP
   vMapUv=vMapUv*playerN10Repeat+playerN10Origin;
  #endif
  #ifdef USE_NORMALMAP
   vNormalMapUv=vNormalMapUv*playerN10Repeat+playerN10Origin;
  #endif
  #ifdef USE_ROUGHNESSMAP
   vRoughnessMapUv=vRoughnessMapUv*playerN10Repeat+playerN10Origin;
  #endif
  #ifdef USE_METALNESSMAP
   vMetalnessMapUv=vMetalnessMapUv*playerN10Repeat+playerN10Origin;
  #endif
  #ifdef USE_AOMAP
   vAoMapUv=vAoMapUv*playerN10Repeat+playerN10Origin;
  #endif
  `;
  if(!shader.vertexShader.includes('#include <uv_vertex>'))throw Error('N10 UV unavailable');
  shader.vertexShader=(shape==='bevel'?'attribute vec3 n10FaceNormal;\n':'')+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n'+injection);m.userData.n10Compiled=true;
 };
 m.customProgramCacheKey=()=> 'player-n10-metric-'+shape+'-'+meters;
 return m;
}
return {PIN,validate,decodeRGBE,physicalScale,load,material};
})();
if(typeof module==='object')module.exports=PlayerN10Game;
