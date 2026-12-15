'use strict';
(function(G){

function reduce(M,F,m,materials,{ratio=.75,maxSteps=24}={}){
 if(!M.inspect(m).ok||m.f.length>512||!Number.isFinite(ratio)||ratio<.25||ratio>1||!Number.isInteger(maxSteps)||maxSteps<0||maxSteps>32)throw Error('LOD experimental: máximo 512 faces e 32 colapsos');
 M.assertSolid(m);let mesh=M.copy(m),s=F.state(m.f.length,materials),steps=0;const target=Math.ceil(m.f.length*ratio);
 while(mesh.f.length>target&&steps<maxSteps){const edges=M.edgeList(mesh),incident=mesh.v.map(()=>new Set());mesh.f.forEach((f,i)=>f.forEach(v=>incident[v].add(s.faces[i])));
 const candidates=edges.filter(e=>new Set([...incident[e.a],...incident[e.b]]).size===1&&mesh.f.length-e.faces.length>=target).map(e=>({...e,len:Math.hypot(...mesh.v[e.a].map((x,k)=>x-mesh.v[e.b][k]))})).sort((a,b)=>a.len-b.len||a.a-b.a||a.b-b.b);let done=false;
 for(const e of candidates){let next;try{next=M.collapseEdge(mesh,e.a,e.b);}catch(err){continue;}s=F.remap(s,mesh,next,'collapse',[e.a,e.b]);mesh=next;steps++;done=true;break;}if(!done)break;}
 return {mesh,materials:s,steps,target,achieved:mesh.f.length<=target,ratio:mesh.f.length/m.f.length};
}

const api={reduce};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerLODEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
