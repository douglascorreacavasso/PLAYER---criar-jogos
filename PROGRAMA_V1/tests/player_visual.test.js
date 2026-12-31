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
test('independent roughness fields are deterministic, bounded, opaque and material-specific',()=>{
 const kinds=['metal','plate','stone','floor','snow'],mean={};
 for(const kind of kinds){
  const a=V.roughnessField(kind,64,37),b=V.roughnessField(kind,64,37),c=V.roughnessField(kind,64,38);
  assert.deepEqual(a,b);assert.notDeepEqual(a,c);
  assert.equal(a.length,64*64*4);
  let sum=0,min=255,max=0;
  for(let i=0;i<a.length;i+=4){const value=a[i];assert.equal(value,a[i+1]);assert.equal(value,a[i+2]);assert.equal(a[i+3],255);min=Math.min(min,value);max=Math.max(max,value);sum+=value}
  assert.ok(min>=.22*255-1&&max<=.98*255+1);assert.ok(max-min>10);
  mean[kind]=sum/(64*64);
 }
 assert.ok(mean.metal<mean.plate&&mean.plate<mean.stone);
 assert.throws(()=>V.roughnessField('metal',2048,0),RangeError);
 assert.throws(()=>V.roughnessField('unknown',64,0),RangeError);
});

const Surface=require('../web/engines/player-surface.js');
test('independent albedo normal roughness and occlusion fields, deterministic and distinct by material',()=>{
 const signatures=new Set();
 for(const kind of ['metal','plate','stone','floor','snow']){
  const a=Surface.fields(kind,64,123),b=Surface.fields(kind,64,123);
  assert.deepEqual(a,b);
  assert.notDeepEqual(a.color,a.rough);assert.notDeepEqual(a.color,a.normal);assert.notDeepEqual(a.rough,a.ao);
  for(const key of ['color','normal','rough','ao']){
   assert.equal(a[key].length,64*64*4);
   for(let i=0;i<a[key].length;i+=4)assert.equal(a[key][i+3],255);
  }
  for(let i=0;i<a.normal.length;i+=4){
   const norm=Math.hypot(a.normal[i]/127.5-1,a.normal[i+1]/127.5-1,a.normal[i+2]/127.5-1);
   assert.ok(Math.abs(norm-1)<.012);
   assert.ok(a.normal[i+2]>=128);
  }
  signatures.add(Array.from(a.color.slice(0,100)).join(','));
 }
 assert.equal(signatures.size,5);
 assert.throws(()=>Surface.fields('invalid',64,0),RangeError);
 assert.throws(()=>Surface.fields('metal',100,0),RangeError);
});
test('contact texture is bounded, tapered and contains no color lighting changes',()=>{
 const f=Surface.contactField(64),alpha=(x,y)=>f[(y*64+x)*4+3];
 assert.ok(alpha(32,32)>alpha(32,1));
 assert.ok(alpha(32,32)>alpha(1,32));
 for(let i=0;i<f.length;i+=4){assert.equal(f[i],20);assert.ok(f[i+3]<=100)}
});
test('previous cinema profile retains same settings independently of enhanced materials',()=>assert.deepEqual(V.profiles['cinema-previous'],V.profiles.cinema));
