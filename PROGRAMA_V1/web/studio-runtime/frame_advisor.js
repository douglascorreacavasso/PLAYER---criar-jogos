/* Candidate R2: passive per-frame observer. Does not render, change camera/material,
   issue uploads, prune triangles/casters, install, or perform GPU operations. */
(function(root){'use strict';
const CHANNELS=['albedo','normal','roughness','metallic','ao'],LEVELS=[128,256,512,1024],LIMIT=1024;
const validId=s=>typeof s==='string'&&s.length>0&&s.length<=128;
const integer=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const power2=x=>integer(x,1,LIMIT)&&(x&(x-1))===0;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const required=l=>l===1?[]:l<4?['albedo']:l===4?['albedo','normal']:CHANNELS;
const box=()=>({lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity],triangles:0});
function append(b,v){b.triangles++;for(const p of v) for(let i=0;i<3;i++){b.lo[i]=Math.min(b.lo[i],p[i]);b.hi[i]=Math.max(b.hi[i],p[i]);}}
function sphere(b){const center=b.lo.map((x,i)=>(x+b.hi[i])/2);return {center,radius:Math.max(.00001,Math.hypot(...b.hi.map((x,i)=>x-center[i])))+1e-7};}
function validTri(t){return t&&(t.id===null||validId(t.id))&&Array.isArray(t.v)&&t.v.length===3&&t.v.every(p=>Array.isArray(p)&&p.length===3&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e6))&&(t.asset==null||validId(t.asset))&&(!t.layer||t.layer.asset==null||validId(t.layer.asset));}
function mipRectBytes(w,h){if(!power2(w)||!power2(h))throw Error('dimensões residentes inválidas');let b=0;while(true){b+=w*h*4;if(w===1&&h===1)return b;w=Math.max(1,w/2);h=Math.max(1,h/2);}}
function packStatus(s,id,level){
 if(!s||s.id!==id||s.level!==level||!Array.isArray(s.activeChannels)||s.activeChannels.some(k=>!CHANNELS.includes(k))||new Set(s.activeChannels).size!==s.activeChannels.length)throw Error('estado de material inválido');
 const channels=s.activeChannels,needs=required(level),pairs={};let bytes=0,maxSide=0,minSide=LIMIT,minLongestSide=LIMIT,sourceLimit=LIMIT;
 if(channels.length===0){return {channels,bytes:0,maxSide:0,minSide:0,complete:false};}
 if(!['imported-session','procedural-v1'].includes(s.source))throw Error('origem residente inválida');
 if(s.source==='procedural-v1'&&s.dimensions!=null)throw Error('dimensões procedural incompatíveis');
 if(s.source==='imported-session'&&(!s.dimensions||typeof s.dimensions!=='object'))throw Error('dimensões importadas ausentes');
 for(const k of channels){
  const d=s.source==='imported-session'?s.dimensions[k]?.preview:[s.actualResolution,s.actualResolution];
  if(!Array.isArray(d)||d.length!==2||!d.every(power2))throw Error('dimensão de canal inválida');
  if(s.source==='imported-session'){
   const src=s.dimensions[k]?.source;
   if(!Array.isArray(src)||src.length!==2||!src.every(x=>integer(x,1,8192))||d.some((v,i)=>v>src[i]))throw Error('proveniência dimensão inválida');sourceLimit=Math.min(sourceLimit,Math.max(...src));
  }
  pairs[k]=[...d];bytes+=mipRectBytes(...d);maxSide=Math.max(maxSide,...d);minSide=Math.min(minSide,...d);minLongestSide=Math.min(minLongestSide,Math.max(...d));
 }
 return {channels,bytes,maxSide,minSide,minLongestSide,sourceLimit,dimensions:pairs,complete:needs.every(k=>channels.includes(k))};
}
function createAdvisor(policy,{enabled=false,maxTriangles=120000}={}){
 if(typeof enabled!=='boolean'||!integer(maxTriangles,1,500000)||!policy||typeof policy.cameraSnapshot!=='function'||typeof policy.coverage!=='function'||typeof policy.wantedLevel!=='function'||typeof policy.mipBytes!=='function')throw Error('configuração do advisor inválida');
 let history=new Map(),historyScene=null;
 function reset(){history=new Map();historyScene=null;}
 const hold=(reason,extra={})=>({schema:'player.view-advice/2',state:'hold',reason,authorization:false,automaticChanges:false,...extra});
 function observe(frame){
  // Deliberately no frame reads, callbacks, allocations of geometry or history when off.
  if(!enabled)return {schema:'player.view-advice/2',state:'disabled',authorization:false,automaticChanges:false};
  try{
   if(!frame||typeof frame!=='object'||!validId(frame.sceneKey)||!integer(frame.level,1,10)||typeof frame.solo!=='boolean'||typeof frame.albedoOnly!=='boolean')return hold('invalid_frame');
   if(frame.solo||frame.albedoOnly)return hold('editor_view_not_game');
   if(!Array.isArray(frame.tris)||frame.tris.length>maxTriangles)return hold('triangle_limit');
   const cam=policy.cameraSnapshot(frame.cam,frame.width,frame.height);
   const entities=new Map(),byAsset=new Map(),textureLevel=frame.level>1;
   const prevHistory=frame.sceneKey===historyScene?history:new Map();
   let terrain=0,geometryCount=0;
   for(const t of frame.tris){
    if(!validTri(t))return hold('invalid_triangle');
    if(t.id===null){terrain++;continue;} // ground remains in native draw and shadow pipeline
    geometryCount++;
    let b=entities.get(t.id);if(!b){b=box();entities.set(t.id,b);}append(b,t.v);
    // Base, custom face slot and layer assets already resolved by native geometry.
    const assets=textureLevel?new Set([t.asset,frame.level>=7&&t.asset?t.layer?.asset:null].filter(Boolean)):new Set();
    for(const id of assets){let obj=byAsset.get(id);if(!obj){obj=new Map();byAsset.set(id,obj);}let group=obj.get(t.id);if(!group){group=box();obj.set(t.id,group);}append(group,t.v);}
   }
   const visibleEntities=[];
   const boundsAdvice=b=>{const s=sphere(b);return {...s,triangles:b.triangles,...policy.coverage(cam,s.center,s.radius)};};
   for(const [id,b] of entities)visibleEntities.push({id,...boundsAdvice(b)});
   const materialReports=[];
   // Complete asset coverage, accounting for shared material once, but do not union separated
   // objects into a huge projection. Max extent for desired tier, capped sum for priority.
   for(const [id,groups] of byAsset){
    const entries=[...groups].map(([entity,b])=>({entity,...boundsAdvice(b)}));
    const seen=entries.filter(x=>x.visibleHint);
    const pixels=seen.reduce((n,x)=>Math.max(n,x.pixels),0);
    const area=clamp(seen.reduce((n,x)=>n+x.area,0),0,cam.w*cam.h);
    const previous=prevHistory.get(id)??null;
    const wanted=seen.length?policy.wantedLevel(pixels,previous):previous;
    materialReports.push({id,sharedAcross:groups.size,pixels,area,frustumHint:!!seen.length,views:entries,wanted,nativeLevel:Math.min(frame.level,7),action:'hold_unverified',stagingBytes:0});
   }
   // Status lookup only when host has provided the readonly native accessor AND list.
   // Generated packs are queried from the same actual tri list as native prepareMaterials,
   // including material use on off-screen faces. Imports not used in this frame remain resident.
   let total=0,complete=false;
   const resident=new Map(),statusById=new Map(),failures=[];
   if(textureLevel){
    if(typeof frame.materialStatus!=='function'||!Array.isArray(frame.loadedMaterials)||frame.loadedMaterials.some(id=>!validId(id))||new Set(frame.loadedMaterials).size!==frame.loadedMaterials.length){failures.push('inventory_unavailable');}
    else{
     const imported=new Set(frame.loadedMaterials);
     const ids=new Set([...byAsset.keys(),...imported]);
     for(const id of ids){
      try{
       const raw=frame.materialStatus(id,frame.level),s=packStatus(raw,id,frame.level);
       if(imported.has(id)&&(raw.source!=='imported-session'||s.channels.length===0))throw Error('pack importado não observado');
       // Native generated shader state can omit channels; no implicit all-five claim.
       if(!imported.has(id)&&raw.source==='imported-session')throw Error('inventário não contém pack importado');
       statusById.set(id,{...s,source:raw.source});if(s.bytes){resident.set(id,s);total+=s.bytes;}
      }catch(e){failures.push('status:'+id);}
     }
    }
    complete=frame.inventoryObserved===true&&failures.length===0;
   }
   let peak=total;
   const budget=frame.budgetBytes,overBudget=integer(budget,0,Number.MAX_SAFE_INTEGER)?total>budget:null;
   // Native RGBA texture memory only; excludes driver overhead, FBO, fallback textures, vertex
   // resources, decompression/temp bitmaps and shadows. Never authorize actual allocation.
   for(const r of materialReports.slice().sort((a,b)=>b.area-a.area||(a.id<b.id?-1:a.id>b.id?1:0))){
    const s=statusById.get(r.id);r.resident=s?{...s}:null;r.candidateTarget=r.wanted===null?null:Math.min(r.wanted,frame.level===2?256:frame.level===3?512:1024);
    if(!r.frustumHint){r.action='keep_offscreen';continue;}
    if(!s||!s.complete||!s.channels.length){r.action='hold_source_or_channels';continue;}
    if(r.candidateTarget<=s.minLongestSide){r.action='keep_resident';continue;}
    if(r.candidateTarget>s.sourceLimit){r.action='hold_source_resolution';continue;} // never recommend reducing resident quality
    // A square cap staging estimate is upper bound for any same count POT maps <= wanted,
    // not claim that UVs support it. Each channel preserves already higher residency.
    r.targetLongestByChannel=Object.fromEntries(s.channels.map(k=>[k,Math.max(r.candidateTarget,Math.max(...s.dimensions[k]))]));
    r.stagingBytes=Object.values(r.targetLongestByChannel).reduce((sum,n)=>sum+mipRectBytes(n,n),0);
    if(!complete||!integer(budget,0,Number.MAX_SAFE_INTEGER)){r.action='hold_inventory_or_budget';continue;}
    if(overBudget||peak+r.stagingBytes>budget){r.action='hold_budget';continue;}
    peak+=r.stagingBytes;r.action='review_upgrade_only';
   }
   // Update advisory desired tiers, NOT residency. A failed frame never advances history.
   const nextHistory=new Map();for(const r of materialReports)if(LEVELS.includes(r.wanted))nextHistory.set(r.id,r.wanted);
   history=nextHistory;historyScene=frame.sceneKey;
   return {schema:'player.view-advice/2',state:'advisory',sceneKey:frame.sceneKey,level:frame.level,nativePreviewCeiling:7,offlineRequired:frame.level>=8,
    geometry:{triangles:frame.tris.length,terrain,entityTriangles:geometryCount,entities:visibleEntities},materials:materialReports,
    residency:{observedTextureBytes:total,stagingPeakEstimate:peak,completeObservedInventory:complete,failures,overBudget,budgetScope:'tracked_texture_packs_only'},
    authority:false,authorization:false,automaticChanges:false,shadowCastersUnchanged:true};
  }catch(e){return hold('invalid_or_unproven_frame');}
 }
 return {observe,reset};
}
const api={createAdvisor,mipRectBytes};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SGViewAdvisor=api;
})(globalThis);
