const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const P=require('../web/engines/visual_learning.js');
const G=require('../web/engines/development_graph.js');
const graph=G.validate(require('../web/data/player_learning_graph.json'));
const data=require('../web/data/player_visual_r5_learning.json');
test('original archive pinned byte for byte and graph evidence present',()=>{
 const raw=fs.readFileSync(path.resolve(__dirname,'../..',data.source_path));
 assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),data.source_sha256);
 const r5=JSON.parse(raw).tables.r5;
 assert.deepEqual(data.rows,r5.rows.map(v=>({family:v[0],mae:v[r5.columns.indexOf('r5_pass_mae')]})));
 assert.equal(graph.nodes.find(n=>n.id==='r5').id,P.estimate(graph,data,{family:'brick'}).graph_node);
});
test('leave-one-material-family-out replay against fixed passes',()=>{
 let final=0,short=0,saved=0,chosen=0;
 const names=[];
 for(const r of data.rows){
  const info=P.estimate(graph,data,{workflow:'R5',family:r.family,prefix:r.mae.slice(0,5)});
  const stop=info.decision==='sugerir_parada';
  saved+=stop;short+=r.mae[4]-r.mae[5]>.5;
  const gap=r.mae[stop?4:5]-r.mae[5];chosen+=gap>.5;final++;
  if(stop)names.push(r.family);
  // A sixth observation from the holdout must not influence its recommendation.
  const altered={...data,rows:data.rows.map(x=>x.family===r.family?{...x,mae:[...x.mae.slice(0,5),0]}:x)};
  assert.deepEqual(P.estimate(graph,altered,{workflow:'R5',family:r.family,prefix:r.mae.slice(0,5)}),info);
 }
 assert.equal(final,8);assert.equal(chosen,0);assert.equal(short,4);
 assert.equal(saved,2);assert.deepEqual(names,['brick','wood']);
 console.log(JSON.stringify({holdout:8,fullPasses:48,alwaysFivePasses:40,alwaysFiveViolations:4,
  advisorPasses:48-saved,advisorViolations:chosen,savedMaterials:names}));
});
test('rejects corrupt graph, extrapolation, incomplete or nonmonotonic measurements',()=>{
 const check=(workflow,prefix)=>P.estimate(graph,data,{workflow,family:'new',prefix}).decision;
 const prefix=data.rows[0].mae.slice(0,5);
 assert.equal(check('R42',prefix),'completar');
 assert.equal(check('R5',[6,5,4,3,.1]),'completar');
 assert.equal(check('R5',[6,5,4,3,3]),'completar');
 assert.equal(check('R5',prefix.slice(0,4)),'completar');
 assert.throws(()=>P.estimate({nodes:[]},data,{family:'new'}),/Evidência/);
});
