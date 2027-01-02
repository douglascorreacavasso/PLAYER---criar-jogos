'use strict';
const assert=require('node:assert/strict'),G=require('../web/engines/development_graph.js'),g=require('../web/data/player_learning_graph.json');
assert.ok(G.validate(g).nodes.length>=14);
assert.ok(G.related(g,'physics_sensor_sweep').some(e=>e.node.id==='next'));
assert.ok(G.search(g,'rejected').length>=4);
assert.ok(G.related(g,'historical_cases').some(e=>e.node.id==='r1'));
assert.equal(g.nodes.filter(n=>n.type==='material_experience').length,8);
assert.ok(g.nodes.some(n=>n.id==='studio_v11'));
assert.ok(g.nodes.some(n=>n.id==='player_p02'));
assert.ok(G.related(g,'r51').some(e=>e.node.id==='seam'));
assert.ok(G.related(g,'r51').some(e=>e.node.id==='guard'));
assert.throws(()=>G.validate({...g,edges:[...g.edges,{source:'missing',target:'r51',relation:'x'}]}));
assert.throws(()=>G.validate({...g,nodes:[...g.nodes,g.nodes[0]]}));
assert.throws(()=>G.validate({...g,neural_weights_updated:true}));
assert.throws(()=>G.validate({...g,edges:[...g.edges,g.edges[0]]}));
console.log('PASS development graph: historical evidence and regression checks');

// R64: retain legacy structured evidence while metrics remain strictly numeric.
const recovery=require('../../docs/benchmark/WEB022-restoration-and-graph-schema-r64.json'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
assert.equal(recovery.source_commit,'f91fd74f785f7190ff2717c9b253cc0f3bd62e73');
for(const x of recovery.restored_blobs){const root=path.resolve(__dirname,'../..');const raw=fs.readFileSync(path.resolve(root,x.path));const sha=cp.execFileSync('git',['rev-parse','HEAD:'+x.path],{cwd:root,encoding:'utf8'}).trim();assert.equal(sha,x.sha);const original=cp.execFileSync('git',['cat-file','blob',sha],{cwd:root});assert.deepEqual(JSON.parse(raw),JSON.parse(original));}
for(const x of recovery.graph_migration.nodes){const n=g.nodes.find(n=>n.id===x.id);assert.ok(n);assert.deepEqual(n.evidence_metrics,x.original);for(const [key,val] of Object.entries(x.original)){assert.ok(!(key in n.metrics));if(Array.isArray(val))for(let i=0;i<val.length;i++)assert.equal(n.metrics[key+'_'+(i+1)],val[i]);}}
assert.throws(()=>G.validate({...g,nodes:g.nodes.map((n,i)=>i===0?{...n,metrics:{bad:[1,2]}}:n)}));assert.throws(()=>G.validate({...g,nodes:g.nodes.map((n,i)=>i===0?{...n,metrics:{bad:false}}:n)}));
console.log('PASS strict numeric graph schema, preserved structured evidence, exact historical fixture blobs');
