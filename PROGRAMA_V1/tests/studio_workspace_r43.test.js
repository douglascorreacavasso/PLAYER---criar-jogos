'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const C=require('../web/studio-runtime/project'),W=require('../web/studio-runtime/workspace'),G=require('../web/studio-runtime/game'),Q=require('../web/studio-runtime/quality'),Geo=require('../web/studio-runtime/geometry'),Render=require('../web/studio-runtime/renderer');
const hash=o=>crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex');
let count=0;function test(name,fn){fn();count++;console.log('OK '+name);}
function fixture(){let p=C.blank('R43 referência Studio');Q.apply(p,4);p.entities.push(C.entity('pedra',{position:[0,0,0],size:[2,3,2],mesh:Geo.build('box'),surface:{kind:'stone',roughness:.8,metallic:0,scale:1,asset:'Rock030'}}));let w=W.create(p);w=W.add(w,'level-2',C.blank('Segundo nível'));return W.addTransition(w,{id:'timer',from:'level-1',to:'level-2',kind:'timer',seconds:1});}
test('workspace valida, renderiza geometria original e inicia no entry',()=>{const w=fixture(),s=G.create(w,'entry');assert.equal(s.level,'level-1');assert.ok(Render.geometry(s.p).some(t=>t.entityId==='pedra'||t.id==='pedra'));assert.deepEqual(s.p.entities[0].mesh,w.levels[0].scene.entities[0].mesh);});
test('transição usa runtime real e não modifica original',()=>{const w=fixture(),before=hash(w),s=G.create(w,'entry');for(let i=0;i<140;i++)G.step(s,1/120);assert.equal(s.level,'level-2');assert.equal(s.transitions.length,1);assert.equal(hash(w),before);});
test('nível inicial entry e ativo podem ser diferentes',()=>{const w=W.select(fixture(),'level-2');assert.equal(G.create(w,'entry').level,'level-1');assert.equal(G.create(w,'active').level,'level-2');});
test('cena 3D única pode ser aberta como workspace',()=>{const p=C.blank('Única');assert.equal(G.create(W.create(p),'entry').p.name,p.name);});
test('IDs duplicados e transições órfãs são rejeitados',()=>{const w=fixture();assert.throws(()=>W.validate({...w,levels:[...w.levels,w.levels[0]]}));assert.throws(()=>W.validate({...w,transitions:[{id:'x',from:'level-1',to:'ausente',kind:'timer',seconds:1}]}));});
test('arquivos de versão desconhecida não são aceitos',()=>assert.throws(()=>W.validate({...fixture(),schema:'studio.games.workspace/2'})));
test('campos desconhecidos e referência de licença sobrevivem roundtrip JSON',()=>{const w=fixture();w.extra={license:'CC0-1.0',source:'autor',level:9};w.levels[0].scene.entities[0].metadata={id:'source-unique'};const round=JSON.parse(JSON.stringify(w));assert.equal(hash(W.validate(round)),hash(w));});
console.log(count+' verificações R43 passaram');
