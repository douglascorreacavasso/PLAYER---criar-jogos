const Trilha18=(()=>{
 const node=typeof module==='object',M=node?require('./neblina'):globalThis;
 const food=(node?require('../data/memoria_neblina'):MemoriaNeblina).estudo.racao;
 const levels=[
  ['Primeira noite','A neblina fechou a serra. Monte o abrigo e acenda a fogueira no acampamento.',16,18,9,'000101100'],
  ['Outra margem','A cheia levou a passagem. Faça o machado, reconstrua a ponte e erga o sinal de resgate.',22,19,12,'010110011010'],
  ['Frente fria','Uma família espera ajuda. Prepare abrigo e fogo, reconstrua a ponte e monte o sinal antes da tempestade.',19,21,17,'01110111011101110']
 ];
 const sites=[['Campo',-6,0],['Lenha',-13,-7],['Pedra',-13,7],['Fibra',0,-7],['Ração',0,7],['Ponte',3,0],['Depósito',12,-7],['Sinal',12,7],['Margem',8,0]];
 const names=['lenha','pedra','fibra'];
 const recipes=[
  ['Machado',[1,1,0],-1,'Dobra a coleta de lenha.'],
  ['Capa',[0,0,2],-1,'Evita uma perda de calor por ação.'],
  ['Abrigo',[3,0,2],0,'Protege o campo da chuva.'],
  ['Fogueira',[2,2,0],0,'Recupera 8 de calor.'],
  ['Ponte',[4,0,1],5,'Abre a outra margem.'],
  ['Sinal',[2,2,1],7,'Chama a equipe de resgate.']
 ];
 const goals=[[2,3],[0,4,5],[2,3,4,5]];
 function start(id){
  const [name,story,energy,heat,limit,weather]=levels[id];
  return {id,name,story,energy,heat,limit,weather,turn:0,pos:0,bag:[0,0,0],made:[],taken:[],status:'play',msg:story};
 }
 const rain=s=>s.weather[s.turn]==='1';
 // All travel follows the cleared spokes. Only the bridge connects the banks.
 function path(s,to){
  const a=s.pos;
  if(a===to)return [a];
  const route=i=>i>5?[i,8,5,0]:i?[i,0]:[0];
  const p=route(a),q=route(to);
  while(p.length>1&&q.length>1&&p.at(-2)===q.at(-2)){p.pop();q.pop()}
  return p.concat(q.reverse().slice(1));
 }
 function plan(s,k){
  if(s.status!=='play')return {error:'Expedição encerrada.'};
  if(!Number.isInteger(k)||k<0||k>10)return {error:'Ação inválida.'};
  const craft=k>=5,r=recipes[k-5],to=craft?(r[2]<0?s.pos:r[2]):[1,2,3,4,6][k];
  const has=i=>s.made.includes(i);
  if(to>5&&!has(4))return {error:'Construa a ponte para cruzar o rio.'};
  if(craft&&has(k-5))return {error:'Já construído.'};
  if(!craft&&k>=3&&s.taken.includes(k))return {error:'Reserva já recolhida.'};
  if(k===8&&!has(2)&&rain(s))return {error:'A chuva apaga o fogo. Monte o abrigo primeiro.'};
  const bag=s.bag.slice();
  if(craft){
   const checks=r[1].map((n,i)=>M.craft({stock:bag[i]/16,need:n/16}));
   const miss=checks.map((a,i)=>a.missing?a.missing+' '+names[i]:'').filter(Boolean);
   if(miss.length)return {error:'Falta '+miss.join(' e ')+'.'};
   checks.forEach((a,i)=>bag[i]=a.left);
  }else if(k<3)bag[k]+=k===0&&has(0)?4:2;
  else if(k===4){bag[0]+=2;bag[1]+=2;bag[2]++}
  if(Math.max(...bag)>16)return {error:'A mochila comporta 16 de cada material.'};
  const route=path(s,to),energy=1+Math.floor((route.length-1)/2);
  const cover=Math.min(1,(has(1)?.5:0)+(to===0&&has(2)?1:0));
  const cold=M.exposure({rain:+rain(s),cover}).cold;
  return {route,to,bag,energy,cold,craft};
 }
 function act(s,k){
  const a=plan(s,k);if(a.error)return false;
  s.bag=a.bag;s.energy-=a.energy;s.heat-=a.cold;s.pos=a.to;
  if(a.craft)s.made.push(k-5);
  if(k===3||k===4)s.taken.push(k);
  if(k===3&&s.energy>=0)s.energy+=food;
  if(k===8&&s.heat>0)s.heat+=8;
  s.msg=a.craft?recipes[k-5][0]+' · '+recipes[k-5][3]:['Lenha recolhida.','Pedra recolhida.','Fibra recolhida.','Ração consumida. Energia +8.','Depósito aberto. Você recebeu 2 lenhas, 2 pedras e 1 fibra.'][k];
  if(rain(s)&&s.made.includes(3)&&!s.made.includes(2)){
   s.made.splice(s.made.indexOf(3),1);s.msg='A chuva apagou a fogueira. Monte o abrigo antes de reacender.';
  }
  s.turn++;
  if(s.heat<=0||s.energy<0){s.status='lost';s.msg=s.heat<=0?'O frio interrompeu a expedição.':'A energia acabou na trilha.'}
  else if(goals[s.id].every(i=>s.made.includes(i))){s.status='won';s.msg=['O abrigo ficou pronto antes da noite.','A equipe viu o sinal e atravessou a ponte.','A família se aqueceu enquanto o resgate chegava.'][s.id]}
  else if(s.turn>=s.limit){s.status='lost';s.msg='Anoiteceu. Tente uma rota mais curta.'}
  return true;
 }
 return {start,plan,act,levels,goals,sites,recipes,names,rain};
})();
if(typeof module==='object')module.exports=Trilha18;
