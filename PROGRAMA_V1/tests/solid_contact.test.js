'use strict';
const C=require('../web/engines/solid_contact.js'),assert=require('node:assert/strict');let n=0;const ok=x=>{assert.ok(x);n++;};const a={min:[-2,0,0],max:[-1,1,1]},wall={min:[0,-10,-10],max:[.001,10,10]},old=JSON.stringify(a);
for(let i=1;i<=50;i++){const r=C.move(a,[wall],[i*10,.1,0]);ok(r.blocked);ok(Math.abs(r.body.max[0])<1e-8);ok(Math.abs(r.actual[1]-.1)<1e-8);ok(!C.penetration(r.body,wall));ok(JSON.stringify(a)===old);}
const touching=C.move(a,[wall],[2,0,0]).body;ok(C.move(touching,[wall],[1,0,0]).actual[0]===0);ok(C.move(touching,[wall],[-1,0,0]).actual[0]===-1);ok(C.move(touching,[wall],[0,2,0]).actual[1]===2);
const top={min:[-10,2,-10],max:[10,3,10]},r=C.move(a,[wall,top],[10,10,0]);ok(r.contacts.length===2);ok(Math.abs(r.body.max[0])<1e-8&&Math.abs(r.body.max[1]-2)<1e-8);
const z={min:[-10,-10,2],max:[10,10,3]},q=C.move(a,[wall,top,z],[10,10,10]);ok(q.contacts.length===3);ok(q.body.max.every((v,k)=>Math.abs(v-[0,2,2][k])<1e-8));
ok(C.move(a,[wall],[-100,0,0]).actual[0]===-100);ok(C.contact(a,wall,[.1,0,0])===null);
let rejects=0;for(const fn of [()=>C.move(wall,[wall],[1,0,0]),()=>C.move(a,[wall],[NaN,0,0]),()=>C.move({min:[0,0,0],max:[0,1,1]},[],[0,0,0])])try{fn();}catch(e){rejects++;}ok(rejects===3);console.log(n+' verificações de contato sólido aprovadas');