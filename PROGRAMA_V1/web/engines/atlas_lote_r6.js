/* PLAYER Atlas R6: four original silent puzzle games; no external assets. */
(function (root,factory) {
  const api=factory(); if(typeof module==='object'&&module.exports)module.exports=api; else root.AtlasR6=api;
})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const catalog=Object.freeze({
 'WEB-052':{title:'Relé de Cristal',desc:'Empurre o cristal para a base usando o relé espacial; o cristal atravessa o relé, você não. Use setas ou botões. 18 passos.'},
 'NEW-038':{title:'Travessia das Cinco Vigas',desc:'Monte cinco vãos respeitando a carga de cada um e o orçamento. O teste é um modelo de jogo abstrato, não uma simulação de engenharia.'},
 'CARD-018':{title:'Faróis de Sinal',desc:'Dois jogadores locais alternam. O observador vê a sequência, escolhe uma pista verdadeira, passa o turno e o operador escolhe o sinal. Quatro erros encerram a missão.'},
 'CARD-021':{title:'Galeria de Ecos',desc:'Observe o painel de formas, esconda-o, então encontre a composição idêntica. Três acertos para vencer; dois erros encerram o jogo.'}
});
const ids=Object.keys(catalog), directions={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const tiles=[['círculo','azul'],['triângulo','ouro'],['quadrado','azul'],['círculo','ouro'],['triângulo','azul'],['quadrado','ouro']];
const loads=[2,3,2,4,2], materials=[{name:'Vazio',strength:0,cost:0},{name:'Madeira',strength:2,cost:2},{name:'Treliça',strength:3,cost:3},{name:'Aço',strength:4,cost:4}];
const walls=new Set(['4,1','4,2','4,4','4,5','2,4','6,1']);
function seq(seed,n,max){let x=seed>>>0;const a=[]; for(let i=0;i<n;i++){x=(Math.imul(x,1664525)+1013904223)>>>0;a.push((x>>>8)%max);}return a;}
function create(id,seed=1){
 if(!ids.includes(id)||!Number.isSafeInteger(seed)||seed<0||seed>4294967295) throw Error('jogo ou semente inválida');
 const s={id,seed,status:'playing',turns:0};
 if(id==='WEB-052')Object.assign(s,{player:[1,2],crate:[2,2],moves:0});
 else if(id==='NEW-038')Object.assign(s,{spans:[0,0,0,0,0],budget:13,reason:''});
 else if(id==='CARD-018')Object.assign(s,{targets:seq(seed,4,6),round:0,errors:0,phase:'observer',clue:null});
 else Object.assign(s,{round:0,score:0,errors:0,phase:'observe'});
 return s;
}
function copy(s){return JSON.parse(JSON.stringify(s));}
const eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];
function free(p){return p[0]>=0&&p[0]<8&&p[1]>=0&&p[1]<6&&!walls.has(p.join(','));}
function gallery(s){const target=seq((s.seed+s.round*89)>>>0,3,6);const variants=[target.slice(),target.slice(),target.slice(),target.slice()];variants[1][0]=(target[0]+1)%6;variants[2][1]=(target[1]+2)%6;variants[3][2]=(target[2]+3)%6;const offset=seq((s.seed+s.round*7)>>>0,1,4)[0];return {target,options:variants.slice(offset).concat(variants.slice(0,offset)),correct:(4-offset)%4};}
function transition(state,a){
 if(!state||!ids.includes(state.id)||!a||typeof a!=='object'||state.status!=='playing')return state;
 const s=copy(state), finish=(status)=>{s.status=status;return s;};
 if(s.id==='WEB-052'){
   if(a.type!=='move'||!Object.hasOwn(directions,a.direction))return state;
   let d=directions[a.direction],add=p=>[p[0]+d[0],p[1]+d[1]],p=add(s.player);
   if(!free(p))return state;
   if(eq(p,s.crate)){let c=add(s.crate); if(!free(c))return state;if(eq(c,[3,2]))c=[5,3];if(eq(c,p)||eq(c,s.player))return state;s.crate=c;}
   s.player=p;s.moves++;s.turns++;if(eq(s.crate,[6,3]))return finish('won');if(s.moves>=18)return finish('lost');
 }else if(s.id==='NEW-038'){
   if(a.type==='place'&&Number.isInteger(a.span)&&a.span>=0&&a.span<5&&Number.isInteger(a.material)&&a.material>=0&&a.material<materials.length){s.spans[a.span]=a.material;s.reason='';s.turns++;}
   else if(a.type==='test'){s.turns++;const cost=s.spans.reduce((v,i)=>v+materials[i].cost,0), weak=s.spans.findIndex((m,i)=>materials[m].strength<loads[i]);if(cost>s.budget){s.reason='Orçamento excedido';return finish('lost');}if(weak!==-1){s.reason='Falha no vão '+(weak+1);return finish('lost');}s.reason='Carga entregue';return finish('won');}
   else return state;
 }else if(s.id==='CARD-018'){
   if(s.phase==='observer'&&a.type==='clue'&&(a.category===0||a.category===1)){s.clue={category:a.category,value:tiles[s.targets[s.round]][a.category]};s.phase='operator';s.turns++;}
   else if(s.phase==='operator'&&a.type==='pick'&&Number.isInteger(a.index)&&a.index>=0&&a.index<tiles.length){
     s.turns++;if(a.index===s.targets[s.round])s.round++;else s.errors++;s.clue=null;s.phase='observer';if(s.round===4)return finish('won');if(s.errors>=4)return finish('lost');
   }else return state;
 }else{
   if(a.type==='hide'&&s.phase==='observe'){s.phase='answer';s.turns++;}
   else if(a.type==='pick'&&s.phase==='answer'&&Number.isInteger(a.index)&&a.index>=0&&a.index<4){let correct=gallery(s).correct;s.turns++;s.round++;if(a.index===correct)s.score++;else s.errors++;s.phase='observe';if(s.score===3)return finish('won');if(s.errors===2)return finish('lost');}
   else return state;
 }
 return s;
}
function restore(id,record){try{
 if(!record||record.version!==1||record.id!==id||!Array.isArray(record.actions)||record.actions.length>2000)return null;
 let s=create(id,record.seed);
 for(const a of record.actions){let next=transition(s,a);if(next===s)return null;s=next;}
 return s;
}catch{return null;}}
return Object.freeze({catalog,ids,create,transition,restore,gallery,tiles,loads,materials,walls:Array.from(walls)});
});
