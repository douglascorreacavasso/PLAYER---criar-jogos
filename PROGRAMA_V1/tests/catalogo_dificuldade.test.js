'use strict';
const M=require('../web/engines/mechanics_examples.js'),C=require('../web/engines/example_catalog.js'),assert=require('node:assert/strict');let n=0,won=0;
const ok=(v,m)=>{assert.ok(v,m);n++;},tap=(g,k)=>{g.step({[k]:true});g.step({});};
const antigas=['linha','voo','lancamento','engrenagens','misterio','caixas'];
// os jogos novos são vencidos pelo próprio robô, com as mesmas teclas de uma pessoa
const A=require('../web/engines/arcade_base.js');for(const type of A.ORDEM)for(const difficulty of M.difficulties){const c=M.variant(type,difficulty),t=A.provar(type,c);ok(t.ok,type+' '+difficulty+': '+t.motivo);ok(JSON.stringify(M.variant(type,difficulty))===JSON.stringify(c));const a=M.create(type,c),b=M.create(type,c);for(let i=0;i<300;i++){const e={dir:i%7<3,acao:i%5===0,cima:i%11<4};a.step(e);b.step(e);}ok(JSON.stringify(a.state)===JSON.stringify(b.state),type+' repetível');let ruim=false;try{M.validate(type,{...c,inventado:1});}catch(e){ruim=true;}ok(ruim,type+' recusa campo desconhecido');}
for(const type of antigas)for(const difficulty of M.difficulties){
 const config=M.variant(type,difficulty),original=JSON.stringify(config),g=M.create(type,config),s=g.state;
 if(type==='linha'){for(let i=0;i<config.limit&&!s.fim;i++)tap(g,'dir');ok(s.coins.length===config.coins.length);}
 if(type==='voo'){for(let i=0;i<1800&&!s.fim;i++){const q=config.gates.find(q=>s.x-10<q.x+30),y=q?q.y:225;g.step({pulo:s.y>y+12&&s.vy>20&&i%2===0});}ok(s.passed===config.gates.length,type+difficulty);}
 if(type==='lancamento'){tap(g,'acao');for(let i=0;i<1800&&!s.fim;i++){if(s.ball)g.step();else if(s.hits.length===1){if(s.power<340)tap(g,'cima');else tap(g,'acao');}else g.step();}ok(s.hits.length===config.targets.length);}
 if(type==='engrenagens'){let previous=config.input;for(let i=0;i<config.spacing.length;i++){const teeth=config.spacing[i]-previous,target=config.options.indexOf(teeth);ok(target>=0);for(let j=0;j<target;j++)tap(g,'baixo');previous=teeth;if(i<config.spacing.length-1)tap(g,'dir');}tap(g,'acao');}
 if(type==='misterio'){for(let i=0;i<config.clues.length;i++){tap(g,'acao');if(i<config.clues.length-1)tap(g,'dir');}for(let i=0;i<config.answer;i++)tap(g,'baixo');tap(g,'pulo');}
 if(type==='caixas'){const rows=config.map.filter(r=>r.includes('B')).length;tap(g,'esq');tap(g,'baixo');tap(g,'dir');tap(g,'dir');for(let i=1;i<rows;i++)for(const k of ['esq','esq','baixo','dir','dir'])tap(g,k);ok(s.boxes.every(k=>s.goals.includes(k)));}
 ok(s.fim?.venceu,type+' '+difficulty);ok(JSON.stringify(config)===original);won++;
 const repeat=M.variant(type,difficulty);ok(JSON.stringify(repeat)===original);
}
for(let period=2;period<=8;period++)for(let gate=2;gate<=8;gate++){
 const c={...M.variant('linha'),period,gate,length:14,limit:100},g=M.create('linha',c);for(let i=0;i<100&&!g.state.fim;i++){const old=g.state.x;tap(g,'dir');if(g.state.x===gate&&old!==gate)ok(g.state.gateOpen);}ok(g.state.fim?.venceu);
}
for(let i=0;i<20;i++){const c={...M.variant('lancamento'),angle:10+i%5*5,power:100+Math.floor(i/5)*10,shots:1},g=M.create('lancamento',c);tap(g,'acao');for(let j=0;j<600&&!g.state.fim;j++)g.step();ok(g.state.fim?.venceu===false);}
const blocked=M.create('caixas',M.variant('caixas'));tap(blocked,'baixo');const before=blocked.state.boxes.slice();tap(blocked,'baixo');ok(JSON.stringify(before)===JSON.stringify(blocked.state.boxes),'cannot push two boxes');
const fake={novoId:()=>String(Math.random()),mundo3dPadrao:()=>({})};for(const type of Object.keys(M.defs)){const a=C.project(M,fake,type,'facil'),b=C.project(M,fake,type,'dificil');ok(a.dificuldadeBase==='facil'&&b.dificuldadeBase==='dificil');ok(JSON.stringify(a.mechanics.config)!==JSON.stringify(b.mechanics.config));}
console.log(n+' verificações de dificuldade e estresse aprovadas; '+won+' vitórias nas variantes especializadas');
