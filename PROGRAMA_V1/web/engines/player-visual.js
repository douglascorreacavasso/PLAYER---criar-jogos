'use strict';
const PlayerVisual=(()=>{
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const finite=(v,f)=>Number.isFinite(v)?v:f;
 const profiles=Object.freeze({
  original:Object.freeze({dpr:1.6,anisotropy:8,detail:1,environment:0,adaptive:false}),
  balanced:Object.freeze({dpr:1.45,anisotropy:8,detail:.52,environment:.6,adaptive:true}),
  cinema:Object.freeze({dpr:1.8,anisotropy:16,detail:.68,environment:.85,adaptive:true}),
  'cinema-previous':Object.freeze({dpr:1.8,anisotropy:16,detail:.68,environment:.85,adaptive:true}),
  economy:Object.freeze({dpr:1,anisotropy:2,detail:.46,environment:.45,adaptive:true})
 });
 const valid=mode=>Object.prototype.hasOwnProperty.call(profiles,mode);
 const getProfile=mode=>valid(mode)?profiles[mode]:profiles.balanced;
 // Slab intersection with architecture only. No entities, objectives or game rules.
 function focusDistance(origin,direction,boxes,{near=.3,far=32}={}){
  if(!Array.isArray(origin)||!Array.isArray(direction)||origin.length!==3||direction.length!==3||
     [...origin,...direction].some(v=>!Number.isFinite(v))||!Number.isFinite(near)||!Number.isFinite(far)||near<=0||far<near)return null;
  const magnitude=Math.hypot(...direction);if(magnitude<1e-9)return null;
  const ray=direction.map(v=>v/magnitude);let best=far,hit=false;
  for(const box of Array.isArray(boxes)?boxes:[]){
   if(!Array.isArray(box)||box.length!==6||box.some(v=>!Number.isFinite(v))||box.slice(0,3).some((v,i)=>v>box[i+3]))continue;
   let lo=near,hi=best;
   for(let i=0;i<3;i++){
    if(Math.abs(ray[i])<1e-9){if(origin[i]<box[i]||origin[i]>box[i+3]){lo=Infinity;break}continue}
    const a=(box[i]-origin[i])/ray[i],b=(box[i+3]-origin[i])/ray[i];
    lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));if(lo>hi)break;
   }
   if(lo<=hi){best=lo;hit=true}
  }
  return {distance:best,hit};
 }
 function smooth(current,target,dt,seconds){
  if(!Number.isFinite(target))return finite(current,1);
  if(!Number.isFinite(current))return target;
  return current+(target-current)*(1-Math.exp(-clamp(finite(dt,0),0,.25)/Math.max(.01,finite(seconds,.3))));
 }
 function detailWeight(view,focus,floor){
  const [x,y,z]=view,depth=Math.max(.1,Math.abs(z)),angular=Math.hypot(x,y)/depth;
  const a=clamp((angular-.15)/.55,0,1),d=clamp(Math.abs(depth-focus)/Math.max(4,focus*.7),0,1);
  return 1-(1-clamp(floor,0,1))*Math.max(a*a*(3-2*a),d*d*(3-2*d));
 }
 // Directional sky proxy; not eye tracking, HDR metering or physical exposure.
 function exposure(theme,forwardX,forwardY,forwardZ){
  const sx=-19,sy=theme===1?13:28,sz=-22,len=Math.hypot(sx,sy,sz);
  const facing=clamp((sx*forwardX+sy*forwardY+sz*forwardZ)/len,0,1);
  return clamp((theme===1?.88:theme===2?1.06:1.02)-.16*facing,.72,1.15);
 }
 // Independent synthetic PBR roughness channels: no inference from albedo.
 function roughnessField(kind,size=64,seed=0){
  if(!['metal','plate','stone','floor','snow'].includes(kind)||!Number.isInteger(size)||size<16||size>256||(size&(size-1))!==0)throw new RangeError('Invalid roughness field');
  const w=size,src=new Uint8Array(w*w*4),hash=(x,y)=>{
   let n=Math.imul(x+101,374761393)^Math.imul(y+13,668265263)^Math.imul(seed|0,1274126177);
   n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;
  };
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){
   const n=hash(x,y)-.5,grain=hash(x>>2,y>>2)-.5,edge=Math.min(x,y,w-1-x,w-1-y),u=x/w,v=y/w;
   let r;
   if(kind==='metal')r=.40+.11*Math.sin(2*Math.PI*16*v)+.11*(hash(0,y)-.5)+.08*n;
   else if(kind==='plate')r=.60+.15*grain+.12*n+(edge<3?-.16:0);
   else if(kind==='stone')r=.83+.16*grain+.12*n;
   else if(kind==='snow')r=.74+.14*n+.08*Math.sin(2*Math.PI*(4*u+2*v));
   else r=.84+.12*grain+.08*n;
   const value=Math.round(255*clamp(r,.22,.98)),i=4*(y*w+x);
   src[i]=src[i+1]=src[i+2]=value;src[i+3]=255;
  }
  return src;
 }
 function roughnessTexture(T,kind,repeat,seed){
  const t=new T.DataTexture(roughnessField(kind,64,seed),64,64,T.RGBAFormat,T.UnsignedByteType);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeat,repeat);
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
  return t;
 }
 function create(T,renderer){
  let mode='balanced',theme=0,scene=null,probe=null,interiorProbe=null,probeState='not-created',surfaces=[],textures=[],boxes=[],architectureDetail=null;
  const enhanced=()=>mode!=='original'&&mode!=='cinema-previous';
  let focus=18,exposureValue=1,last=null,originalTone=renderer.toneMapping,originalExposure=renderer.toneMappingExposure,stats={},shaderActive=false;
  const uniformDistance={value:18},uniformFloor={value:1};
  function installSurface(material){
   if(!material.isMeshStandardMaterial||!material.bumpMap)return;
   surfaces.push(material);const previous=material.onBeforeCompile;
   material.onBeforeCompile=function(shader,webgl){
    previous.call(this,shader,webgl);
    const token='#include <normal_fragment_maps>';
    if(!shader.fragmentShader.includes(token)||!T.ShaderChunk.normal_fragment_begin.includes('nonPerturbedNormal'))return;
    shader.uniforms.playerFocusDistance=uniformDistance;shader.uniforms.playerDetailFloor=uniformFloor;
    shader.fragmentShader='uniform float playerFocusDistance; uniform float playerDetailFloor;\n'+shader.fragmentShader.replace(token,token+'\nfloat pz=max(0.1,abs(vViewPosition.z));\nfloat pa=smoothstep(0.15,0.70,length(vViewPosition.xy)/pz);\nfloat pd=smoothstep(0.0,1.0,abs(pz-playerFocusDistance)/max(4.0,playerFocusDistance*0.7));\nfloat pw=1.0-(1.0-playerDetailFloor)*max(pa,pd);\nif(playerDetailFloor<0.9999)normal=normalize(mix(nonPerturbedNormal,normal,pw));');
    shaderActive=true;
   };
   material.customProgramCacheKey=()=> 'playerVisualSurface-v1';
  }
  function buildProbe(sky,interior=false){
   if(!T.PMREMGenerator||!T.DataTexture||!renderer.capabilities.isWebGL2){if(!interior)probeState='unsupported';return}
   let generator,texture;
   try{
    const w=128,h=64,pixels=new Uint8Array(w*h*4),base=new T.Color(sky),floor=new T.Color(0x918575);
    const sunDir=new T.Vector3(-19,theme===1?13:28,-22).normalize();
    const color=new T.Color(),direction=new T.Vector3();
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
     const latitude=(.5-(y+.5)/h)*Math.PI,longitude=((x+.5)/w-.5)*2*Math.PI;
     direction.set(Math.cos(latitude)*Math.cos(longitude),Math.sin(latitude),Math.cos(latitude)*Math.sin(longitude));
     color.copy(floor).lerp(base,clamp(direction.y*.5+.5,0,1)).multiplyScalar(.65);
     const lobe=Math.pow(Math.max(0,direction.dot(sunDir)),22),fill=Math.pow(Math.max(0,direction.x),12);
     color.r+=lobe*.5+fill*.11;color.g+=lobe*.39+fill*.16;color.b+=lobe*.24+fill*.24;
     if(interior){const ceiling=Math.pow(Math.max(0,direction.y),.65),strip=Math.pow(Math.max(0,1-Math.abs(direction.x)*8),3)*ceiling;const bounce=.035*Math.max(0,-direction.y);color.multiplyScalar(.96);color.r+=.18*strip+bounce; color.g+=.20*strip+bounce*.85; color.b+=.22*strip+bounce*.68;}
     const i=(y*w+x)*4;pixels[i]=255*clamp(color.r,0,1);pixels[i+1]=255*clamp(color.g,0,1);pixels[i+2]=255*clamp(color.b,0,1);pixels[i+3]=255;
    }
    texture=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.UnsignedByteType);
    texture.mapping=T.EquirectangularReflectionMapping;texture.needsUpdate=true;
    generator=new T.PMREMGenerator(renderer);const result=generator.fromEquirectangular(texture);if(interior)interiorProbe=result;else{probe=result;probeState='procedural-ldr'}
   }catch(error){if(interior){if(interiorProbe)interiorProbe.dispose();interiorProbe=null}else{probeState='fallback';if(probe)probe.dispose();probe=null}}
   finally{if(texture)texture.dispose();if(generator)generator.dispose()}
  }
  function apply(){
   const p=getProfile(mode),max=renderer.capabilities.getMaxAnisotropy();
   uniformFloor.value=p.detail;
   renderer.toneMapping=p.adaptive&&T.ACESFilmicToneMapping!==undefined?T.ACESFilmicToneMapping:originalTone;
   renderer.toneMappingExposure=p.adaptive?exposureValue:originalExposure;
   if(scene)scene.environment=p.environment&&probe?(enhanced()&&interiorProbe?interiorProbe.texture:probe.texture):null;
   if(architectureDetail)architectureDetail.set(enhanced(),mode);
   if(scene){
    const updated=new Set();
    scene.traverse(o=>{
     const m=o.material;if(!m?.isMeshStandardMaterial||updated.has(m))return;updated.add(m);
     m.envMapIntensity=p.environment||1;
     const r=m.userData.playerRoughness;
     if(r){m.roughnessMap=p.adaptive?r.map:null;m.roughness=p.adaptive?1:r.original}
     if(typeof PlayerSurface!=='undefined')PlayerSurface.apply(m,enhanced());
     m.needsUpdate=true;
    });
   }
   for(const [tex,original] of textures){tex.anisotropy=mode==='original'?original:Math.max(1,Math.min(max||1,p.anisotropy));tex.needsUpdate=true}
  }
  function reset(next,sky,nextTheme,architecture,owned,detail=null){
   if(scene)scene.environment=null;
   if(probe)probe.dispose();if(interiorProbe)interiorProbe.dispose();probe=null;interiorProbe=null;probeState='not-created';architectureDetail=detail;
   scene=next;theme=nextTheme;boxes=architecture.map(b=>b.slice());surfaces=[];textures=[];
   focus=18;exposureValue=1;last=null;shaderActive=false;
   for(const value of owned){if(value.isMeshStandardMaterial)installSurface(value);if(value.isTexture)textures.push([value,value.anisotropy])}
   buildProbe(sky);if(theme===2&&probe)buildProbe(sky,true);apply();
  }
  function setMode(next){mode=valid(next)?next:'balanced';apply();return mode}
  function pixelRatio(dpr){return Math.max(.5,Math.min(getProfile(mode).dpr,finite(dpr,1)))}
  function update(cam,now){
   const p=getProfile(mode),dir=cam.getWorldDirection(new T.Vector3()),target=focusDistance(cam.position.toArray(),dir.toArray(),boxes);
   const initial=last===null,dt=initial?0:Math.max(0,(now-last)/1000);last=now;
   const distance=target?.distance??32;focus=initial?distance:smooth(focus,distance,dt,.18);uniformDistance.value=focus;
   const targetExposure=exposure(theme,...dir.toArray());exposureValue=initial?targetExposure:smooth(exposureValue,targetExposure,dt,.45);
   renderer.toneMappingExposure=p.adaptive?exposureValue:originalExposure;
   stats={mode,focusDistance:focus,targetDistance:distance,architectureHit:!!target?.hit,exposure:renderer.toneMappingExposure,anisotropy:textures[0]?.[0].anisotropy??1,probe:probeState,environment:!!scene?.environment,detailFloor:uniformFloor.value,roughnessMaps:surfaces.filter(m=>!!m.roughnessMap).length,independentNormalMaps:surfaces.filter(m=>!!m.normalMap).length,contactStrips:enhanced()?(architectureDetail?.contactStrips??0):0,hardware:enhanced()&&mode!=='economy'?(architectureDetail?.bolts??0):0,interiorProbe:!!(enhanced()&&interiorProbe),pixelRatio:renderer.getPixelRatio()};
   return stats;
  }
  function snapshot(){return {...stats,shaderActive}}
  return {reset,setMode,pixelRatio,update,snapshot};
 }
 return {profiles,getProfile,focusDistance,smooth,detailWeight,exposure,roughnessField,roughnessTexture,create};
})();
if(typeof module==='object')module.exports=PlayerVisual;
