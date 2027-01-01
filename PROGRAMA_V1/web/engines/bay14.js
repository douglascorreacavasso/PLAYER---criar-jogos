const Bay14=(()=>{
 const formulas=typeof module==='object'?require('./alameda'):globalThis;
 const modes=[
  ['Primeiro bairro',8,150,'As famílias do cais precisam de moradia. Acolha 80 pessoas e mantenha as contas em dia.','O primeiro bairro abriu as portas. As famílias do cais já têm um endereço.'],
  ['Duas margens',10,185,'A balsa não dá mais conta. Construa uma ponte e acolha 40 dos 100 moradores na margem leste.','A balsa voltou a fazer passeios. Os dois bairros agora dividem a mesma avenida.'],
  ['Jardins da baía',12,198,'A chuva aumenta a cada trimestre. Chegue ao fim do ano com 100 habitantes e sem alagamentos.','A chuva passou. Os jardins protegeram a cidade e o cais voltou a funcionar.']
 ];
 const tools=[
 ['Rua',6,'Estenda a rede. Cruzar o rio custa 28.'],
 ['Moradia',20,'Abriga 20 pessoas com água e trabalho.'],
 ['Mercado',26,'Gera trabalho para 60 moradores.'],
 ['Água',30,'Abastece 60 pessoas a até 5 ruas.'],
 ['Jardim',14,'Absorve 3 pontos de chuva e atrai famílias.'],
 ['Demolir',0,'Recupere metade do custo. Confira as conexões.']
 ];
 const cells=Array.from({length:54},(_,i)=>i),col=i=>i%9,row=i=>Math.floor(i/9);
 const near=cells.map(i=>cells.filter(j=>(!river(i)||!river(j))&&Math.abs(row(j)-row(i))+Math.abs(col(j)-col(i))===1));
 function river(i){return col(i)===5}
 const label=i=>String.fromCharCode(65+col(i))+(1+row(i));
 const price=(k,i)=>k===0&&river(i)?28:tools[k][1];
 function start(m=0){
  const map=cells.map(i=>[27,28,29,30,31,20,21].includes(i)?0:i===19?6:[36,12].includes(i)?1:i===37?2:i===11?3:i===39?4:-1);
  const s={m,map,cash:modes[m][2],month:1,pop:40,state:'play',msg:modes[m][3],loss:0};
  return s;
 }
 function network(map,seeds){
  const paths={},queue=[...new Set(seeds)];
  for(const i of queue)paths[i]=[i];
  for(const i of queue)for(const j of near[i])if(map[j]===0&&!paths[j]){
   paths[j]=paths[i].concat(j);queue.push(j);
  }
  return paths;
 }
 function survey(s){
  const {map}=s,roads=network(map,[27]);
  const served=i=>near[i].some(n=>roads[n]);
  const active=k=>cells.filter(i=>map[i]===k&&served(i));
  const pumps=active(3),parks=active(4),markets=active(2);
  const water=network(map,pumps.flatMap(i=>near[i].filter(n=>roads[n])));
  const houses=active(1).filter(i=>near[i].some(j=>water[j]?.length<=6));
  const east=houses.filter(i=>col(i)>5).length;
  const {capacity}=formulas.settlement({housing:houses.length/60,supply:Math.min(60,pumps.length*3)/60});
  const jobs=markets.length*3,limit=Math.min(capacity,jobs)*20;
  const rain=s.m===2?3+Math.floor((s.month-1)/3)*2+Math.max(0,houses.length-2):Math.max(0,houses.length-2);
  const {excess}=formulas.drainage({rain:Math.min(60,rain)/60,green:Math.min(60,parks.length*3)/60});
  const residents=Math.max(0,Math.min(limit,s.pop+(parks.length?20:10))-excess*5);
  const income=Math.floor(residents/4)+Math.min(markets.length,Math.ceil(residents/60))*4;
  const costs=map.filter(x=>x===0).length+map.filter(x=>x===3).length*3+map.filter(x=>x===4).length+excess*4;
  const net=income-costs;
  const issues=cells.filter(i=>map[i]===0?!roads[i]:map[i]===1?!houses.includes(i):map[i]>1&&map[i]<6&&!served(i));
  return {roads,water,houses,east,parks,markets,pumps,jobs,limit,rain,excess,residents,income,costs,net,issues};
 }
 function reason(s,i,k,info=survey(s)){
  if(s.state!=='play'||!cells.includes(i)||!Number.isInteger(k)||!tools[k])return 'Ação indisponível.';
  if(k===5){
   if([19,27].includes(i))return 'A prefeitura e a entrada oeste são permanentes.';
   if(s.map[i]<0)return 'Esse terreno já está livre.';
   return '';
  }
  if(s.map[i]!==-1)return 'Terreno ocupado. Use a ferramenta Demolir.';
  if(river(i)&&(k!==0||![2,3,4].includes(row(i))))return 'Use Rua para construir uma ponte nas linhas 3, 4 ou 5.';
  if(price(k,i)>s.cash)return 'Falta verba. Confira o saldo previsto e avance um mês.';
  if(!near[i].some(j=>info.roads[j]&&(!(river(i)||river(j))||row(i)===row(j))))return 'Ligue este lote à rede por uma rua vizinha.';
  return '';
 }
 function build(s,i,k){
  const issue=reason(s,i,k);
  if(issue)return false;
  const old=s.map[i];
  s.cash+=k===5?Math.floor(price(old,i)/2):-price(k,i);
  s.map[i]=k===5?-1:k;
  const q=survey(s);
  s.msg=label(i)+' · '+(k===5?'Demolição concluída':river(i)?'Ponte inaugurada':tools[k][0]+' em operação')+'.';
  if(q.issues.length)s.msg='Verifique acesso e água em '+q.issues.map(label).join(', ')+'.';
  else if(q.houses.length>q.jobs)s.msg='Faltam empregos. Construa outro mercado.';
  else if(q.houses.length>q.pumps.length*3)s.msg='Reservatórios lotados. Instale outra estação de água.';
  return true;
 }
 function next(s){
  if(s.state!=='play')return false;
  const q=survey(s),mode=modes[s.m];
  s.cash+=q.net;s.pop=q.residents;s.loss+=q.excess;
  const ready=s.pop>=(s.m?100:80)&&q.net>=0&&!q.issues.length&&!q.excess&&
    (s.m!==1||q.east>=2)&&(s.m!==2||s.month===12);
  if(ready){s.state='won';s.msg=mode[4]}
  else if(s.cash<0||s.month===mode[1]){s.state='lost';s.msg=s.cash<0?'O caixa ficou negativo. Desfaça a última decisão.':'O prazo acabou. Revise as metas e tente de novo.'}
  else{
   s.month++;
   s.msg=q.excess?'Alagamentos afastaram famílias. Plante jardins de chuva.':s.m===2&&s.month%3===1?'Frente fria à vista. Confira a drenagem.':s.pop===q.limit?'Para crescer, amplie casas, água e empregos.':'Novas famílias estão chegando ao cais.';
  }
  return true;
 }
 return {modes,tools,cells,near,col,row,river,label,price,start,survey,reason,build,next};
})();
if(typeof module==='object')module.exports=Bay14;
