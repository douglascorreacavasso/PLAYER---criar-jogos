'use strict';
(function(G){

function inspect(data,n,kind){
 if(!Number.isInteger(n)||n<2||n>2048||!data||data.length!==n*n*4)return {ok:false,reason:'dimensões'};
 let lo=255,hi=0,opaque=true,bad=0,edge=0,internal=0,ec=0,ic=0;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4;opaque=opaque&&data[i+3]===255;
 for(let c=0;c<3;c++){const v=data[i+c];if(!Number.isFinite(v)||v<0||v>255)bad++;lo=Math.min(lo,v);hi=Math.max(hi,v);if(x===n-1){edge+=Math.abs(v-data[(y*n)*4+c]);ec++;}else{internal+=Math.abs(v-data[i+4+c]);ic++;}if(y===n-1){edge+=Math.abs(v-data[x*4+c]);ec++;}else{internal+=Math.abs(v-data[i+n*4+c]);ic++;}}
 if(kind==='normal'){const len=Math.hypot(data[i]/127.5-1,data[i+1]/127.5-1,data[i+2]/127.5-1);if(Math.abs(len-1)>.025)bad++;}}
 return {ok:opaque&&!bad,opaque,bad,min:lo,max:hi,seamMean:edge/ec,interiorMean:internal/ic,seamRatio:(edge/ec)/(internal/ic||1)};
}

const api={inspect};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerMapValidation=api;
})(typeof globalThis!=='undefined'?globalThis:this);
