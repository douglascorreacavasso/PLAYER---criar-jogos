const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
test('current original records and ten reconciled references',()=>{
 const ctx=vm.createContext({});ctx.window=ctx;
 const root=path.join(__dirname,'../web');const run=p=>vm.runInContext(fs.readFileSync(path.join(root,p),'utf8'),ctx);
 run('data/atlas_index.js');const before=JSON.parse(JSON.stringify(ctx.ATLAS_INDEX));
 for(let n=1;n<=4;n++)run('engines/atlas_genre_rules_r'+n+'.js');
 run('engines/atlas_reconciled.js');
 const after=JSON.parse(JSON.stringify(ctx.ATLAS_INDEX));const additions=Array.from(ctx.ATLAS_RECONCILIACAO.added).sort();
 assert.deepEqual(additions,['WEB-014','WEB-015','WEB-016','WEB-021','WEB-028','WEB-030','WEB-035','WEB-040','WEB-045','WEB-048']);
 assert.equal(Object.keys(after).length,225);assert.equal(Object.values(before).filter(x=>x.prototipos.length).length,89);assert.equal(Object.values(after).filter(x=>x.prototipos.length).length,99);
 for(const [id,val] of Object.entries(before)){if(!additions.includes(id))assert.deepEqual(after[id],val,id);else{assert.equal(after[id].prototipos.length,3);assert.deepEqual(after[id].aprovados,val.aprovados)}}
 assert(!ctx.PlayerGenreRulesR4.ownsAtlas('WEB-011',0,ctx.ATLAS_INDEX));
 assert(!ctx.PlayerGenreRulesR4.ownsAtlas('WEB-012',0,ctx.ATLAS_INDEX));
});