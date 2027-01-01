'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),R=require('../web/engines/atlas_genre_rules_r1.js');
const fs=require('node:fs');
const eq=(a,b)=>assert.deepEqual(a,b);
const action=(g,a)=>{const r=g.act(a);assert.equal(r.ok,true,r.reason||'');return r.state};
const invalid=(g,a)=>{const before=g.view();const r=g.act(a);assert.equal(r.ok,false);eq(g.view(),before)};
function build(g,building,index){return action(g,{type:'build',building,index})}
function cityPlan(g,v){
 const big=v!==0;
 for(const i of big?[13,14,15,16]:[13,14,15])build(g,'road',i);
 for(const i of big?[7,8,9]:[7,8])build(g,'home',i);
 for(const i of big?[19,20,21]:[19,20])build(g,'work',i);
 for(const i of big?[10,22]:[21])build(g,'service',i);
}
function basicFactory(g,v){
 const edges=v===0?[['source','p1'],['p1','target']]:[['source','p1'],['source','p2'],['p1','target'],['p2','target']];
 for(const [from,to] of edges)action(g,{type:'link',from,to});
 if(v>0)for(const to of ['p1','p2'])action(g,{type:'upgrade',from:'source',to});
}
function exactRhythm(g){
 const plan=g.view().notes.flatMap(n=>[{type:'down',lane:n.lane,t:n.at},{type:'up',lane:n.lane,t:(n.end||n.at)+5}]).sort((a,b)=>a.t-b.t||((a.type==='up')?-1:1));
 for(const e of plan){if(g.view().status==='running')action(g,e);}
 if(g.view().status==='running')action(g,{type:'time',t:g.view().duration+10});
}
test('catalogue 3 genres, 9 variants, no existing populated or approved entries overwritten',()=>{
 const base={'WEB-014':{titulo:'x',prototipos:[],aprovados:[]},'WEB-016':{prototipos:['original'],aprovados:[]},'WEB-028':{prototipos:[],aprovados:['existing']},other:{prototipos:['z']}};const copy=JSON.stringify(base);
 const overlay=R.overlayAtlas(base);assert.equal(Object.keys(R.catalog).length,3);assert.equal(Object.values(R.catalog).flatMap(x=>x.names).length,9);
 assert.equal(overlay['WEB-014'].prototipos.length,3);assert.equal(overlay['WEB-016'],base['WEB-016']);assert.equal(overlay['WEB-028'],base['WEB-028']);assert.equal(overlay.other,base.other);assert.equal(JSON.stringify(base),copy);
 assert.equal(R.ownsAtlas('WEB-014',0,overlay),true);assert.equal(R.ownsAtlas('WEB-014',3,overlay),false);assert.equal(R.ownsAtlas('WEB-016',0,overlay),false);assert.equal(R.ownsAtlas('WEB-028',0,overlay),false);eq(R.overlayAtlas(overlay),overlay);
});
test('catalogue reject wrong id, variant, reserved names',()=>{
 for(const [id,v] of [['bad',0],['__proto__',0],['WEB-014',3],['WEB-016',-1],['WEB-028','1']])assert.throws(()=>R.create(id,v));
});
for(let v=0;v<3;v++)test('city scenario wins with viable plan '+v,()=>{
 const g=R.create('WEB-014',v);cityPlan(g,v);let last=g.view();for(let i=0;i<last.rule.days&&g.view().status==='running';i++)last=action(g,{type:'turn'});
 assert.equal(last.status,'won');assert(last.report.activeResidents>=last.rule.people);assert(last.report.employed>=last.rule.jobs);assert(last.cash>=last.rule.reserve);assert.equal(last.stable,2);assert.equal(last.report.jobShortage,0);assert.equal(last.report.serviceShortage,0);invalid(g,{type:'turn'});
});
test('city isolated lot does not grow; connection adds service; road demolition breaks connectivity; occupied home protected',()=>{
 const g=R.create('WEB-014',0);build(g,'home',8);build(g,'work',20);build(g,'service',21);action(g,{type:'turn'});assert.equal(g.view().report.activeResidents,0);
 for(const i of [13,14,15])build(g,'road',i);
 let s=action(g,{type:'turn'});assert.equal(s.cells[8].people,2);assert.equal(s.report.activeResidents,2);invalid(g,{type:'remove',index:8});invalid(g,{type:'remove',index:12});
 s=action(g,{type:'remove',index:13});assert.equal(s.report.connected[8],false);s=action(g,{type:'turn'});assert.equal(s.cells[8].people,0);
});
test('city cannot spend beyond available cash nor build invalid/duplicate locations; no mutation on invalid',()=>{
 const g=R.create('WEB-014',0);
 for(const a of [{type:'build',index:-1,building:'road'},{type:'build',index:100,building:'home'},{type:'build',index:2,building:'__proto__'},{type:'build',index:12,building:'home'},{type:'garbage'},null])invalid(g,a);
 for(let i=0;i<8;i++)build(g,'service',i);invalid(g,{type:'build',index:8,building:'service'});assert(g.view().cash>=0);
});
test('city budget and time terminal fail',()=>{
 const g=R.create('WEB-014',2);for(let i=0;i<6;i++)build(g,'service',i);
 while(g.view().status==='running')action(g,{type:'turn'});assert.equal(g.view().status,'lost');invalid(g,{type:'turn'});
});
for(let v=0;v<3;v++)test('automation viable scenario conserves stock and wins '+v,()=>{
 const g=R.create('WEB-016',v);basicFactory(g,v);let s=g.view();while(s.status==='running'){s=action(g,{type:'turn'});const raw=s.nodes.source.raw+s.nodes.p1.raw+s.nodes.p2.raw;const p=s.nodes.p1.out+s.nodes.p2.out+s.nodes.target.out+s.delivered;assert.equal(raw+2*p,s.generated);assert.equal(p,s.converted);for(const e of s.last.flows){assert(e.flow>=0&&e.flow<=e.capacity)}for(const n of Object.values(s.nodes)){assert(n.raw<=n.cap&&n.out<=n.cap&&n.raw>=0&&n.out>=0)}}
 assert.equal(s.status,'won');assert(s.delivered>=s.goals.target);invalid(g,{type:'turn'});
});
test('automation latency at least one stage per tick, material conserved and finite buffer backpressure',()=>{
 const g=R.create('WEB-016',0);
 action(g,{type:'link',from:'source',to:'p1'});action(g,{type:'link',from:'p1',to:'target'});
 let s=action(g,{type:'turn'});assert.equal(s.nodes.p1.raw,2);assert.equal(s.converted,0);assert.equal(s.delivered,0);
 s=action(g,{type:'turn'});assert.equal(s.converted,1);assert.equal(s.nodes.target.out,1);assert.equal(s.delivered,0);
 s=action(g,{type:'turn'});assert.equal(s.delivered,1);assert(s.last.flows.some(e=>e.from==='source'));
 const h=R.create('WEB-016',0);action(h,{type:'link',from:'source',to:'p1'});let blocked=false;for(let j=0;j<12;j++){s=action(h,{type:'turn'});blocked=blocked||s.last.blocked.some(x=>x.cause==='destino cheio');}assert(blocked);assert.equal(s.nodes.p1.out,s.nodes.p1.cap);assert.equal(s.delivered,0);
});
test('automation rejects loop, duplicates, inactive workstation, upgrades without edge and corrupt action',()=>{
 const g=R.create('WEB-016',0);
 for(const a of [{type:'link',from:'target',to:'source'},{type:'link',from:'source',to:'p2'},{type:'link',from:'__proto__',to:'target'},{type:'upgrade',from:'source',to:'p1'},null])invalid(g,a);
 action(g,{type:'link',from:'source',to:'p1'});invalid(g,{type:'link',from:'source',to:'p1'});action(g,{type:'upgrade',from:'source',to:'p1'});action(g,{type:'upgrade',from:'source',to:'p1'});invalid(g,{type:'upgrade',from:'source',to:'p1'});action(g,{type:'unlink',from:'source',to:'p1'});invalid(g,{type:'unlink',from:'source',to:'p1'});
});
for(let v=0;v<3;v++)test('rhythm exact inputs hit all notes deterministically '+v,()=>{
 const g=R.create('WEB-028',v);exactRhythm(g);const s=g.view();assert.equal(s.status,'won');assert.equal(s.hits,s.notes.length);assert.equal(s.misses,0);assert.equal(s.accuracy,100);assert.equal(s.best,s.notes.length);assert.equal(s.score,s.notes.length*100);invalid(g,{type:'time',t:s.time+1});
});
test('rhythm timing windows, early/late, key repeat guard, monotonic and miss',()=>{
 const g=R.create('WEB-028',0);const before=g.view();
 invalid(g,{type:'down',lane:9,t:0});invalid(g,{type:'time',t:NaN});invalid(g,{type:'time',t:-1});
 const n=before.notes[0];action(g,{type:'time',t:n.at-before.rule.window-2});
 let s=action(g,{type:'down',lane:n.lane,t:n.at-before.rule.window-1});assert.equal(s.hits,0);
 action(g,{type:'up',lane:n.lane,t:n.at-before.rule.window});
 s=action(g,{type:'down',lane:n.lane,t:n.at-before.rule.window});assert.equal(s.hits,1);assert.equal(s.notes[0].score,65);
 const repeated=g.act({type:'down',lane:n.lane,t:s.time});assert.equal(repeated.ok,false);assert.equal(g.view().hits,1);
 invalid(g,{type:'time',t:s.time-1});action(g,{type:'up',lane:n.lane,t:s.time});
 s=action(g,{type:'time',t:before.duration+1});assert.equal(s.status,'lost');assert.equal(s.misses,before.notes.length-1);
});
test('rhythm holds and focus loss cannot yield duplicate success; independent lanes',()=>{
 const g=R.create('WEB-028',2),s=g.view(),h=s.notes.find(n=>n.end!==null);
 action(g,{type:'down',lane:h.lane,t:h.at});assert.equal(g.view().notes.find(n=>n.id===h.id).status,'held');
 action(g,{type:'blur',t:h.at+50});assert.equal(g.view().notes.find(n=>n.id===h.id).status,'miss');
 action(g,{type:'time',t:h.end+1});assert.equal(g.view().notes.find(n=>n.id===h.id).score,0);
 const q=R.create('WEB-028',2),group=q.view().notes.filter(n=>n.at===q.view().notes[1].at);assert.equal(group.length,2);
 for(const n of group)action(q,{type:'down',lane:n.lane,t:n.at});
 assert.equal(q.view().hits,2);
});
test('all public snapshots are deep copies, invalid input does not mutate state',()=>{
 for(const id of Object.keys(R.catalog)){const g=R.create(id,0),a=g.view(),b=g.view();a.status='won';if(a.cells)a.cells[0].type='service';if(a.nodes)a.nodes.source.raw=999;if(a.notes)a.notes[0].status='hit';eq(g.view(),b)}
});
test('same actions produce byte-equivalent state and independent games',()=>{
 for(const id of Object.keys(R.catalog)){const a=R.create(id,0),b=R.create(id,0);if(id==='WEB-014')for(const g of [a,b])cityPlan(g,0);else if(id==='WEB-016')for(const g of [a,b])basicFactory(g,0);else for(const g of [a,b])exactRhythm(g);
 if(id!=='WEB-028'){for(let i=0;i<3;i++){action(a,{type:'turn'});action(b,{type:'turn'})}}
 eq(a.view(),b.view())}
});
const indexFile=process.env.ATLAS_R1_NATIVE_INDEX||require('node:path').join(__dirname,'../web/data/atlas_index.js');
if(fs.existsSync(indexFile))test('native Atlas overlay retains all records, existing prototypes and approvals',()=>{
 const raw=fs.readFileSync(indexFile,'utf8');const base=JSON.parse(raw.slice(raw.indexOf('{')).trim().replace(/;$/,''));const p=R.overlayAtlas(base), ids=Object.keys(R.catalog);
 assert.deepEqual(Object.keys(base),Object.keys(p));
 let filled=0;
 for(const [id,v] of Object.entries(base)){
  if(ids.includes(id)&&Array.isArray(v.prototipos)&&!v.prototipos.length&&!v.aprovados?.length){
   assert.equal(p[id].prototipos.length,3);assert.equal(p[id].titulo,v.titulo);eq(p[id].aprovados,v.aprovados);assert.equal(p[id].regrasR1,true);filled++;
  }else assert.equal(p[id],v)
 }
 const count=idx=>Object.values(idx).filter(x=>x.prototipos?.length).length;
 assert.equal(count(p),count(base)+filled);
});
