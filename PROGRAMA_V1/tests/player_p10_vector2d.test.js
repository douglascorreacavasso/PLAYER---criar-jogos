const assert=require('node:assert/strict'),V=require('../web/engines/vector2d_core.js');let checks=0;function ok(fn){fn();checks++}
function rect(id,r,l='base'){return V.create('rect',id,l,{rect:r})}
function ellipse(id,r){return V.create('ellipse',id,'base',{rect:r})}
const add=(d,o)=>V.apply(d,{type:'add',object:o});
const area=xs=>xs.reduce((n,r)=>n+r[2]*r[3],0);
let seed=719;const random=()=>((seed=(seed*1664525+1013904223)>>>0)/2**32);
for(let i=0;i<500;i++){
 const r=()=>[Math.floor(random()*16),Math.floor(random()*16),1+Math.floor(random()*10),1+Math.floor(random()*10)];
 const a=r(),b=r();let counts={union:0,subtract:0,intersect:0};
 for(let x=0;x<26;x++)for(let y=0;y<26;y++){const A=x>=a[0]&&x<a[0]+a[2]&&y>=a[1]&&y<a[1]+a[3],B=x>=b[0]&&x<b[0]+b[2]&&y>=b[1]&&y<b[1]+b[3];counts.union+=A||B;counts.subtract+=A&&!B;counts.intersect+=A&&B;}
 for(const op of Object.keys(counts))ok(()=>{const cs=V.booleanRect(a,b,op);assert.equal(area(cs),counts[op]);for(const c of cs){assert(c[2]>0&&c[3]>0);let cx=c[0]+c[2]/2,cy=c[1]+c[3]/2;assert.equal(cs.filter(z=>cx>=z[0]&&cx<z[0]+z[2]&&cy>=z[1]&&cy<z[1]+z[3]).length,1);}})
}
let d=add(add(V.blank(),rect('a',[2,3,30,50])),rect('b',[10,13,30,40]));
ok(()=>{let x=V.apply(d,{type:'boolean',ids:['a','b'],mode:'subtract',id:'r',replace:false});assert.equal(x.objects.length,3);assert.equal(d.objects.length,2)});
ok(()=>{let x=V.apply(d,{type:'boolean',ids:['a','b'],mode:'intersect',id:'r',replace:true});assert.equal(x.objects.length,1)});
ok(()=>assert.throws(()=>V.apply(add(d,ellipse('e',[1,1,10,10])),{type:'boolean',ids:['a','e'],mode:'union',id:'x'}),/retângulos/));
ok(()=>assert.throws(()=>V.apply(d,{type:'edit',id:'a',patch:{style:{fill:'url(javascript:bad)',stroke:'#000000',strokeWidth:0,opacity:1}}})));
ok(()=>assert.throws(()=>V.apply(d,{type:'add',object:rect('a',[1,1,2,2])})));
ok(()=>assert.throws(()=>V.apply(V.apply(d,{type:'layer-edit',id:'base',patch:{locked:true}}),{type:'delete',ids:['a']}),/bloqueada/));
ok(()=>{let h=V.history(d);h.commit({type:'edit',id:'a',patch:{rect:[1,2,4,5]}});assert.deepEqual(h.undo(),d);assert.deepEqual(h.redo().objects[0].rect,[1,2,4,5]);assert.deepEqual(d.objects[0].rect,[2,3,30,50])});
ok(()=>{let p=V.create('path','bez','base',{points:[['M',0,0],['C',10,15,20,25,30,30],['Z']]});let s=V.svg(add(d,p));assert(s.includes('C 10 15 20 25 30 30'));assert(s.includes('Z'))});
ok(()=>assert.throws(()=>V.validate(add(d,V.create('path','bad','base',{points:[['M',0,0],['A',1,2]]})))));
ok(()=>{let x=V.create('text','txt','base',{rect:[0,0,100,30],font:12,text:'<script>alert(1)</script>&'});let s=V.svg(add(d,x));assert(!s.includes('<script>'));assert(s.includes('&lt;script&gt;'))});
ok(()=>{let x=V.apply(d,{type:'edit',id:'a',patch:{clip:[0,0,10,10],style:{fill:{type:'radial',from:'#112233',to:'#998877',angle:0},stroke:'#000000',strokeWidth:2,opacity:.8}}});let s=V.svg(x);assert(s.includes('<radialGradient'));assert(s.includes('<clipPath'));assert(s.includes('opacity="0.8"'))});
ok(()=>{let x=V.apply(d,{type:'align',ids:['a','b'],mode:'left'});assert.equal(x.objects[0].rect[0]+x.objects[0].transform.x,x.objects[1].rect[0]+x.objects[1].transform.x)});
ok(()=>{let x=add(d,rect('c',[90,0,20,10]));x=V.apply(x,{type:'align',ids:['a','b','c'],mode:'distributeX'});let coords=x.objects.map(o=>o.rect[0]+o.transform.x);assert(coords[1]>coords[0])});
ok(()=>{let x=V.apply(d,{type:'group',ids:['a','b'],group:'grp'});assert(x.objects.every(o=>o.group==='grp'));assert(V.apply(x,{type:'group',ids:['a','b'],group:null}).objects.every(o=>!o.group))});
ok(()=>{let x=V.apply(d,{type:'layer-edit',id:'base',patch:{visible:false}});assert(!V.svg(x).includes('<rect '))});
ok(()=>{let r=V.rasterToVector(2,2,new Uint8ClampedArray([255,0,0,255,255,0,0,255,0,0,0,0,0,255,0,128]));assert.equal(r.objects.length,2);assert.deepEqual(r.objects[0].cells,[[0,0,2,1]]);assert.equal(r.objects[1].style.opacity,128/255)});
ok(()=>assert.throws(()=>V.rasterToVector(65,2,new Uint8Array(520))));
ok(()=>assert.throws(()=>V.rasterToVector(2,2,new Uint8Array(15))));
ok(()=>{let x=V.apply(d,{type:'translate',ids:['a','b'],dx:7,dy:-3});assert(x.objects.every(o=>o.transform.x===7&&o.transform.y===-3));assert(d.objects.every(o=>o.transform.x===0))});
ok(()=>assert.throws(()=>V.apply(d,{type:'translate',ids:['a'],dx:Infinity,dy:0})));
ok(()=>assert.throws(()=>V.apply(V.apply(d,{type:'layer-edit',id:'base',patch:{locked:true}}),{type:'translate',ids:['a'],dx:1,dy:1})));
console.log(JSON.stringify({checks,rectangle_oracles:1500,all_passed:true}));
