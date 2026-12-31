'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const P=require('../web/engines/player-n10-game'),m=require('../web/n10/assets/manifest.json');
test('seven pinned CC0 files, no missing, duplicates or substituted provenance',()=>{
 assert.equal(P.validate(m).length,7);
 const d=structuredClone(m);d.files[0].sha256='0'.repeat(64);assert.throws(()=>P.validate(d));
 const e=structuredClone(m);e.files[1]=e.files[0];assert.throws(()=>P.validate(e));
 const bad=structuredClone(m);bad.files[0]={name:'__proto__'};assert.throws(()=>P.validate(bad));
 assert.throws(()=>P.validate({...m,license:'unknown'}));
});
test('metric UV repeat scales world-space geometry against a 2m scan',()=>{
 assert.deepEqual(P.physicalScale([150,.36,150],[0,1,0]),[75,75]);
 assert.deepEqual(P.physicalScale([4,2,.15],[0,0,1]),[2,1]);
 assert.deepEqual(P.physicalScale([.15,2,4],[1,0,0]),[2,1]);
 assert.deepEqual(P.physicalScale([2,3,2],[1,0,0],'tube'),[Math.PI,1.5]);
 assert.throws(()=>P.physicalScale([0,1,2],[0,1,0]));
});
