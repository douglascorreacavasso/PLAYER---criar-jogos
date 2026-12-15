'use strict';
(function(G){
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,srgb=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055;
function validate(a,w,h){if(!Number.isInteger(w)||!Number.isInteger(h)||w<8||h<8||w*h>1048576||!a||a.length!==w*h*4||!(a instanceof Uint8Array||a instanceof Uint8ClampedArray))throw Error('Imagem RGBA inválida');}
function delight(a,w,h,{radius=8,strength=.65}={}){
 validate(a,w,h);if(!Number.isInteger(radius)||radius<1||radius>64||!Number.isFinite(strength)||strength<0||strength>1)throw Error('Parâmetros de iluminação inválidos');
 const out=new Uint8ClampedArray(a),lum=new Float64Array(w*h),sum=new Float64Array((w+1)*(h+1));let mean=0,clipped=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,k=i*4;if(a[k+3]!==255)throw Error('Recorte deve ser opaco');const v=Math.log(Math.max(.008,.2126*lin(a[k]/255)+.7152*lin(a[k+1]/255)+.0722*lin(a[k+2]/255)));lum[i]=v;mean+=v/(w*h);const j=(y+1)*(w+1)+x+1;sum[j]=v+sum[j-1]+sum[j-w-1]-sum[j-w-2];}
 let energy=0;const field=new Float32Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const x0=Math.max(0,x-radius),x1=Math.min(w,x+radius+1),y0=Math.max(0,y-radius),y1=Math.min(h,y+radius+1),i=y*w+x,low=(sum[y1*(w+1)+x1]-sum[y0*(w+1)+x1]-sum[y1*(w+1)+x0]+sum[y0*(w+1)+x0])/((x1-x0)*(y1-y0)),gain=Math.exp(clamp((mean-low)*strength,-Math.log(2),Math.log(2)));field[i]=gain;energy+=Math.abs(Math.log(gain))/(w*h);for(let k=0;k<3;k++){const v=lin(a[i*4+k]/255)*gain;if(v>1)clipped++;out[i*4+k]=Math.round(srgb(clamp(v))*255);}}
 return {pixels:out,gain:field,meanLogCorrection:energy,clippedFraction:clipped/(w*h*3),method:'low-frequency-log-luminance-v1',scope:'hipótese de iluminação suave; pode remover variação real do material, não recupera reflexos ou sombras duras'};
}
function propose(a,w,h,{size=64,max=24}={}){
 validate(a,w,h);if(!Number.isInteger(size)||size<32||size>256||!Number.isInteger(max)||max<1||max>64)throw Error('Limites de segmentação inválidos');
 const result=[];for(let y=0;y+size<=h;y+=size)for(let x=0;x+size<=w;x+=size){let edge=0,count=0,opaque=true,mean=[0,0,0],variance=0;
 for(let j=y;j<y+size;j+=2)for(let i=x;i<x+size;i+=2){const k=(j*w+i)*4;if(a[k+3]!==255)opaque=false;for(let c=0;c<3;c++)mean[c]+=a[k+c];count++;if(i+2<x+size)for(let c=0;c<3;c++)edge+=Math.abs(a[k+c]-a[k+8+c])/(3*255);}
 if(!opaque)continue;mean=mean.map(v=>v/count);for(let j=y;j<y+size;j+=2)for(let i=x;i<x+size;i+=2){const k=(j*w+i)*4;for(let c=0;c<3;c++)variance+=(a[k+c]-mean[c])**2/(count*3*255**2);}
 result.push({x,y,width:size,height:size,edge:edge/count,variance,score:Math.max(0,1-edge/count-variance*2)});}
 return result.sort((a,b)=>b.score-a.score||a.y-b.y||a.x-b.x).slice(0,max);
}
const api={delight,propose};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerInverseMaterial=api;
})(typeof globalThis!=='undefined'?globalThis:this);
