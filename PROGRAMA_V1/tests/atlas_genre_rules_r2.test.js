'use strict';
const A=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),R=require('../web/engines/atlas_genre_rules_r2.js');
const act=(g,a)=>{const r=g.act(a);A.equal(r.ok,true,r.reason);return r.state};
const reject=(g,a)=>{const b=g.view(),r=g.act(a);A.equal(r.ok,false);A.deepEqual(g.view(),b)};
const plans=[
 ['STEP','PICK','REP3','STEP','END','DROP'],
 ['STEP','PICK','RIGHT','REP2','STEP','END','LEFT','REP2','STEP','END','DROP'],
 ['STEP','PICK','IF_WALL','LEFT','STEP','RIGHT','REP2','STEP','END','RIGHT','STEP','LEFT','ELSE','REP2','STEP','END','FI','DROP']
];
function farmPlan(g,v){
 const period=[5,6,7][v];
 for(let turn=0;turn<20&&g.view().status==='running';turn++){
  let s=g.view();
  for(let i=0;i<s.plots.length;i++){s=g.view();const p=s.plots[i];if(p.crop&&p.stage>=s.crops[p.crop].grow&&s.energy)act(g,{type:'harvest',plot:i})}
  s=g.view();for(const crop of Object.keys(s.stock))if(s.stock[crop]&&g.view().status==='running')act(g,{type:'sell',crop,qty:s.stock[crop]});
  if(g.view().status!=='running')break;s=g.view();
  const target=v===0?'folha':s.season===0?(v===2&&s.day>=4?'folha':'raiz'):'fruto';
  for(let i=0;i<s.plots.length;i++){s=g.view();const p=s.plots[i];if(p.crop&&p.stage<s.crops[p.crop].grow&&!p.wet&&!s.rainDays.includes(s.day)&&s.energy)act(g,{type:'water',plot:i})}
  for(let i=0;i<3;i++){s=g.view();const p=s.plots[i],crop=v===2&&s.season===0&&i===0?'folha':target,c=s.crops[crop],rain=s.rainDays.includes(s.day),remaining=period-((s.day-1)%period);
   if(!p.crop&&s.energy>=(rain?1:2)&&s.money>=c.cost&&(c.seasons.length>1||remaining>c.grow)){act(g,{type:'plant',plot:i,crop});if(!rain)act(g,{type:'water',plot:i})}}
  if(g.view().status==='running')act(g,{type:'day'});
 }
 return g.view();
}
const conserved=s=>s.generated===s.expired+s.delivered.food+s.delivered.parts+Object.values(s.nodes).flat().length+s.fleet.flatMap(v=>v.cargo).length;
function fleetPlan(g,v){for(const route of v===0?['AH','HC']:['AH','HC','BD'])act(g,{type:'buy',route});while(g.view().status==='running'){const s=act(g,{type:'turn'});A.equal(conserved(s),true);A.ok(Object.values(s.nodes).every(q=>q.length<=s.bufferCap));A.ok(s.fleet.every(v=>v.cargo.length<=s.routes.find(r=>r.id===v.route).cap))}return g.view()}
test('overlay only permitted empty unapproved entries, no duplicate ownership',()=>{
 const base={'WEB-015':{titulo:'A',prototipos:[],aprovados:[]},'WEB-048':{prototipos:['other'],aprovados:[]},'WEB-045':{prototipos:[],aprovados:['approved']},'WEB-010':{prototipos:['Vigília'],aprovados:[]}};
 const out=R.overlayAtlas(base);A.equal(out['WEB-015'].prototipos.length,3);A.equal(base['WEB-015'].prototipos.length,0);A.equal(out['WEB-048'],base['WEB-048']);A.equal(out['WEB-045'],base['WEB-045']);A.equal(out['WEB-010'],base['WEB-010']);A.equal(R.ownsAtlas('WEB-015',0,out),true);A.equal(R.ownsAtlas('WEB-048',0,out),false);A.equal(R.ownsAtlas('WEB-015',3,out),false);
});
test('invalid constructor and reserved ID',()=>{for(const [id,v] of [['WEB-014',0],['__proto__',0],['WEB-015',3],['WEB-045','1']])A.throws(()=>R.create(id,v))});
for(let v=0;v<3;v++)test('farm scenario win '+v,()=>{const g=R.create('WEB-015',v),s=farmPlan(g,v);A.equal(s.status,'won');A.ok(s.money>=s.goal.cash);A.ok(Object.values(s.sold).reduce((n,x)=>n+x,0)>=s.goal.units);for(const k of Object.keys(s.sold))A.equal(s.harvested[k],s.sold[k]+s.stock[k]);A.ok(s.energy>=0)});
test('farm rejects invalid plot/crop, dry day stalls, duplicate water/harvest and oversell',()=>{
 const g=R.create('WEB-015',0);reject(g,{type:'plant',plot:-1,crop:'folha'});reject(g,{type:'plant',plot:0,crop:'fruto'});reject(g,{type:'sell',crop:'folha',qty:1});act(g,{type:'plant',plot:0,crop:'folha'});reject(g,{type:'plant',plot:0,crop:'raiz'});reject(g,{type:'harvest',plot:0});act(g,{type:'day'});A.equal(g.view().plots[0].stage,0);act(g,{type:'water',plot:0});reject(g,{type:'water',plot:0});act(g,{type:'day'});A.equal(g.view().plots[0].stage,1);reject(g,{type:'water',plot:0});act(g,{type:'day'});A.equal(g.view().plots[0].stage,2);act(g,{type:'harvest',plot:0});reject(g,{type:'harvest',plot:0});reject(g,{type:'sell',crop:'folha',qty:2});
});
test('farm seasonal deadline and energy gate',()=>{const g=R.create('WEB-015',0);for(let i=0;i<4;i++){act(g,{type:'plant',plot:i,crop:'raiz'});if(i<3)act(g,{type:'water',plot:i})}A.equal(g.view().energy,0);reject(g,{type:'water',plot:3});reject(g,{type:'plant',plot:4,crop:'raiz'});while(g.view().day<6)act(g,{type:'day'});A.equal(g.view().dead,4);A.ok(g.view().plots.every(p=>!p.crop));while(g.view().status==='running')act(g,{type:'day'});A.equal(g.view().status,'lost')});
for(let v=0;v<3;v++)test('transport win and all cargo conserved '+v,()=>{let g=R.create('WEB-048',v),s=fleetPlan(g,v);A.equal(s.status,'won');A.ok(s.delivered.food>=s.goal.food&&s.delivered.parts>=s.goal.parts);A.ok(s.money>=s.goal.cash);A.ok(conserved(s))});
test('transport no transfer payment, no instant delivery, route validation and upkeep',()=>{
 const g=R.create('WEB-048',0);reject(g,{type:'buy',route:'BD'});act(g,{type:'buy',route:'AH'});reject(g,{type:'buy',route:'AH'});let cash=g.view().money,s=act(g,{type:'turn'});A.equal(s.money,cash-1);A.equal(s.delivered.food,0);A.equal(s.nodes.H.length,0);s=act(g,{type:'turn'});A.ok(s.nodes.H.length>0);A.equal(s.money,cash-2);A.equal(s.delivered.food,0);A.ok(conserved(s));
});
test('transport finite buffer/backlog and deadline loss without vehicles',()=>{const g=R.create('WEB-048',2);while(g.view().status==='running'){let s=act(g,{type:'turn'});A.ok(conserved(s));A.ok(s.nodes.A.length<=s.bufferCap)}A.equal(g.view().status,'lost');A.ok(g.view().expired>0);A.equal(g.view().delivered.food,0)});
for(let v=0;v<3;v++)test('programming scenario win '+v,()=>{const g=R.create('WEB-045',v);for(const op of plans[v])act(g,{type:'append',op});const s=act(g,{type:'run'});A.equal(s.status,'won');A.equal(s.passed,s.layouts.length);A.ok(s.trace.length);A.ok(s.steps<=100)});
test('programming reject arbitrary code and unbalanced blocks; no state change',()=>{const g=R.create('WEB-045',2);reject(g,{type:'append',op:'eval(1)'});reject(g,{type:'run'});act(g,{type:'append',op:'REP2'});act(g,{type:'append',op:'STEP'});reject(g,{type:'run'});A.ok(R.compile(['IF_WALL','LEFT','ELSE','FI'],23).error);A.ok(R.compile(['REP3','REP3','REP3','REP3','STEP','STEP','END','END','END','END'],23).error)});
test('programming step/debug, collision, rewind and repeat deterministic',()=>{const g=R.create('WEB-045',1);for(const op of ['STEP','STEP'])act(g,{type:'append',op});act(g,{type:'step'});A.equal(g.view().robot.x,1);act(g,{type:'step'});A.equal(g.view().status,'failed');act(g,{type:'rewind'});A.equal(g.view().robot.x,0);A.deepEqual(g.view().tokens,['STEP','STEP']);act(g,{type:'clear'});for(const op of plans[1])act(g,{type:'append',op});while(g.view().status!=='won')act(g,{type:'step'});A.equal(g.view().passed,1)});
test('program snapshots safe; repeated actions deterministic; independent instances',()=>{for(const id of Object.keys(R.catalog)){const a=R.create(id,0),b=R.create(id,0),v=a.view();v.status='won';if(v.plots)v.plots[0].crop='foo';if(v.nodes)v.nodes.A.push({});if(v.tokens)v.tokens.push('X');A.deepEqual(a.view(),b.view());if(id==='WEB-015'){farmPlan(a,0);farmPlan(b,0)}else if(id==='WEB-048'){fleetPlan(a,0);fleetPlan(b,0)}else{for(const g of[a,b]){for(const op of plans[0])act(g,{type:'append',op});act(g,{type:'run'})}}A.deepEqual(a.view(),b.view())}});
const indexFile=process.env.ATLAS_R2_NATIVE_INDEX||path.join(__dirname,'../web/data/atlas_index.js');
if(fs.existsSync(indexFile))test('real native index preserves every prior record and only overlays R2 vacancies',()=>{const raw=fs.readFileSync(indexFile,'utf8'),base=JSON.parse(raw.slice(raw.indexOf('{')).trim().replace(/;$/,'')),out=R.overlayAtlas(base);A.deepEqual(Object.keys(out),Object.keys(base));let n=0;for(const [id,b]of Object.entries(base)){if(R.catalog[id]&&!b.prototipos.length&&!b.aprovados?.length){A.equal(out[id].prototipos.length,3);A.deepEqual(out[id].aprovados,b.aprovados);n++}else A.equal(out[id],b)}const count=x=>Object.values(x).filter(v=>v.prototipos?.length).length;A.equal(count(out),count(base)+n);const p=path.join(__dirname,'../web/engines/atlas_genre_rules_r1.js');if(fs.existsSync(p)){const r1=require(p),prev=r1.overlayAtlas(base),r2=R.overlayAtlas(prev);for(const id of Object.keys(r1.catalog))A.equal(r2[id],prev[id]);A.equal(count(r2),count(prev)+n)}});
module.exports={plans,farmPlan,fleetPlan};
