'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),D=require('../web/engines/player-n10-detail'),m=require('../web/n10/detail/manifest.json');
test('exact detail provenance, desktop vs mobile selection',()=>{
 assert.equal(D.validate(m).files.length,11);assert.equal(D.selection(true).length,8);assert.equal(D.selection(false).length,6);
 assert(D.selection(false).every(x=>x.endsWith('2k.jpg')));
 assert(D.selection(true).includes('concrete_nor_4k.jpg'));
 const bad=structuredClone(m);bad.files[0].resolution=8192;assert.throws(()=>D.validate(bad));
 const altered=structuredClone(m);altered.files[0].sha256='0'.repeat(64);assert.throws(()=>D.validate(altered));
});

const P=require('../web/engines/player-n10-game');test('2.5 m scan scale',()=>assert.deepEqual(P.physicalScale([2.5,1.25,.15],[0,0,1],'box',2.5),[1,.5]));
