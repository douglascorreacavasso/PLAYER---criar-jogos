'use strict';
(function(G){

function compare(a,b,w,h,{threshold=24}={}){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<2||h<2||w*h>262144||a?.length!==w*h*4||b?.length!==w*h*4||!Number.isFinite(threshold)||threshold<0||threshold>255)throw Error('Imagens ou limiar inválidos');
 let sum=0,changed=0,edgeSum=0,edges=0;const heat=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;let d=0;for(let k=0;k<3;k++)d+=Math.abs(a[i+k]-b[i+k]);d/=3;sum+=d;if(d>threshold)changed++;heat.set([Math.min(255,d*3),Math.max(0,120-d),0,255],i);
 for(const j of [x+1<w?i+4:-1,y+1<h?i+w*4:-1])if(j>=0){for(let k=0;k<3;k++)edgeSum+=Math.abs(Math.abs(a[i+k]-a[j+k])-Math.abs(b[i+k]-b[j+k]));edges+=3;}}
 const mae=sum/(w*h);return {mae,similarity:1-mae/255,changedFraction:changed/(w*h),edgeMAE:edgeSum/edges,heat};
}

const api={compare};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerSimilarityEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
