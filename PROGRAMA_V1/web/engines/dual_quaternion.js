'use strict';
(function(G){

const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),scale=(a,s)=>a.map(v=>v*s),add=(a,b)=>a.map((v,i)=>v+b[i]),conj=q=>[q[0],-q[1],-q[2],-q[3]],mul=(a,b)=>[a[0]*b[0]-a[1]*b[1]-a[2]*b[2]-a[3]*b[3],a[0]*b[1]+a[1]*b[0]+a[2]*b[3]-a[3]*b[2],a[0]*b[2]-a[1]*b[3]+a[2]*b[0]+a[3]*b[1],a[0]*b[3]+a[1]*b[2]-a[2]*b[1]+a[3]*b[0]];
function quaternion(r){const t=r[0][0]+r[1][1]+r[2][2];let q;if(t>0){const s=2*Math.sqrt(t+1);q=[s/4,(r[2][1]-r[1][2])/s,(r[0][2]-r[2][0])/s,(r[1][0]-r[0][1])/s];}else{const i=[0,1,2].reduce((a,b)=>r[a][a]>=r[b][b]?a:b),j=(i+1)%3,k=(i+2)%3,s=2*Math.sqrt(Math.max(0,1+r[i][i]-r[j][j]-r[k][k]));q=[(r[k][j]-r[j][k])/s,0,0,0];q[i+1]=s/4;q[j+1]=(r[j][i]+r[i][j])/s;q[k+1]=(r[k][i]+r[i][k])/s;}return scale(q,1/Math.hypot(...q));}
function deform(R,m,j,weights,angles={}){const f=R.forward(j,angles);if(!Array.isArray(weights)||weights.length!==m.v.length)throw Error('Pesos incompatíveis');const bones=f.map((b,i)=>{const q=quaternion(b.r),t=b.p.map((x,k)=>x-dot(b.r[k],j[i].p));return {q,d:scale(mul([0,...t],q),.5)};});
return {v:m.v.map((v,i)=>{const ws=weights[i];if(!Array.isArray(ws)||!ws.length||ws.some(w=>!Number.isInteger(w.i)||!bones[w.i]||!Number.isFinite(w.w)||w.w<0)||Math.abs(ws.reduce((s,w)=>s+w.w,0)-1)>1e-5)throw Error('Pesos inválidos');const ref=bones[ws.reduce((a,b)=>a.w>=b.w?a:b).i].q;let q=[0,0,0,0],d=[0,0,0,0];for(const w of ws){const b=bones[w.i],s=w.w*(dot(ref,b.q)<0?-1:1);q=add(q,scale(b.q,s));d=add(d,scale(b.d,s));}const l=Math.hypot(...q);if(l<1e-10)throw Error('Mistura de rotações indefinida');q=scale(q,1/l);d=scale(d,1/l);d=add(d,scale(q,-dot(q,d)));const r=mul(mul(q,[0,...v]),conj(q)),t=scale(mul(d,conj(q)),2);return r.slice(1).map((x,k)=>x+t[k+1]);}),f:m.f.map(f=>[...f])};}

const api={deform};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerDualQuaternion=api;
})(typeof globalThis!=='undefined'?globalThis:this);
