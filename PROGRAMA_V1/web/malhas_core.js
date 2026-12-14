'use strict';
(function(G){
const MAX=60000, copy=m=>JSON.parse(JSON.stringify(m)), key=(a,b)=>a<b?a+':'+b:b+':'+a;
const sub=(a,b)=>a.map((x,i)=>x-b[i]), add=(a,b)=>a.map((x,i)=>x+b[i]), scale=(a,s)=>a.map(x=>x*s);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const n=Math.hypot(...a);return n>1e-12?scale(a,1/n):[0,0,0];};
function primitive(kind){
 if(kind==='plane')return {v:[[-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0]],f:[[0,1,2],[0,2,3]]};
 if(kind==='cube')return {v:[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],f:[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]]};
 if(kind==='sphere'){const m={v:[[0,0,1],[0,0,-1],[1,0,0],[0,1,0],[-1,0,0],[0,-1,0]],f:[]};for(let i=0;i<4;i++){let a=2+i,b=2+(i+1)%4;m.f.push([0,a,b],[1,b,a]);}return m;}
 throw Error('Primitiva desconhecida');
}
function normals(m){const n=m.v.map(()=>[0,0,0]);for(const [a,b,c] of m.f){const w=cross(sub(m.v[b],m.v[a]),sub(m.v[c],m.v[a]));for(const i of [a,b,c])n[i]=add(n[i],w);}return n.map(unit);}
function inspect(m){
 if(!m||!Array.isArray(m.v)||!Array.isArray(m.f)||m.v.length>MAX||m.f.length>MAX*2)return {ok:false,error:'estrutura ou limite inválido'};
 let invalid=0,degenerate=0,duplicate=0;const edges=new Map(),seen=new Set(),used=new Set();
 for(const f of m.f){if(!Array.isArray(f)||f.length!==3||f.some(i=>!Number.isInteger(i)||i<0||i>=m.v.length)){invalid++;continue;}
 if(f.some(i=>!Array.isArray(m.v[i])||m.v[i].length!==3||!m.v[i].every(Number.isFinite))){invalid++;continue;}
 const fk=[...f].sort((a,b)=>a-b).join(':');if(seen.has(fk))duplicate++;seen.add(fk);
 if(new Set(f).size!==3||Math.hypot(...cross(sub(m.v[f[1]],m.v[f[0]]),sub(m.v[f[2]],m.v[f[0]])))<1e-10)degenerate++;
 f.forEach(i=>used.add(i));for(let j=0;j<3;j++){const a=f[j],b=f[(j+1)%3],k=key(a,b),e=edges.get(k)||[0,0];e[0]++;e[1]+=a<b?1:-1;edges.set(k,e);}
 }
 const badVertices=m.v.filter(v=>!Array.isArray(v)||v.length!==3||!v.every(Number.isFinite)).length;
 let boundary=0,nonManifold=0,winding=0;for(const [n,d] of edges.values()){if(n===1)boundary++;if(n>2)nonManifold++;if(n===2&&d!==0)winding++;}
 const isolated=m.v.length-used.size;
 return {ok:m.f.length>0&&!invalid&&!badVertices&&!degenerate&&!duplicate&&!nonManifold&&!winding&&!isolated,vertices:m.v.length,faces:m.f.length,edges:edges.size,boundary,nonManifold,winding,invalid,badVertices,degenerate,duplicate,isolated,closed:boundary===0&&nonManifold===0&&m.f.length>0};
}
function checked(m){const v=inspect(m);if(!v.ok)throw Error('Malha inválida: '+JSON.stringify(v));return m;}
function subdivide(m,spherical=false){checked(m);if(m.f.length*4>MAX*2)throw Error('Limite de subdivisão');const out={v:copy(m.v),f:[]},cache=new Map();
 function mid(a,b){const k=key(a,b);if(cache.has(k))return cache.get(k);let p=scale(add(m.v[a],m.v[b]),.5);if(spherical)p=unit(p);if(out.v.length>=MAX)throw Error('Limite de vértices');const i=out.v.push(p)-1;cache.set(k,i);return i;}
 for(const [a,b,c] of m.f){const x=mid(a,b),y=mid(b,c),z=mid(c,a);out.f.push([a,x,z],[x,b,y],[z,y,c],[x,y,z]);}return checked(out);
}
function move(m,i,delta){checked(m);if(!Number.isInteger(i)||i<0||i>=m.v.length||!Array.isArray(delta)||delta.length!==3||!delta.every(Number.isFinite))throw Error('Seleção inválida');const o=copy(m);o.v[i]=add(o.v[i],delta);return checked(o);}
function extrude(m,i,d){checked(m);if(!Number.isInteger(i)||i<0||i>=m.f.length||!Number.isFinite(d)||Math.abs(d)<1e-6||m.v.length+3>MAX)throw Error('Extrusão inválida');const o=copy(m),f=o.f[i],n=unit(cross(sub(o.v[f[1]],o.v[f[0]]),sub(o.v[f[2]],o.v[f[0]]))),top=f.map(j=>o.v.push(add(o.v[j],scale(n,d)))-1);o.f[i]=top;for(let j=0;j<3;j++){const k=(j+1)%3;o.f.push([f[j],f[k],top[k]],[f[j],top[k],top[j]]);}return checked(o);}
function displace(m,amount,frequency=3){checked(m);if(!Number.isFinite(amount)||Math.abs(amount)>.5||!Number.isFinite(frequency)||frequency<1||frequency>32)throw Error('Amplitude/frequência inválida');const n=normals(m),o=copy(m);o.v=o.v.map((p,i)=>add(p,scale(n[i],amount*Math.sin(p[0]*frequency+0.7)*Math.cos(p[1]*frequency+0.3)*Math.cos(p[2]*frequency))));return checked(o);}
function smooth(m,factor=.25){checked(m);if(!Number.isFinite(factor)||factor<0||factor>.5)throw Error('Fator inválido');const near=m.v.map(()=>new Set()),counts=new Map();for(const f of m.f)for(let i=0;i<3;i++){const a=f[i],b=f[(i+1)%3];near[a].add(b);near[b].add(a);const k=key(a,b);counts.set(k,(counts.get(k)||0)+1);}const border=new Set();for(const [k,n] of counts)if(n===1)k.split(':').forEach(i=>border.add(+i));
 const o=copy(m);o.v=m.v.map((p,i)=>{if(border.has(i)||!near[i].size)return [...p];let a=[0,0,0];for(const j of near[i])a=add(a,m.v[j]);return add(scale(p,1-factor),scale(a,factor/near[i].size));});return checked(o);}
function uv(m){checked(m);return m.f.map(([a,b,c])=>{const n=cross(sub(m.v[b],m.v[a]),sub(m.v[c],m.v[a])).map(Math.abs),axis=n.indexOf(Math.max(...n)),axes=[0,1,2].filter(i=>i!==axis);return [a,b,c].map(i=>axes.map(j=>m.v[i][j]*.5+.5));});}
function obj(m){checked(m);const u=uv(m),n=normals(m),s=['# PLAYER mesh / UV projetado por face'];for(const p of m.v)s.push('v '+p.join(' '));for(const f of u)for(const t of f)s.push('vt '+t.join(' '));for(const p of n)s.push('vn '+p.join(' '));m.f.forEach((f,i)=>s.push('f '+f.map((j,k)=>(j+1)+'/'+(i*3+k+1)+'/'+(j+1)).join(' ')));return s.join('\n')+'\n';}
const api={MAX,primitive,normals,inspect,subdivide,move,extrude,displace,smooth,uv,obj,copy};
if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerMesh=api;
})(typeof globalThis!=='undefined'?globalThis:this);
