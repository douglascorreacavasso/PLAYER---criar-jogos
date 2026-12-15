'use strict';
const H=require('../web/engines/hdr_environment.js'),assert=require('node:assert/strict');let n=0;const ok=(v,m)=>{assert.ok(v,m);n++;};
function fixture(w=32,h=16){const a=[...Buffer.from('#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y '+h+' +X '+w+'\n')];for(let y=0;y<h;y++){a.push(2,2,w>>8,w&255);for(const v of [y<h/2?128:32,64,16,130])a.push(128+w,v);}return Uint8Array.from(a);}
const env=H.decode(fixture());ok(H.valid(env));ok(env.sourceSize.join()==='32,16');const top=H.sample(env,[0,1,0]),bottom=H.sample(env,[0,-1,0]);ok(top[0]===2);ok(bottom[0]===.5);ok(top[1]===1&&bottom[2]===.25);ok(H.average(env)[0]>1&&H.average(env)[0]<1.5);ok(H.sample(env,[1,0,0]).every(Number.isFinite));ok(H.valid(H.decode(fixture(8,4))));
for(const bytes of [new Uint8Array(2),fixture().slice(0,-1),fixture().map((v,i)=>i===0?0:v)]){let rejected=false;try{H.decode(bytes)}catch(e){rejected=true;}ok(rejected);}
console.log(n+' verificações de decodificação HDRI aprovadas');