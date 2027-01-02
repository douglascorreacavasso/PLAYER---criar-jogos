const Trilha18=(()=>{
 const node=typeof module==='object',M=node?require('./neblina'):globalThis,L=node?require('./lavra'):globalThis;
 const food=(node?require('../data/memoria_neblina'):MemoriaNeblina).estudo.racao;
 const levels=[
  ['Primeira noite','Prepare a casa e o fogo antes da noite.',26,29,15,'0001001','Bosque de outono'],
  ['Outra margem','Abra a mina de cobre e sinalize para o resgate.',27,28,16,'0101001','Vale das araucárias'],
  ['Frente fria','Proteja o acampamento da neve e peça resgate.',34,31,25,'0111011','Serra gelada'],
  ['Pedreira vermelha','Instale a perfuratriz e use a produção para erguer a torre.',31,34,21,'0000100','Cânion de cobre'],
  ['Vigia da mata','Reconstrua a vila e acenda a torre na margem leste.',45,36,31,'0110110','Mata das chuvas']
 ];
 const sites=[['Campo',-6,0],['Lenha',-13,-7],['Pedra',-13,7],['Fibra',0,-7],['Ração',0,7],['Ponte',3,0],['Depósito',12,-7],['Sinal',12,7],['Margem',8,0],['Cobre',13,0],['Casa',-6,-3.45]];
 const edges=[[0,1],[0,2],[0,3],[0,4],[0,5],[8,6],[8,7],[8,9],[0,10]];
 function layout(id){
  const a=sites.map(r=>r.slice());
  const order=[[1,2,3,4],[2,4,1,3],[4,1,2,3],[3,2,4,1],[2,3,1,4]][id];
  order.forEach((n,i)=>a[i+1]=[sites[i+1][0],...sites[n].slice(1)]);
  if(id%2){a[6][2]=7;a[7][2]=-7}
  return a;
 }
 const names=['Lenha','Pedra','Fibra','Cobre'];
 // name, materials, site, effect, prerequisites
 const items=[
  ['Lenha',null,1,'O machado dobra a coleta.'],['Pedra',null,2,'À mão +1, picareta +3, máquina +6.'],
  ['Fibra',null,3,'Use nas amarras e na capa.'],['Ração',null,4,'Recupera 8 de energia uma vez.'],
  ['Depósito',null,6,'Contém 2 lenhas, 2 pedras e 1 fibra.',[9]],
  ['Machado',[1,1,0,0],-1,'Corta quatro lenhas por vez.'],['Capa',[0,0,2,0],-1,'Poupa um ponto de calor por ação.'],
  ['Telhado',[2,0,1,0],10,'Conclui a casa e protege o fogo.',[15]],
  ['Fogueira',[2,2,0,0],0,'Recupera 8 de calor. Chuva apaga fogo sem casa.'],
  ['Ponte',[4,0,1,0],5,'Libera o depósito e a mina.'],
  ['Sinal',[2,2,1,1],7,'Chama a equipe de resgate.',[9]],
  ['Cobre',null,9,'Extraia o minério com a picareta.',[9,12]],
  ['Picareta',[1,1,1,0],-1,'Triplica a pedra e libera o cobre.'],
  ['Perfuratriz',[2,3,0,2],2,'Extrai 6 pedras e produz 1 extra por turno.',[12]],
  ['Base',[1,1,0,0],10,'Etapa 1 de 3 · Fundação de pedra.'],
  ['Paredes',[3,0,1,0],10,'Etapa 2 de 3 · Paredes, porta e janelas.',[14]],
  ['Torre',[3,12,2,2],7,'Instala o farol de emergência.',[13,9]]
 ];
 const goals=[[14,15,7,8],[12,9,10],[6,14,15,7,8,9,10],[12,9,13,16],[14,15,7,8,13,16]];
 const gather=[0,1,2,11,3,4],recipes=[5,6,12,13,14,15,7,8,9,10,16];
 function start(id){
  const [name,story,energy,heat,limit,pattern,biome]=levels[id];
  return {id,name,story,energy,heat,limit,biome,weather:pattern.repeat(5).slice(0,limit),turn:0,pos:0,bag:[0,0,0,0],made:[],taken:[],status:'play',msg:story};
 }
 const rain=s=>s.weather[s.turn]==='1';
 const has=(s,k)=>s.made.includes(k);
 const tool=s=>has(s,13)?1:has(s,12)?.5:0;
 const yieldOf=(s,k)=>k===1?L.extracao({tool:tool(s),stock:s.bag[1]/16}).amount:Math.min(16-s.bag[names.indexOf(items[k][0])],k===0&&has(s,5)?4:2);
 function path(s,to){
  const route=i=>i===8?[8,5,0]:[6,7,9].includes(i)?[i,8,5,0]:i?[i,0]:[0];
  const p=route(s.pos),q=route(to);
  while(p.length>1&&q.length>1&&p.at(-2)===q.at(-2)){p.pop();q.pop()}
  return p.concat(q.reverse().slice(1));
 }
 function plan(s,k){
  if(s.status!=='play')return {error:'Expedição encerrada.'};
  if(!Number.isInteger(k)||!items[k])return {error:'Ação inválida.'};
  const [name,cost,site,,deps=[]]=items[k],to=site<0?s.pos:site;
  const missing=deps.filter(i=>!has(s,i));
  if(missing.length)return {error:'Antes, faça '+missing.map(i=>items[i][0]).join(' e ')+'.',missing};
  if(has(s,k)||s.taken.includes(k))return {error:'Já concluído.'};
  if(k===8&&!has(s,7)&&rain(s))return {error:'Chuva. Conclua a casa primeiro.'};
  const bag=s.bag.slice();
  if(cost){
   const checks=cost.map((n,i)=>M.craft({stock:bag[i]/16,need:n/16}));
   const lacks=checks.map((a,i)=>a.missing?a.missing+' '+names[i]:'').filter(Boolean);
   if(lacks.length)return {error:'Falta '+lacks.join(' e ')+'.'};
   checks.forEach((a,i)=>bag[i]=a.left);
  }else if(k===4)[2,2,1].forEach((v,i)=>bag[i]=Math.min(16,bag[i]+v));
  else if(k!==3){
   const amount=yieldOf(s,k);if(!amount)return {error:'Mochila cheia para este material.'};
   bag[names.indexOf(name)]+=amount;
  }
  const route=path(s,to),energy=1+Math.floor((route.length-1)/2);
  const cover=Math.min(1,(has(s,6)?.5:0)+([0,10].includes(to)&&has(s,7)?1:0));
  const cold=M.exposure({rain:+rain(s),cover}).cold;
  return {route,to,bag,energy,cold};
 }
 function act(s,k){
  const a=plan(s,k);if(a.error)return false;
  const before=s.bag,automatic=has(s,13)&&a.bag[1]<16;
  s.bag=a.bag;s.energy-=a.energy;s.heat-=a.cold;s.pos=a.to;
  if(items[k][1])s.made.push(k);
  if(k===3||k===4)s.taken.push(k);
  if(k===3&&s.energy>=0)s.energy+=food;
  if(k===8&&s.heat>0)s.heat+=8;
  const changes=s.bag.map((n,i)=>n>before[i]?'+'+(n-before[i])+' '+names[i]:'').filter(Boolean);
  s.msg=k===3?'Ração · +8 energia':items[k][1]?items[k][0]+' ✓ '+items[k][3]:changes.join(' · ');
  if(automatic){s.bag[1]++;s.msg+=' · Máquina +1 pedra'}
  if(rain(s)&&has(s,8)&&!has(s,7)){
   s.made.splice(s.made.indexOf(8),1);s.msg+=' · A chuva apagou a fogueira.';
  }
  s.turn++;
  if(s.heat<=0||s.energy<0){s.status='lost';s.msg=s.heat<=0?'Frio extremo. Antecipe a capa ou o fogo.':'Energia esgotada. Busque a ração mais cedo.'}
  else if(goals[s.id].every(i=>has(s,i))){s.status='won';s.msg=['A casa está pronta e o fogo está protegido.','A equipe avistou seu sinal.','A família chegou ao abrigo.','O farol ilumina a pedreira.','A vila está segura.'][s.id]}
  else if(s.turn>=s.limit){s.status='lost';s.msg='Anoiteceu. Tente uma rota mais curta.'}
  return true;
 }
 return {start,plan,act,levels,goals,sites,edges,layout,items,names,rain,gather,recipes,yieldOf,has,path};
})();
if(typeof module==='object')module.exports=Trilha18;
