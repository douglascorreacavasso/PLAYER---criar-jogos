'use strict';
const M=require('../web/engines/mechanics_examples.js'),C=require('../web/engines/example_catalog.js'),A=require('../web/engines/gameplay_audit.js'),W=require('../web/engines/world3d_core.js'),E=require('../web/engines/game_export.js'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
require('../web/generos.js');require('../web/motor.js');
const G=globalThis.Generos,Motor=globalThis.Motor;let n=0;const ok=(v,m)=>{assert.ok(v,m);n++;};
for(const e of C.entries(M)){
 const p=C.project(M,G,e.id),original=JSON.stringify(p);
 const data=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../../exemplos/modelos_v2',e.id+'.json'),'utf8'));
 ok(data.exemploBase===e.id&&data.dimensao===p.dimensao);ok(JSON.stringify(data.mechanics||data.mundo3d||data.fases)===JSON.stringify(p.mechanics||p.mundo3d||p.fases));
 const sources=Object.fromEntries(E.required(p).map(f=>[f,fs.readFileSync(path.resolve(__dirname,'../web',f),'utf8')])),out=E.build(p,sources,{audit:A,world:W,mechanics:M});
 ok(out.html.includes('player-data'));for(const m of out.html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(m[1]);
 ok(JSON.stringify(p)===original);
 if(p.mechanics)continue;
 if(e.id==='3d'){
  const game=W.create(p),targets=[{x:0,z:-6.1,walk:true},...game.world.objetos.filter(o=>o.t==='cubo')];let i=0,jumped=false;
  for(let step=0;step<1800&&!game.state.fim;step++){const s=game.state,t=targets[i];if(!t)break;const x=(s.body.min[0]+s.body.max[0])/2,z=(s.body.min[2]+s.body.max[2])/2,dx=t.x-x,dz=t.z-z,near=Math.abs(dx)<.09&&Math.abs(dz)<.09;if(t.walk&&near){i++;continue;}if(!t.walk&&near&&s.grounded&&jumped){i++;jumped=false;continue;}const input={dir:dx>.06,esq:dx<-.06,baixo:dz>.06,cima:dz<-.06};if(!t.walk&&!jumped&&s.grounded){input.pulo=true;jumped=true;}game.step(input);}
  ok(game.state.fim?.venceu,'3d');ok(game.state.moedas===7);console.log(e.id+': vitória, sete moedas');continue;
 }
 ok(A.inspect(p).ok,e.id+' estrutura');let idx=0;
 const game=Motor.criar(null,p,{headless:true,semSom:true,robo:(time,s,api)=>{const j=s.j,T=api.tile,x=j.x+j.w/2,y=j.y+j.h/2;if(e.id==='labirinto'){const targets=[[3,1],[3,3],[5,3],[5,1],[7,1]],t=targets[idx];if(!t)return {};const dx=(t[0]+.5)*T-x,dy=(t[1]+.5)*T-y;if(Math.abs(dx)<3&&Math.abs(dy)<3){idx++;return {};}return {dir:dx>3,esq:dx< -3,baixo:dy>3,cima:dy< -3};}return {dir:true,pulo:e.id==='plataforma'?x>95&&x<160:e.id==='corredor'?time>.55&&time<1.05:false,acao:e.id==='nave'};}});
 for(let i=0;i<1800&&!game.estado.fim;i++)game.passo();
 ok(game.estado.fim?.venceu,e.id+' vitória');if(e.id==='plataforma'||e.id==='corredor')ok(game.estado.registro.some(r=>r.ev==='pulo'));if(e.id==='aventura'){ok(game.estado.registro.some(r=>r.ev==='chave'));ok(game.estado.registro.some(r=>r.ev==='porta'));}if(e.id==='nave'){ok(game.estado.registro.some(r=>r.ev==='tiro'));ok(game.estado.inimigos.every(x=>!x.vivo));}
 console.log(e.id+': vitória em '+game.estado.t.toFixed(2)+' s, vidas '+game.estado.vidas);
}
console.log(n+' verificações de catálogo, exportação e runtimes nativos aprovadas');
