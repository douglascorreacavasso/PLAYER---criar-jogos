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
const api={state,assign,remap,colorFor};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerFaceMaterials=api;
})(typeof globalThis!=='undefined'?globalThis:this);
