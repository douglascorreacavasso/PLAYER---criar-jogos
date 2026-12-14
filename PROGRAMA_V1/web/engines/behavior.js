'use strict';
(function(G){

function summarize(track){
 const p=track.points;if(!Array.isArray(p)||p.length<3)return {id:track.id,samples:p?.length||0,status:'evidência insuficiente'};
 let length=0,dx=0,dy=0,turns=0,lastSign=0;for(let i=1;i<p.length;i++){const x=p[i].center[0]-p[i-1].center[0],y=p[i].center[1]-p[i-1].center[1];dx+=x;dy+=y;length+=Math.hypot(x,y);const sign=Math.abs(x)>.008?Math.sign(x):0;if(sign){if(lastSign&&lastSign!==sign)turns++;lastSign=sign;}}
 const duration=p[p.length-1].time-p[0].time,net=Math.hypot(dx,dy);let hypothesis='movimento irregular';
 if(length<.025)hypothesis='região quase estacionária';else if(turns>=2)hypothesis='alternância horizontal aparente';else if(net/length>.8)hypothesis=Math.abs(dx)>Math.abs(dy)?'deslocamento predominantemente horizontal':'deslocamento predominantemente vertical';
 return {id:track.id,samples:p.length,duration,dx,dy,pathLength:length,speed:duration>0?length/duration:null,horizontalTurns:turns,hypothesis,status:'hipótese visual, não regra confirmada'};
}

const api={summarize};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerBehaviorEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
