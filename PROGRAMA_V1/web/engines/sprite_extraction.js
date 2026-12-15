'use strict';
(function(G){

function validate(f){if(!f||!Number.isInteger(f.width)||!Number.isInteger(f.height)||f.width<1||f.height<1||f.width*f.height>1048576||f.rgba?.length!==f.width*f.height*4)throw Error('Imagem inválida');}
function crop(f,rect){validate(f);const {x,y,w,h}=rect;if(![x,y,w,h].every(Number.isInteger)||x<0||y<0||w<1||h<1||x+w>f.width||y+h>f.height||w>256||h>256)throw Error('Recorte inválido: até 256×256 px');const rgba=new Uint8ClampedArray(w*h*4);for(let j=0;j<h;j++)rgba.set(f.rgba.subarray(((y+j)*f.width+x)*4,((y+j)*f.width+x+w)*4),j*w*4);return {width:w,height:h,rgba};}
function removeBackground(f,tolerance=20){validate(f);if(!Number.isFinite(tolerance)||tolerance<0||tolerance>100)throw Error('Tolerância inválida');const {width:w,height:h}=f,rgba=new Uint8ClampedArray(f.rgba),reference=[...rgba.slice(0,3)],seen=new Uint8Array(w*h),stack=[];let removed=0;
 function visit(i){if(seen[i])return;seen[i]=1;const k=i*4,d=Math.max(...reference.map((v,c)=>Math.abs(v-rgba[k+c])));if(rgba[k+3]===0||d<=tolerance)stack.push(i);}
 for(let x=0;x<w;x++){visit(x);visit((h-1)*w+x);}for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1);}
 while(stack.length){const i=stack.pop(),x=i%w,y=Math.floor(i/w),k=i*4;if(rgba[k+3])removed++;rgba[k+3]=0;if(x>0)visit(i-1);if(x<w-1)visit(i+1);if(y>0)visit(i-w);if(y<h-1)visit(i+w);}
 return {width:w,height:h,rgba,removed,reference};}

const api={crop,removeBackground,validate};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerSpriteExtraction=api;
})(typeof globalThis!=='undefined'?globalThis:this);
