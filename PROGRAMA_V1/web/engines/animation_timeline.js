'use strict';
(function(G){

const EVENTS=['','fire','pickup','step','interact','jump','land'];
function validate(clip,ids){if(!Array.isArray(clip)||clip.length<1||clip.length>120||!Array.isArray(ids))throw Error('Sequência inválida');let last=-1;for(const k of clip){if(!Number.isFinite(k.t)||k.t<0||k.t>1||k.t<=last||!k.a||typeof k.a!=='object'||Array.isArray(k.a)||!EVENTS.includes(k.event||'')||Object.entries(k.a).some(([id,a])=>!ids.includes(id)||!Array.isArray(a)||a.length!==3||!a.every(v=>Number.isFinite(v)&&Math.abs(v)<=360)))throw Error('Quadro-chave inválido');last=k.t;}return clip;}
function upsert(clip,frame,ids){const next=JSON.parse(JSON.stringify(clip.filter(k=>Math.abs(k.t-frame.t)>1e-7)));next.push(JSON.parse(JSON.stringify(frame)));next.sort((a,b)=>a.t-b.t);return validate(next,ids);}
function events(clip,previous,current,ids){validate(clip,ids);if(!Number.isFinite(previous)||!Number.isFinite(current)||previous<0||current<0||previous>1||current>1)throw Error('Tempo inválido');const range=(a,b,includeStart=false)=>clip.filter(k=>k.event&&(includeStart?k.t>=a:k.t>a)&&k.t<=b);return (current<previous?[...range(previous,1),...range(0,current,true)]:range(previous,current)).map(k=>({t:k.t,type:k.event}));}

const api={EVENTS,validate,upsert,events};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerAnimationTimeline=api;
})(typeof globalThis!=='undefined'?globalThis:this);
