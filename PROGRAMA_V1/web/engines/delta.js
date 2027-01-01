const Delta=(()=>{
 const modes=[
 ['Ilhas do Norte','O sal secou as hortas. Ligue oito portos antes da estiagem.',17,'A frota trouxe água doce para as oito ilhas.'],
 ['Rota do cobre','A fundição precisa de seis portos e 22 moedas.',19,'A primeira ponte de cobre está aberta ao comércio.'],
 ['Cerco da barra','Retome todos os portos rubros antes da maré alta.',23,'A barra está livre. As famílias regressam à costa.']];
 const N=42,ids=Array.from({length:N},(_,i)=>i);
 function near(i){
  const y=Math.floor(i/7),x=i%7,d=y%2?1:-1;
  return [[x+1,y],[x-1,y],[x,y-1],[x,y+1],[x+d,y-1],[x+d,y+1]]
   .filter(([u,v])=>u>=0&&u<7&&v>=0&&v<6).map(([u,v])=>u+v*7);
 }
 function start(m){
  const land=ids.map(i=>((i*31+Math.floor(i/7)*7+m*17)%13)%4);
  const owner=ids.map(i=>i===14?1:[20,27].includes(i)?2:0);
  const seen=ids.map(i=>!!owner[i]||near(14).includes(i));
  return {m,land,owner,seen,turn:1,food:6,coins:6,guard:2,status:'play',msg:modes[m][1]};
 }
 function count(s,k){return s.owner.filter(v=>v===k).length}
 function cost(s,i){return s.owner[i]===2?3:s.land[i]===0?3:2}
 function legal(s,i){
  if(s.status!=='play'||!Number.isInteger(i)||i<0||i>=N)return false;
  if(s.owner[i]===1)return true;
  if(!s.seen[i])return near(i).some(j=>s.seen[j]);
  if(!near(i).some(j=>s.owner[j]===1))return false;
  return s.owner[i]===2?s.guard>=3:s.food>=cost(s,i)&&s.coins>=2;
 }
 function label(s,i){
  if(!s.seen[i])return 'Explorar · +1 moeda';
  if(s.owner[i]===2)return 'Retomar · −3 guardas';
  if(s.owner[i]===1)return 'Produzir · +3 comida, +2 moedas, +1 guarda';
  return 'Fundar · −'+cost(s,i)+' comida, −2 moedas';
 }
 function act(s,i){
  if(!legal(s,i))return false;
  s.msg=!s.seen[i]?'A expedição revelou novos caminhos.':s.owner[i]===1?'Provisões embarcadas.':s.owner[i]===2?'O porto voltou à nossa bandeira.':'Novo porto fundado.';
  if(!s.seen[i]){
   s.seen[i]=true;for(const j of near(i))s.seen[j]=true;s.coins++;
  }else if(s.owner[i]===1){
   s.food+=3;s.coins+=2;s.guard++;
  }else{
   if(s.owner[i]===2)s.guard-=3;
   else{s.food-=cost(s,i);s.coins-=2}
   s.owner[i]=1;
   for(const j of near(i))s.seen[j]=true;
  }
  for(const j of ids)if(s.owner[j]===1){
   if(s.land[j]===1)s.food++;
   if(s.land[j]===2)s.coins++;
   if(s.land[j]===3&&s.turn%3===0)s.guard++;
  }
  const win=[count(s,1)>=8,count(s,1)>=6&&s.coins>=22,count(s,2)===0][s.m];
  if(win){s.status='won';s.msg=modes[s.m][3];return true}
  if(s.turn===modes[s.m][2]){s.status='lost';s.msg='A maré fechou a barra. Refaça a última decisão ou reinicie.';return true}
  if(s.turn%(s.m===2?5:3)===0){
   const pick=ids.filter(j=>!s.owner[j]&&near(j).some(k=>s.owner[k]===2)).sort((a,b)=>a%7-b%7||Math.abs(a-17)-Math.abs(b-17))[0];
   if(pick!==undefined){s.owner[pick]=2;s.seen[pick]=true;s.msg+=' · Os rubros avançaram.'}
  }
  s.turn++;return true;
 }
 return {modes,near,start,count,cost,legal,label,act,ids};
})();
if(typeof module==='object')module.exports=Delta;
