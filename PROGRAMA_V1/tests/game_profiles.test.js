'use strict';
const assert=require('node:assert/strict');
const M=require('../web/engines/mechanics_examples.js'),C=require('../web/engines/example_catalog.js'),A=require('../web/engines/gameplay_audit.js'),W=require('../web/engines/world3d_core.js'),P=require('../web/engines/game_profiles.js');
require('../web/generos.js');require('../web/motor.js');
const G=globalThis.Generos,Motor=globalThis.Motor,engines={Generos:G,PlayerMechanics:M,PlayerExampleCatalog:C,PlayerGameplayAudit:A,PlayerWorld3D:W};
let checks=0;const ok=(v,msg)=>{assert.ok(v,msg);checks++;};
function compose(a,base='plataforma'){return P.compose(P.catalog(null),a,base);}
const sel=(id,peso=50,prioridade=1)=>({id,peso,prioridade});
const profile=P.catalog(null);
ok(profile.length===14,'14 factory profiles');ok(new Set(profile.map(x=>x.id)).size===14);ok(Object.keys(P.BASES).length===12);ok(profile.every(x=>P.validate(x)));
const solo=compose([sel('cozy')]);const fast=compose([sel('precisao')]);const mix=compose([sel('cozy',75,1),sel('precisao',25,2)]);const reverse=compose([sel('cozy',25,1),sel('precisao',75,2)]);
ok(solo.axes.ritmo===20);ok(fast.axes.desafio===90);ok(mix.axes.ritmo===34&&mix.axes.desafio===34,'weighted axes');ok(mix.mecanicas.inimigos===false&&reverse.mecanicas.inimigos===true,'weighted boolean');ok(mix.conflitos.some(x=>x.campo==='inimigos'));
const tie=compose([sel('cozy',50,2),sel('precisao',50,1)]);ok(tie.mecanicas.inimigos===true);ok(tie.conflitos.find(x=>x.campo==='inimigos').regra.includes('prioridade'));
for(const s of [[sel('cozy'),sel('cozy')],[sel('cozy',0)],[sel('cozy',50,1),sel('precisao',50,1)],[sel('missing')],[]]){assert.throws(()=>compose(s));checks++;}
assert.throws(()=>compose([sel('cozy')],'unknown'));checks++;
const p1=P.createProject(solo,engines,{semente:77,nome:'Leve'}),p2=P.createProject(fast,engines,{semente:77,nome:'Desafio'}),p3=P.createProject(mix,engines,{semente:77,nome:'Híbrido'});
ok(p1.regras.vidas>p2.regras.vidas);ok(p1.fisica.vel<p2.fisica.vel);ok(p1.fases.length<p2.fases.length);ok(p1.fisica.pulosExtras===1&&p2.fisica.pulosExtras===0);ok(p1.fisica.coiote>p2.fisica.coiote&&p1.fisica.guardaPulo>p2.fisica.guardaPulo);
ok(p1.fases.every(f=>!f.mapa.join('').includes('E')));ok(p2.fases.some(f=>f.mapa.join('').includes('E')));ok(p3.perfisJogo.selecao.length===2);
ok(p3.perfisJogo.snapshotRuntime.regras.vidas===p3.regras.vidas);ok(p3.perfisJogo.semente===77);ok(p1.id!==p2.id);
const g1=Motor.criar(null,p1,{headless:true,semSom:true,robo:()=>({dir:true})}),g2=Motor.criar(null,p2,{headless:true,semSom:true,robo:()=>({dir:true})});
ok(g1.estado.vidas===p1.regras.vidas&&g2.estado.vidas===p2.regras.vidas);
for(let k=0;k<15;k++){g1.passo();g2.passo();}ok(g1.estado.j.vx===p1.fisica.vel&&g2.estado.j.vx===p2.fisica.vel&&g1.estado.j.vx!==g2.estado.j.vx,'actual runtime changed velocity');
const pt=P.createProject(compose([sel('desafio_tempo')]),engines,{semente:77});ok(pt.regras.tempo>0&&p1.regras.tempo===0);
let outcomes=[];
for(const base of Object.keys(P.BASES)){
 const c=compose([sel('cozy',35,1),sel('estrategia',65,2)],base);
 const p=P.createProject(c,engines,{semente:77});
 if(p.mechanics){ok(M.create(p.mechanics.type,p.mechanics.config).state.vidas===1);ok(p.mechanics.config&&p.perfisJogo.snapshotRuntime.mechanics.type===base);}
 else if(base==='3d'){ok(W.create(p).state.vidas===p.regras.vidas);}
 else{ok(A.inspect(p).ok);ok(Motor.criar(null,p,{headless:true,semSom:true}).estado.vidas===p.regras.vidas);}
 ok(p.perfisJogo.selecao.length===2);
 outcomes.push({base,profile:p.perfisJogo.selecao.length,config:p.mechanics?.type||p.regras});
}
for(const base of ['voo','caixas','linha','engrenagens','misterio','lancamento']){
 const a=P.createProject(compose([sel('cozy')],base),engines,{semente:77}),b=P.createProject(compose([sel('precisao')],base),engines,{semente:77});
 ok(JSON.stringify(a.mechanics.config)!==JSON.stringify(b.mechanics.config),'variant '+base);
}
let c=P.emptyCatalog();const draft=JSON.parse(JSON.stringify(profile[0]));draft.id='custom_my';draft.nome='Personalizado';c=P.upsert(c,draft);ok(c.revisao===1&&c.perfis[0].revisao===1);draft.axes.desafio=12;c=P.upsert(c,draft);ok(c.revisao===2&&c.perfis[0].revisao===2);assert.throws(()=>P.upsert(c,draft));checks++;ok(p1.perfisJogo.selecao[0].perfil.revisao===1);
const before=JSON.stringify(c);assert.throws(()=>P.upsert(c,{...draft,id:'acao'}));checks++;ok(JSON.stringify(c)===before);
console.log(JSON.stringify({checks,profiles:profile.length,bases:Object.keys(P.BASES).length,outcomes,comparison:{cozy:{vidas:p1.regras.vidas,vel:p1.fisica.vel,phases:p1.fases.length},precisao:{vidas:p2.regras.vidas,vel:p2.fisica.vel,phases:p2.fases.length},mix:{vidas:p3.regras.vidas,vel:p3.fisica.vel,phases:p3.fases.length}}},null,2));


