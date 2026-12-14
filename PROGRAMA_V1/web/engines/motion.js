'use strict';
(function(G){

function compare(a,b,w,h,{threshold=28,minArea=4,globalLimit=.48}={}){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<2||h<2||w*h>65536||a?.length!==w*h*4||b?.length!==w*h*4||!Number.isFinite(threshold)||threshold<1||threshold>255||!Number.isInteger(minArea)||minArea<1||!Number.isFinite(globalLimit)||globalLimit<=0||globalLimit>1)throw Error('Quadros ou parâmetros inválidos');
 const mask=new Uint8Array(w*h);let count=0;
 for(let i=0;i<mask.length;i++){const k=i*4,d=(Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2]))/3;if(d>=threshold){mask[i]=1;count++;}}
 const fraction=count/mask.length;if(fraction>=globalLimit)return {fraction,global:true,regions:[],mask};
 const seen=new Uint8Array(mask.length),regions=[];
 for(let i=0;i<mask.length;i++){if(!mask[i]||seen[i])continue;let area=0,x0=w,y0=h,x1=0,y1=0,sx=0,sy=0;const stack=[i];seen[i]=1;
 while(stack.length){const j=stack.pop(),x=j%w,y=Math.floor(j/w);area++;sx+=x+.5;sy+=y+.5;x0=Math.min(x0,x);x1=Math.max(x1,x+1);y0=Math.min(y0,y);y1=Math.max(y1,y+1);for(const k of [x>0?j-1:-1,x<w-1?j+1:-1,y>0?j-w:-1,y<h-1?j+w:-1])if(k>=0&&mask[k]&&!seen[k]){seen[k]=1;stack.push(k);}}
 if(area>=minArea)regions.push({box:[x0/w,y0/h,x1/w,y1/h],center:[sx/area/w,sy/area/h],area:area/(w*h)});
 }
 regions.sort((a,b)=>b.area-a.area||a.box[0]-b.box[0]||a.box[1]-b.box[1]);return {fraction,global:false,regions:regions.slice(0,48),mask};
}

const api={compare};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerMotionEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
