'use strict';
(function(G){
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),unit=a=>{const l=Math.hypot(...a);if(!(l>1e-10))throw Error('Direção inválida');return a.map(v=>v/l);},clamp=v=>Math.max(0,Math.min(1,v)),lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,decode=s=>[1,3,5].map(i=>lin(parseInt(s.slice(i,i+2),16)/255)),valid=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
function ray(origin,direction,boxes,max=1000){
 if(!valid(origin)||!valid(direction)||!Array.isArray(boxes)||boxes.length>256||!Number.isFinite(max)||max<=0)throw Error('Raio inválido');
 const d=unit(direction);let hit=null;
 for(const b of boxes){if(!valid(b.min)||!valid(b.max)||b.min.some((x,i)=>x>b.max[i]))throw Error('Caixa inválida');let lo=0,hi=max;for(let k=0;k<3;k++){if(Math.abs(d[k])<1e-10){if(origin[k]<b.min[k]||origin[k]>b.max[k]){lo=Infinity;break;}}else{const a=(b.min[k]-origin[k])/d[k],c=(b.max[k]-origin[k])/d[k];lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c));}}if(lo<=hi&&hi>1e-5&&(!hit||lo<hit.distance))hit={id:b.i,distance:lo,color:/^#[0-9a-f]{6}$/i.test(b.color||'')?b.color:'#888888'};}
 return hit;
}
function probe(origin,N,view,boxes,{rough=.25,range=50}={}){
 if(!valid(N)||!valid(view)||!Number.isFinite(rough)||rough<0||rough>1)throw Error('Sonda inválida');N=unit(N);view=unit(view);const nv=dot(N,view);if(nv<=0)return {color:[0,0,0],coverage:0,hits:0,rays:0};
 const r=unit(N.map((v,i)=>2*nv*v-view[i])),o=origin.map((v,i)=>v+N[i]*.0002),axis=Math.abs(r[1])<.9?[0,1,0]:[1,0,0],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],u=unit(cross(r,axis)),v=unit(cross(r,u)),spread=rough*.35,dirs=[r,...[u,v].flatMap(a=>[-1,1].map(sign=>unit(r.map((x,i)=>x+sign*spread*a[i]))))];
 let weight=0,hits=0;const color=[0,0,0];for(const d of dirs){if(dot(d,N)<=0)continue;const hit=ray(o,d,boxes,range);if(hit){const c=decode(hit.color),w=1/(1+.02*hit.distance*hit.distance);weight+=w;hits++;for(let k=0;k<3;k++)color[k]+=c[k]*w;}}
 return {color:color.map(x=>weight?x/weight:0),coverage:clamp(weight/dirs.length),hits,rays:dirs.length};
}
function visible(p,view,boxes){return !ray(p,view,boxes,1000);}
const api={ray,probe,visible};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerSceneOptics=api;
})(typeof globalThis!=='undefined'?globalThis:this);
