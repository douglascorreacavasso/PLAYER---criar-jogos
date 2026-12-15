'use strict';
(function(G){

const table={pelvis:[[-35,35],[-70,70],[-40,40]],spine:[[-35,45],[-40,40],[-30,30]],chest:[[-45,55],[-55,55],[-40,40]],neck:[[-45,45],[-60,60],[-40,40]],head:[[-50,50],[-80,80],[-45,45]]};
for(const side of ['L','R']){table['clavicle'+side]=[[-35,35],[-35,35],[-45,45]];table['upperArm'+side]=[[-140,120],[-100,100],[-130,130]];table['forearm'+side]=[[-145,145],[-80,80],[-45,45]];table['hand'+side]=[[-80,80],[-40,40],[-50,50]];table['thigh'+side]=[[-110,100],[-60,60],[-65,65]];table['shin'+side]=[[0,145],[-20,20],[-15,15]];table['foot'+side]=[[-55,55],[-25,25],[-30,30]];table['toe'+side]=[[-45,55],[-15,15],[-15,15]];}
function clamp(id,a){if(!Object.prototype.hasOwnProperty.call(table,id)||!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))throw Error('Articulação ou ângulo inválido');return a.map((v,i)=>Math.max(table[id][i][0],Math.min(table[id][i][1],v)));}
function constrain(angles){const out={},changed=[];for(const [id,a] of Object.entries(angles||{})){out[id]=clamp(id,a);if(out[id].some((v,i)=>v!==a[i]))changed.push(id);}return {angles:out,changed};}

const api={table,clamp,constrain};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerJointLimits=api;
})(typeof globalThis!=='undefined'?globalThis:this);
