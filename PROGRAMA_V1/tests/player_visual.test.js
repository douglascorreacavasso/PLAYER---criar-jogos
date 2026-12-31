'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),V=require('../web/engines/player-visual.js');
const wall=[-2,0,-6,2,3,-4],other=[-2,0,-12,2,2,-10];
test('nearest visible architecture, independent of input order',()=>{
 assert.deepEqual(V.focusDistance([0,1.56,0],[0,0,-1],[other,wall]),{distance:4,hit:true});
 assert.deepEqual(V.focusDistance([0,1.56,0],[0,0,-100],[wall,other]),{distance:4,hit:true});
});
test('opposite, parallel, above, and beyond range rays miss',()=>{
 for(const [o,d] of [[[0,1,0],[0,0,1]],[[3,1,0],[0,0,-1]],[[0,4,0],[0,0,-1]]])assert.deepEqual(V.focusDistance(o,d,[wall]),{distance:32,hit:false});
 assert.deepEqual(V.focusDistance([0,1,0],[0,0,-1],[wall],{near:.3,far:3}),{distance:3,hit:false});
});
test('invalid samples do not invent geometry',()=>{
 assert.equal(V.focusDistance([NaN,1,0],[0,0,-1],[wall]),null);
 assert.equal(V.focusDistance([0,1,0],[0,0,0],[wall]),null);
 assert.deepEqual(V.focusDistance([0,1,0],[0,0,-1],[[0,0,0,-1,3,2],null,[NaN,0,-2,1,2,-1]]),{distance:32,hit:false});
 assert.deepEqual(V.focusDistance([0,1,0],[0,0,-1],{}),{distance:32,hit:false});
});
test('temporal adaptation is monotonic, bounded, rate independent and resettable',()=>{
 assert.equal(V.smooth(4,12,0,.18),4);assert.equal(V.smooth(NaN,12,.1,.18),12);
 let v=4;for(let i=0;i<60;i++){const next=V.smooth(v,12,1/60,.18);assert.ok(next>=v&&next<=12);v=next}
 let w=4;for(let i=0;i<30;i++)w=V.smooth(w,12,1/30,.18);assert.ok(Math.abs(v-w)<1e-10);
 assert.equal(V.smooth(4,NaN,.1,.18),4);assert.equal(V.smooth(4,12,-1,.18),4);
});
test('focused microdetail remains full, peripheral detail never below floor',()=>{
 for(const mode of ['balanced','cinema','economy']){
  const p=V.getProfile(mode);assert.equal(V.detailWeight([0,0,8],8,p.detail),1);
  assert.ok(Math.abs(V.detailWeight([8,0,8],8,p.detail)-p.detail)<1e-12);
  assert.ok(Math.abs(V.detailWeight([0,0,28],8,p.detail)-p.detail)<1e-12);
  assert.ok(V.detailWeight([3,0,8],8,p.detail)>p.detail);
 }
 assert.equal(V.detailWeight([20,0,8],8,V.profiles.original.detail),1);
});
test('quality presets are bounded and exposure is restrained',()=>{
 assert.equal(V.getProfile('__proto__'),V.profiles.balanced);
 assert.equal(V.getProfile('economy').dpr,1);assert.ok(V.getProfile('cinema').anisotropy>V.getProfile('balanced').anisotropy);
 for(let k=0;k<4;k++)for(let i=0;i<360;i++){const a=i*Math.PI/180,x=Math.sin(a),z=Math.cos(a),e=V.exposure(k,x,0,z);assert.ok(e>=.72&&e<=1.15)}
 assert.ok(V.exposure(1,-.6,0,-.8)<V.exposure(1,.6,0,.8));
});
