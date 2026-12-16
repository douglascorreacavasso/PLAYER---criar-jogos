'use strict';
(function(G){
const clamp=x=>Math.max(0,Math.min(1,x)),hex=n=>Math.round(n).toString(16).padStart(2,'0');
function analyze(rgba){
 if(!rgba||rgba.length!==32*32*4||Array.from(rgba).some(v=>!Number.isInteger(v)||v<0||v>255))throw Error('Referência requer 32×32 RGBA de 8 bits');
 const pixels=[],mean=[0,0,0],hist=Array(8).fill(0);let dx=0,dy=0,sq=0,avg=0;
 for(let i=0;i<1024;i++){if(rgba[i*4+3]!==255)throw Error('Selecione uma superfície opaca');const c=Array.from(rgba.slice(i*4,i*4+3));pixels.push(c);for(let k=0;k<3;k++)mean[k]+=c[k]/1024;}
 const lum=c=>(.2126*c[0]+.7152*c[1]+.0722*c[2])/255;
 for(let i=0;i<1024;i++){const v=lum(pixels[i]);avg+=v/1024;sq+=v*v/1024;hist[Math.min(7,Math.floor(v*8))]+=1/1024;if(i%32<31)dx+=Math.abs(v-lum(pixels[i+1]))/992;if(i<992)dy+=Math.abs(v-lum(pixels[i+32]))/992;}
 const pyramid={};for(const n of [4,8,16,32]){let data='';const step=32/n;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const c=[0,0,0];for(let j=0;j<step;j++)for(let i=0;i<step;i++)for(let k=0;k<3;k++)c[k]+=pixels[(y*step+j)*32+x*step+i][k]/(step*step);data+=c.map(hex).join('');}pyramid[n]=data;}
 return {color:'#'+mean.map(hex).join(''),descriptor:[...mean.map(x=>x/255),Math.sqrt(Math.max(0,sq-avg*avg)),dx,dy,...hist],reference:{version:1,pyramid},scope:'descritor visual; iluminação e propriedade física desconhecidas'};
}
function analyzeDetailed(rgba,size){
 if(![32,64,128,256].includes(size)||!rgba||rgba.length!==size*size*4)throw Error('Referência quadrada inválida');
 for(let k=0;k<rgba.length;k+=4)if(rgba[k+3]!==255)throw Error('Selecione uma superfície opaca');
 function down(n){const data=new Uint8ClampedArray(n*n*4),step=size/n;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const c=[0,0,0];for(let j=0;j<step;j++)for(let i=0;i<step;i++)for(let k=0;k<3;k++)c[k]+=rgba[((y*step+j)*size+x*step+i)*4+k];data.set([...c.map(v=>Math.round(v/(step*step))),255],(y*n+x)*4);}return data;}
 const a=analyze(down(32));for(const n of [64,128,256])if(n<=size){const q=down(n);let h='';for(let k=0;k<q.length;k+=4)h+=hex(q[k])+hex(q[k+1])+hex(q[k+2]);a.reference.pyramid[n]=h;}return a;
}
function compare(a,b){if(!Array.isArray(a)||!Array.isArray(b)||a.length!==14||b.length!==14||[...a,...b].some(v=>!Number.isFinite(v)||v<0||v>1))throw Error('Descritor inválido');return Math.sqrt(a.reduce((s,v,i)=>s+(v-b[i])**2,0)/a.length);}
function learn(M,rgba,bank,{name,source,authorized=false,kind='stone',intrinsic=false,size=32}={}){
 if(!authorized||typeof name!=='string'||!name.trim()||name.length>80||typeof source!=='string'||!source.trim()||source.length>200)throw Error('Informe nome, origem e autorização de uso');
 if(!Array.isArray(bank)||bank.length>64)throw Error('Banco de referências inválido ou cheio');
 const a=size===32?analyze(rgba):analyzeDetailed(rgba,size),matches=bank.map(e=>({id:e.id,name:e.name,distance:compare(a.descriptor,e.descriptor)})).sort((a,b)=>a.distance-b.distance);
 const exact=bank.find(e=>intrinsic?e.correction?.reviewed===true&&JSON.stringify(e.recipe?.reference?.pyramid)===JSON.stringify(a.reference.pyramid):(e.originalReference?.pyramid?.[32]||e.recipe?.reference?.pyramid?.[32])===a.reference.pyramid[32]);if(exact)return {status:'referência idêntica',entry:exact,matches:matches.slice(0,3),bank};
 if(bank.length>=64)throw Error('Limite de 64 referências por projeto');
 const entry={id:'ref-'+Date.now().toString(36)+'-'+(bank.length+1),name:name.trim(),source:source.trim(),descriptor:a.descriptor,recipe:M.normalize({...M.preset(kind,5),color:a.color,reference:a.reference,metal:0,rough:.7,...(intrinsic?{relief:0,detail:0,wear:0,wet:0,moss:0}:{})}),status:'observada; mapas físicos estimados'};
 return {status:matches[0]?.distance<.045?'semelhança possível; nova referência preservada':'referência desconhecida registrada',entry,matches:matches.slice(0,3),bank:[...bank,entry]};
}
function crop(rgba,w,h,rect){if(!Number.isInteger(w)||!Number.isInteger(h)||w<32||h<32||w*h>4194304||rgba.length!==w*h*4)throw Error('Imagem inválida');const {x,y,width,height}=rect||{};if(![x,y,width,height].every(Number.isInteger)||x<0||y<0||width<32||height<32||x+width>w||y+height>h)throw Error('Recorte deve ter ao menos 32×32 e ficar dentro da imagem');const out=new Uint8ClampedArray(4096);for(let j=0;j<32;j++)for(let i=0;i<32;i++){const sx=x+Math.min(width-1,Math.floor((i+.5)*width/32)),sy=y+Math.min(height-1,Math.floor((j+.5)*height/32)),k=(sy*w+sx)*4;out.set(rgba.slice(k,k+4),(j*32+i)*4);}return out;}
const api={analyze,analyzeDetailed,compare,learn,crop};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerTextureReference=api;
})(typeof globalThis!=='undefined'?globalThis:this);
