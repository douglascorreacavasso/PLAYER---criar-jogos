'use strict';
// Mapa do jogo, camadas, partículas, animação, ajustes por inimigo e exportação do jogo inteiro.
const assert=require('node:assert'),fs=require('node:fs'),path=require('node:path'),web=path.join(__dirname,'../web');
for(const f of ['generos','blocos_run','jogo_extra','motor','engines/cain_r19_creative_briefs'])require(path.join(web,f+'.js'));
globalThis.CAIN_CREATIVE=globalThis.CAIN_CREATIVE||require('../web/engines/cain_r19_creative_briefs.js');
const {Motor,PlayerFluxo:F,PlayerAnimacao:N,PlayerParticulas:Q,Generos}=globalThis,E=require('../web/engines/game_export.js'),A=require('../web/engines/gameplay_audit.js');
const p=Generos.projetoDe('plataforma',{},{nome:'Teste',semente:3});p.fases=[{nome:'Um',mapa:['P.F','###']},{nome:'Dois',mapa:['P..F','####']}];p.mapaJogo=F.mapaPadrao(p);
assert.deepStrictEqual(F.conferir(p),[]);
const quebrado=JSON.parse(JSON.stringify(p));quebrado.mapaJogo.ligacoes=quebrado.mapaJogo.ligacoes.filter(l=>l.para!=='fase2');assert(F.conferir(quebrado).length>0);assert(F.conferir({...p,mapaJogo:{telas:[],ligacoes:[]}}).length);
// joga do começo ao fim, sem tela
let fim=null;const j=F.jogar(null,p,{headless:true,aoFim:r=>{fim=r;}});j.iniciar();assert.strictEqual(j.tela.id,'inicio');j.seguir();
(async()=>{
 for(const id of ['fase1','fase2']){assert.strictEqual(j.tela.id,id);for(let k=0;k<600&&!j.jogo.estado.fim;k++){j.jogo.entrada.dir=true;j.jogo.passo();}assert(j.jogo.estado.fim.venceu);await new Promise(r=>setTimeout(r,5));}
 assert.strictEqual(j.tela.id,'fim');assert(fim.venceu);j.parar();
 // animação: volta ao começo sem salto e passa pelo meio
 const an={dur:1,chaves:[{t:0,larg:1,altura:1,giro:0,alt:0},{t:.5,larg:1,altura:1,giro:90,alt:1}]};assert.strictEqual(N.valor(an,.5).giro,90);assert.strictEqual(N.valor(an,.25).giro,45);assert(Math.abs(N.valor(an,.9999).giro)<.1);assert.strictEqual(N.valor(null,1).larg,1);
 assert.strictEqual(Q.soltar({n:9999},0,0).length,80);assert.strictEqual(Q.soltar({n:'x',vida:'x'},0,0)[0].total,.7);
 // inimigo com 2 golpes, inimigo que persegue e regra só da fase
 const q={...p,mapaJogo:undefined,fases:[{mapa:['..........','P....E...F','##########'],objetos:{'5,1':{comp:'perseguir',vel:100,vida:2}},regras:{vidas:7}}]},m=Motor.criar(null,q,{headless:true});assert.strictEqual(m.estado.vidas,7);const e=m.estado.inimigos[0],x0=e.x;for(let k=0;k<20;k++)m.passo();assert(e.x<x0-20&&e.vida===2);
 m.estado.j.inv=9;m.estado.tiros.push({x:e.x+3,y:e.y+5,vx:0});m.passo();assert(e.vivo&&e.vida===1);for(let k=0;k<25;k++)m.passo();m.estado.tiros.push({x:e.x+3,y:e.y+5,vx:0});m.passo();assert(!e.vivo);
 // exporta todas as fases e recusa mapa quebrado e som de fora
 const fontes=x=>Object.fromEntries(E.required(x).map(n=>[n,fs.readFileSync(path.join(web,n),'utf8')])),deps={audit:A,world:null},r=E.build(p,fontes(p),deps);assert.strictEqual(r.project.fases.length,2);assert(r.project.mapaJogo&&!r.warnings.some(w=>/Somente a fase/.test(w)));
 assert.throws(()=>E.build(quebrado,fontes(p),deps),/Mapa do jogo/);assert.throws(()=>E.build({...p,sons:{arquivos:{moeda:'https://exemplo.org/a.mp3'}}},fontes(p),deps),/Som inválido/);
 assert.strictEqual(E.project({...p,mapaJogo:undefined},deps).project.fases.length,1);
 console.log('jogo inteiro ok');
})().catch(e=>{console.error(e);process.exit(1);});
