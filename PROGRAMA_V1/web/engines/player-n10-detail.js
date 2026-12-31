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
  const dims=high?4096:2048;
  return {maps,high,assetNames:files,texelsPerMeter:{piso:dims/2,pisoARM:1024,placas:dims/2.5,vigas:dims/2.5,colunas:dims/2.5,cilindrosOxidados:1024},propTexelsPerRenderUnit:{casco:dims/2.5,borracha:1024},dispose(){for(const t of allocated)t.dispose()}};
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
function prop(T,extra,own){
 const group=new T.Group(),photo=(kind,tint=0xffffff)=>{
  const a=extra.maps[kind];return own(new T.MeshStandardMaterial({color:tint,map:a.map,normalMap:a.normal,normalScale:new T.Vector2(.7,.7),roughnessMap:a.arm,metalnessMap:a.arm,aoMap:a.arm,aoMapIntensity:.32,roughness:1,metalness:1,envMapIntensity:.8}));
 };
 const shell=photo('blue',0xe0e9ee),soft=photo('rubber',0xd4dfdf),steel=own(new T.MeshPhysicalMaterial({color:0xb0bec7,metalness:1,roughness:.25,clearcoat:.22,envMapIntensity:1.0})),dark=own(new T.MeshStandardMaterial({color:0x1a2027,metalness:.08,roughness:.38})),glow=own(new T.MeshStandardMaterial({color:0x43d9d1,emissive:0x44eee0,emissiveIntensity:1.4,metalness:.15,roughness:.24})),cover=own(new T.MeshPhysicalMaterial({color:0xa6e5ee,clearcoat:1,clearcoatRoughness:.07,roughness:.21,metalness:.12,transparent:true,opacity:.26,depthWrite:false,envMapIntensity:.9}));
 function add(mat,size,r,pos,meters=2.5){const o=new T.Mesh(own(rounded(T,size,r,meters)),mat);o.position.set(...pos);group.add(o);return o}
 // Abstract rounded sci-fi shell: decorative contours, a colored inlay and a status graphic.
 // It deliberately contains no functioning mechanism, real-world weapon design, or altered gameplay.
 add(soft,[.254,.205,.64],.04,[0,-.007,0],2);
 add(shell,[.238,.118,.56],.026,[0,.067,-.006]);
 add(shell,[.225,.17,.20],.035,[0,-.004,-.275]);
 add(steel,[.247,.045,.48],.018,[0,.106,.005]);
 add(dark,[.174,.019,.28],.008,[0,.133,.006]);
 const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');x.fillStyle='#102b36';x.fillRect(0,0,512,256);x.strokeStyle='#75e6dc';x.lineWidth=4;x.strokeRect(12,12,488,232);x.font='bold 68px sans-serif';x.fillStyle='#b2fff5';x.fillText('PLAYER',39,101);x.font='30px sans-serif';x.fillStyle='#67bdb8';x.fillText('N10   /   SURFACE',39,165);x.fillStyle='#4af1dd';for(let i=0;i<7;i++)x.fillRect(40+i*62,187,48,13);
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
return {PIN,validate,selection,load,rounded,bevelUnit,prop};
})();
if(typeof module==='object')module.exports=PlayerN10Detail;
