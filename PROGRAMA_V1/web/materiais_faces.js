'use strict';
(function(G){
function state(count,input={},normalize=x=>x){
 if(!Number.isInteger(count)||count<1||count>120000)throw Error('Quantidade de faces inválida');
 const recipes=Array.isArray(input?.recipes)?input.recipes.slice(0,64).map(r=>normalize(r||{})):[];
 const faces=Array.from({length:count},(_,i)=>{const v=input?.faces?.[i];return Number.isInteger(v)&&v>=0&&v<recipes.length?v:-1;});
 return {recipes,faces};
}
function assign(s,indices,recipe,normalize){const out=state(s.faces.length,s,normalize);let id=-1;
 if(recipe!==null){const r=normalize(recipe);id=out.recipes.findIndex(x=>JSON.stringify(x)===JSON.stringify(r));if(id<0){if(out.recipes.length>=64)throw Error('Limite de 64 receitas por malha');id=out.recipes.push(r)-1;}}
 for(const i of indices){if(!Number.isInteger(i)||i<0||i>=out.faces.length)throw Error('Face inválida');out.faces[i]=id;}
 const used=[...new Set(out.faces.filter(x=>x>=0))].sort((a,b)=>a-b),map=new Map(used.map((v,i)=>[v,i]));return {recipes:used.map(i=>out.recipes[i]),faces:out.faces.map(v=>v<0?-1:map.get(v))};}
function remap(s,before,after,op='same',arg=null){
 if(s.faces.length!==before.f.length)throw Error('Atribuições incompatíveis');
 let faces;
 if(op==='reset')return state(after.f.length);
 if(op==='same'){if(before.f.length!==after.f.length||before.f.some((f,i)=>f.some((v,j)=>v!==after.f[i][j])))throw Error('Alteração topológica sem mapa de materiais');faces=[...s.faces];}
 else if(op==='subdivide')faces=s.faces.flatMap(v=>[v,v,v,v]);
 else if(op==='extrude'||op==='inset'){if(!Number.isInteger(arg)||arg<0||arg>=s.faces.length)throw Error('Face de origem inválida');faces=[...s.faces,...Array(6).fill(s.faces[arg])];}
 else if(op==='split'){const [a,b]=arg;faces=before.f.flatMap((f,i)=>f.includes(a)&&f.includes(b)?[s.faces[i],s.faces[i]]:[s.faces[i]]);}
 else if(op==='collapse'){const [a,b]=arg;faces=s.faces.filter((_,i)=>!(before.f[i].includes(a)&&before.f[i].includes(b)));}
 else throw Error('Operação desconhecida');
 if(faces.length!==after.f.length)throw Error('Remapeamento de materiais incompatível');
 return state(after.f.length,{recipes:s.recipes,faces});}
function colorFor(recipe,face,vertices,sample){const p=[0,1,2].map(k=>face.reduce((a,i)=>a+vertices[i][k]/3,0));const a=vertices[face[0]],b=vertices[face[1]],c=vertices[face[2]],u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]].map(Math.abs);const axis=n.indexOf(Math.max(...n)),uv=p.filter((_,i)=>i!==axis);return sample(recipe,uv[0]*.5+.5,uv[1]*.5+.5).color;}
// R38: dominant-axis UVs match PlayerMesh.uv; affine texture projection in Canvas.
function triangleUV(face,vertices){
 const [a,b,c]=face.map(i=>vertices[i]),u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),
 n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]].map(Math.abs),
 axis=n.indexOf(Math.max(...n));
 if(!Number.isFinite(n[axis])||n[axis]<1e-12)return null;
 return face.map(i=>vertices[i].filter((_,k)=>k!==axis).map(x=>x*.5+.5));
}
function affineUV(uv,screen,size){
 if(!Array.isArray(uv)||uv.length!==3||!Array.isArray(screen)||screen.length!==3||!Number.isFinite(size)||size<=0)return null;
 if(![...uv,...screen].every(p=>Array.isArray(p)&&p.length>=2&&p.slice(0,2).every(Number.isFinite)))return null;
 // Remove only whole tiles: preserve repeating phase, avoid huge translations.
 const anchor=uv[0].map(Math.floor),p=uv.map(q=>q.map((x,k)=>(x-anchor[k])*size)),
 [a,b,c]=p,[A,B,C]=screen,du=b[0]-a[0],dv=b[1]-a[1],eu=c[0]-a[0],ev=c[1]-a[1],det=du*ev-dv*eu;
 if(!Number.isFinite(det)||Math.abs(det)<1e-9)return null;
 const coeff=k=>{const d=B[k]-A[k],e=C[k]-A[k],x=(d*ev-e*dv)/det,y=(e*du-d*eu)/det;return [x,y,A[k]-x*a[0]-y*a[1]];};
 const x=coeff(0),y=coeff(1),matrix=[x[0],y[0],x[1],y[1],x[2],y[2]];
 if(!matrix.every(Number.isFinite))return null;
 const min=[0,1].map(k=>Math.min(...p.map(v=>v[k]))),max=[0,1].map(k=>Math.max(...p.map(v=>v[k])));
 return {matrix,source:p,bounds:[min[0]-1,min[1]-1,max[0]-min[0]+2,max[1]-min[1]+2]};
}
function paintTriangle(ctx,pattern,uv,screen,size){
 const t=affineUV(uv,screen,size);if(!pattern||!t)return false;
 ctx.save();try{ctx.beginPath();ctx.moveTo(screen[0][0],screen[0][1]);ctx.lineTo(screen[1][0],screen[1][1]);ctx.lineTo(screen[2][0],screen[2][1]);ctx.closePath();ctx.clip();ctx.transform(...t.matrix);ctx.fillStyle=pattern;ctx.fillRect(...t.bounds);}finally{ctx.restore();}
 return true;
}
function importState(count,input,normalize){
 if(!input||!Array.isArray(input.recipes)||input.recipes.length>64||!Array.isArray(input.faces)||input.faces.length!==count||input.faces.some(i=>!Number.isInteger(i)||i<-1||i>=input.recipes.length))throw Error('Atribuições de materiais incompatíveis com a malha');
 return state(count,input,normalize);
}
const api={state,assign,remap,colorFor,triangleUV,affineUV,paintTriangle,importState};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerFaceMaterials=api;
})(typeof globalThis!=='undefined'?globalThis:this);
