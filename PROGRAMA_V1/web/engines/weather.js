'use strict';
(function(G){

const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
function age(s,kind,intensity,noise,cavity){
 if(!['none','rust','wet','dust','moss'].includes(kind)||![intensity,noise,cavity].every(Number.isFinite))throw Error('Envelhecimento inválido');
 const a=kind==='none'?0:clamp(intensity)*clamp(.25+.5*noise+.25*cavity),out={...s,color:[...s.color]};
 if(kind==='rust'){out.color=out.color.map((v,i)=>mix(v,[.52,.19,.06][i],a));out.metal=mix(out.metal,0,a);out.rough=mix(out.rough,.9,a);out.height=clamp(out.height+a*.035);}
 if(kind==='wet'){out.color=out.color.map(v=>v*(1-.4*a));out.rough=mix(out.rough,.12,a);}
 if(kind==='dust'){out.color=out.color.map((v,i)=>mix(v,[.65,.59,.49][i],a));out.rough=mix(out.rough,.95,a);out.metal=mix(out.metal,0,a);}
 if(kind==='moss'){out.color=out.color.map((v,i)=>mix(v,[.13,.29,.08][i],a));out.rough=mix(out.rough,.84,a);out.metal=mix(out.metal,0,a);out.height=clamp(out.height+.055*a);}
 out.mask=Math.max(out.mask,a);return out;
}

const api={age};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerWeatherEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
