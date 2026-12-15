'use strict';
(function(G){

function analyze(points,{tolerance=.008}={}){
 if(!Array.isArray(points)||points.length<3||points.length>120||!Number.isFinite(tolerance)||tolerance<=0||points.some((p,i)=>!Number.isFinite(p?.time)||!Array.isArray(p.center)||p.center.length!==2||p.center.some(v=>!Number.isFinite(v)||v<0||v>1)||(i&&p.time<=points[i-1].time)))throw Error('Trajetória inválida');
 const events=[];let lastX=0,lastY=0;for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=b.center[0]-a.center[0],dy=b.center[1]-a.center[1],sx=Math.abs(dx)>tolerance?Math.sign(dx):0,sy=Math.abs(dy)>tolerance?Math.sign(dy):0;
 if(sx&&lastX&&sx!==lastX)events.push({type:'inversão horizontal aparente',time:a.time,index:i-1});if(sy>0&&lastY<0)events.push({type:'ápice aparente',time:a.time,index:i-1});if(sy<0&&lastY>0)events.push({type:'inversão vertical para cima',time:a.time,index:i-1});if(sx)lastX=sx;if(sy)lastY=sy;}
 return {events,samples:points.length,scope:'eventos cinemáticos observados; não confirma salto, colisão, comando ou regra'};
}

const api={analyze};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerMechanicsEvidence=api;
})(typeof globalThis!=='undefined'?globalThis:this);
