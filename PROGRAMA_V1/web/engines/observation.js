'use strict';
(function(G){

function analyze(deps,frames,w,h,options={}){
 if(!Array.isArray(frames)||frames.length<2||frames.length>120||!frames.every(f=>Number.isFinite(f.time)&&f.rgba?.length===w*h*4))throw Error('Forneça 2 a 120 quadros ordenados');
 let state=deps.tracking.create();const events=[];
 for(let i=1;i<frames.length;i++){if(frames[i].time<=frames[i-1].time)throw Error('Tempos não crescentes');const m=deps.motion.compare(frames[i-1].rgba,frames[i].rgba,w,h,options);state=deps.tracking.update(state,m,frames[i].time,{maxDistance:options.maxDistance??.12,maxGap:options.maxGap??.65});events.push({time:frames[i].time,fraction:m.fraction,global:m.global,regions:m.regions});}
 const tracks=deps.tracking.all(state),hypotheses=tracks.map(deps.behavior.summarize);return {schema:1,width:w,height:h,frames:frames.length,events,tracks,hypotheses,globalChanges:state.cuts,scope:'regiões de mudança visual; não identifica objetos semânticos, regras, distância física ou movimento de câmera'};
}

const api={analyze};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerObservationPipeline=api;
})(typeof globalThis!=='undefined'?globalThis:this);
