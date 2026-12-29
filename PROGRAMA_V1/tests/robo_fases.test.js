'use strict';
// O robô acha caminho nas fases de lado, a prova é uma jogada repetida do zero, e ele reconhece fase impossível.
const assert=require('node:assert'),path=require('node:path'),web=path.join(__dirname,'../web');
for(const f of ['generos','blocos_run','jogo_extra','motor','robo'])require(path.join(web,f+'.js'));
const {Generos:G,Motor,PlayerRobo:R,PlayerBichos:B}=globalThis,jogo=p=>()=>Motor.criar(null,JSON.parse(JSON.stringify(p)),{headless:true,semSom:true});
let venceu=0;for(let s=1;s<=12;s++){const p=G.projetoDe('plataforma',{dificil:s%2===0},{semente:s*991}),r=R.procurar(jogo(p));if(!r.entradas)continue;const e=R.repetir(jogo(p),r.entradas).estado;assert(e.fim.venceu&&e.vidas>=p.regras.vidas,'a repetição tem de vencer sem perder vida');venceu++;}
assert(venceu>=11,'fases do gerador: '+venceu+'/12');
const base=G.projetoDe('plataforma',{},{semente:1}),impossivel={...base,fases:[{nome:'x',mapa:['............','............','............','P..........F','###......###']}]};impossivel.fases[0].mapa=['P'+'.'.repeat(28)+'F','##'+'.'.repeat(26)+'##'];const r=R.procurar(jogo(impossivel));assert(!r.entradas&&/coluna/.test(r.motivo)&&r.quedas.length);
// leitura da história
const h=G.lerRegras('Era uma vez um gato que pega 10 moedas e foge dos cachorros');assert.deepStrictEqual(h.meta,{tipo:'moedas',n:10});assert.strictEqual(h.vilao,'cachorros');assert.strictEqual(G.lerRegras('Um gato foge da prisão').vilao,undefined);
assert.strictEqual(G.lerRegras('um pinguim amarelo').cenario,undefined);assert(!G.lerRegras('vários gatos').agua);assert.strictEqual(G.identificar('um gato que pula nos telhados')[0].id,'plataforma');
for(const [w,t] of [['cachorros','cachorro'],['lobas','lobo'],['meninas','menina'],['dragões','dragao'],['pinguins','pinguim'],['cadeira',''],['','']])assert.strictEqual(B.tipoDe(w),t,w);
console.log('robô e história ok');
