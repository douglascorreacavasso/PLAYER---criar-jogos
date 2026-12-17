'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),M=require('../web/texturas_core.js');
assert.equal(M.referenceCatalog.length,6);
assert.equal(new Set(M.referenceCatalog.map(x=>x.id)).size,6);
for(const r of M.referenceCatalog){
 assert.ok(M.voxelCatalog.some(x=>x.id===r.id));
 assert.equal(M.bundledReference(r.id),r);
 assert.equal(r.license,'CC0-1.0');
 const b=fs.readFileSync(path.join(__dirname,'../web',r.file));
 assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.equal(b.readUInt32BE(16),r.width);assert.equal(b.readUInt32BE(20),r.height);
 const hash=crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
 assert.equal(hash,r.blob);
}
assert.equal(M.bundledReference('water'),null);
console.log('R31: seis PNG locais e integridade Git de origem aprovados');
