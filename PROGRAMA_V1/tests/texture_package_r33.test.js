'use strict';
const assert=require('node:assert/strict'),M=require('../web/texturas_core.js');
const bytes=s=>Uint8Array.from(s,c=>c.charCodeAt(0));
assert.equal(M.crc32(bytes('123456789')),0xcbf43926);
const files=[{name:'maps/albedo.png',data:bytes('test')},{name:'recipe.json',data:bytes('{}')}];
const zip=M.zipStore(files),d=new DataView(zip.buffer),end=zip.length-22;
assert.equal(d.getUint32(end,true),0x06054b50);assert.equal(d.getUint16(end+10,true),2);
let c=d.getUint32(end+16,true);
for(const f of files){
 assert.equal(d.getUint32(c,true),0x02014b50);const p=d.getUint32(c+42,true),n=d.getUint16(c+28,true),len=d.getUint32(c+24,true);
 assert.equal(d.getUint32(p,true),0x04034b50);assert.equal(len,f.data.length);
 assert.equal(String.fromCharCode(...zip.subarray(c+46,c+46+n)),f.name);
 const data=zip.subarray(p+30+n,p+30+n+len);assert.deepEqual(data,f.data);
 assert.equal(d.getUint32(c+16,true),M.crc32(data));assert.equal(d.getUint32(p+14,true),M.crc32(data));c+=46+n;
}
assert.equal(c,end);assert.deepEqual(zip,M.zipStore(files));
for(const name of ['../x.json','/x.json','a\\b.json','x','a/../b.json'])assert.throws(()=>M.zipStore([{name,data:bytes('a')}]));
assert.throws(()=>M.zipStore([files[0],files[0]]));
for(const level of [1,4,5,10]){const p=M.preset('wood',level),m=M.packageManifest(p,512);assert.deepEqual(m.maps.map(x=>x.id),M.mapsFor(p));assert.deepEqual(M.importRecipe(JSON.parse(JSON.stringify(p))),p);}
const low='aabbcc'.repeat(48*48),p=M.normalize({...M.voxelRecipe('ice',low),level:10,voxel:{id:'ice',low,physical:true,source:'source',license:'CC0'}});
const m=M.packageManifest(p,1024);assert.ok(m.maps.some(x=>x.id==='transmission'));assert.equal(m.source.license,'CC0');assert.deepEqual(M.importRecipe(p),p);
assert.throws(()=>M.importRecipe({}));assert.throws(()=>M.importRecipe({...p,voxel:{id:'ice',low:'bad'}}));assert.throws(()=>M.packageManifest(p,2048));
console.log('R33: ZIP CRC/diretório, segurança de nomes, mapas e roundtrip de receita aprovados.');
