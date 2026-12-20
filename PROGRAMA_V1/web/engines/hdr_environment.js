'use strict';
(function(G){
const W=32,H=16,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function valid(e){return e?.version===1&&Array.isArray(e.data)&&e.data.length===W*H*3&&e.data.every(v=>Number.isInteger(v)&&v>=0&&v<=4096);}
function decode(a){
 if(!(a instanceof Uint8Array)||a.length<16||a.length>16*1024*1024)throw Error('HDR inválido ou acima de 16 MiB');
 let p=0;function line(){const start=p;while(p<a.length&&a[p]!==10&&p-start<4096)p++;if(p>=a.length||a[p]!==10)throw Error('Cabeçalho HDR truncado');const s=String.fromCharCode(...a.subarray(start,p));p++;return s.replace(/\r$/,'');}
 if(!['#?RADIANCE','#?RGBE'].includes(line()))throw Error('Formato Radiance RGBE esperado');let format=false;for(let i=0;i<128;i++){const s=line();if(!s)break;if(s==='FORMAT=32-bit_rle_rgbe')format=true;if(i===127)throw Error('Cabeçalho extenso');}if(!format)throw Error('HDR RGBE não suportado');const m=line().match(/^-Y (\d+) \+X (\d+)$/);if(!m)throw Error('Orientação suportada: -Y +X');const h=+m[1],w=+m[2];if(w<8||w>4096||h<4||h>2048||w*h>4194304)throw Error('Dimensões HDR fora do limite');
 const sum=new Float64Array(W*H*3),counts=new Uint32Array(W*H),row=new Uint8Array(w*4);function byte(){if(p>=a.length)throw Error('HDR truncado');return a[p++];}
 for(let y=0;y<h;y++){const marker=[byte(),byte(),byte(),byte()];if(marker[0]!==2||marker[1]!==2||((marker[2]<<8)|marker[3])!==w)throw Error('Somente scanlines RGBE RLE modernas são suportadas');
 for(let c=0;c<4;c++){let x=0;while(x<w){const n=byte();if(n>128){const run=n-128,v=byte();if(x+run>w)throw Error('RLE excede largura');row.fill(v,c*w+x,c*w+x+run);x+=run;}else{if(!n||x+n>w)throw Error('RLE inválido');for(let i=0;i<n;i++)row[c*w+x++]=byte();}}}
 for(let x=0;x<w;x++){const i=Math.min(H-1,Math.floor(y*H/h))*W+Math.min(W-1,Math.floor(x*W/w)),e=row[3*w+x],factor=e?2**(e-136):0;counts[i]++;for(let k=0;k<3;k++)sum[i*3+k]+=row[k*w+x]*factor;}}
 const data=Array.from(sum,(v,i)=>{const n=counts[Math.floor(i/3)];return n?Math.round(clamp(v/n,0,32)*128):0;});
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(counts[i])continue;let d=Infinity,j=0;for(let k=0;k<counts.length;k++)if(counts[k]){const q=(k%W-x)**2+(Math.floor(k/W)-y)**2;if(q<d){d=q;j=k;}}for(let k=0;k<3;k++)data[i*3+k]=data[j*3+k];}
 return {version:1,data,sourceSize:[w,h],scope:'radiância RGBE reduzida a 32×16; valores acima de 32 limitados'};
}
function sampleUnchecked(e,d){if(!Array.isArray(d)||d.length!==3||!d.every(Number.isFinite)||Math.hypot(...d)<1e-9)throw Error('Direção ambiental inválida');const len=Math.hypot(...d),u=(Math.atan2(d[2],d[0])/(2*Math.PI)+1)%1,v=Math.acos(clamp(d[1]/len,-1,1))/Math.PI,x=u*W-.5,y=clamp(v*H-.5,0,H-1),ix=Math.floor(x),iy=Math.floor(y),a=x-ix,b=y-iy,at=(i,j,k)=>e.data[(Math.min(H-1,j)*W+(i+W)%W)*3+k]/128;return [0,1,2].map(k=>(at(ix,iy,k)*(1-a)+at(ix+1,iy,k)*a)*(1-b)+(at(ix,iy+1,k)*(1-a)+at(ix+1,iy+1,k)*a)*b);}
function makeSampler(e){if(!valid(e))throw Error('Mapa ambiental inválido');return d=>sampleUnchecked(e,d);}
function sample(e,d){return makeSampler(e)(d);}
function average(e){if(!valid(e))throw Error('Mapa ambiental inválido');let weight=0;const out=[0,0,0];for(let y=0;y<H;y++){const w=Math.sin((y+.5)*Math.PI/H);for(let x=0;x<W;x++){weight+=w;for(let k=0;k<3;k++)out[k]+=e.data[(y*W+x)*3+k]/128*w;}}return out.map(v=>v/weight);}
const api={decode,valid,sample,makeSampler,average};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerHDREnvironment=api;
})(typeof globalThis!=='undefined'?globalThis:this);
