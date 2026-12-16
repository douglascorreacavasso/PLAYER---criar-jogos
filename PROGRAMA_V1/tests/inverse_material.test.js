'use strict';
const I=require('../web/engines/inverse_material.js'),assert=require('node:assert/strict');let n=0;const ok=(v,m)=>{assert.ok(v,m);n++;};
const w=64,h=64,a=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=Math.round(65+130*x/(w-1));a.set([v,v,v,255],(y*w+x)*4);}
const span=p=>Math.abs(p[4*32]-p[4*31])+Math.abs(p[4*63]-p[0]),r=I.delight(a,w,h,{radius:8,strength:1});ok(span(r.pixels)<span(a)*.6);ok(a[0]===65&&a[252]===195);ok(r.gain.every(x=>x>=.49999&&x<=2.00001));ok(I.delight(a,w,h,{strength:0}).pixels.every((v,i)=>v===a[i]));
const flat=new Uint8ClampedArray(w*h*4);for(let i=0;i<w*h;i++)flat.set([100,140,180,255],4*i);ok(I.delight(flat,w,h).pixels.every((v,i)=>v===flat[i]));
for(let i=0;i<12;i++){const p=I.delight(a,w,h,{radius:i+1,strength:i/12});ok(p.pixels.length===a.length);ok(p.pixels.every((v,j)=>j%4!==3||v===255));ok(p.clippedFraction>=0&&p.clippedFraction<=1);}
const q=I.propose(a,w,h,{size:32,max:4});ok(q.length===4);ok(q.every(r=>r.x+r.width<=w&&r.y+r.height<=h));ok(q.every((r,i)=>!i||q[i-1].score>=r.score));flat[3]=0;ok(I.propose(flat,w,h,{size:32}).length===3);let fail=false;try{I.delight(flat,w,h)}catch(e){fail=true;}ok(fail);console.log(n+' verificações de reconstrução inversa e candidatos aprovadas');
// R16: albedo recuperado de irradiância RGB conhecida; sem alteração da fonte.
const rgb=(v)=>Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055));
const observed=new Uint8ClampedArray(32*32*4),illum=new Uint8ClampedArray(observed.length);
for(let y=0;y<32;y++)for(let x=0;x<32;x++){const j=(y*32+x)*4,e=[.18+x*.02,.3+y*.015,.65],b=[.35+(x%2)*.12,.22,.12];observed.set([...b.map((v,k)=>rgb(v*e[k])),255],j);illum.set([...e.map(rgb),255],j);}
const original=observed.slice(),albedo=I.calibrated(observed,32,32,illum);for(let y=0;y<32;y++)for(let x=0;x<32;x++){let j=(y*32+x)*4;for(const [k,b] of [.35+(x%2)*.12,.22,.12].entries())assert.ok(Math.abs(albedo.pixels[j+k]-rgb(b))<=2);}
assert.deepEqual(observed,original);assert.deepEqual(I.neutral(observed,32,32).pixels,observed);const dark=illum.slice();dark[0]=0;assert.throws(()=>I.calibrated(observed,32,32,dark));
const M=require('../web/texturas_core.js'),S=require('../web/engines/scene_light.js'),L=require('../web/engines/texture_reference.js');const learned=L.learn(M,albedo.pixels,[],{name:'teste',source:'sintético',authorized:true,intrinsic:true});assert.equal(learned.entry.recipe.relief,0);const recipe=learned.entry.recipe,before=JSON.stringify(recipe),left=I.spherePreview(M,S,recipe,-55),right=I.spherePreview(M,S,recipe,55);assert.notDeepEqual(left,right);assert.equal(JSON.stringify(recipe),before);console.log('R16: 3072 canais calibrados, fonte preservada, luz móvel e relevo neutro aprovados');
