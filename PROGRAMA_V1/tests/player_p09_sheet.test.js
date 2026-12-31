const assert=require('node:assert/strict'),D=require('../web/engines/pixel_doc.js');let d=D.create(16);D.active(d)[5]='#123456';d=D.layerAdd(d);D.active(d)[10]='#ff00aa';d=D.frameAdd(d);D.active(d)[5]='#fedcba';d.fps=13;
let s=D.sheet(d),r=D.fromSheet(s.width,s.height,s.rgba,16,13);assert.equal(r.layers.length,1);assert.equal(r.fps,13);assert.deepEqual(D.sheet(r).rgba,s.rgba);assert.equal(r.frames.length,2);
let alpha=s.rgba.slice();alpha[3]=127;
const negatives=[[31,16,s.rgba,16,13],[32,17,s.rgba,16,13],[32,16,s.rgba,16,17],[32,16,alpha,16,13],[32,16,new Uint8Array(s.rgba),16,13],[32,16,s.rgba.slice(4),16,13],[272,16,s.rgba,16,13],[32,16,s.rgba,15,13]];
for(const a of negatives)assert.throws(()=>D.fromSheet(...a));
console.log(JSON.stringify({exactFlatSheet:true,negative:negatives.length,fps:13,frames:2}));
