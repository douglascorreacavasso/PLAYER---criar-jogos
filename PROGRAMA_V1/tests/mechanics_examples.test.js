'use strict';
const M=require('../web/engines/mechanics_examples.js'),C=require('../web/engines/example_catalog.js'),assert=require('node:assert/strict');let n=0;const ok=(v,m)=>{assert.ok(v,m);n++;};const tap=(g,k)=>{g.step({[k]:true});g.step({});},run=(g,fn,max=2400)=>{for(let i=0;i<max&&!g.state.fim;i++)fn(g,i);return g.state;};
const make=t=>M.create(t,M.defs[t].defaults);
let g=make('linha');for(let i=0;i<40&&!g.state.fim;i++)tap(g,'dir');ok(g.state.fim?.venceu,'linha');ok(g.state.coins.length===2);ok(!('y' in g.state));
g=make('voo');run(g,(g,i)=>{const s=g.state,next=g.config.gates.find(q=>s.x-10<q.x+30),target=next?next.y:225;g.step({pulo:s.y>target+12&&s.vy>20&&i%2===0});});ok(g.state.fim?.venceu,'voo');ok(g.state.passed===3);
g=make('voo');run(g,g=>g.step());ok(g.state.fim?.venceu===false);
g=make('lancamento');tap(g,'acao');run(g,g=>{if(g.state.ball)g.step();else if(g.state.hits.length===1){if(g.state.power<340)tap(g,'cima');else tap(g,'acao');}else g.step();});ok(g.state.fim?.venceu,'lancamento');ok(g.state.hits.length===2);
g=make('engrenagens');tap(g,'acao');ok(!g.state.fim);tap(g,'baixo');tap(g,'dir');tap(g,'baixo');tap(g,'baixo');tap(g,'acao');ok(g.state.fim?.venceu,'engrenagens');
g=make('misterio');tap(g,'pulo');ok(!g.state.fim);tap(g,'acao');tap(g,'dir');tap(g,'acao');tap(g,'dir');tap(g,'acao');tap(g,'baixo');tap(g,'pulo');ok(!g.state.fim);tap(g,'cima');tap(g,'pulo');ok(g.state.fim?.venceu,'misterio');
g=make('caixas');for(const k of ['esq','baixo','dir','dir','esq','esq','baixo','dir','dir'])tap(g,k);ok(g.state.fim?.venceu,'caixas');ok(g.state.boxes.every(k=>g.state.goals.includes(k)));
const fake={novoId:(()=>{let i=0;return()=>String(++i);})(),mundo3dPadrao:()=>({objetos:[]})};const entries=C.entries(M);ok(entries.length===Object.keys(M.defs).length+6);for(const e of entries){const a=C.project(M,fake,e.id),b=C.project(M,fake,e.id);ok(a.id!==b.id);ok(a.dimensao===e.dim);if(a.mechanics){a.mechanics.config.changed=true;ok(!b.mechanics.config.changed);}}
const p=C.project(M,fake,'voo'),q=C.change(M,p,'nome: Voo novo; gap=170');ok(q.nome==='Voo novo'&&q.mechanics.config.gap===170);ok(p.mechanics.config.gap===150);let failed=false;try{C.change(M,p,'gap=1')}catch(e){failed=true;}ok(failed);
for(const [t,d] of Object.entries(M.defs)){const a=M.create(t,d.defaults);a.state.pausa=true;a.step({dir:true,pulo:true});ok(a.state.t===0);let reject=false;try{M.create(t,{})}catch(e){reject=true;}ok(reject);}
console.log(n+' verificações de mecânicas e biblioteca aprovadas');
