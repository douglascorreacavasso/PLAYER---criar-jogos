'use strict';
const assert=require('node:assert/strict'), D=require('../design.js'), B=require('../../dungeon-bridge/bridge.js');
let checks=0;const check=(b,m)=>{assert.ok(b,m);checks++}, eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++}, bad=(fn,m)=>{assert.throws(fn,undefined,m);checks++};
async function main(){
 eq(D.ids.length,8);eq(D.monsterIds.length,4);eq(new Set(D.ids).size,8);
 for(let id=920001;id<=920011;id++)eq(D.capDelta(id,'monster',D.monsterIds),1,'existing native/custom range NOT handled here');
 for(const id of D.ids){const f=D.forms[id];eq(D.capDelta(id,f.kind,[]),f.kind==='monster'?1:0);eq(D.capDelta(id,f.kind,D.monsterIds),0);const m=D.model(id,B);check(B.validateModel(m)===m);eq(m.anims.length,1);check(m.nos.length>=5);const a=B.matrices(m,m.anims[0],0), b=B.matrices(m,m.anims[0],.5),last=m.nos.length-1;
 check(Math.max(...a[last].map((x,k)=>Math.abs(x-b[last][k])))>.05,'transform via PLAYER existing bridge');eq(B.matrices(m,m.anims[0],2),a,'loop rest returns');}
 const packageFixture=await D.createPackage(B);eq((await D.validatePackage(JSON.parse(JSON.stringify(packageFixture)),B)).assets,8);eq(packageFixture.target,'native-review-only');eq((await D.importText(JSON.stringify(packageFixture),B)).assets,8);await assert.rejects(()=>D.importText(JSON.stringify(packageFixture,null,2),B));checks++;await assert.rejects(()=>D.importText(JSON.stringify(packageFixture).replace('{','{"version":1,'),B));checks++;
 for(const modify of [p=>p.catalog[0].id=920004,p=>p.catalog[0].maxGold=100000,p=>p.assets[0].rmodelo.nos[0].pai=0,p=>p.assets[0].sha256='0'.repeat(64),p=>p.compatibility.runtime='approved',p=>p.catalog.push(p.catalog[0]),p=>p.limits.dayGold=1000]){
   const p=JSON.parse(JSON.stringify(packageFixture));modify(p);await assert.rejects(()=>D.validatePackage(p,B));checks++;
 }
 const outcomes={};let nonce=0;
 function e(s,type,action='',at=s.tick+1,hero='h1',instance='i1',key='e'+(++nonce)){return D.applyEvent(s,{key,at,type,hero,instance,action});}
 function sim(id,good,hero='h1',instance='i1',prior=null){
   let s=prior||D.newSession([{id,key:instance}],['h1','h2']),t=s.tick+1, r=e(s,'begin','',t,hero,instance);s=r.state;
   const f=D.forms[id],all=[]; if(good){if(f.mechanic==='timed'){r=e(s,'act','dodge',t+2,hero,instance);s=r.state;all.push(...r.effects);}else if(f.mechanic==='alchemy'){s=e(s,'act','left',t+1,hero,instance).state;r=e(s,'act','guard',t+2,hero,instance);s=r.state;all.push(...r.effects);}else {for(const a of f.pattern){r=e(s,'act',a,s.tick+1,hero,instance);s=r.state;all.push(...r.effects);}}}
   else {for(let k=0;k<3;k++){r=e(s,'act','strike',s.tick+1,hero,instance);s=r.state;all.push(...r.effects);}r=e(s,'timeout','',t+f.window+1,hero,instance);s=r.state;all.push(...r.effects);}
   return {s,all};
 }
 for(const id of D.ids){const baseline=sim(id,false),cand=sim(id,true),f=D.forms[id];const gold=x=>x.all.filter(a=>a.kind==='gold').reduce((n,a)=>n+a.value,0);
 eq(gold(baseline),0,id+' baseline');eq(gold(cand),f.maxGold,id+' solved');
 eq(cand.all.filter(x=>x.kind==='gold').length,1,id+' once');check(cand.all.every(v=>v.authority==='proposal-only'));let g=cand.all.find(v=>v.kind==='speed'||v.kind==='focus');
 if(f.buff==='none')eq(g,undefined);else {check(g);check(g.value<=25&&g.seconds<=20);eq(g.hero,'h1');}
 outcomes[id]={baselineGold:gold(baseline),solvedGold:gold(cand),effects:cand.all.map(e=>e.kind)};
 }
 let s=D.newSession([{id:920102,key:'i1'}],['h1','h2']);
 let r=e(s,'begin','',0,'h1','i1','same');eq(r.status,'started');s=r.state;
 r=e(s,'begin','',0,'h1','i1','same');eq(r.status,'duplicate');eq(r.effects,[]);eq(r.state,s);
 bad(()=>e(s,'act','dodge',0,'h1','i1','same'),'conflicting event replay');
 r=e(s,'act','dodge',2,'h2','i1');eq(r.status,'occupied');eq(r.effects,[]);s=r.state;
 r=e(s,'act','dodge',2);eq(r.status,'success');eq(r.effects.map(x=>x.kind),['gold','speed']);s=r.state;
 r=e(s,'begin','',3);eq(r.status,'cooldown');eq(r.effects,[]);s=r.state;
 bad(()=>e(s,'begin','',0),'out of order');bad(()=>e(s,'begin','',3,'ghost'),'unknown hero');bad(()=>e(s,'begin','',3,'h1','ghost'),'unknown instance');
 bad(()=>e(s,'act','hack',4),'unknown action');bad(()=>e(s,'begin','strike',4),'improper action');bad(()=>e(s,'begin','',86401),'time bounds');bad(()=>e(s,'begin','',4,'h1','i1','__proto__'),'prototype key');
 // Hazard cannot damage a hero on its own: one proposal with required native LOS/range, no HP effects.
 s=D.newSession([{id:920102,key:'i1'}],['h1','h2']);s=e(s,'begin','',0).state;r=e(s,'timeout','',6);eq(r.effects.length,1);eq(r.effects[0].kind,'timed-hazard');eq(r.effects[0].requiresNativeRangeLos,true);s=r.state;r=e(s,'timeout','',7);eq(r.effects,[]);
 // Buffs from different instances never stack/extend active period.
 let z=D.newSession([{id:930101,key:'i1'},{id:930103,key:'i2'}],['h1','h2']);
 let x=sim(930101,true,'h1','i1',z);z=x.s;const until=z.heroes.h1.speedUntil;
 x=sim(930103,true,'h1','i2',z);eq(x.s.heroes.h1.speedUntil,until);eq(x.all.filter(q=>q.kind==='speed').length,0);
 r=e(x.s,'timeout','',until);eq(r.state.heroes.h1.speedPct,0);
 // Multiple approved fixtures still enforce per-hero, per-instance and global gold budget.
 const instances=Array.from({length:8},(_,i)=>({id:930100,key:'i'+i})),heroes=Array.from({length:6},(_,i)=>'h'+i);
 let g=D.newSession(instances,heroes), sum=0,draws={};
 for(let n=0;n<48;n++){const target='i'+n%8,hero='h'+n%6;if(g.tick+1<g.instances[target].nextAt)g=e(g,'timeout','',g.instances[target].nextAt,hero,target).state;
 const a=sim(930100,true,hero,target,g);g=a.s;const cash=a.all.filter(v=>v.kind==='gold').reduce((n,v)=>n+v.value,0);sum+=cash;draws[hero]=(draws[hero]||0)+cash;check(draws[hero]<=D.limits.heroGold);check(g.remaining>=0);}
 eq(sum,D.limits.dayGold);eq(g.remaining,0);check(Object.values(g.instances).every(i=>i.remaining>=0));
 // Monotonicity and conservation under 120 seeded, deterministic scenarios (different event keys from host).
 let seed=2463534242,random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed>>>0;};
 const coverage=new Set();for(let run=0;run<120;run++){const id=D.ids[random()%8],solved=Boolean(random()&1),x=sim(id,solved);coverage.add(id+':'+solved);const paid=x.all.filter(v=>v.kind==='gold').reduce((n,v)=>n+v.value,0);eq(paid,solved?D.forms[id].maxGold:0);eq(x.s.remaining+paid,D.limits.dayGold);eq(x.s.heroes.h1.remaining+paid,D.limits.heroGold);check(x.all.every(v=>v.value<=Math.max(D.forms[id].maxGold,25)&&v.authority==='proposal-only'));}eq(coverage.size,16);
 bad(()=>D.newSession([{id:999,key:'x'}],['h1']));bad(()=>D.newSession([{id:920100,key:'constructor'}],['h1']));
 console.log(JSON.stringify({schema:'player-dungeon-design-proof/1',checks,models:8,baselineType:'synthetic-repeated-action-vs-correct-sequence',outcomes,globalGoldBudgetConfirmed:sum,seededCases:120,gameplayRuntime:'not-tested',bridgeBlob:'65b816846b671629f8a93f869e327105c31c4bec'},null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1});
