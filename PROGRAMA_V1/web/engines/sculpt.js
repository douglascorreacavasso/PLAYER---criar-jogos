'use strict';
(function(G){

const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function apply(M,m,{vertex,radius=.5,strength=.08,mode='inflate',lockBoundary=true}={}){
 if(!M.inspect(m).ok||!Number.isInteger(vertex)||vertex<0||vertex>=m.v.length||!Number.isFinite(radius)||radius<=0||radius>10||!Number.isFinite(strength)||strength<0||strength>.3||!['inflate','carve','smooth'].includes(mode))throw Error('Parâmetros de escultura inválidos');
 const center=m.v[vertex],n=M.normals(m),adj=m.v.map(()=>new Set()),border=new Set();
 for(const e of M.edgeList(m)){adj[e.a].add(e.b);adj[e.b].add(e.a);if(e.faces.length===1){border.add(e.a);border.add(e.b);}}
 const o=M.copy(m);let affected=0;
 o.v=m.v.map((p,i)=>{const d=Math.hypot(...sub(p,center));if(d>=radius||(lockBoundary&&border.has(i)))return [...p];const t=1-d/radius,w=t*t*(3-2*t)*strength;let direction=n[i];if(mode==='carve')direction=direction.map(x=>-x);if(mode==='smooth'){const a=[0,0,0];for(const j of adj[i])for(let k=0;k<3;k++)a[k]+=m.v[j][k]/adj[i].size;direction=sub(a,p);}const q=p.map((x,k)=>x+w*direction[k]);if(q.some((x,k)=>x!==p[k]))affected++;return q;});
 if(!M.inspect(o).ok)throw Error('Escultura degeneraria a malha');
 for(const [a,b,c] of m.f){const n0=cross(sub(m.v[b],m.v[a]),sub(m.v[c],m.v[a])),n1=cross(sub(o.v[b],o.v[a]),sub(o.v[c],o.v[a]));if(dot(n0,n1)<=0)throw Error('Escultura inverteria uma face; reduza a intensidade');}
 M.transitionSolid(m,o);return {mesh:o,affected};
}

const api={apply};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerSculptEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
