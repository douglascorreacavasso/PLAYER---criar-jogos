const Frota48=(()=>{
 const node=typeof module==='object',M=node?require('./barcas'):globalThis;
 const seats=(node?require('../data/memoria_barcas'):MemoriaBarcas).estudo.lugares;
 const lines=[['Vila',3,6],['Farol',3,7],['Pomar',4,10],['Serra',4,11]];
 const levels=[
  ['Feira do cais','A feira voltou. Leve moradores das quatro ilhas ao mercado central.',5,12,60,80,[5,4,4,3],[0,0,0,0,0]],
  ['Festa da luz','O farol vai acender novamente. Reforce a linha da festa e cubra o custo das ondas.',6,18,100,110,[4,7,4,4],[0,1,0,0,1,0]],
  ['Mar de inverno','Garanta o acesso à clínica do porto durante as ressacas e preserve o caixa.',8,26,158,155,[6,5,6,5],[1,0,1,0,1,1,0,1]]
 ];
 const price=36;
 function demand(id,t){return levels[id][6].map((n,i)=>n+((i*3+t*7+id)%5)-2+(t===0?3:0))}
 function start(id){
  const [name,story,days,min,goal,reserve]=levels[id];
  return {id,name,story,days,min,goal,reserve,day:0,cash:20,fleet:2,assigned:[1,1,0,0],queue:demand(id,0),sent:[0,0,0,0],state:'play'};
 }
 const sum=a=>a.reduce((x,y)=>x+y,0);
 const free=s=>s.fleet-sum(s.assigned);
 const rough=s=>!!levels[s.id][7][s.day];
 function forecast(s){
  const rows=lines.map(([,fare,base],i)=>{
   const n=s.assigned[i],{boarded,left}=M.boarding({queue:s.queue[i]/100,seats:n*seats/12});
   const sales=fare*boarded,cost=n*(base+(rough(s)?4:0));
   return {boarded,left,sales,cost,...M.margin({sales:sales/48,cost:cost/40})};
  });
  const total=k=>sum(rows.map(a=>a[k]));
  return {rows,net:total('net'),cost:total('cost'),sales:total('sales'),boarded:total('boarded')};
 }
 function act(s,k,i){
  if(s.state!=='play')return false;
  if(k==='buy'){
   if(s.fleet>=8||s.cash<price)return false;
   s.cash-=price;s.fleet++;return true;
  }
  if(k==='send'){
   const f=forecast(s);s.cash+=f.net;
   f.rows.forEach((r,j)=>{s.queue[j]=r.left;s.sent[j]+=r.boarded});
   s.day++;
   if(s.cash<0)s.state='lost';
   else if(s.day===s.days)s.state=s.cash>=s.reserve&&sum(s.sent)>=s.goal&&s.sent.every(n=>n>=s.min)?'won':'lost';
   else demand(s.id,s.day).forEach((v,j)=>s.queue[j]+=v);
   return true;
  }
  if(!Number.isInteger(i)||i<0||i>3)return false;
  if(k==='plus'&&free(s)&&s.assigned[i]<2)s.assigned[i]++;
  else if(k==='minus'&&s.assigned[i])s.assigned[i]--;
  else return false;
  return true;
 }
 return {start,act,forecast,free,rough,sum,price,lines,levels,demand,seats};
})();
if(typeof module==='object')module.exports=Frota48;
