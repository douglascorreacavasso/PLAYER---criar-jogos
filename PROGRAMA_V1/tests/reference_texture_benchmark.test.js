'use strict';
const assert=require('node:assert/strict'),{runCase,MAPS}=require('./reference_texture_benchmark.js');
const a=Uint8Array.from({length:64*64*4},(_,i)=>i%4===3?255:((i*73+(i>>5)*19)%256));
const result=runCase(a,64,64,{x:0,y:0,width:64,height:64});
const hash=a=>{let h=2166136261;for(const v of a)h=Math.imul(h^v,16777619)>>>0;return h.toString(16)};
assert.deepEqual(Object.fromEntries(MAPS.map(k=>[k,hash(result.maps[k])])),{albedo:'9950fa85',normal:'30fecf35',height:'f2d26d25',roughness:'37549dc5',metallic:'f7b69dc5',ao:'1dc99dc5'});
assert.equal(result.certified,false);
assert.throws(()=>runCase(a,64,64,{x:0,y:0,width:31,height:64}));
console.log('PASS benchmark reference path: six map fingerprints, no automatic certification, crop guard');
