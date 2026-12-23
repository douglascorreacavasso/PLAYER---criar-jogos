'use strict';
// Node DOM/canvas shim, deliberately not browser proof.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
let checks=0,count=0,lastBlob=null,download=null;const eq=(a,b)=>{assert.deepEqual(a,b);checks++},ok=a=>{assert.ok(a);checks++};
global.window=global;global.PlayerDungeonDesign=require('../design.js');global.DungeonPlayerBridge=require('../../dungeon-bridge/bridge.js');
function node(tag='div'){return {tag,children:[],classList:{toggle(){}},dataset:{},value:'',append(c){this.children.push(c);},textContent:'',click(){if(this.onclick)return this.onclick();if(tag==='a')download=this.download;},getContext(){return {clearRect(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){count++;},stroke(){}};}};}
const ids=['catalog','name','desc','view','yaw','time','play','buttons','reset','summary','log','export','import'],elements=Object.fromEntries(ids.map(i=>[i,node()]));elements.yaw.value='35';elements.view.width=720;elements.view.height=380;
global.document={getElementById:i=>elements[i],createElement:node};
global.requestAnimationFrame=()=>0;
const oldURL=global.URL;global.URL={createObjectURL:b=>{lastBlob=b;return 'blob:synthetic';},revokeObjectURL(){}};
require('../ui.js');
async function run(){
 eq(elements.catalog.children.length,8);eq(elements.buttons.children.length,8);ok(count>0);ok(elements.name.textContent.includes('Prisma'));
 const btn=s=>elements.buttons.children.find(x=>x.textContent===s);
 btn('Iniciar').click();btn('Ataque').click();btn('Defesa').click();btn('Ataque').click();ok(elements.summary.textContent.includes('ouro concedido=12'));ok(elements.log.textContent.includes('proposal-only'));
 elements.catalog.children.find(x=>x.dataset.id===920102).click();eq(elements.name.textContent,'Relógio Vivo');btn('Iniciar').click();btn('Aguardar 1s').click();btn('Esquiva').click();ok(elements.summary.textContent.includes('ouro concedido=16'));
 const before=count;elements.time.value='.5';elements.time.oninput();ok(count>before);
 await elements.export.onclick();ok(lastBlob instanceof Blob);eq(download,'player-dungeon-design-qa18-candidato.json');const raw=await lastBlob.text();const expected=fs.readFileSync(path.join(__dirname,'../catalog-contract.json'),'utf8');eq(raw,expected);
 await elements.import.onchange({target:{files:[{size:raw.length,text:async()=>raw}]}});ok(elements.log.textContent.includes('8 modelos autorais íntegros'));
 await elements.import.onchange({target:{files:[{size:raw.length,text:async()=>raw.replace('qa18-design-r1','fake')}]}});ok(elements.log.textContent.includes('Rejeitado'));
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');ok(html.includes('../dungeon-bridge/bridge.js'));ok(html.includes("script-src 'self'"));
 console.log(JSON.stringify({checks,renderedFacesInStub:count,mode:'Node DOM/canvas shim, no real browser or Unity'},null,2));
 global.URL=oldURL;
}
run().catch(e=>{console.error(e);process.exitCode=1});
