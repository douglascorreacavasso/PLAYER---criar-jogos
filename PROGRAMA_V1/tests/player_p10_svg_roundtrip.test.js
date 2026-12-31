const assert=require('node:assert/strict'),V=require('../web/engines/vector2d_core.js');
let d=V.blank(128,128);let p=V.create('path','p','base',{points:[['M',10,10],['C',20,0,30,40,50,50],['L',60,15],['Z']]});p.clip=[0,0,48,48];p.transform={x:5,y:7,sx:-1,sy:1.2,angle:35};p.style.fill={type:'linear',from:'#ff0000',to:'#aabbcc',angle:47};d=V.apply(d,{type:'add',object:p});let t=V.create('text','t','base',{rect:[10,20,90,35],text:'Olá <&> 文 ✨ --',font:16});d=V.apply(d,{type:'add',object:t});
let s=V.exportEditableSvg(d);assert.deepEqual(V.importEditableSvg(s),d);assert.equal(V.exportEditableSvg(V.importEditableSvg(s)),s);
let h=V.history(V.blank());h.replace(V.importEditableSvg(s));assert.deepEqual(h.value,d);assert.deepEqual(h.undo(),V.blank());assert.deepEqual(h.redo(),d);
let changed=V.apply(d,{type:'translate',ids:['p'],dx:6,dy:-7});assert.deepEqual(V.importEditableSvg(V.exportEditableSvg(changed)),changed);
for(const value of [V.svg(d),s.replace('width="128"','width="129"'),s+'<script>throw 1</script>',s.replace('<path','<script/><path'),s.replace('<!--','<!DOCTYPE '),s.replace(/:([A-Za-z0-9+/])/,'!$1'),s.replace(/-->\n/,'--> '),s.replace('stroke-width="0"','stroke-width="1"'),s+' '.repeat(1048576),null,{},'<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>']){
 assert.throws(()=>V.importEditableSvg(value));assert.deepEqual(h.value,d);
}
let original=V.exportEditableSvg(V.blank(16,16));let body=original.slice(original.indexOf('-->\n')+4);const malformed=Buffer.from(JSON.stringify({...V.blank(16,16),objects:[{...p,id:'x',layer:'missing'}]})).toString('base64');assert.throws(()=>V.importEditableSvg('<!--PLAYER-VECTOR2D/1:'+malformed+'-->\n'+body));
console.log(JSON.stringify({roundtrip:true,negative_cases:13,undo_redo:true,curve_clip_transform_unicode:true,original_plain_svg_preserved:true}));
