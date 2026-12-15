'use strict';
(function(G){
const Swept=typeof module==='object'&&module.exports?require('./swept_surface.js'):G.PlayerSweptSurface;
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),unit=a=>a.map(v=>v/len(a)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const box=ps=>({min:[0,1,2].map(k=>Math.min(...ps.map(p=>p[k]))),max:[0,1,2].map(k=>Math.max(...ps.map(p=>p[k])))});
const overlaps=(a,b,e)=>a.min.every((v,k)=>v<=b.max[k]+e&&b.min[k]<=a.max[k]+e);
function pair(a,b,shared,e){
 const n=unit(cross(sub(a[1],a[0]),sub(a[2],a[0]))),m=unit(cross(sub(b[1],b[0]),sub(b[2],b[0]))),da=a.map(p=>dot(sub(p,b[0]),m)),db=b.map(p=>dot(sub(p,a[0]),n));
 if(da.every(v=>v>e)||da.every(v=>v< -e)||db.every(v=>v>e)||db.every(v=>v< -e))return false;
 const pe=Math.max(1e-14,e*1e-4),axis=cross(n,m),l=len(axis);
 if(l<1e-12){
 if(db.some(v=>Math.abs(v)>pe))return false;
 const k=n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))),pr=p=>p.filter((_,i)=>i!==k),A=a.map(pr),B=b.map(pr),S=shared.map(pr),orient=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]),sign=Math.sign(orient(...B));let poly=A;
 for(let i=0;i<3&&poly.length;i++){const p=B[i],q=B[(i+1)%3],next=[],tol=e*Math.hypot(q[0]-p[0],q[1]-p[1]);for(let j=0;j<poly.length;j++){const u=poly[j],v=poly[(j+1)%poly.length],x=sign*orient(p,q,u),y=sign*orient(p,q,v),inside=x>=-tol,other=y>=-tol;if(inside)next.push(u);if(inside!==other&&Math.abs(x-y)>1e-30)next.push(mix(u,v,Math.max(0,Math.min(1,x/(x-y)))));}poly=next;}
 if(!poly.length)return false;if(!S.length)return true;
 const distance=p=>{if(S.length===1)return len(sub(p,S[0]));const u=sub(S[1],S[0]),t=Math.max(0,Math.min(1,dot(sub(p,S[0]),u)/dot(u,u)));return len(sub(p,mix(S[0],S[1],t)));};
 return poly.some(p=>distance(p)>e*8);
 }
 const u=axis.map(x=>x/l),origin=a[0];
 function interval(t,d){const ps=[];for(let i=0;i<3;i++){const j=(i+1)%3;if(Math.abs(d[i])<=pe)ps.push(t[i]);if((d[i]>pe&&d[j]<-pe)||(d[i]<-pe&&d[j]>pe))ps.push(mix(t[i],t[j],d[i]/(d[i]-d[j])));}const v=ps.map(p=>dot(sub(p,origin),u));return v.length?[Math.min(...v),Math.max(...v)]:null;}
 const x=interval(a,da),y=interval(b,db);if(!x||!y)return false;const lo=Math.max(x[0],y[0]),hi=Math.min(x[1],y[1]);if(lo>hi+e)return false;if(!shared.length)return true;const s=shared.map(p=>dot(sub(p,origin),u));return lo<Math.min(...s)-e*8||hi>Math.max(...s)+e*8;
}
function inspect(m,{budget=2500000}={}){
 if(!m?.v?.length||!m?.f?.length||!Number.isInteger(budget)||budget<1)return {ok:false,reason:'estrutura inválida'};
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const v of m.v){if(!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite))return {ok:false,reason:'vértice inválido'};for(let k=0;k<3;k++){min[k]=Math.min(min[k],v[k]);max[k]=Math.max(max[k],v[k]);}}
 const e=Math.max(1e-10,len(sub(max,min))*1e-8),faces=[];
 for(let i=0;i<m.f.length;i++){const ids=m.f[i];if(!Array.isArray(ids)||ids.length!==3||ids.some(k=>!Number.isInteger(k)||!m.v[k]))return {ok:false,reason:'face inválida'};const p=ids.map(k=>m.v[k]);if(len(cross(sub(p[1],p[0]),sub(p[2],p[0])))<=e*e)return {ok:false,reason:'face degenerada',faces:[i]};faces.push({i,ids,p,...box(p)});}
 function tree(items){const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const b of items)for(let k=0;k<3;k++){min[k]=Math.min(min[k],b.min[k]);max[k]=Math.max(max[k],b.max[k]);}const node={min,max,n:items.length};if(items.length<=8){node.items=items;return node;}const spans=sub(max,min),k=spans.indexOf(Math.max(...spans));items.sort((a,b)=>(a.min[k]+a.max[k])-(b.min[k]+b.max[k])||a.i-b.i);const mid=items.length>>1;node.left=tree(items.slice(0,mid));node.right=tree(items.slice(mid));return node;}
 let tested=0,result=null;
 function walk(a,b,same=false){if(result||!overlaps(a,b,e))return;if(same&&!a.items){walk(a.left,a.left,true);walk(a.left,a.right);walk(a.right,a.right,true);return;}
 if(a.items&&b.items){for(let i=0;i<a.items.length&&!result;i++)for(let j=same?i+1:0;j<b.items.length&&!result;j++){const x=a.items[i],y=b.items[j];if(!overlaps(x,y,e))continue;if(++tested>budget){result={ok:false,reason:'limite de verificação; operação não certificada'};break;}const shared=x.ids.filter(id=>y.ids.includes(id)).map(id=>m.v[id]);if(pair(x.p,y.p,shared,e))result={ok:false,reason:'superfícies se atravessam ou se sobrepõem',faces:[x.i,y.i]};}return;}
 if(!a.items&&(b.items||a.n>=b.n)){walk(a.left,b);walk(a.right,b);}else{walk(a,b.left);walk(a,b.right);}}
 const root=tree(faces.slice());walk(root,root,true);if(result)return {...result,tested};
 // A closed component entirely inside another does not cross a surface, but occupies its volume.
 const edges=new Map(),parent=faces.map((_,i)=>i),find=i=>{while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i];}return i;},join=(a,b)=>{a=find(a);b=find(b);if(a!==b)parent[b]=a;};
 for(const f of faces)for(let k=0;k<3;k++){const a=f.ids[k],b=f.ids[(k+1)%3],key=Math.min(a,b)+':'+Math.max(a,b),old=edges.get(key);if(old){old.count++;join(f.i,old.i);}else edges.set(key,{i:f.i,count:1});}
 const groups=new Map();for(const f of faces){const id=find(f.i);if(!groups.has(id))groups.set(id,{faces:[],closed:true,min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]});const g=groups.get(id);g.faces.push(f);for(let k=0;k<3;k++){g.min[k]=Math.min(g.min[k],f.min[k]);g.max[k]=Math.max(g.max[k],f.max[k]);}}
 for(const a of edges.values())if(a.count!==2)groups.get(find(a.i)).closed=false;
 const closed=[...groups.values()].filter(g=>g.closed);
 function inside(p,g){let angle=0;for(const f of g.faces){if(++tested>budget)return null;const [a,b,c]=f.p.map(v=>sub(v,p)),la=len(a),lb=len(b),lc=len(c);angle+=2*Math.atan2(dot(a,cross(b,c)),la*lb*lc+dot(a,b)*lc+dot(b,c)*la+dot(c,a)*lb);}return Math.abs(angle)>2*Math.PI;}
 for(let i=0;i<closed.length;i++)for(let j=0;j<closed.length;j++){if(i===j)continue;if(++tested>budget)return {ok:false,reason:'limite de verificação de volumes',tested};const a=closed[i],b=closed[j];if(!a.min.every((v,k)=>v>b.min[k]+e&&a.max[k]<b.max[k]-e))continue;const hit=inside(a.faces[0].p[0],b);if(hit===null)return {ok:false,reason:'limite de verificação de volumes',tested};if(hit)return {ok:false,reason:'volume sólido contido em outro volume',faces:[a.faces[0].i,b.faces[0].i],tested};}
 return {ok:true,tested,components:groups.size,closedComponents:closed.length};
}
function assert(m){const r=inspect(m);if(!r.ok)throw Error('Bloqueio de solidez: '+r.reason+(r.faces?' (faces '+r.faces.join(' e ')+')':''));return m;}
function transition(before,after,{maxSamples=16}={}){
 if(before.v.length!==after.v.length||before.f.length!==after.f.length||before.f.some((f,i)=>f.some((v,k)=>v!==after.f[i][k])))return assert(after);
 let travel=0,short=Infinity;for(let i=0;i<before.v.length;i++)travel=Math.max(travel,len(sub(before.v[i],after.v[i])));for(const f of before.f)for(let i=0;i<3;i++)short=Math.min(short,len(sub(before.v[f[i]],before.v[f[(i+1)%3]])));
 const steps=Math.max(1,Math.ceil(travel/Math.max(1e-9,short*.5)));if(steps>maxSamples)throw Error('Bloqueio de solidez: movimento grande demais; divida em etapas menores');
 assert(before);assert(after);const swept=Swept.inspect(before,after);if(!swept.ok)throw Error('Bloqueio de solidez contínua: '+swept.reason+(swept.faces?' (faces '+swept.faces.join(' e ')+')':''));
 for(let i=1;i<steps;i++)assert({v:before.v.map((p,k)=>mix(p,after.v[k],i/steps)),f:before.f});return after;
}
const api={inspect,assert,transition};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerSolidGuard=api;
})(typeof globalThis!=='undefined'?globalThis:this);
