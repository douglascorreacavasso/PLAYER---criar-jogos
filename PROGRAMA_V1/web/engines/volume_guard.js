'use strict';
(function(G){
const sub=(a,b)=>a.map((v,k)=>v-b[k]),dot=(a,b)=>a.reduce((s,v,k)=>s+v*b[k],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],det=(a,b,c)=>dot(a,cross(b,c)),mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
function components(M,m){
 if(!M.inspect(m).ok||M.vertexFans(m).length)throw Error('Volume: topologia inválida ou leques desconectados');
 const adj=m.f.map(()=>[]),edges=M.edgeList(m);
 for(const e of edges)if(e.faces.length===2){const [a,b]=e.faces;adj[a].push(b);adj[b].push(a);}
 const seen=new Int32Array(m.f.length).fill(-1),groups=[];
 for(let i=0;i<m.f.length;i++){if(seen[i]>=0)continue;const id=groups.length,g={faces:[],closed:true};groups.push(g);const q=[i];seen[i]=id;for(let k=0;k<q.length;k++){const j=q[k];g.faces.push(j);for(const n of adj[j])if(seen[n]<0){seen[n]=id;q.push(n);}}}
 for(const e of edges)if(e.faces.length!==2)groups[seen[e.faces[0]]].closed=false;
 return groups;
}
function volume(m,g){const o=m.v[m.f[g.faces[0]][0]];let sum=0,c=0;for(const i of g.faces){const [a,b,d]=m.f[i].map(j=>sub(m.v[j],o)),v=det(a,b,d)/6-c,t=sum+v;c=(t-sum)-v;sum=t;}return sum;}
function reference(M,m){return components(M,m).map(g=>{if(!g.closed)return {...g,volume:null};const v=volume(m,g),pts=new Set(g.faces.flatMap(i=>m.f[i])),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const i of pts)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],m.v[i][k]);hi[k]=Math.max(hi[k],m.v[i][k]);}const scale=Math.hypot(...sub(hi,lo));if(!Number.isFinite(v)||Math.abs(v)<=Math.max(1e-30,scale**3*1e-12))throw Error('Volume fechado nulo ou numericamente instável');return {...g,volume:v};});}
function check(M,rest,next,{tolerance=.20,previous=null,maxDepth=12}={}){
 if(!Number.isFinite(tolerance)||tolerance<.01||tolerance>.5||!Number.isInteger(maxDepth)||maxDepth<0||maxDepth>16)throw Error('Limite volumétrico inválido');
 const same=m=>m&&m.v.length===rest.v.length&&m.f.length===rest.f.length&&rest.f.every((f,i)=>f.every((j,k)=>j===m.f[i][k]))&&M.inspect(m).ok;
 if(!same(next)||(previous&&!same(previous)))throw Error('Volume: malhas incompatíveis');
 const groups=reference(M,rest),reports=[];
 // Signed volume along linear vertex interpolation is a cubic polynomial.
 // All Bernstein coefficients within the interval prove its bounds.
 function certify(c,lo,hi,depth){if(c.every(v=>v>=lo&&v<=hi))return true;if(c[0]<lo||c[0]>hi||c[3]<lo||c[3]>hi||depth>=maxDepth)return false;const a=(c[0]+c[1])/2,b=(c[1]+c[2])/2,d=(c[2]+c[3])/2,e=(a+b)/2,f=(b+d)/2,g=(e+f)/2;return certify([c[0],a,e,g],lo,hi,depth+1)&&certify([g,f,d,c[3]],lo,hi,depth+1);}
 for(const g of groups){if(!g.closed){reports.push({closed:false,faces:g.faces.length,volume:null,ratio:null,ok:true});continue;}
 const ratio=volume(next,g)/g.volume,lo=1-tolerance-1e-10,hi=1+tolerance+1e-10;let ok=Number.isFinite(ratio)&&ratio>=lo&&ratio<=hi,reason=ok?null:'volume fora da faixa ou orientação invertida';
 if(ok&&previous){const id=rest.f[g.faces[0]][0],oa=previous.v[id],ob=next.v[id],c=[0,0,0,0];for(const i of g.faces){const A=rest.f[i].map(j=>sub(previous.v[j],oa)),B=rest.f[i].map(j=>sub(next.v[j],ob));c[0]+=det(...A)/6;c[1]+=(det(B[0],A[1],A[2])+det(A[0],B[1],A[2])+det(A[0],A[1],B[2]))/18;c[2]+=(det(A[0],B[1],B[2])+det(B[0],A[1],B[2])+det(B[0],B[1],A[2]))/18;c[3]+=det(...B)/6;}ok=certify(c.map(v=>v/g.volume),lo,hi,0);if(!ok)reason='volume intermediário fora da faixa ou não demonstrável';}
 reports.push({closed:true,faces:g.faces.length,firstFace:g.faces[0],volume:Math.abs(g.volume),posedVolume:Math.abs(ratio*g.volume),ratio,ok,reason});
 }
 return {ok:reports.every(r=>r.ok),tolerance,components:reports,closed:reports.filter(r=>r.closed).length,open:reports.filter(r=>!r.closed).length,scope:'volume assinado por componente fechado; trajetória linear entre malhas, não conservação de massa local'};
}
const api={reference,check};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerVolumeGuard=api;
})(typeof globalThis!=='undefined'?globalThis:this);
