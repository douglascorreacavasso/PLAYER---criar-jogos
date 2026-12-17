'use strict';
const assert=require('node:assert/strict'),M=require('../web/texturas_core.js');
let count=0;
for(const type of M.fireTypes)for(let level=1;level<=10;level++){
 const p=M.fireRecipe({type,level,seed:21}),f=M.fireFrame(p,32,.35),g=M.fireFrame(p,32,.65);
 assert.equal(f.length,4096);assert.ok(f.some((v,i)=>i%4===3&&v>0));assert.ok(f.some((v,i)=>i%4===3&&v===0));
 assert.deepEqual(Array.from(f),Array.from(M.fireFrame(p,32,.35)));assert.ok(f.some((v,i)=>v!==g[i]));
 if(type!=='burst')assert.deepEqual(Array.from(M.fireFrame(p,32,0)),Array.from(M.fireFrame(p,32,1)));
 else for(const phase of [0,1])assert.ok(M.fireFrame(p,32,phase).every((v,i)=>i%4!==3||v===0));
 count+=2;
}
const p=M.fireRecipe({type:'flame',level:10});
for(const map of ['rgba','emission','smoke']){
 const s=M.fireSheet(p,32,8,map);assert.equal(s.width,128);assert.equal(s.height,64);
 assert.equal(s.data.length,128*64*4);
 const f=M.fireFrame(p,32,0,map);
 assert.deepEqual(Array.from(s.data.subarray(0,128)),Array.from(f.subarray(0,128)));
}
assert.throws(()=>M.fireSheet(p,32,100));assert.throws(()=>M.fireFrame(p,100));
assert.equal(M.fireRecipe({level:100}).level,10);assert.equal(M.fireRecipe({wind:-2}).wind,-.35);
console.log('R29: '+count+' quadros principais, 3 atlas, determinismo, alpha, loop e dissipação');
