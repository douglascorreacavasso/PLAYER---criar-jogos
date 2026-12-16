'use strict';
const assert=require('node:assert/strict'),C=require('../web/engines/canonical_project.js');
const s=C.store(C.blank()),run=(kind,params={})=>s.apply({kind,expectedRevision:s.get().revision,sceneId:s.get().activeScene,...params});
let count=0;function test(name,fn){fn();count++;console.log('PASS '+name);}
test('add all dimensions',()=>{for(const dim of ['1D','2D','2.5D','3D'])run('scene.add',{id:'s'+dim.replace('.',''),name:dim,dimension:dim});assert.equal(s.get().scenes.length,5);});
test('reject duplicate scene atomically',()=>{const p=s.get();assert.throws(()=>run('scene.add',{id:'s3D',name:'duplicate',dimension:'3D'}));assert.deepEqual(s.get(),p);});
const e={id:'a',name:'A',parent:null,transform:{position:[0,0,0],rotation:[0,0,0,1],size:[1,1,1],pivot:'center'},components:{geometry:{shape:'box'}},assetRefs:[]};
test('create entity',()=>{run('entity.add',{entity:e});assert.equal(s.get().scenes.at(-1).entities.length,1);});
test('reject invalid entity',()=>{const p=s.get();assert.throws(()=>run('entity.add',{entity:{...e,id:'b',parent:'missing'}}));assert.deepEqual(s.get(),p);});
test('protect parent',()=>{run('entity.add',{entity:{...e,id:'b',parent:'a'}});assert.throws(()=>run('entity.remove',{entityId:'a'}));});
test('remove then undo',()=>{run('entity.remove',{entityId:'b'});run('entity.remove',{entityId:'a'});assert.equal(s.get().scenes.at(-1).entities.length,0);s.undo(s.get().revision);assert.equal(s.get().scenes.at(-1).entities[0].id,'a');});
test('serialize',()=>assert.deepEqual(C.migrate(JSON.parse(s.serialize())).project,s.get()));
console.log(count+' workbench checks');

test('inspector atomic undo/redo',()=>{const p=s.get(),scene=p.scenes.find(x=>x.id===p.activeScene),old=scene.entities[0],next={...old.transform,position:[2,3,4]};const edited=run('entity.edit',{entityId:old.id,name:'Nova caixa',transform:next});assert.equal(edited.revision,p.revision+1);assert.equal(edited.scenes.at(-1).entities[0].name,'Nova caixa');assert.deepEqual(s.undo(edited.revision).scenes.at(-1).entities[0],old);assert.equal(s.redo(s.get().revision).scenes.at(-1).entities[0].name,'Nova caixa');const before=s.get();assert.throws(()=>run('entity.edit',{entityId:old.id,name:'',transform:next}));assert.deepEqual(s.get(),before);});