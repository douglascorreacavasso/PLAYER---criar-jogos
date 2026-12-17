'use strict';
const assert=require('node:assert/strict'),{createInflate,inflateSync}=require('node:zlib'),{Readable}=require('node:stream'),M=require('../web/texturas_core.js'),P=require('../web/engines/texture_png.js');
function idat(parts){return parts.filter(b=>b[4]===73&&b[5]===68&&b[6]===65&&b[7]===84).map(b=>b.subarray(8,b.length-4));}
async function main(){
 const p=M.preset('marble',10),q=await P.encode(M,p,64,'normal',{rows:7}),r=inflateSync(Buffer.concat(idat(q.parts))),original=M.render(p,64,'normal');
 assert.deepEqual([...r],[...P.filteredRows(original,64,64)]);
 for(const size of [4096,8192]){
  let last=0;const result=await P.encode(M,M.preset('wood',1),size,'albedo',{rows:32,onProgress:y=>last=y});
  assert.equal(last,size);assert.equal(result.width,size);assert.equal(result.height,size);
  let length=0;for await(const b of Readable.from(idat(result.parts)).pipe(createInflate()))length+=b.length;
  assert.equal(length,size*(size*4+1));assert.ok(result.bytes>100);console.log('PNG nativo '+size+' × '+size+': '+result.bytes+' bytes; '+length+' bytes descomprimidos');
 }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
