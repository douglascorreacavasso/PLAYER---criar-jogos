/* PLAYER Atlas R8 — original, silent, zero third-party assets. */
(function(G,F){const A=F();if(typeof module==='object'&&module.exports)module.exports=A;else G.AtlasR8=A;})(globalThis,function(){
'use strict';
const catalog=Object.freeze({
 'CARD-023':{title:'Correio das Ilhas',desc:'Entregue três envelopes nos portos por ordem, jogando cartas de navegação. Reabasteça o baralho apenas com a carta Maré; 11 turnos.'},
 'CARD-029':{title:'Conselho da Aurora',desc:'Investigue os quatro emissários e forme uma dupla confiável para duas missões. Cada teste consome uma ficha; um erro de nomeação derruba a missão. Duas missões certas vencem.'},
 'WEB-013':{title:'Circuito das Três Praças',desc:'Comande uma equipe civil para dominar praças por turnos. Distribua equipes, conquiste duas ou três praças e acumule dez pontos até a sétima rodada. Rivais têm estratégia determinística.'},
 'GAP-001':{title:'Estação de Vidro',desc:'Explore a estação vista de cima, recolha os dois módulos e chegue à saída. Evite a sentinela móvel; 24 movimentos. Sem combate.'}
});
const ids=Object.keys(catalog),cardMoves=[1,2,-1],ports=['Píer','Farol','Mercado','Estaleiro','Arquivo','Jardim'];
const directions={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const crew=['Íris','Lume','Nilo','Vega'];
const walls=['2,1','2,2','2,3','4,1','4,2','4,4'];
const cells=[[1,3],[5,3]],exit=[6,4],patrol=[[3,0],[3,1],[3,2],[3,3],[3,4],[3,3],[3,2],[3,1]];
const mod=(a,n)=>((a%n)+n)%n,eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];
function rng(seed,n){let x=seed>>>0,a=[];for(let i=0;i<n;i++){x=(Math.imul(x,1664525)+1013904223)>>>0;a.push(x>>>8);}return a;}
function create(id,seed=1){
 if(!ids.includes(id)||!Number.isSafeInteger(seed)||seed<0||seed>4294967295)throw Error('jogo/semente inválidos');
 const s={id,seed,status:'playing',turns:0};
 if(id==='CARD-023')Object.assign(s,{port:0,targets:[2,4,5],delivered:0,cards:[2,2,2],tide:2});
 if(id==='CARD-029')Object.assign(s,{round:0,revealed:{},selected:[],tokens:3,feedback:''});
 if(id==='WEB-013')Object.assign(s,{lanes:[0,0,0],allocation:[0,0,0],score:0,rival:0,history:[]});
 if(id==='GAP-001')Object.assign(s,{pos:[0,0],collected:[],patrolIndex:0});
 return s;
}
function trusted(s){const a=rng((s.seed+s.round*97)>>>0,2)[0]%4,b=mod(a+1+rng((s.seed+s.round*97)>>>0,2)[1]%3,4);return [a,b].sort((x,y)=>x-y);}
function opponent(s){const v=rng((s.seed+s.turns*31)>>>0,3);const first=v[0]%3,second=mod(first+1+v[1]%2,3);const a=[0,0,0];a[first]=2;a[second]=1;return a;}
function transition(old,a){
 if(!old||!ids.includes(old.id)||old.status!=='playing'||!a||typeof a!=='object')return old;
 const s=JSON.parse(JSON.stringify(old)),end=status=>{s.status=status;return s;};
 if(s.id==='CARD-023'){
   if(a.type==='sail'&&Number.isInteger(a.index)&&a.index>=0&&a.index<3&&s.cards[a.index]>0){s.cards[a.index]--;s.port=mod(s.port+cardMoves[a.index],6);}
   else if(a.type==='deliver'&&s.port===s.targets[s.delivered])s.delivered++;
   else if(a.type==='tide'&&s.tide>0){s.cards=[2,2,2];s.tide--;}
   else if(a.type==='wait'){}else return old;
   s.turns++;if(s.delivered===3)return end('won');if(s.turns>=11)return end('lost');
 }else if(s.id==='CARD-029'){
   if(a.type==='inspect'&&Number.isInteger(a.index)&&a.index>=0&&a.index<4&&s.tokens>0&&!Object.hasOwn(s.revealed,a.index)){s.tokens--;s.revealed[a.index]=trusted(s).includes(a.index);s.turns++;}
   else if(a.type==='select'&&Number.isInteger(a.index)&&a.index>=0&&a.index<4){if(s.selected.includes(a.index))s.selected=s.selected.filter(x=>x!==a.index);else if(s.selected.length<2)s.selected.push(a.index);else return old;}
   else if(a.type==='send'&&s.selected.length===2){s.turns++;if(s.selected.slice().sort((x,y)=>x-y).join(',')!==trusted(s).join(',')){s.feedback='A dupla não era confiável';return end('lost');}s.round++;s.feedback='Missão cumprida';if(s.round===2)return end('won');s.selected=[];s.revealed={};s.tokens=3;}
   else return old;
 }else if(s.id==='WEB-013'){
   if(a.type==='allocate'&&Number.isInteger(a.lane)&&a.lane>=0&&a.lane<3&&Number.isInteger(a.delta)&&Math.abs(a.delta)===1){if(s.allocation[a.lane]+a.delta<0||s.allocation.reduce((x,y)=>x+y,0)+a.delta>5)return old;s.allocation[a.lane]+=a.delta;}
   else if(a.type==='advance'){
      const rival=opponent(s);s.lanes=s.lanes.map((v,i)=>Math.max(-2,Math.min(2,v+s.allocation[i]-rival[i])));
      const own=s.lanes.filter(v=>v>0).length,other=s.lanes.filter(v=>v<0).length;
      s.score+=own;s.rival+=other;s.history.push({own,other,allocation:s.allocation.slice(),rival});s.turns++;s.allocation=[0,0,0];
      if(s.score>=10&&s.score>s.rival)return end('won');if(s.rival>=10&&s.rival>=s.score||s.turns>=7)return end('lost');
   }else return old;
 }else{
   if(a.type!=='move'||!Object.hasOwn(directions,a.direction))return old;
   const d=directions[a.direction],p=[s.pos[0]+d[0],s.pos[1]+d[1]];
   if(p[0]<0||p[0]>=7||p[1]<0||p[1]>=5||walls.includes(p.join(',')))return old;
   const before=patrol[s.patrolIndex];s.patrolIndex=mod(s.patrolIndex+1,patrol.length);const after=patrol[s.patrolIndex];s.turns++;s.pos=p;
   if(eq(p,before)||eq(p,after))return end('lost');
   cells.forEach((c,i)=>{if(eq(p,c)&&!s.collected.includes(i))s.collected.push(i);});
   if(eq(p,exit)&&s.collected.length===2)return end('won');if(s.turns>=24)return end('lost');
 }
 return s;
}
function restore(id,r){try{if(!r||r.version!==1||r.id!==id||!Array.isArray(r.actions)||r.actions.length>2000)return null;let s=create(id,r.seed);for(const a of r.actions){const n=transition(s,a);if(n===s)return null;s=n;}return s;}catch{return null;}}
return Object.freeze({catalog,ids,create,transition,restore,ports,cardMoves,crew,trusted,opponent,walls,cells,exit,patrol});
});
