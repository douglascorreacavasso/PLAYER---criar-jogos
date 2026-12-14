'use strict';
(function(G){

const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function report(M,m){
 const basic=M.inspect(m);if(!basic.ok)return {ok:false,basic};const edges=M.edgeList(m),neighbors=m.f.map(()=>[]);for(const e of edges)if(e.faces.length===2){const [a,b]=e.faces;neighbors[a].push(b);neighbors[b].push(a);}
 const seen=new Uint8Array(m.f.length),components=[];for(let i=0;i<m.f.length;i++){if(seen[i])continue;let size=0;const stack=[i];seen[i]=1;while(stack.length){const j=stack.pop();size++;for(const q of neighbors[j])if(!seen[q]){seen[q]=1;stack.push(q);}}components.push(size);}
 let area=0,minQuality=1,slivers=0;for(const [a,b,c] of m.f){const u=sub(m.v[b],m.v[a]),v=sub(m.v[c],m.v[a]),w=sub(m.v[c],m.v[b]),s=Math.hypot(...cross(u,v))/2,q=4*Math.sqrt(3)*s/(u.reduce((t,x)=>t+x*x,0)+v.reduce((t,x)=>t+x*x,0)+w.reduce((t,x)=>t+x*x,0));area+=s;minQuality=Math.min(minQuality,q);if(q<.15)slivers++;}
 const fans=M.vertexFans(m),euler=basic.vertices-basic.edges+basic.faces;return {ok:!fans.length,basic,components,area,minQuality,slivers,disconnectedFans:fans,euler,scope:'sem teste de auto-interseção'};
}

const api={report};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerTopologyEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
