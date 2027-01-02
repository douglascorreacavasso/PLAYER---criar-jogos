const Garden15=(()=>{
 const node=typeof module==='object',M=node?require('./safra'):globalThis;
 const cycles=(node?require('../data/memoria_safra'):MemoriaSafra).estudo.ciclos;
 const crops=[['Rabanete',2,5],['Cenoura',3,8],['Tomate',5,13]];
 const modes=[
  ['Feira da vila','A ponte reabriu. Complete a primeira cesta da feira antes que o caminhão parta.',[3,2,0],0,'SRSSRS','A feira voltou à praça. A primeira cesta foi para a ponteira que reabriu o caminho.'],
  ['Verão seco','O açude está baixo. Abasteça a cozinha da escola e guarde 20 moedas para a próxima safra.',[0,3,3],20,'HHSHRSHS','A escola recebeu a colheita. O fundo de sementes está garantido.'],
  ['Festa da colheita','A festa vai reunir três povoados. Entregue uma cesta de cada cultura e junte 42 moedas.',[4,4,4],42,'SHRSHSHRHS','As três vilas dividiram a mesa e o sítio ganhou uma nova estufa.']
 ];
 const weather={S:'Sol',R:'Chuva',H:'Calor'};
 const empty=()=>({k:-1,age:0,wet:0});
 function start(m){
  const beds=Array.from({length:12},empty);
  beds[0]={k:0,age:2,wet:0};beds[1]={k:1,age:1,wet:1};beds[2]={k:2,age:2,wet:0};
  return {m,beds,day:1,energy:7,cash:[16,21,24][m],stock:[0,0,0],tank:4,pump:false,state:'play',msg:'Colha o rabanete no primeiro canteiro. Cada tarefa custa 1 de energia.'};
 }
 const today=s=>modes[s.m][4][s.day-1];
 const ready=b=>b.k>=0&&b.age===cycles[b.k];
 function result(s){
  const mode=modes[s.m];
  if(s.stock.every((n,i)=>n>=mode[2][i])&&s.cash>=mode[3]){
   s.state='won';s.msg=mode[5];
  }
 }
 function reason(s,k,i){
  if(s.state!=='play')return 'Missão encerrada.';
  if(k==='sleep')return '';
  if(k==='pump')return s.pump?'Cisterna já ampliada.':s.cash<9?'A ampliação custa 9 moedas.':'';
  if(!Number.isInteger(i)||!s.beds[i]||!Number.isInteger(k)||k<0||k>4)return 'Ação inválida.';
  if(!s.energy)return 'Sem energia. Encerre o dia para descansar.';
  const b=s.beds[i];
  if(k===4)return ready(b)?'':b.k<0?'Este canteiro está vazio.':'Ainda faltam '+(cycles[b.k]-b.age)+' dias de crescimento.';
  if(k===3)return b.k<0?'Plante primeiro.':ready(b)?'A colheita já está pronta.':today(s)==='R'?'A chuva vai regar toda a horta.':b.wet===2?'O solo já está encharcado.':!s.tank?'Sem água. Amplie a cisterna ou descanse.':'';
  return b.k>=0?'Escolha um canteiro vazio.':s.cash<crops[k][1]?'Faltam moedas para as sementes.':'';
 }
 function act(s,k,i){
  if(reason(s,k,i))return false;
  if(k==='pump'){
   s.cash-=9;s.pump=true;s.tank+=3;s.msg='Cisterna ampliada para 7 regas por dia.';return true;
  }
  if(k==='sleep'){
   if(s.day===modes[s.m][4].length){s.state='lost';s.msg='O prazo terminou. Desfaça o último dia ou tente outra estratégia.';return true}
   let dry=0,count=0;
   for(const b of s.beds){
    if(b.k<0||ready(b))continue;
    const {grows,water}=M.irrigation({rain:+(today(s)==='R'),moisture:b.wet/2});
    const {steps,loss}=M.season({stage:b.age/4,heat:+(today(s)==='H')});
    b.wet=Math.max(0,water-loss);b.age=steps+Number(grows);
    if(!grows)dry++;
    if(ready(b))count++;
   }
   s.day++;s.energy=7;s.tank=s.pump?7:4;
   s.msg=(count?count+' canteiro(s) para colher. ':'')+(dry?dry+' sem água ontem. O crescimento parou.':today(s)==='R'?'A chuva rega todos os canteiros ao anoitecer.':today(s)==='H'?'Calor forte. A água dura só um dia.':'Uma rega dura dois dias de sol.');
   return true;
  }
  const b=s.beds[i];s.energy--;
  if(k===4){
   const [name,,pay]=crops[b.k];s.cash+=pay;s.stock[b.k]++;s.beds[i]=empty();
   s.msg=name+' entregue. Você recebeu '+pay+' moedas.';result(s);
  }else if(k===3){b.wet=2;s.tank--;s.msg='Canteiro regado. O cultivo avança ao encerrar o dia.'}
  else{
   b.k=k;s.cash-=crops[k][1];s.msg=crops[k][0]+' plantado. '+(today(s)==='R'?'Hoje a chuva cuida da rega.':'Regue antes de encerrar o dia.');
  }
  return true;
 }
 return {modes,crops,cycles,weather,start,today,ready,reason,act};
})();
if(typeof module==='object')module.exports=Garden15;
