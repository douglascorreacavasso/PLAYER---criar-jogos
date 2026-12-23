'use strict';
const assert=require('node:assert/strict');
const {createCanvas}=require('@napi-rs/canvas');
const base=process.argv[2],nativeFetch=globalThis.fetch;
globalThis.PlayerDesignCore=require('../web/design-lab/core.js');
const can=()=>createCanvas(104,32);
function el(tag){const e={tag,children:[],handlers:{},style:{},attrs:{},value:'',textContent:'',append(x){this.children.push(x)},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,fn){this.handlers[k]=fn},querySelector(){return null}};
 if(tag==='canvas'){const c=can();Object.defineProperties(e,{width:{get:()=>c.width,set:v=>c.width=v},height:{get:()=>c.height,set:v=>c.height=v}});e.getContext=(...a)=>c.getContext(...a);}
 return e;
}
globalThis.document={createElement:el};
let calls=0;
globalThis.fetch=(u,o)=>{calls++;return nativeFetch(base+u,{...o,headers:{...o.headers,Origin:base}})};
require('../web/design-lab/motriz-contour.js');
let grid=['###.....................','..#.....................','..####..................','.....#..................','........................','........................'];
const host=el('section');globalThis.PlayerMotrizContour.attach(host,{readGrid:()=>grid});
const nodes=(node,tag)=>[...(node.tag===tag?[node]:[]),...node.children.flatMap(c=>nodes(c,tag))];
const button=nodes(host,'button')[0],sel=nodes(host,'select')[0],out=nodes(host,'pre')[0];sel.value='#';
(async()=>{
 assert.equal(calls,0);
 const a=globalThis.PlayerMotrizContour.raster(can(),grid,'#');
 assert.equal(a.reference,144);assert.equal(a.baseline.area,384);
 const original=grid.join('-');await button.handlers.click();assert.equal(calls,1);assert.match(out.textContent,/B: 144 px²/);assert.match(out.textContent,/Cobertura 100.0%/);
 assert.equal(original,grid.join('-'));
 grid=['##......................','##......................','..##....................','..##....................','........................','........................'];
 await button.handlers.click();assert.match(out.textContent,/abstém/);assert.equal(calls,2);
 grid=Array(6).fill('.'.repeat(24));await button.handlers.click();assert.match(out.textContent,/Sem células/);assert.equal(calls,2);
 globalThis.fetch=()=>Promise.reject(Error('offline'));grid=['##......................','##......................',...Array(4).fill('.'.repeat(24))];
 await button.handlers.click();assert.match(out.textContent,/caixa manual preservada/);
 console.log('6 UI/raster scenarios: native Canvas @napi-rs/canvas, mocked DOM events, real HTTP where enabled, no browser.');
})().catch(e=>{console.error(e);process.exit(1)});
