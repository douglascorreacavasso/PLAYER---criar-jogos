'use strict';
const assert=require('node:assert/strict'), C=require('../web/engines/canonical_project.js');
const legacy={nome:'Teste',mundo3d:{objetos:[{t:'cubo',x:2,y:3,z:4,w:2,h:4,d:6,custom:{x:1}},{t:'moeda',x:0,y:1,z:0}]},regras:{vidas:3},unknown:'preserve'};
const studio={schema:'studio.games/1',name:'Studio',entities:[{id:'a',name:'Caixa',shape:'box',position:[1,2,3],size:[2,4,6],rotationY:90,color:'#ffffff'},{id:'b',name:'Esfera',shape:'sphere',position:[0,0,0],size:[1,1,1],rotationY:0}],actors:[],clips:[]};
const w={schema:'studio.games.workspace/1',name:'Campanha',levels:[{id:'a',scene:studio},{id:'b',scene:{...studio,name:'B'}}],entry:'a',active:'b',transitions:[{id:'t',from:'a',to:'b',kind:'timer',seconds:2}]};
const cases=[
 ['blank',()=>assert.equal(C.blank().schema,C.SCHEMA)],
 ['legacy position',()=>assert.deepEqual(C.migrate(legacy).project.scenes[0].entities[0].transform.position,[2,3,4])],
 ['source preserved',()=>assert.deepEqual(C.migrate(legacy).project.extensions.original,legacy)],
 ['studio center',()=>assert.deepEqual(C.migrate(studio).project.scenes[0].entities[0].transform.position,[1,4,3])],
 ['studio base',()=>assert.equal(C.migrate(studio).project.scenes[0].entities[1].transform.pivot,'base')],
 ['quaternion',()=>assert.ok(Math.abs(C.migrate(studio).project.scenes[0].entities[0].transform.rotation[1]-Math.SQRT1_2)<1e-9)],
 ['workspace',()=>{const r=C.migrate(w);assert.equal(r.project.activeScene,'b');assert.equal(r.project.entryScene,'a');assert.equal(r.project.scenes.length,2);assert.ok(r.diagnostics.some(d=>d.code==='TRANSITIONS_NOT_MAPPED'));assert.deepEqual(r.project.extensions.original,w);}],
 ['duplicate',()=>assert.throws(()=>C.migrate({...studio,entities:[studio.entities[0],studio.entities[0]]}))],
 ['unknown source',()=>assert.throws(()=>C.migrate({foo:1}))],
 ['invalid coordinate',()=>assert.throws(()=>C.migrate({...studio,entities:[{...studio.entities[0],position:[NaN,0,0]}]}))],
 ['invalid size',()=>assert.throws(()=>C.migrate({...studio,entities:[{...studio.entities[0],size:[0,1,1]}]}))],
 ['dangling assets',()=>{const p=C.migrate(legacy).project;p.scenes[0].entities[0].assetRefs=['missing'];assert.throws(()=>C.validate(p));}],
 ['reserved key',()=>assert.throws(()=>C.migrate(JSON.parse('{"__proto__":{"x":1}}')))],
 ['roundtrip',()=>{const p=C.migrate(w).project;assert.deepEqual(C.migrate(JSON.parse(JSON.stringify(p))).project,p);}],
 ['snapshot isolation',()=>{const s=C.store(C.migrate(legacy).project);s.runtimeSnapshot().scenes[0].entities[0].name='changed';assert.equal(s.get().scenes[0].entities[0].name,'cubo');}],
 ['atomic failure',()=>{const s=C.store(C.migrate(legacy).project),before=s.get();assert.throws(()=>s.apply({kind:'entity.transform',sceneId:'scene-1',entityId:'entity-1',expectedRevision:0,transform:{}}));assert.deepEqual(s.get(),before);}],
 ['revision conflict',()=>{const s=C.store(C.blank());s.apply({kind:'project.rename',name:'B',expectedRevision:0});assert.throws(()=>s.apply({kind:'project.rename',name:'C',expectedRevision:0}));}],
 ['undo redo',()=>{const s=C.store(C.blank('A'));s.apply({kind:'project.rename',name:'B',expectedRevision:0});assert.equal(s.undo(1).name,'A');assert.equal(s.redo(2).name,'B');assert.equal(s.get().revision,3);}],
 ['redo invalidation',()=>{const s=C.store(C.blank('A'));s.apply({kind:'project.rename',name:'B',expectedRevision:0});s.undo(1);s.apply({kind:'project.rename',name:'C',expectedRevision:2});assert.equal(s.redo(3).name,'C');}],
 ['cycle',()=>{const s=C.store(C.migrate(legacy).project);s.apply({kind:'entity.reparent',sceneId:'scene-1',entityId:'entity-2',parent:'entity-1',expectedRevision:0});assert.throws(()=>s.apply({kind:'entity.reparent',sceneId:'scene-1',entityId:'entity-1',parent:'entity-2',expectedRevision:1}));assert.equal(s.get().revision,1);}],
 ['unregistered command',()=>assert.throws(()=>C.store(C.blank()).apply({kind:'eval',expectedRevision:0}))],
 ['stress 500 edits',()=>{const s=C.store(C.blank());for(let i=0;i<500;i++)s.apply({kind:'project.rename',name:'P'+i,expectedRevision:i});assert.equal(s.get().revision,500);for(let i=0;i<40;i++)s.undo(500+i);assert.equal(s.get().name,'P459');assert.equal(s.undo(540).revision,540);}]
];
for(const [name,test] of cases){test();console.log('PASS '+name);}
console.log(cases.length+' canonical project checks');
