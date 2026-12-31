'use strict';
const A=require('node:assert/strict'), C=require('../web/engines/campaign_progress');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const sandbox={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../web/data/pilares.js'),'utf8'),sandbox);
const profiles=sandbox.window.PILARES;
const db=new Map(),storage={getItem:k=>db.get(k)||null,setItem:(k,v)=>db.set(k,v)};
A.equal(Object.keys(profiles).length,675);
A.deepEqual(C.overview(storage,profiles,'01.01'),{completed:0,total:675,routes:[null,null,null]});
let count=0;
for(const [key,p] of Object.entries(profiles)){
 const trail=[];let node=0,expected=p.energy;
 for(let i=0;i<3;i++){const [,,cost,risk,reward]=p.edges.find(e=>e[0]===node);node=p.edges.find(e=>e[0]===node)[1];trail.push(node);expected+=reward-cost-(node>=5?Math.floor(risk/3):0)}
 A.equal(C.baseStock(p,trail),expected);
 A.equal(C.complete(storage,key,p,trail,expected).saved,true);
 A.deepEqual(C.read(storage,key,p),{v:1,stock:expected,trail});
 A.equal(C.complete(storage,key,p,trail,expected+1).record.stock,expected+1);
 A.equal(C.complete(storage,key,p,trail,expected).record.stock,expected+1);
 A.equal(C.complete(storage,key,p,[0,4,5],100).saved,false);
 A.equal(C.complete(storage,key,p,trail,Infinity).saved,false);
 A.equal(C.complete(storage,key,p,trail,expected+2).saved,false);
 count++;
}
A.equal(C.overview(storage,profiles,'01.01').completed,675);
db.set('r7.campaign.completed.v1.01.01-0','{"v":1,"trail":[1,2,3],"stock":99}');
A.equal(C.read(storage,'01.01-0',profiles['01.01-0']),null);
A.equal(C.overview(storage,profiles,'01.01').completed,674);
const p=profiles['01.01-1'],trail=[1,3,5];
A.equal(C.complete(null,'01.01-1',p,trail,C.baseStock(p,trail)).saved,false);
A.equal(C.read(null,'01.01-2',profiles['01.01-2']),null);
console.log(count+' campanhas: registro único, melhor saldo, rejeição de estado inválido e armazenamento indisponível.');
