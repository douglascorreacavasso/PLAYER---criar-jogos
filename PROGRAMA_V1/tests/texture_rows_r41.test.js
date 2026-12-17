'use strict';
const assert=require('node:assert/strict'),M=require('../web/texturas_core.js'),P=require('../web/engines/texture_png.js');
let count=0;
for(const k of ['stone','wood','marble','leather','rusted_steel']){
 const p=M.preset(k,10);
 for(const map of M.mapsFor(p)){const old=M.render(p,64,map),all=new Uint8ClampedArray(old.length);for(let y=0;y<64;y+=7){const n=Math.min(7,64-y);all.set(M.renderRows(p,64,map,y,n),y*64*4);}assert.deepEqual(all,old);count++;}
}
for(const size of [4096,8192]){const p=M.preset('wood',1),r=M.renderRows(p,size,'albedo',size-2,2);assert.equal(r.length,size*8);assert.ok(r.every((v,i)=>i%4!==3||v===255));const h=P.header(M,size,'albedo')[1],d=new DataView(h.buffer);assert.equal(d.getUint32(8),size);assert.equal(d.getUint32(12),size);}
assert.throws(()=>M.renderRows(M.preset('wood',1),8192,'albedo',8191,2));
const raw=Uint8Array.of(1,2,3,255,3,6,9,255),filtered=P.filteredRows(raw,2,1);assert.deepEqual([...filtered],[1,1,2,3,255,2,4,6,0]);
const c=P.chunk(M,'IDAT',Uint8Array.of(1,2,3)),d=new DataView(c.buffer);assert.equal(d.getUint32(0),3);assert.equal(d.getUint32(c.length-4),M.crc32(c.subarray(4,c.length-4)));
console.log('R41: '+count+' mapas comparados sem regressão, faixas 4K/8K e estrutura PNG.');
