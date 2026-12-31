'use strict';
// C19 independent CC0 source maps. Pure appearance only, no simulation logic.
const PlayerN10C19=(()=>{
const PIN=Object.freeze({
 "paint_diff_2k.jpg": {
  "size": 1952454,
  "sha256": "4c887dd400ed8a5964377c65e20654262307d6888443eae85feb80cc6e72287a",
  "resolution": 2048
 },
 "paint_nor_gl_2k.jpg": {
  "size": 1307478,
  "sha256": "a7aa9c3e4b6859c723c8e9dc5b96d7ed6eed863271358a91641c727555da75ce",
  "resolution": 2048
 },
 "paint_arm_2k.jpg": {
  "size": 705888,
  "sha256": "500189e41e84d017937608171370b18e862d2c6d808c2b98963b8e23642b1cd4",
  "resolution": 2048
 },
 "paint_diff_4k.jpg": {
  "size": 6794718,
  "sha256": "0110d6bf4a7a233968047cccf7bb366927278f625de6299821f6b4a9cb441d75",
  "resolution": 4096
 },
 "paint_nor_gl_4k.jpg": {
  "size": 3569260,
  "sha256": "21951f8de5466806be97d746fcaeac0cd988ef6a8f734f6c1cd7333d535f187c",
  "resolution": 4096
 },
 "paint_arm_4k.jpg": {
  "size": 3648302,
  "sha256": "83da72a40a8a3c148f24b0e5e198c3b2e4687406e03993db3f4034290841b227",
  "resolution": 4096
 },
 "brush_diff_2k.jpg": {
  "size": 1599399,
  "sha256": "9d429c973ff686ea31d64ac6ca804d1d3130a0e06d364a1438934f1d584b9d92",
  "resolution": 2048
 },
 "brush_normal_2k.jpg": {
  "size": 2954818,
  "sha256": "326b329f83f7466f0a3c29a055e38b6dd00e68994891adb76ede59db8501f8d7",
  "resolution": 2048
 },
 "brush_rough_2k.jpg": {
  "size": 1753801,
  "sha256": "4baa2e0d195f056abd3f3aa2c78ee0266e62a3e4856096450a93875d17c5a746",
  "resolution": 2048
 },
 "brush_metal_2k.jpg": {
  "size": 16545,
  "sha256": "b65d6b9091747bd81ee58adedcb6209d8ee21b2bde9298d7216989ada85ef622",
  "resolution": 2048
 }
});
const SOURCES=Object.freeze({orange:'Poly Haven rusty_metal_02 (1m; 2K/4K; direct photo)',roof:'Poly Haven metal_plate_02 (2m; 2K; existing admitted photo)',cosmetic:'ambientCG Metal012 (2K; authored procedural PBR, not scan)',concrete:'Poly Haven hangar_concrete_floor (existing admitted photo)'});
const ROLES=Object.freeze({
 'orange-band':{paint:true,meters:1,normal:.44,ao:.36,tint:[1.12,.63,.48]},
 'orange-ladder':{paint:true,meters:1,normal:.36,ao:.31,tint:[1.10,.61,.47]},
 'orange-ring':{paint:true,meters:1,normal:.37,ao:.35,tint:[1.10,.62,.48]},
 'orange-crate':{paint:true,meters:1,normal:.40,ao:.34,tint:[1.12,.65,.49]},
 'roof-beam':{paint:false,meters:2,normal:.36,ao:.48,tint:[.11,.14,.17]},
 'roof-brace':{paint:false,meters:2,normal:.30,ao:.45,tint:[.075,.095,.12]},
 'roof-sheet':{paint:false,meters:2,normal:.40,ao:.38,tint:[.15,.18,.20]},
 'ladder-rail':{paint:false,meters:2,normal:.26,ao:.32,tint:[.14,.17,.21]},
 'fastener':{paint:false,meters:2,normal:.13,ao:.40,tint:[.15,.18,.21]}
});
function validate(m){
 if(m?.schema!==1||m.license!=='CC0'||!Array.isArray(m.files)||m.files.length!==Object.keys(PIN).length)throw Error('C19 manifesto inválido');
 const seen=new Set();for(const f of m.files){const p=Object.prototype.hasOwnProperty.call(PIN,f.name)?PIN[f.name]:null;if(!p||seen.has(f.name)||p.size!==f.size||p.sha256!==f.sha256||p.resolution!==f.resolution)throw Error('C19 manifesto divergente');seen.add(f.name)}return m;
}
function selection(high,fast=false){const color=high?'4k':'2k',data=high&&!fast?'4k':'2k';return Object.keys(PIN).filter(n=>n.startsWith('brush_')||n===('paint_diff_'+color+'.jpg')||n===('paint_nor_gl_'+data+'.jpg')||n===('paint_arm_'+data+'.jpg'))}
function uniformWhiteMetal(image){
 // Verify every decoded pixel, never assume a source metal map is constant.
 const c=document.createElement('canvas');c.width=image.width;c.height=image.height;
 const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0);
 const d=g.getImageData(0,0,c.width,c.height).data;
 let white=true;for(let i=0;i<d.length;i+=4)if(d[i]!==255||d[i+1]!==255||d[i+2]!==255){white=false;break;}
 c.width=c.height=1;return white;
}
function textureBytes(width){return Math.round(width*width*4*4/3);}
async function load(T,renderer,high,fast=false,cache=new Map()){
 const response=await fetch('n10/c19/manifest.json',{cache:'no-store'});if(!response.ok)throw Error('C19 pacote CC0 separado não instalado');validate(await response.json());
 const files=selection(high,fast),acquired=[],textures={};let released=false;
 async function read(name){
    const p=PIN[name],r=await fetch('n10/c19/assets/'+name,{cache:'no-store'});if(!r.ok)throw Error('C19 mapa ausente '+name);
    const d=await r.arrayBuffer();if(d.byteLength!==p.size)throw Error('C19 tamanho divergente '+name);
    const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',d)),v=>v.toString(16).padStart(2,'0')).join('');if(sha!==p.sha256)throw Error('C19 SHA divergente '+name);
    const url=URL.createObjectURL(new Blob([d],{type:'image/jpeg'}));
    try{const img=new Image();img.src=url;await img.decode();if(img.width!==p.resolution||img.height!==p.resolution)throw Error('C19 resolução divergente '+name);
     const t=new T.Texture(img);t.colorSpace=name.includes('_diff_')?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.channel=0;t.needsUpdate=true;return t;
    }finally{URL.revokeObjectURL(url)}
 }
 function dispose(){if(released)return;released=true;for(const [name,item] of acquired){item.refs--;if(item.refs===0){if(cache.get(name)===item)cache.delete(name);item.promise.then(t=>t.dispose()).catch(()=>{});}}}
 try{
 for(const name of files){
  let e=cache.get(name);if(!e){e={refs:0,promise:read(name)};cache.set(name,e);}
  e.refs++;acquired.push([name,e]);textures[name]=await e.promise;
 }
 const color=high?'4k':'2k',data=high&&!fast?'4k':'2k',metalWhite=fast?uniformWhiteMetal(textures['brush_metal_2k.jpg'].image):false;
 const widths={paintColor:high?4096:2048,paintNormal:high&&!fast?4096:2048,paintARM:high&&!fast?4096:2048,brush:2048};
 const gpuEstimate=files.filter(n=>!(fast&&metalWhite&&n==='brush_metal_2k.jpg')).reduce((total,n)=>total+textureBytes(PIN[n].resolution),0);
 return {paint:{map:textures['paint_diff_'+color+'.jpg'],normal:textures['paint_nor_gl_'+data+'.jpg'],arm:textures['paint_arm_'+data+'.jpg'],scaleMeters:1},brush:{map:textures['brush_diff_2k.jpg'],normal:textures['brush_normal_2k.jpg'],rough:textures['brush_rough_2k.jpg'],metal:textures['brush_metal_2k.jpg'],metalWhite},assetNames:files,fast,widths,gpuEstimate,dispose};
 }catch(e){dispose();throw e}
}
function roleMaterial(T,base,scan,role,shape){
 const recipe=ROLES[role];if(!recipe)throw Error('C19 role not admitted');
 // Use source reflectance, roughness, AO and normal; no procedural noise, no discarded ARM.
 const source=recipe.paint?scan.paint:{...base.maps.metal,scaleMeters:recipe.meters};
 const m=PlayerN10Game.material(T,{maps:{industrial:source}},'industrial',shape);
 m.normalScale.set(recipe.normal,recipe.normal);m.aoMapIntensity=recipe.ao;m.envMapIntensity=recipe.paint?.65:.83;
 m.userData.c19Role=role;m.userData.c19Compiled=false;
 const before=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.onBeforeCompile=function(shader,renderer){
  before.call(this,shader,renderer);const tag='#include <map_fragment>';if(!shader.fragmentShader.includes(tag))throw Error('C19 map contract missing');
  const tone=recipe.paint?`diffuseColor.rgb=clamp(diffuseColor.rgb*vec3(${recipe.tint.map(n=>n.toFixed(3)).join(',')}),0.,1.);`:
   `float c19Y=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
   // Neutral industrial steel finish; preserve underlying photographed spatial pattern.
   diffuseColor.rgb=mix(vec3(${recipe.tint.map(n=>n.toFixed(3)).join(',')}),vec3(.48,.52,.55),smoothstep(.025,.36,c19Y));`;
  shader.fragmentShader=shader.fragmentShader.replace(tag,tag+'\n'+tone);
  m.userData.c19Compiled=true;
 };
 m.customProgramCacheKey=()=>key+'-C19-'+role;return m;
}
function propMaterial(T,scan,trim){
 const b=scan.brush;
 const m=new T.MeshStandardMaterial({color:trim?0xcdd9e0:0xa8b6c2,map:b.map,normalMap:b.normal,normalScale:new T.Vector2(.20,.20),roughnessMap:b.rough,metalnessMap:scan.fast&&b.metalWhite?null:b.metal,roughness:1,metalness:1,envMapIntensity:trim?.96:.79});
 // The admitted source is nearly mirror-smooth. Artist surface treatment widens its roughness
 // while preserving actual roughness differences (not a measurement of any real equipment).
 m.onBeforeCompile=shader=>{
  const tag='#include <roughnessmap_fragment>';if(!shader.fragmentShader.includes(tag))throw Error('C19 roughness contract missing');
  shader.fragmentShader=shader.fragmentShader.replace(tag,tag+'\nroughnessFactor=clamp('+(trim?'.18':'.25')+'+roughnessFactor*.82,.20,.62);');
  m.userData.c19Compiled=true;
 };
 m.customProgramCacheKey=()=>(trim?'player-c19-brush-inlay':'player-c19-brush-shell')+(scan.fast&&b.metalWhite?'-constant-metal':'');m.userData.c19Role=trim?'prop-inlay':'prop-shell';
 return m;
}
return {PIN,SOURCES,ROLES,selection,validate,load,roleMaterial,propMaterial,uniformWhiteMetal,textureBytes};
})();
if(typeof module==='object')module.exports=PlayerN10C19;
