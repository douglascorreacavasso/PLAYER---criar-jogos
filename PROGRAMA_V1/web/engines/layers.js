'use strict';
(function(G){

const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
function combine(a,b,weight,mode='height'){
 if(!Number.isFinite(weight)||!['linear','height'].includes(mode))throw Error('Mistura inválida');
 const w=clamp(weight),t=mode==='height'?clamp(w+4*w*(1-w)*(b.height-a.height)*.5):w;
 return {color:a.color.map((x,i)=>mix(x,b.color[i],t)),height:mix(a.height,b.height,t),rough:mix(a.rough,b.rough,t),metal:mix(a.metal,b.metal,t),ao:mix(a.ao,b.ao,t),mask:t};
}

const api={combine};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerLayerEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
