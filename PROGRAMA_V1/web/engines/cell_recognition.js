'use strict';
(function(G){

const W=32,H=18,labels='#B=^WoHCDEV';
function describe(rgba,w,h){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<W*4||h<H*4||w*h>1048576||rgba?.length!==w*h*4)throw Error('Imagem inválida para reconhecimento de células');
 const cells=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){
 const features=[];for(let by=0;by<2;by++)for(let bx=0;bx<2;bx++){
 const x0=Math.floor((x+bx/2)*w/W),x1=Math.floor((x+(bx+1)/2)*w/W),y0=Math.floor((y+by/2)*h/H),y1=Math.floor((y+(by+1)/2)*h/H),sum=[0,0,0];
 for(let j=y0;j<y1;j++)for(let i=x0;i<x1;i++){const k=(j*w+i)*4;for(let c=0;c<3;c++)sum[c]+=rgba[k+c];}
 features.push(...sum.map(v=>v/(255*(x1-x0)*(y1-y0))));}
 cells.push(features);}
 return cells;
}
function validFeatures(f){return Array.isArray(f)&&f.length===12&&f.every(v=>Number.isFinite(v)&&v>=0&&v<=1);}
function distance(a,b){return Math.sqrt(a.reduce((s,v,i)=>s+(v-b[i])**2,0)/12);}
function learn(features,grid){
 if(!Array.isArray(features)||features.length!==W*H||!features.every(validFeatures)||!Array.isArray(grid)||grid.length!==H||grid.some(r=>typeof r!=='string'||r.length!==W))throw Error('Exemplos inválidos');
 const classes={};for(let y=0;y<H;y++)for(let x=0;x<W;x++){const code=grid[y][x];if(!labels.includes(code))continue;const f=features[y*W+x];(classes[code]??=[]).push([...f]);}
 return {version:1,classes,counts:Object.fromEntries(Object.entries(classes).map(([k,v])=>[k,v.length]))};
}
function predict(model,features,{maxDistance=.09,minMargin=.035,minExamples=2}={}){
 if(!model?.classes||!Array.isArray(features)||features.length!==W*H||!features.every(validFeatures)||!Number.isFinite(maxDistance)||maxDistance<=0||maxDistance>1||!Number.isFinite(minMargin)||minMargin<0||minMargin>1||!Number.isInteger(minExamples)||minExamples<1)throw Error('Modelo ou parâmetros inválidos');
 const classes=Object.entries(model.classes).filter(([code,examples])=>labels.includes(code)&&Array.isArray(examples)&&examples.length>=minExamples&&examples.every(validFeatures));
 if(classes.length<2)throw Error('Marque pelo menos duas categorias, com duas células de exemplo por categoria');
 return features.map(f=>{const ranked=classes.map(([code,examples])=>({code,d:Math.min(...examples.map(e=>distance(f,e)))})).sort((a,b)=>a.d-b.d||a.code.localeCompare(b.code));
 const best=ranked[0],margin=ranked[1].d-best.d;return {code:best.d<=maxDistance&&margin>=minMargin?best.code:null,distance:best.d,margin};});
}

const api={W,H,labels,describe,learn,predict};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerCellRecognition=api;
})(typeof globalThis!=='undefined'?globalThis:this);
