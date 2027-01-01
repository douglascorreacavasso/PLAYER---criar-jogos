(function(root){const module={exports:{}};
'use strict';
// Candidate only: no WebGL state, culling, texture upload, filesystem, or live mutation.
const EPS=1e-8, LEVELS=Object.freeze([128,256,512,1024]);
const finite=(x,n,a,b)=>{if(typeof x!=='number'||!Number.isFinite(x)||x<a||x>b)throw Error(n+' inválido');return x};
const vec=(a,n)=>{if(!Array.isArray(a)||a.length!==3)throw Error(n+' inválido');return a.map(x=>finite(x,n,-1e7,1e7))};
const sub=(a,b)=>a.map((v,i)=>v-b[i]), add=(a,b)=>a.map((v,i)=>v+b[i]), mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function unit(a){const l=Math.hypot(...a);if(l<EPS)throw Error('direção degenerada');return mul(a,1/l);}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function cameraSnapshot(cam,w,h){
 if(!cam||typeof cam!=='object')throw Error('câmera inválida');
 finite(w,'largura',1,16384);finite(h,'altura',1,16384);if(!Number.isInteger(w)||!Number.isInteger(h))throw Error('dimensão não inteira');
 const eye=vec(cam.eye,'eye'),f=vec(cam.f,'forward'),r=vec(cam.r,'right'),u=vec(cam.u,'up');
 if([f,r,u].some(x=>Math.abs(Math.hypot(...x)-1)>1e-5)||[dot(f,r),dot(f,u),dot(r,u)].some(x=>Math.abs(x)>1e-5)||dot(cross(r,f),u)<.99999)
  throw Error('base câmera inválida');
 const focal=finite(cam.focal,'focal',.1,20),far=finite(cam.far,'far',.1001,1e7);
 return Object.freeze({eye:Object.freeze(eye),f:Object.freeze(f),r:Object.freeze(r),u:Object.freeze(u),focal,far,near:.1,w,h}); // matches native shader near
}
// Conservative bound for sphere encompassing ALL rotated/deformed vertices; host must prove such bounds.
function coverage(cam,center,radius){
 center=vec(center,'centro');radius=finite(radius,'raio',.00001,1e6);
 const q=sub(center,cam.eye),x=dot(q,cam.r),y=dot(q,cam.u),z=dot(q,cam.f),ty=1/cam.focal,tx=ty*cam.w/cam.h;
 const d=[(tx*z-x)/Math.hypot(tx,1),(tx*z+x)/Math.hypot(tx,1),(ty*z-y)/Math.hypot(ty,1),(ty*z+y)/Math.hypot(ty,1),z-cam.near,cam.far-z];
 const outside=d.some(v=>v < -radius-1e-7);
 if(outside)return {visibleHint:false,nearCrossing:false,pixels:0,area:0,depth:z};
 if(z-radius<=cam.near)return {visibleHint:true,nearCrossing:true,pixels:Math.max(cam.w,cam.h),area:cam.w*cam.h,depth:z};
 const k=cam.h*.5*cam.focal;
 // Intervals over enclosing axis-aligned cube; positive depth; conservative for sphere.
 const extrema=(v)=>{const vals=[(v-radius)/(z-radius),(v-radius)/(z+radius),(v+radius)/(z-radius),(v+radius)/(z+radius)];return [Math.min(...vals)*k,Math.max(...vals)*k];};
 const [xl,xh]=extrema(x),[yl,yh]=extrema(y);
 const bw=clamp(xh+cam.w/2,0,cam.w)-clamp(xl+cam.w/2,0,cam.w);
 const bh=clamp(cam.h/2-yl,0,cam.h)-clamp(cam.h/2-yh,0,cam.h);
 return {visibleHint:true,nearCrossing:false,pixels:Math.max(0,bw,bh),area:Math.max(0,bw)*Math.max(0,bh),depth:z};
}
function wantedLevel(pixels,old){
 finite(pixels,'pixels',0,16384);
 if(old!==null&&!LEVELS.includes(old))throw Error('nível anterior inválido');
 // Each power-of-two band around a nominal pixel threshold, with 20% hysteresis.
 let index=old===null?0:LEVELS.indexOf(old);
 if(old===null){while(index<3&&pixels>LEVELS[index])index++;}
 else{
  while(index<3&&pixels>LEVELS[index]*1.2)index++;
  while(index>0&&pixels<LEVELS[index-1]*.8)index--;
 }
 return LEVELS[index];
}
function mipBytes(size,maps=5){
 if(!LEVELS.includes(size))throw Error('nível inválido');finite(maps,'mapas',1,8);if(!Number.isInteger(maps))throw Error('mapas não inteiro');
 let total=0;for(let n=size;n>=1;n/=2)total+=n*n*4*maps;return total;
}
// Never evict current representation or change visibility: planning prepares optional upgrades.
// Current material pack ownership and file/hash/readiness must be verified by host before any transition.
function plan({cam,width,height,objects,budgetBytes,maps=5}){
 const c=cameraSnapshot(cam,width,height);
 if(!Array.isArray(objects)||objects.length>3000)throw Error('objetos inválidos');
 finite(budgetBytes,'orçamento',0,Number.MAX_SAFE_INTEGER);if(!Number.isSafeInteger(budgetBytes))throw Error('orçamento não inteiro');
 finite(maps,'mapas',1,8);if(!Number.isInteger(maps))throw Error('mapas não inteiro');
 let used=0;const ids=new Set(),materialKeys=new Set(),reports=[];
 for(const o of objects){
  if(!o||typeof o.id!=='string'||!o.id||o.id.length>128||ids.has(o.id)||!o.materialKey||typeof o.materialKey!=='string'||o.materialKey.length>128||materialKeys.has(o.materialKey))throw Error('identidade inválida ou compartilhada; contrato exige pack exclusivo');
  ids.add(o.id);materialKeys.add(o.materialKey);
  if(!LEVELS.includes(o.resident)||typeof o.pinned!=='boolean'||typeof o.boundProven!=='boolean')throw Error('estado inválido');
  used+=mipBytes(o.resident,maps);
  const cov=o.boundProven?coverage(c,o.center,o.radius):{visibleHint:null,nearCrossing:false,pixels:null,area:null,depth:null};
  const target=o.boundProven&&cov.visibleHint?wantedLevel(cov.pixels,o.resident):o.resident;
  const action=!o.boundProven?'hold_bounds':o.pinned?'hold_pinned':!cov.visibleHint?'hold_offscreen':target===o.resident?'keep':target<o.resident?'defer_downgrade':'prepare';
  reports.push({id:o.id,materialKey:o.materialKey,resident:o.resident,target,action,...cov});
 }
 if(used>budgetBytes){for(const r of reports)if(r.action==='prepare')r.action='hold_budget';return {reports,currentBytes:used,peakBytes:used,overBudget:true,allowPublish:false};}
 let peak=used;
 for(const r of reports.filter(r=>r.action==='prepare').sort((a,b)=>b.area-a.area||a.id.localeCompare(b.id,'en'))){
   const cost=mipBytes(r.target,maps);if(peak+cost>budgetBytes)r.action='hold_budget';else peak+=cost;
 }
 return {reports,currentBytes:used,peakBytes:peak,overBudget:false,allowPublish:false};
}
// Reference direct BRDF. Normals and positions in common world space; no occlusion, GI, or shader replacement.
function highlight({point,eye,light,normal,roughness,metallic,albedo,range=20,intensity=1}){
 point=vec(point,'ponto');eye=vec(eye,'olho');light=vec(light,'luz');albedo=vec(albedo,'albedo');
 if(albedo.some(x=>x<0||x>1))throw Error('albedo fora de [0,1]');
 const n=unit(vec(normal,'normal')),v=unit(sub(eye,point)),delta=sub(light,point),dist=Math.hypot(...delta),l=unit(delta);
 const rough=finite(roughness,'roughness',.07,1),metal=finite(metallic,'metallic',0,1);
 finite(range,'range',.001,1e6);finite(intensity,'intensidade',0,1000);
 // Mirror direction of incident light, independent of camera position.
 const reflected=unit(sub(mul(n,2*dot(n,l)),l));
 const nv=dot(n,v),nl=dot(n,l),zero=()=>({reflected,nv,nl,spec:[0,0,0],diffuse:[0,0,0],incident:0});
 if(nv<=0||nl<=0||dist>=range||intensity===0)return zero();
 const h=unit(add(l,v)),nh=Math.max(0,dot(n,h)),vh=clamp(dot(v,h),0,1);
 const alpha=rough*rough,a2=alpha*alpha,D=a2/(Math.PI*(nh*nh*(a2-1)+1)**2);
 // Exact Smith GGX masking factor for the isotropic form.
 const g=x=>2*x/(x+Math.sqrt(a2+(1-a2)*x*x));
 const F=albedo.map(a=>{const f0=.04*(1-metal)+a*metal;return f0+(1-f0)*(1-vh)**5;});
 const incident=intensity*(1-dist/range)**2/(1+.15*dist*dist); // same attenuation family as native local lights; not calibrated radiometric units
 return {reflected,nv,nl,incident,spec:F.map(f=>D*g(nv)*g(nl)*f/(4*nv*nl)*nl*incident),diffuse:F.map((f,i)=>(1-f)*(1-metal)*albedo[i]/Math.PI*nl*incident)};
}
module.exports={cameraSnapshot,coverage,wantedLevel,mipBytes,plan,highlight};

root.SGViewPolicy=module.exports;
})(globalThis);
