'use strict';
window.Forja=(()=>{
 const T=THREE,cache=[],metrics=[];
 const sheet=new Image();sheet.src=FORJA_PNG;
 const ready=sheet.decode();
 function maps(id){
  if(cache[id])return cache[id];
  const c=document.createElement('canvas'),n=512,w=sheet.naturalWidth/2,h=sheet.naturalHeight/2;
  c.width=c.height=n;
  const ctx=c.getContext('2d');
  ctx.drawImage(sheet,(id%2)*w+3,Math.floor(id/2)*h+3,w-6,h-6,0,0,n,n);
  const a=ctx.getImageData(0,0,n,n).data;
  const pixels=Uint8Array.from({length:n*n},(_,i)=>(a[4*i]*54+a[4*i+1]*183+a[4*i+2]*19)>>8);
  const {normal,rough,mean,relief}=patina({pixels,width:n,strength:[2.1,1.3,1.55,.98][id],base:[.73,.86,.81,.32][id]});
  metrics[id]={mean,relief,pixels:n*n};
  return cache[id]=[c,normal,rough];
 }
 function surface(keep,id,u=1,v=u){
  const [c,n,r]=maps(id);
  const wrap=t=>{
   keep(t);t.wrapS=t.wrapT=T.MirroredRepeatWrapping;t.repeat.set(u,v);t.anisotropy=8;
   t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;
   t.flipY=true;t.needsUpdate=true;return t;
  };
  return {map:wrap(new T.CanvasTexture(c)),normalMap:wrap(new T.DataTexture(n,512,512)),roughnessMap:wrap(new T.DataTexture(r,512,512)),roughness:1};
 }
 return {surface,ready,metrics};
})();
