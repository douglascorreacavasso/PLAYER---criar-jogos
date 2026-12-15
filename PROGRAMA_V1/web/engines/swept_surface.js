'use strict';
(function(G){
// Conservative continuous separation of non-incident triangles, for linear vertex paths.
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>Math.hypot(...a),mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
const overlap=(a,b,e)=>a.min.every((v,k)=>v<=b.max[k]+e&&b.min[k]<=a.max[k]+e);
function bounds(points){return {min:[0,1,2].map(k=>Math.min(...points.map(v=>v[k]))),max:[0,1,2].map(k=>Math.max(...points.map(v=>v[k])))};}
function tree(items){const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const a of items)for(let k=0;k<3;k++){min[k]=Math.min(min[k],a.min[k]);max[k]=Math.max(max[k],a.max[k]);}const n={min,max,count:items.length};if(items.length<=8){n.items=items;return n;}const d=sub(max,min),axis=d.indexOf(Math.max(...d));items.sort((a,b)=>a.min[axis]+a.max[axis]-b.min[axis]-b.max[axis]||a.i-b.i);const mid=items.length>>1;n.left=tree(items.slice(0,mid));n.right=tree(items.slice(mid));return n;}
function inspect(before,after,{maxDepth=12,budget=600000}={}){
 if(!Number.isInteger(maxDepth)||maxDepth<0||maxDepth>20||!Number.isInteger(budget)||budget<1||!Array.isArray(before?.v)||!Array.isArray(after?.v)||!Array.isArray(before?.f)||!Array.isArray(after?.f)||!before.f.length||before.v.length!==after.v.length||before.f.length!==after.f.length||before.f.some((f,i)=>!Array.isArray(f)||f.length!==3||!Array.isArray(after.f[i])||f.some((v,k)=>v!==after.f[i][k]||!Number.isInteger(v)||v<0||v>=before.v.length))||[...before.v,...after.v].some(v=>!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite)))return {ok:false,reason:'trajetória incompatível'};
 let scale=1;for(const f of before.f)for(let k=0;k<3;k++)scale=Math.max(scale,norm(sub(before.v[f[k]],before.v[f[(k+1)%3]])),norm(sub(after.v[f[k]],after.v[f[(k+1)%3]])));const e=scale*1e-10;
 const displacement=before.v.map((v,i)=>sub(after.v[i],v)),faces=before.f.map((ids,i)=>{const a=ids.map(j=>before.v[j]),b=ids.map(j=>after.v[j]);return {i,ids,a,b,d:ids.map(j=>displacement[j]),...bounds([...a,...b])};});
 let tested=0,result=null;
 // Cross product of two linearly moving edges is a quadratic Bezier vector.
 // A common strictly positive projection of all three controls certifies that
 // the oriented area cannot become zero anywhere in the time interval.
 function areaSafe(c,lo,hi,depth,tol){
  if(++tested>budget)return {ok:false,reason:'orçamento de varredura excedido'};
  const u=mix(c[0],c[1],.5),v=mix(c[1],c[2],.5),mid=mix(u,v,.5),l=norm(mid);
  if(l>tol){const axis=mid.map(x=>x/l);if(c.every(p=>dot(p,axis)>tol))return {ok:true};}
  if(depth>=maxDepth)return {ok:false,reason:'face pode colapsar durante o movimento',interval:[lo,hi]};
  const t=(lo+hi)*.5,left=areaSafe([c[0],u,mid],lo,t,depth+1,tol);return left.ok?areaSafe([mid,v,c[2]],t,hi,depth+1,tol):left;
 }
 for(const f of faces){
  const u0=sub(f.a[1],f.a[0]),v0=sub(f.a[2],f.a[0]),u1=sub(f.b[1],f.b[0]),v1=sub(f.b[2],f.b[0]),p=cross(u0,v1),q=cross(u1,v0),tol=Math.max(1e-20,Math.max(norm(u0),norm(v0),norm(u1),norm(v1))**2*1e-12);
  const r=areaSafe([cross(u0,v0),p.map((v,k)=>(v+q[k])*.5),cross(u1,v1)],0,1,0,tol);
  if(!r.ok)return {...r,faces:[f.i],tested};
 }
 function separated(a,b,lo,hi,depth){
  if(++tested>budget)return {ok:false,reason:'orçamento de varredura excedido'};
  const mid=(lo+hi)*.5,at=(f,t)=>f.a.map((v,i)=>mix(v,f.b[i],t)),A=at(a,mid),B=at(b,mid),ea=A.map((p,i)=>sub(A[(i+1)%3],p)),eb=B.map((p,i)=>sub(B[(i+1)%3],p)),na=cross(ea[0],ea[1]),nb=cross(eb[0],eb[1]),pa=[...at(a,lo),...at(a,hi)],pb=[...at(b,lo),...at(b,hi)];
  if(!overlap(bounds(pa),bounds(pb),e))return {ok:true};
  const axes=[na,nb,...ea.flatMap(x=>eb.map(y=>cross(x,y))),...ea.map(x=>cross(na,x)),...eb.map(x=>cross(nb,x))];
  for(const axis of axes){const l=norm(axis);if(l<1e-18)continue;const u=axis.map(x=>x/l),origin=A[0],p=pa.map(v=>dot(sub(v,origin),u)),q=pb.map(v=>dot(sub(v,origin),u));if(Math.max(...p)<Math.min(...q)-e||Math.max(...q)<Math.min(...p)-e)return {ok:true};}
  if(depth>=maxDepth)return {ok:false,reason:'trajetória sem separação demonstrável',interval:[lo,hi]};
  const left=separated(a,b,lo,mid,depth+1);return left.ok?separated(a,b,mid,hi,depth+1):left;
 }
 function candidate(a,b){if(a.ids.some(i=>b.ids.includes(i)))return; // Incident faces checked by the static guard and intermediate samples.
  // An identical translation preserves a previously validated relative configuration.
  if([...a.d,...b.d].every(v=>v.every((x,k)=>x===a.d[0][k])))return;
  if(!overlap(a,b,e))return;
  const r=separated(a,b,0,1,0);if(!r.ok)result={...r,faces:[a.i,b.i]};
 }
 function walk(a,b,same=false){if(result||!overlap(a,b,e))return;if(same&&!a.items){walk(a.left,a.left,true);walk(a.left,a.right);walk(a.right,a.right,true);return;}
 if(a.items&&b.items){for(let i=0;i<a.items.length&&!result;i++)for(let j=same?i+1:0;j<b.items.length&&!result;j++)candidate(a.items[i],b.items[j]);return;}
 if(!a.items&&(b.items||a.count>=b.count)){walk(a.left,b);walk(a.right,b);}else{walk(a,b.left);walk(a,b.right);}}
 const root=tree(faces.slice());walk(root,root,true);return result?{...result,tested}:{ok:true,tested,scope:'área não nula de faces e trajetórias lineares de faces não incidentes'};
}
const api={inspect};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerSweptSurface=api;
})(typeof globalThis!=='undefined'?globalThis:this);
