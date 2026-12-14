'use strict';
(function(G){

function thermal(input,n,{iterations=8,talus=.025,rate=.2}={}){
 if(!Number.isInteger(n)||n<2||n>1024||input.length!==n*n||!Number.isInteger(iterations)||iterations<0||iterations>64||!Number.isFinite(talus)||talus<0||talus>1||!Number.isFinite(rate)||rate<0||rate>.25||!input.every(x=>Number.isFinite(x)&&x>=0&&x<=1))throw Error('Campo/parametros de erosão inválidos');
 let field=Float64Array.from(input);const initial=field.reduce((s,v)=>s+v,0);
 for(let k=0;k<iterations;k++){const delta=new Float64Array(field.length);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x;for(const j of [y*n+(x+1)%n,((y+1)%n)*n+x]){const d=field[i]-field[j],flow=Math.sign(d)*Math.max(0,Math.abs(d)-talus)*rate;delta[i]-=flow;delta[j]+=flow;}}for(let i=0;i<field.length;i++)field[i]+=delta[i];}
 return {height:field,initialMass:initial,finalMass:field.reduce((s,v)=>s+v,0),iterations};
}

const api={thermal};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerErosionEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
