const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const Q=require('../web/engines/parallel_queue.js'),R1=require('./ideas-fixtures/parallel_queue-r1.js');
const original=JSON.parse(fs.readFileSync('evidencias/player-ideias/parallel/worker-proof-raw.json','utf8')).parallel.snapshot;
const outputs=new Map();for(const j of original.jobs)for(const r of j.receipts)outputs.set(j.id+':'+r.index,r.output);
const specs=original.jobs.map(j=>j.spec);
function store(gate=()=>{}){let raw=null;return{read:()=>raw,write:(s,rev)=>{gate(JSON.parse(s));if((raw?JSON.parse(raw).revision:0)!==rev)throw Error('stale test store');raw=s;}}}
const wait=()=>new Promise(r=>setTimeout(r,0));
async function until(fn){for(let i=0;i<300;i++){if(fn())return;await wait()}throw Error('timeout fixture')}
function controller(M){
 const calls=[],pending=[];
 return {calls,pending,run:req=>new Promise((resolve,reject)=>{calls.push(req);pending.push({req,resolve,reject})}),done:async (p)=>{let r=p.req,o=outputs.get(r.job+':'+r.index);assert.ok(o);p.resolve({job:r.job,lease:r.lease,index:r.index,input_sha:r.input_sha,output:o,sha:await M.digest(o)})}};
}
async function finishAll(c,q,promise){for(let i=0;i<1000&&q.working;i++){const a=c.pending.splice(0);for(const x of a)await c.done(x);await wait()}assert.equal(q.working,false,'controlled drain timeout');return await promise}
const deadline=setTimeout(()=>{console.error('fault QA timed out');process.exitCode=1},15000);
(async()=>{
 const checks=[];
 // Baseline reproducer: second reservation fails once; first worker kept active.
 async function fault(M){let failed=false;const st=store(q=>{if(!failed&&q.jobs.filter(x=>x.state==='running').length===2){failed=true;throw Error('reservation persistence failure')}});const c=controller(M),q=new M.Queue(st,c.run);await q.enqueue(specs[0]);const first=q.start();await until(()=>c.pending.length===1);await q.enqueue(specs[1]);return {q,c,first,st}}
 const old=await fault(R1);await old.c.done(old.c.pending.shift());await until(()=>old.c.pending.length===1);assert.ok(old.c.calls.length>=2);let oldCalls=old.c.calls.length;
 // Drain baseline fixture only (there are 3 synthetic receipt calls, no worker process).
 for(let i=0;i<300&&old.q.active.size;i++){for(const x of old.c.pending.splice(0))await old.c.done(x);await wait()}assert.equal(old.q.active.size,0);await old.first;
 checks.push('baseline reproduced continued unit after fatal reservation');
 const {q,c,first,st}=await fault(Q);const again=q.start();assert.equal(first,again);assert.equal(q.telemetry().draining,true);assert.equal(q.working,true);await assert.rejects(q.load());await c.done(c.pending.shift());const stopped=await first;assert.ok(stopped.error);assert.equal(c.calls.length,1);assert.equal(q.working,false);assert.equal(q.snapshot().jobs[0].receipts.length,0);assert.ok((await q.start()).error);
 checks.push('fatal stops new work, active round promise retained, discard uncommitted output, explicit reload required');
 await q.load();assert.equal(q.snapshot().jobs[0].state,'paused');q.resume(q.snapshot().jobs[0].id);const resumed=q.start();const result=await finishAll(c,q,resumed);assert.equal(result.error,null);assert.ok(result.snapshot.jobs.every(x=>x.state==='candidate'));checks.push('reload resumes only missing units and clears fatal');
 const c2=controller(Q),q2=new Q.Queue(store(),c2.run);for(const sp of specs)await q2.enqueue(sp);const run=q2.start();await until(()=>c2.pending.length===3);assert.equal(q2.cancelRound(),true);assert.equal(q2.cancelRound(),false);assert.equal(run,q2.start());for(const x of c2.pending.splice(0))await c2.done(x);const cancelled=await run;assert.equal(cancelled.cancelled,true);assert.equal(c2.calls.length,3);assert.ok(cancelled.snapshot.jobs.every(x=>x.state==='paused'&&x.receipts.length===1));checks.push('whole round cooperative cancellation no new units, preserves all 3 committed receipts');
 for(const j of q2.snapshot().jobs)q2.resume(j.id);const restored=await finishAll(c2,q2,q2.start());assert.ok(restored.snapshot.jobs.every(j=>j.receipts.length===3&&j.state==='candidate'));assert.equal(c2.calls.length,9);checks.push('partial cancellation replay runs only 6 missing units');
 const c3=controller(Q),q3=new Q.Queue(store(),c3.run);await q3.enqueue(specs[0]);const t=q3.start();await until(()=>c3.pending.length===1);await c3.done(c3.pending.shift());await until(()=>c3.pending.length===1);c3.pending.shift().reject(Error('synthetic worker failure'));await t;assert.equal(q3.snapshot().jobs[0].state,'error');assert.equal(q3.snapshot().jobs[0].receipts.length,1);q3.resume(q3.snapshot().jobs[0].id);await finishAll(c3,q3,q3.start());assert.equal(q3.snapshot().jobs[0].receipts.length,3);checks.push('worker failure partial receipt retained and retry missing unit');
 const approved=q2.snapshot();const itemJob=approved.jobs.find(j=>j.spec.type==='item');q2.decide(itemJob.id,true);q2.insertApproved(itemJob.id);const exported=q2.snapshot();const q4=new Q.Queue(store(),()=>{throw Error('no dispatch')});await q4.importCheckpoint(exported);assert.equal(q4.snapshot().jobs.find(j=>j.id===itemJob.id).state,'candidate');assert.equal(q4.snapshot().catalog.length,0);assert.throws(()=>q4.insertApproved(itemJob.id));checks.push('imported approved artifact needs new review, no imported catalogue authority');
 const q5=new Q.Queue(store(),()=>{throw Error('no dispatch')},{onChange:()=>{throw Error('cosmetic UI callback')}});const imported=await q5.importCheckpoint(exported);assert.equal(imported.jobs.find(j=>j.id===itemJob.id).state,'candidate');checks.push('post-commit UI callback cannot falsify import failure');
 console.log(JSON.stringify({checks,baseline_old_calls_after_fatal:oldCalls,scope:'controlled failure timing uses recorded synthetic native output only; real worker benchmark separate'}));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>clearTimeout(deadline));
