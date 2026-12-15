'use strict';
const W=require('../web/engines/world3d_core.js'),assert=require('node:assert/strict');require('../web/generos.js');const G=globalThis.Generos;let n=0;const ok=(v,m)=>{assert.ok(v,m);n++;};
for(let seed=1;seed<=100;seed++){const w=G.mundo3dPadrao(seed);ok(W.audit(w).ok,'generated world '+seed);}
const o=W.object,world={objetos:[{...o('chao',[0,-.5,0]),w:20,d:20},o('inicio',[0,.5,4]),o('moeda',[0,.5,2]),o('chegada',[0,.5,0])]},p={mundo3d:world,regras:{vidas:3,meta:{tipo:'moedas',n:1}}},original=JSON.stringify(p);
let g=W.create(p);for(let i=0;i<100&&!g.state.fim;i++)g.step({cima:true});ok(g.state.fim?.venceu);ok(g.state.moedas===1);ok(g.state.pontos===10);ok(JSON.stringify(p)===original);
g=W.create(p);g.state.pausa=true;g.step({cima:true});ok(g.state.t===0);g.state.pausa=false;g.step({pulo:true});ok(g.state.body.min[1]>0);
const wall={...o('cubo',[0,1,2.5]),w:2,h:2,d:.2},w2={...world,objetos:[world.objetos[0],world.objetos[1],world.objetos[3],wall]};g=W.create({mundo3d:w2});for(let i=0;i<120;i++)g.step({cima:true});ok(g.state.body.min[2]>=2.6-1e-8);ok(!g.state.fim);
const bad={objetos:[...world.objetos,{...o('cubo',[0,-.3,0])}]};ok(!W.audit(bad).ok);ok(!W.audit({objetos:[world.objetos[0],world.objetos[1]]}).ok);
const timed=W.create({...p,regras:{tempo:.1}});for(let i=0;i<10;i++)timed.step();ok(timed.state.fim?.motivo==='tempo');
const fall=W.create({mundo3d:{objetos:[o('chao',[0,-.5,0]),o('inicio',[0,.5,0]),o('chegada',[0,.5,-2])]},regras:{vidas:1}});for(let i=0;i<250&&!fall.state.fim;i++)fall.step({dir:true});ok(fall.state.fim?.motivo==='vidas');

// Play generated platform examples using only the ordinary player input.
const seeds=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20],unique=new Set();
for(const seed of seeds){
 const world=G.mundo3dPadrao(seed);unique.add(JSON.stringify(world));const g=W.create({mundo3d:world,regras:{vidas:1,meta:{tipo:'moedas',n:7}}}),targets=[{x:0,z:-6.1,walk:true},...g.world.objetos.filter(o=>o.t==='cubo')];let i=0,jumped=false;
 for(let step=0;step<1800&&!g.state.fim;step++){const s=g.state,t=targets[i];if(!t)break;const x=(s.body.min[0]+s.body.max[0])/2,z=(s.body.min[2]+s.body.max[2])/2,dx=t.x-x,dz=t.z-z,near=Math.abs(dx)<.09&&Math.abs(dz)<.09;
 if(t.walk&&near){i++;continue;}if(!t.walk&&near&&s.grounded&&jumped){i++;jumped=false;continue;}const input={dir:dx>.06,esq:dx<-.06,baixo:dz>.06,cima:dz<-.06};if(!t.walk&&!jumped&&s.grounded){input.pulo=true;jumped=true;}g.step(input);}
 ok(g.state.fim?.venceu,'playable seed '+seed);ok(g.state.moedas===7,'all coins '+seed);ok(g.state.vidas===1,'no fall '+seed);
}
ok(unique.size===seeds.length,'different seeds generate distinct worlds');
console.log(n+' verificações do mundo 3D aprovadas');