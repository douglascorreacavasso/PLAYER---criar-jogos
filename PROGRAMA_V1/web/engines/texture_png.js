'use strict';
(function(G){
const signature=Uint8Array.of(137,80,78,71,13,10,26,10);
function chunk(T,type,data){
 if(!/^[A-Za-z]{4}$/.test(type)||!ArrayBuffer.isView(data)||data.BYTES_PER_ELEMENT!==1||data.length>0x7fffffff)throw Error('Bloco PNG inválido');
 const out=new Uint8Array(data.length+12),d=new DataView(out.buffer);
 d.setUint32(0,data.length);for(let i=0;i<4;i++)out[i+4]=type.charCodeAt(i);
 out.set(data,8);d.setUint32(out.length-4,T.crc32(out.subarray(4,out.length-4)));return out;
}
function header(T,size,map){
 if(!T.nativeSizes.includes(size))throw Error('Resolução inválida');
 const h=new Uint8Array(13),d=new DataView(h.buffer);d.setUint32(0,size);d.setUint32(4,size);h[8]=8;h[9]=6;
 const out=[signature.slice(),chunk(T,'IHDR',h)];
 if(map==='albedo')out.push(chunk(T,'sRGB',Uint8Array.of(0)));
 else out.push(chunk(T,'gAMA',Uint8Array.of(0,1,134,160))); // gamma 1.0 for linear data maps
 return out;
}
function filteredRows(rgba,size,count){
 const stride=size*4;if(rgba.length!==stride*count)throw Error('Faixa RGBA inválida');
 const out=new Uint8Array((stride+1)*count);
 for(let y=0;y<count;y++){const off=y*(stride+1),src=y*stride;out[off]=1;for(let x=0;x<stride;x++)out[off+1+x]=(rgba[src+x]-(x>=4?rgba[src+x-4]:0))&255;}
 return out;
}
async function encode(T,recipe,size,map,{onProgress=()=>{},rows=8}={}){
 if(typeof G.ReadableStream!=='function'||typeof G.CompressionStream!=='function')throw Error('Codificação PNG em fluxo indisponível neste navegador');
 if(!T.nativeSizes.includes(size)||!Number.isInteger(rows)||rows<1||rows>64||!T.mapsFor(recipe).includes(map))throw Error('Configuração PNG inválida');
 const p=T.normalize(recipe),parts=header(T,size,map);let y=0,total=parts.reduce((s,b)=>s+b.length,0);
 const source=new G.ReadableStream({pull(controller){
  if(y===size){controller.close();return;}
  const n=Math.min(rows,size-y);controller.enqueue(filteredRows(T.renderRows(p,size,map,y,n),size,n));y+=n;onProgress(y,size);
 }});
 const reader=source.pipeThrough(new G.CompressionStream('deflate')).getReader();
 try{for(;;){const {done,value}=await reader.read();if(done)break;if(!value.length)continue;const b=chunk(T,'IDAT',value);total+=b.length;if(total>320*1024*1024)throw Error('PNG excede limite de 320 MiB');parts.push(b);}}
 catch(e){try{await reader.cancel(e);}catch(_){}throw e;}finally{reader.releaseLock();}
 const end=chunk(T,'IEND',new Uint8Array(0));parts.push(end);return {parts,bytes:total+end.length,width:size,height:size};
}
const api={chunk,header,filteredRows,encode};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerTexturePNG=api;
})(typeof globalThis!=='undefined'?globalThis:this);
