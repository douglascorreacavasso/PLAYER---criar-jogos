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
// Irradiância RGB registrada no mesmo UV, em sRGB, sobre branco difuso ideal.
// Modelo difuso em espaço linear. Reflexos aditivos, saturação e oclusão
// total não são recuperáveis; o chamador deve preservar a referência bruta.
function calibrated(a,w,h,light){
 validate(a,w,h);validate(light,w,h);
 const pixels=new Uint8ClampedArray(a),gain=new Float32Array(w*h*3);let clipped=0,saturated=0,energy=0;
 for(let p=0;p<w*h;p++){const j=p*4;if(a[j+3]!==255||light[j+3]!==255)throw Error('Mapas devem ser opacos e alinhados');
 for(let k=0;k<3;k++){const e=lin(light[j+k]/255);if(e<.04)throw Error('Irradiância insuficiente: região sem informação recuperável');
 const v=lin(a[j+k]/255)/e;gain[p*3+k]=1/e;energy+=Math.abs(Math.log(e));if(v>1)clipped++;if(a[j+k]===255)saturated++;pixels[j+k]=Math.round(srgb(clamp(v))*255);}}
 return {pixels,gain,meanLogCorrection:energy/(w*h*3),clippedFraction:clipped/(w*h*3),saturatedFraction:saturated/(w*h*3),method:'calibrated-rgb-diffuse-v1',scope:'estimativa difusa calibrada; não recupera reflexos aditivos, saturação ou regiões ocultas'};
}
function neutral(a,w,h){validate(a,w,h);for(let j=3;j<a.length;j+=4)if(a[j]!==255)throw Error('Recorte deve ser opaco');return {pixels:new Uint8ClampedArray(a),clippedFraction:0,method:'declared-unlit-v1',scope:'albedo declarado sem luz pelo operador; não verificado automaticamente'};}
// Visualização de material independente: a geometria e a luz não alteram a receita.
// A esfera usa UV esférico e o mesmo shader da cena. Sem sombra projetada nesta miniatura.
function spherePreview(M,S,recipe,angle,size=64){
 if(!Number.isFinite(angle)||!Number.isInteger(size)||size<16||size>128)throw Error('Prévia inválida');
 const p=M.normalize(recipe),out=new Uint8ClampedArray(size*size*4),rad=angle*Math.PI/180;
 const scene=S.normalize({level:10,ambient:.16,sun:0,point:5,pointPosition:[3*Math.sin(rad),1.4,3*Math.cos(rad)],pointColor:'#ffffff',pointRange:9,reflection:0,exposure:1});
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
 const X=2*(x+.5)/size-1,Y=1-2*(y+.5)/size,d=X*X+Y*Y;if(d>=1)continue;
 const Z=Math.sqrt(1-d),N=[X,Y,Z],theta=Math.atan2(X,Z),U=[Math.cos(theta),0,-Math.sin(theta)],V=[N[1]*U[2]-N[2]*U[1],N[2]*U[0]-N[0]*U[2],N[0]*U[1]-N[1]*U[0]];
 const horizontal=p.kind==='wood',u0=.5+theta/(2*Math.PI),v0=.5-Math.asin(Y)/Math.PI,sample=M.sample(p,horizontal?v0:u0,horizontal?u0:v0),c=S.context(scene,N,N,U,V,[],null,sample.rough);
 c.view=[U[2],V[2],N[2]];const u=.5+theta/(2*Math.PI),v=.5-Math.asin(Y)/Math.PI,e=1/256;
 const height=(a,b)=>M.sample(p,horizontal?b:a,horizontal?a:b).height,du=(height(u+e,v)-height(u-e,v))/(2*e),dv=(height(u,v+e)-height(u,v-e))/(2*e);
 const rgb=S.shade(sample,p.level>=4?[-du*.025,dv*.025,1]:[0,0,1],c,p.level);
 out.set([...rgb.map(v=>Math.round(clamp(v)*255)),255],(y*size+x)*4);}
 return out;
}
function calibratedStack(frames,w,h){
 if(!Array.isArray(frames)||frames.length<3||frames.length>9||frames.length%2===0)throw Error('Use 3, 5, 7 ou 9 observações alinhadas');
 const recovered=frames.map(f=>calibrated(f.image,w,h,f.light)),pixels=new Uint8ClampedArray(recovered[0].pixels);let sum=0;
 for(let p=0;p<w*h;p++){let d=0;for(let k=0;k<3;k++){const j=p*4+k,values=recovered.map(q=>q.pixels[j]).sort((a,b)=>a-b);pixels[j]=values[values.length>>1];d=Math.max(d,(values.at(-1)-values[0])/255);}sum+=d;}
 return {pixels,meanDisagreement:sum/(w*h),method:'calibrated-stack-median-v1',scope:'maioria de observações difusas calibradas e alinhadas; reflexos persistentes ou regiões ocultas não recuperáveis'};
}
const api={delight,propose,calibrated,neutral,spherePreview,calibratedStack};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerInverseMaterial=api;
})(typeof globalThis!=='undefined'?globalThis:this);
