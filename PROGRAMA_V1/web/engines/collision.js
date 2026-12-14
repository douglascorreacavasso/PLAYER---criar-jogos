'use strict';
(function(G){

const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
function bounds(M,m){if(!M.inspect(m).ok)throw Error('Malha inválida');const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const p of m.v)for(let k=0;k<3;k++){min[k]=Math.min(min[k],p[k]);max[k]=Math.max(max[k],p[k]);}return {min,max,center:min.map((v,k)=>(v+max[k])/2),size:min.map((v,k)=>max[k]-v)};}
function overlap(a,b){return [0,1,2].every(k=>a.min[k]<=b.max[k]&&a.max[k]>=b.min[k]);}
function ray(M,m,origin,direction){if(!vec(origin)||!vec(direction)||Math.hypot(...direction)<1e-12||!M.inspect(m).ok)throw Error('Raio/malha inválido');const d=direction.map(x=>x/Math.hypot(...direction));let hit=null;
 for(let i=0;i<m.f.length;i++){const [a,b,c]=m.f[i].map(j=>m.v[j]),e1=sub(b,a),e2=sub(c,a),p=cross(d,e2),det=dot(e1,p);if(Math.abs(det)<1e-10)continue;const t=sub(origin,a),u=dot(t,p)/det;if(u<0||u>1)continue;const q=cross(t,e1),v=dot(d,q)/det;if(v<0||u+v>1)continue;const distance=dot(e2,q)/det;if(distance<0||(hit&&distance>=hit.distance))continue;hit={face:i,distance,point:origin.map((x,k)=>x+d[k]*distance),barycentric:[1-u-v,u,v]};}return hit;}

const api={bounds,overlap,ray};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerCollisionEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
