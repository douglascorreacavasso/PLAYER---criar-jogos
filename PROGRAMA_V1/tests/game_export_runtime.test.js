'use strict';
// Execute the exact inline scripts from exported HTML in a minimal DOM/Canvas fixture.
// This tests wiring and gameplay, not pixel output or a real browser.
const E=require('../web/engines/game_export.js'),A=require('../web/engines/gameplay_audit.js'),W=require('../web/engines/world3d_core.js'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');let n=0;const ok=v=>{assert.ok(v);n++;};
function simulate(p){
 const sources=Object.fromEntries(E.required(p).map(n=>[n,fs.readFileSync(path.resolve(__dirname,'../web',n),'utf8')])),out=E.build(p,sources,{audit:A,world:W}),data=out.html.match(/id="player-data">([\s\S]*?)<\/script>/)[1];
 let queue=new Map(),serial=0,now=0,events={},timers=[];
 const gradient={addColorStop(){}},ctx=new Proxy({measureText:t=>({width:String(t).length*8}),createLinearGradient:()=>gradient,createRadialGradient:()=>gradient},{get:(o,k)=>k in o?o[k]:(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
 function el(){return {style:{},children:[],textContent:'',append(...a){this.children.push(...a);},replaceChildren(){this.children=[];},getContext(){return ctx;},addEventListener(){},removeEventListener(){},focus(){}};}
 const nodes=Object.fromEntries(['player-data','play-area','play-status','play-start','play-pause','play-stop'].map(k=>[k,el()]));nodes['player-data'].textContent=data;
 const g={console,document:{getElementById:k=>nodes[k],createElement:()=>el()},performance:{now:()=>now},requestAnimationFrame:f=>{queue.set(++serial,f);return serial;},cancelAnimationFrame:i=>queue.delete(i),setTimeout:(f,ms)=>{timers.push({f,at:now+(ms||0)});return ++serial;},clearTimeout(){},addEventListener:(k,f)=>{events[k]=f;},removeEventListener:k=>{delete events[k];},Image:class{constructor(){this.complete=false;}}};
 g.window=g;g.globalThis=g;vm.createContext(g);
 for(const m of out.html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(m[1],g);
 nodes['play-start'].onclick();ok(!!g.PLAYER_GAME);
 const game=g.PLAYER_GAME,key=p.dimensao==='3d'?'cima':'dir';game.pressionar(key,true);
 function frame(){now+=1000/60;const run=[...queue.values()];queue.clear();for(const f of run)f(now);const due=timers.filter(t=>t.at<=now);timers=timers.filter(t=>t.at>now);for(const t of due)t.f();}
 for(let i=0;i<360&&!game.estado.fim;i++)frame();
 ok(game.estado.fim?.venceu);for(let i=0;i<70;i++)frame();ok(nodes['play-status'].textContent.includes('Vitória'));
 nodes['play-start'].onclick();const next=g.PLAYER_GAME;ok(next!==game&&!next.estado.fim);nodes['play-pause'].onclick();const t=next.estado.t;for(let i=0;i<10;i++)frame();ok(next.estado.t===t);
 nodes['play-stop'].onclick();ok(g.PLAYER_GAME===null&&queue.size===0);
}
simulate({nome:'2D',genero:'plataforma',dimensao:'2d',tile:24,fases:[{mapa:['P......F','########']}],regras:{vidas:3,meta:{tipo:'chegada'}},sons:{ligado:false}});
const o=W.object;simulate({nome:'3D',genero:'3d',dimensao:'3d',mundo3d:{objetos:[o('chao',[0,-.5,0]),o('inicio',[0,.5,2]),o('chegada',[0,.5,-2])]},regras:{vidas:3}});
console.log(n+' verificações de execução HTML em DOM isolado aprovadas');
