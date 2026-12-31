'use strict';
/* Procedural material maps, independent of the legacy grayscale texture.
   All samples repeat seamlessly; the height field encodes structure, not lighting. */
const PlayerSurface=(()=>{
 const kinds=['metal','plate','stone','floor','snow'],clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const mix=(a,b,t)=>a+(b-a)*t,fract=x=>x-Math.floor(x),smooth=t=>t*t*(3-2*t);
 function fields(kind,size=256,seed=0){
  if(!kinds.includes(kind)||!Number.isInteger(size)||size<32||size>512||(size&(size-1))||!Number.isFinite(seed))throw new RangeError('Invalid surface field');
  const h=new Float32Array(size*size),color=new Uint8Array(size*size*4),normal=new Uint8Array(size*size*4),rough=new Uint8Array(size*size*4),ao=new Uint8Array(size*size*4);
  function hash(x,y,k){let n=Math.imul(x+101,374761393)^Math.imul(y+13,668265263)^Math.imul((seed|0)+k,1274126177);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295}
  function noise(u,v,f,s){let x=u*f,y=v*f,i=Math.floor(x),j=Math.floor(y),a=smooth(fract(x)),b=smooth(fract(y));const wrap=n=>(n%f+f)%f;return mix(mix(hash(wrap(i),wrap(j),s),hash(wrap(i+1),wrap(j),s),a),mix(hash(wrap(i),wrap(j+1),s),hash(wrap(i+1),wrap(j+1),s),a),b)}
  function edge(t){return Math.min(fract(t),1-fract(t))}
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   let u=x/size,v=y/size,i=y*size+x,j=4*i,n=noise(u,v,8,31),q=noise(u,v,32,47),grain=hash(x,y,61)-.5;
   let height=.5,albedo=.72,r=.7,occlusion=1,tint=[1,1,1];
   if(kind==='metal'){
    const brush=noise(u,v,128,11),streak=.5+.5*Math.sin(2*Math.PI*(v*64+.18*noise(u,v,4,77)));
    const scuff=clamp((noise(u,v,16,80)-.68)*3);
    height=.5+.10*(streak-.5)+.035*(brush-.5)+.015*grain;
    albedo=.64+.15*(n-.5)+.08*(streak-.5)+.10*scuff;r=.34+.22*scuff+.12*(brush-.5);tint=[.97,1,1.04];
   }else if(kind==='plate'){
    const seam=Math.min(edge(u*2),edge(v*2)),inset=smooth(clamp(seam/.04)),chipped=clamp((noise(u,v,32,93)-.66)*5)*(1-smooth(clamp(seam/.13)));
    const rust=clamp((noise(u,v,16,109)-.68)*4+chipped*.5);
    height=.22+.42*inset+.12*(q-.5)-.12*chipped+.015*grain;
    albedo=(.42+.31*inset+.20*(n-.5)+.07*grain)*(1-.25*rust);
    r=.53+.32*rust+.12*(q-.5);occlusion=.48+.52*inset;tint=[1+.20*rust,1-.15*rust,1-.30*rust];
   }else if(kind==='stone'){
    const pore=clamp((q-.65)*3),vein=Math.exp(-Math.abs(Math.sin(2*Math.PI*(u*3+v*2+.45*n)))*9);
    height=.43+.24*(n-.5)+.22*(q-.5)-.15*pore+.025*grain;
    albedo=.64+.25*(n-.5)+.15*(q-.5)+.08*vein-.07*pore;
    r=.82+.12*pore+.10*(q-.5);occlusion=1-.45*pore;tint=[1.03,1,.96];
   }else if(kind==='floor'){
    const crack=Math.min(edge(u*4+.08*n),edge(v*4+.08*q)),joint=1-smooth(clamp(crack/.045)),aggregate=clamp((q-.46)*2);
    height=.55+.18*(n-.5)+.13*(aggregate-.5)-.18*joint+.022*grain;
    albedo=.69+.18*(n-.5)+.12*(q-.5)-.21*joint+.04*grain;
    r=.76+.18*aggregate;occlusion=1-.48*joint;tint=[1.04,1,.94];
   }else{
    height=.56+.22*(n-.5)+.18*(q-.5)+.036*grain;
    albedo=.86+.10*(n-.5)+.07*(q-.5)+.04*grain;r=.68+.2*q;occlusion=.88+.12*n;tint=[.96,1,1.03];
   }
   h[i]=height;
   for(let c=0;c<3;c++){color[j+c]=Math.round(clamp(albedo*tint[c])*255);rough[j+c]=Math.round(clamp(r,.2,.98)*255);ao[j+c]=Math.round(clamp(occlusion,.35,1)*255)}color[j+3]=rough[j+3]=ao[j+3]=255;
  }
  const at=(x,y)=>h[((y+size)%size)*size+(x+size)%size],strength=kind==='metal'?2:kind==='plate'?3:2.5;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const dx=(at(x+1,y)-at(x-1,y))*strength,dy=(at(x,y+1)-at(x,y-1))*strength,z=1/Math.hypot(dx,dy,1),i=4*(y*size+x);
   normal[i]=Math.round(127.5*(1-dx*z));normal[i+1]=Math.round(127.5*(1-dy*z));normal[i+2]=Math.round(127.5*(1+z));normal[i+3]=255;
  }
  return {color,normal,rough,ao};
 }
 function texture(T,data,size,repeats,color){
  const t=new T.DataTexture(data,size,size,T.RGBAFormat,T.UnsignedByteType);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeats,repeats);
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;
  if(color){if(T.SRGBColorSpace!==undefined)t.colorSpace=T.SRGBColorSpace;else if(T.sRGBEncoding!==undefined)t.encoding=T.sRGBEncoding}
  t.needsUpdate=true;return t;
 }
 function maps(T,kind,repeats,seed,own){
  const size=256,f=fields(kind,size,seed);
  return {map:own(texture(T,f.color,size,repeats,true)),normalMap:own(texture(T,f.normal,size,repeats,false)),roughnessMap:own(texture(T,f.rough,size,repeats,false)),aoMap:own(texture(T,f.ao,size,repeats,false))};
 }
 function bind(T,m,kind,repeats,seed,own){m.userData.playerSurface={maps:maps(T,kind,repeats,seed,own),baseline:{map:m.map,bumpMap:m.bumpMap,normalMap:m.normalMap,aoMap:m.aoMap,aoMapIntensity:m.aoMapIntensity,normalScale:m.normalScale.clone()}}}
 function apply(m,enhanced){
  const s=m.userData.playerSurface;if(!s)return;
  if(enhanced){
   m.map=s.maps.map;m.normalMap=s.maps.normalMap;m.roughnessMap=s.maps.roughnessMap;m.roughness=1;m.aoMap=s.maps.aoMap;m.aoMapIntensity=.65;m.bumpMap=null;m.normalScale.set(.8,.8);
  }else{Object.assign(m,{map:s.baseline.map,bumpMap:s.baseline.bumpMap,normalMap:s.baseline.normalMap,aoMap:s.baseline.aoMap,aoMapIntensity:s.baseline.aoMapIntensity});m.normalScale.copy(s.baseline.normalScale)}
 }
 function contactField(size=64){
  const src=new Uint8Array(size*size*4);for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const u=(x+.5)/size,v=(y+.5)/size,a=clamp(1-Math.abs(2*v-1)),end=clamp(Math.min(u,1-u)*12),i=4*(y*size+x);
   src[i]=src[i+1]=src[i+2]=20;src[i+3]=Math.round(100*a*a*end);
  }return src;
 }
 function addDetail(T,scene,architecture,theme,own){
  // Static architectural trim and contact decals. No gameplay geometry is modified.
  const geo=own(new T.CylinderGeometry(.5,.5,1,6)),metal=own(new T.MeshStandardMaterial({color:0x84909a,metalness:.65,roughness:.48}));
  const bolts=[],strips=[];for(const [x0,y0,z0,x1,y1,z1] of architecture){
   const x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0;
   for(const sign of [-1,1]){
    strips.push([x,.006,z+sign*(d/2+.12),w+.3,.45,0]);
    strips.push([x+sign*(w/2+.12),.006,z,d+.3,.45,Math.PI/2]);
    if(theme===2)for(const yy of [.35,y1-.35]){
     for(const xx of [x0+.19,x1-.19])bolts.push([xx,yy,z+sign*(d/2+.085),Math.PI/2,0]);
     for(const zz of [z0+.19,z1-.19])bolts.push([x+sign*(w/2+.085),yy,zz,0,Math.PI/2]);
    }
   }
  }
  const contact=own(new T.DataTexture(contactField(),64,64,T.RGBAFormat,T.UnsignedByteType));contact.needsUpdate=true;contact.minFilter=T.LinearFilter;
  const decal=own(new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,side:T.DoubleSide}));
  const plane=own(new T.PlaneGeometry(1,1)),shadows=own(new T.InstancedMesh(plane,decal,strips.length)),obj=new T.Object3D();
  for(let i=0;i<strips.length;i++){const [x,y,z,w,d,ry]=strips[i];obj.position.set(x,y,z);obj.rotation.set(-Math.PI/2,0,ry,'YXZ');obj.scale.set(w,d,1);obj.updateMatrix();shadows.setMatrixAt(i,obj.matrix)}
  shadows.frustumCulled=false;scene.add(shadows);
  const hardware=own(new T.InstancedMesh(geo,metal,bolts.length));
  for(let i=0;i<bolts.length;i++){const [x,y,z,rx,rz]=bolts[i];obj.position.set(x,y,z);obj.rotation.set(rx,0,rz);obj.scale.set(.095,.045,.095);obj.updateMatrix();hardware.setMatrixAt(i,obj.matrix)}
  hardware.castShadow=false;hardware.receiveShadow=true;hardware.frustumCulled=false;scene.add(hardware);
  return {set(active,quality){shadows.visible=active;hardware.visible=active&&quality!=='economy'},contactStrips:strips.length,bolts:bolts.length};
 }
 return {fields,contactField,maps,bind,apply,addDetail};
})();
if(typeof module==='object')module.exports=PlayerSurface;
