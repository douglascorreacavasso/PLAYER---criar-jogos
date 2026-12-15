'use strict';
(function(G){

const data={
 idle:[{t:0,a:{}},{t:1,a:{chest:[2,0,0]}}],
 walk:[{t:0,a:{thighL:[25,0,0],thighR:[-25,0,0],upperArmL:[-18,0,0],upperArmR:[18,0,0]}},{t:.5,a:{thighL:[-25,0,0],thighR:[25,0,0],upperArmL:[18,0,0],upperArmR:[-18,0,0]}}],
 run:[{t:0,a:{chest:[12,0,0],thighL:[45,0,0],thighR:[-35,0,0],shinR:[55,0,0],upperArmL:[-35,0,0],upperArmR:[35,0,0]}},{t:.5,a:{chest:[12,0,0],thighL:[-35,0,0],thighR:[45,0,0],shinL:[55,0,0],upperArmL:[35,0,0],upperArmR:[-35,0,0]}}],
 jump:[{t:0,a:{thighL:[-30,0,0],thighR:[-30,0,0],shinL:[60,0,0],shinR:[60,0,0]}},{t:.5,a:{thighL:[15,0,0],thighR:[15,0,0],upperArmL:[-30,0,-20],upperArmR:[-30,0,20]}}],
 crouch:[{t:0,a:{thighL:[-45,0,0],thighR:[-45,0,0],shinL:[75,0,0],shinR:[75,0,0],chest:[20,0,0]}}],
 aim:[{t:0,a:{upperArmR:[-60,0,-20],forearmR:[-25,0,0],upperArmL:[-45,0,20],forearmL:[-40,0,0]}}],
 fire:[{t:0,a:{upperArmR:[-60,0,-20],forearmR:[-25,0,0]}},{t:.2,a:{upperArmR:[-70,0,-20],forearmR:[-35,0,0]},event:'fire'},{t:.6,a:{upperArmR:[-60,0,-20],forearmR:[-25,0,0]}}],
 pickup:[{t:0,a:{}},{t:.5,a:{chest:[35,0,0],thighL:[-20,0,0],thighR:[-20,0,0],forearmR:[35,0,0]},event:'pickup'}],
 wave:[{t:0,a:{upperArmR:[0,0,105],forearmR:[0,0,25]}},{t:.5,a:{upperArmR:[0,0,105],forearmR:[0,0,-25]}}],
 hurt:[{t:0,a:{chest:[-20,0,0],head:[-15,0,0]}},{t:.5,a:{}}],
 defeat:[{t:0,a:{}},{t:1,a:{pelvis:[90,0,0]}}]
};
for(const id of ['walk','run','wave'])data[id].push({t:1,a:JSON.parse(JSON.stringify(data[id][0].a))});
data.idle=[{t:0,a:{}},{t:.5,a:{chest:[2,0,0]}},{t:1,a:{}}];
function sample(clip,t){if(!Array.isArray(clip)||!clip.length||clip.length>120||!Number.isFinite(t))throw Error('Clipe inválido');t=Math.max(0,Math.min(1,t));const a=clip.filter(k=>k.t<=t).pop()||clip[0],b=clip.find(k=>k.t>t)||clip[clip.length-1],f=a===b?0:(t-a.t)/(b.t-a.t),out={};for(const k of new Set([...Object.keys(a.a),...Object.keys(b.a)])){out[k]=(a.a[k]||[0,0,0]).map((v,i)=>v+((b.a[k]||[0,0,0])[i]-v)*f);}return out;}

const api={data,sample};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerPoseLibrary=api;
})(typeof globalThis!=='undefined'?globalThis:this);
