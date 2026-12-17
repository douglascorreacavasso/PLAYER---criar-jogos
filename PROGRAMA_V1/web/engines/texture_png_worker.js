'use strict';
importScripts('../texturas_core.js','texture_png.js');
let busy=false;
self.onmessage=async e=>{
 if(busy)return;busy=true;
 try{
  const {recipe,size,map}=e.data;let last=-1;
  const result=await PlayerTexturePNG.encode(PlayerTexture,recipe,size,map,{onProgress:(y,h)=>{const p=Math.floor(y*100/h);if(p!==last){last=p;self.postMessage({progress:p});}}});
  self.postMessage({done:true,blob:new Blob(result.parts,{type:'image/png'}),width:result.width,height:result.height});
 }catch(err){self.postMessage({error:String(err.message||err)});}finally{busy=false;}
};
