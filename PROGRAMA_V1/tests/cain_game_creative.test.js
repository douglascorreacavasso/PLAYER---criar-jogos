'use strict';
const assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const W=path.join(__dirname,'../web');function get(n){return require(path.join(W,n));}
get('generos.js');get('motor.js');
const P=get('engines/game_profiles.js'),CAIN=get('engines/cain_r19_creative_briefs.js'),C=get('engines/cain_game_creative.js'),A=get('engines/gameplay_audit.js'),X=get('engines/game_export.js');
const eng={PlayerGameProfiles:P,CAIN_CREATIVE:CAIN,Generos:globalThis.Generos,Motor:globalThis.Motor,PlayerGameplayAudit:A,PlayerMechanics:get('engines/mechanics_examples.js'),PlayerExampleCatalog:get('engines/example_catalog.js'),PlayerWorld3D:get('engines/world3d_core.js')};
const make=(base,profiles)=>P.compose(P.catalog(null),profiles.map(([id,peso],i)=>({id,peso,prioridade:i+1})),base);
const inputs=[{comp:make('labirinto',[['cozy',60],['familia',40]]),opt:{title:'Jardim das lanternas',history:'Explore a praia e encontre a saída.',goal:'chegada',seed:20261228,budget:24}},{comp:make('aventura',[['estrategia',60],['colecao',40]]),opt:{title:'Arquivo de sementes',history:'Colete sementes em uma floresta de pesquisa.',goal:'moedas',seed:20261229,budget:24}}];
const runs=inputs.map(t=>C.run(t.comp,t.opt,eng));
for(let i=0;i<runs.length;i++){const r=runs[i];console.log(JSON.stringify({title:r.request.title,brief:r.request.brief,metrics:r.metrics,baseline:r.baseline.map(x=>({id:x.id,test:x.test,error:x.error})),portfolio:r.portfolio.map(x=>({id:x.id,test:x.test,error:x.error,applied:x.applied})),qualified:r.candidates.length}));}
assert(runs.every(r=>r.candidates.length>=1),'both requests must yield observed victory');
assert(runs.every(r=>r.oracleCalls===24),'fair equal CAIN candidate budget');
for(let i=0;i<runs.length;i++){
 const r=runs[i],p=C.select(r,r.candidates[0].id);
 assert(p.perfisJogo.selecao.length===2);assert(p.creativeRecipe.evidence.test.won);
 const f=p.fases[0].mapa;assert.equal(f.length,r.request.brief.h);assert.equal(f[0].length,r.request.brief.w);assert.equal(p.regras.meta.tipo,r.request.goal);
 assert(!p.sons.musica&&!p.sons.ligado);
 const req=X.required(p),sources=Object.fromEntries(req.map(n=>[n,fs.readFileSync(path.join(W,n),'utf8')]));
 const exported=X.build(p,sources,{audit:A,world:eng.PlayerWorld3D,mechanics:eng.PlayerMechanics});
 assert(exported.html.includes('player-data'));
 const dir=path.join(__dirname,'../../proof');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'game-'+i+'.html'),exported.html);fs.writeFileSync(path.join(dir,'project-'+i+'.json'),JSON.stringify(p,null,2));
}
const r=runs[0],f=C.feedback(r,r.candidates[0].id,'reject','Prefiro outra rota.');
const revised=C.run(inputs[0].comp,inputs[0].opt,eng,[f]);
assert(!revised.candidates.some(x=>x.id===f.id));assert.throws(()=>C.select(r,f.id,[f]));assert.deepEqual(revised.metrics,r.metrics);
const other=C.run(inputs[1].comp,inputs[1].opt,eng,[f]);assert.deepEqual(other.candidates.map(x=>x.id),runs[1].candidates.map(x=>x.id));
assert.throws(()=>C.run(make('plataforma',[['cozy',50]]),inputs[0].opt,eng));
assert.throws(()=>C.run(inputs[0].comp,{...inputs[0].opt,budget:9999999},eng));
console.log('PASS: two requests, fair pool, real runtime victories, HTML export, explicit feedback isolation, unsupported and bounded inputs.');

