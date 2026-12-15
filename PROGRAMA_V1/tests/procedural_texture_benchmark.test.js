'use strict';
const assert=require('node:assert/strict'),M=require('../web/texturas_core.js'),{fit}=require('./procedural_texture_benchmark.js');
const hash=a=>{let h=2166136261;for(const v of a)h=Math.imul(h^v,16777619)>>>0;return h.toString(16)};
assert.deepEqual(M.kinds.map(k=>[k,hash(M.render({...M.preset(k,7),color:'#8f785f'},64,'albedo'))]),[['stone','539ec66a'],['brick','b934e933'],['wood','eb1d73f7'],['metal','de1cf9d0'],['concrete','d062f54b'],['tile','384772f1'],['fabric','9e85b0cf']]);
const a=M.render({...M.preset('wood',5,42),color:'#8f785f'},64,'albedo');
const b=fit({kind:'wood',rgb:[128,107,85]},a);
assert.equal(b.variants,36);assert.equal(b.certified,false);assert.equal(b.recipe.reference,undefined);assert.equal(b.pixels.length,128*128*4);
console.log('PASS procedural benchmark: seven material fingerprints; independent recipes; no automatic certification');
