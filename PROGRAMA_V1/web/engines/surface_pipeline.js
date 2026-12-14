'use strict';
(function(G){

const clamp=x=>Math.max(0,Math.min(1,x)), maps=['albedo','height','normal','roughness','metallic','ao','mask'];
function run(deps,options={}){
 const {texture,layer,weather,erosion,validation}=deps,n=options.size??128;
 if(![64,128,256,512].includes(n))throw Error('Laboratório suporta 64 a 512 px');
 const a=texture.normalize(options.base||{}),b=texture.normalize(options.overlay||{kind:'metal',color:'#8899aa'}),blend=options.blend??0,age=options.intensity??0,steps=options.iterations??0;
 if(!Number.isFinite(blend)||blend<0||blend>1||!Number.isFinite(age)||age<0||age>1||!Number.isInteger(steps)||steps<0||steps>32)throw Error('Configuração inválida');
 const fields={};for(const k of ['height','rough','metal','ao','mask'])fields[k]=new Float64Array(n*n);const colors=new Float64Array(n*n*3);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,u=(x+.5)/n,v=(y+.5)/n,s=texture.sample(a,u,v),t=texture.sample(b,u,v),noise=texture.noise(u,v,8,a.seed+9);
 const w=blend*clamp(.5+noise),mix=layer.combine(s,t,w,options.blendMode||'height'),out=weather.age(mix,options.weather||'none',age,noise,1-mix.height);colors.set(out.color,i*3);for(const k of Object.keys(fields))fields[k][i]=out[k];}
 const er=erosion.thermal(fields.height,n,{iterations:steps,talus:options.talus??.025,rate:.2});fields.height=er.height;
 const output={},reports={};for(const k of maps){const data=new Uint8ClampedArray(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x;let c;if(k==='albedo')c=colors.subarray(i*3,i*3+3);else if(k==='normal'){const at=(x,y)=>fields.height[((y+n)%n)*n+(x+n)%n],dx=(at(x+1,y)-at(x-1,y))*n*.025,dy=(at(x,y+1)-at(x,y-1))*n*.025,l=Math.hypot(dx,dy,1);c=[.5-.5*dx/l,.5+.5*dy/l,.5+.5/l];}else{const v=k==='ao'?.55+.45*fields.height[i]:fields[k==='roughness'?'rough':k==='metallic'?'metal':k][i];c=[v,v,v];}data.set([Math.round(clamp(c[0])*255),Math.round(clamp(c[1])*255),Math.round(clamp(c[2])*255),255],i*4);}
 output[k]=data;reports[k]=validation.inspect(data,n,k);}
 return {size:n,output,reports,erosion:{iterations:steps,massError:Math.abs(er.initialMass-er.finalMass)},recipe:{base:a,overlay:b,blend,blendMode:options.blendMode||'height',weather:options.weather||'none',intensity:age,iterations:steps,talus:options.talus??.025,size:n}};
}

const api={maps,run};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerSurfacePipeline=api;
})(typeof globalThis!=='undefined'?globalThis:this);
