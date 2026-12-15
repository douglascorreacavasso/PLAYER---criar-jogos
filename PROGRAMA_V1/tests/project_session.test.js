'use strict';
const S=require('../web/engines/project_session.js'),assert=require('node:assert/strict');
async function run(){let n=0;const ok=v=>{assert.ok(v);n++;};const writes=[],gates=[];const s=S.create(p=>new Promise((resolve,reject)=>{writes.push(p);gates.push({resolve,reject});})),a={id:'a',nome:'A'},b={id:'b',nome:'B'};const tick=()=>new Promise(r=>setTimeout(r,0));
s.mark(a);const first=s.save(a);await tick();a.nome='A2';s.mark(a);const second=s.save(a);await tick();ok(writes.length===1);ok(writes[0].nome==='A');gates[0].resolve({id:'a',rev:1});await first;await tick();ok(s.isDirty(a));ok(writes.length===2);ok(writes[1].nome==='A2'&&writes[1]._rev===1);gates[1].resolve({id:'a',rev:2});await second;ok(!s.isDirty(a));ok(a._rev===2);
s.mark(a);a.nome='A3';s.schedule(a,1);s.mark(b);const bs=s.save(b);await new Promise(r=>setTimeout(r,10));ok(writes.slice(2).some(x=>x.id==='a'&&x.nome==='A3'));ok(writes.slice(2).some(x=>x.id==='b'&&x.nome==='B'));for(let i=2;i<4;i++)gates[i].resolve({id:writes[i].id,rev:writes[i]._rev+1});await bs;await tick();ok(!s.hasDirty());
s.mark(a);const bad=s.save(a);await tick();gates[4].reject(Error('conflito'));let failed=false;try{await bad;}catch(e){failed=true;}ok(failed&&s.isDirty(a));ok(a._rev===3);s.discard(a);ok(!s.hasDirty());
console.log(n+' verificações de sessão e salvamento aprovadas');}
run().catch(e=>{console.error(e);process.exitCode=1;});
