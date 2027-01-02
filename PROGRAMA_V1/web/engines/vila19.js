const Vila19=(()=>{
 const node=typeof module==='object',M=node?require('./nascentes'):globalThis;
 const max=(node?require('../data/memoria_nascentes'):MemoriaNascentes).estudo.altura;
 const levels=[
  ['Vale das peras','A seca chegou ao vale. Estenda o canal da nascente e irrigue dois pomares.',0,[2,0,0],['333211','222211','211110','111000','000000'],[2,3]],
  ['Encosta de âmbar','Os oleiros precisam de uma casa perto do pomar e de um moinho com queda de água.',5,[1,1,1],['012233','012332','000211','001110','000000'],[2,3]],
  ['Serra das neves','A geada isolou a aldeia. Abra duas quedas, irrigue três pomares e abrigue duas famílias.',12,[3,2,2],['332100','322210','233210','332110','221100'],[1,2]],
  ['Construção livre','Modele o terreno, plante e construa sem limite de materiais. A água segue a gravidade.',2,[0,0,0],['223321','122210','111111','000000','000000'],[0,0]]
 ];
 const names={grass:'Terreno',spring:'Nascente',tree:'Bosque',rock:'Pedreira',canal:'Canal',orchard:'Pomar',mill:'Moinho',base:'Fundação',walls:'Paredes',home:'Casa',path:'Caminho',tower:'Torre'};
 const tools={
  canal:['Canal',0,1,'Leva água ao mesmo nível ou para baixo.'],
  orchard:['Pomar',1,0,'Plante ao lado de água no mesmo nível ou abaixo dela.'],
  house:['Casa',0,1,'Faça a fundação, as paredes e o telhado no mesmo lote.'],
  mill:['Moinho',3,2,'Instale sobre um canal que recebe água de cima.'],
  harvest:['Coletar',0,0,'Um bosque dá 4 madeiras. Uma pedreira dá 5 pedras.'],
  dig:['Escavar',0,0,'Baixe um terreno vazio e receba uma pedra.'],
  raise:['Elevar',0,1,'Suba um nível de terreno vazio.'],
  tree:['Bosque',0,0,'Plante árvores em terreno vazio.'],
  path:['Caminho',0,0,'Ligue os lotes com pedras de calçamento.'],
  tower:['Torre',2,3,'Erga um mirante com telhado de cobre.'],
  erase:['Desmontar',0,0,'Recupere materiais. O moinho volta a ser canal.']
 };
 const isWater=t=>['spring','canal','mill'].includes(t);
 const near=i=>[i%6?i-1:-1,i%6<5?i+1:-1,i-6,i+6].filter(n=>n>=0&&n<30);
 const coord=i=>'ABCDEF'[i%6]+(Math.floor(i/6)+1);
 function start(id){
  const cfg=levels[id];
  const cells=[...cfg[4].join('')].map((h,i)=>({h:+h,t:'grass'}));
  const stamp=(t,ids)=>ids.forEach(i=>cells[i].t=t);
  stamp('tree',[[5,6,11,14,18,23,27],[0,2,7,15,17,24,28],[0,4,9,16,19,24,29],[0,5,7,11,18,25]][id]);
  stamp('rock',[[3,12,16,25],[3,8,12,21,29],[1,8,10,20,25,28],[3,14,17,24]][id]);
  if(id===0)stamp('canal',[1]);
  stamp('spring',[cfg[2]]);
  return {id,cells,bag:[...cfg[5]],steps:0};
 }
 function network(s){
  const c=s.cells,src=levels[s.id][2],wet=new Set([src]),gardens=new Set(),homes=new Set(),mills=new Set();
  const flow=(a,b)=>M.gravity({origin:c[a].h/max,target:c[b].h/max});
  for(const i of wet)for(const j of near(i)){
   if(!flow(i,j).passable)continue;
   if(isWater(c[j].t))wet.add(j);
   if(c[j].t==='orchard')gardens.add(j);
  }
  for(const i of gardens)for(const j of near(i))if(c[j].t==='home'&&Math.abs(c[i].h-c[j].h)<=1)homes.add(j);
  for(const i of wet)if(c[i].t==='mill'&&near(i).some(j=>M.mill({flow:+wet.has(j),fall:flow(j,i).drop/max}).active))mills.add(i);
  const scores=[gardens.size,homes.size,mills.size];
  return {wet,gardens,homes,mills,scores,won:s.id!==3&&levels[s.id][3].every((n,i)=>n<=scores[i])};
 }
 function plan(s,key,i){
  const a=s.cells[i];if(!a||!Object.hasOwn(tools,key))return {error:'Selecione um lote.'};
  const [name,w,p,tip]=tools[key],t=a.t;
  if(t==='spring')return {error:'A nascente é protegida.'};
  let next=key,cost=[w,p],h=a.h;
  if(key==='harvest'){
   if(t!=='tree'&&t!=='rock')return {error:tip};
   next='grass';cost=t==='tree'?[-4,0]:[0,-5];
  }else if(key==='erase'){
   if(['grass','rock','tree'].includes(t))return {error:'Use Coletar nos bosques e nas pedreiras.'};
   next=t==='mill'?'canal':'grass';
   cost=({base:[0,-1],walls:[-2,-1],home:[-3,-1]})[t]||tools[t].slice(1,3).map(n=>-n);
  }else if(key==='mill'){
   if(t!=='canal')return {error:tip};
   const net=network(s);
   if(!near(i).some(j=>net.wet.has(j)&&s.cells[j].h>h))return {error:'Falta uma queda. Use um canal abaixo de outro com água.'};
  }else if(key==='house'&&t==='base'){next='walls';cost=[2,0]}
  else if(key==='house'&&t==='walls'){next='home';cost=[1,0]}
  else if(t!=='grass')return {error:t==='tree'||t==='rock'?'Colete o recurso antes de construir.':'Lote ocupado. Desmonte a construção primeiro.'};
  else if(key==='house')next='base';
  else if(key==='dig'||key==='raise'){
   h+=key==='dig'?-1:1;next='grass';
   if(h<0||h>max)return {error:'Limite do terreno atingido.'};
   if(key==='dig')cost=[0,-1];
  }
  if(s.id===3)cost=[0,0];
  const missing=cost.map((n,j)=>Math.max(0,n-s.bag[j]));
  return {next,cost,h,missing,error:missing.some(Boolean)?'Faltam materiais. Colete nos lotes indicados.':''};
 }
 function act(s,key,i){
  const a=plan(s,key,i);if(a.error)return false;
  s.cells[i]={h:a.h,t:a.next};s.bag=s.bag.map((v,j)=>v-a.cost[j]);s.steps++;return true;
 }
 return {start,network,plan,act,near,isWater,levels,names,tools,coord};
})();
if(typeof module==='object')module.exports=Vila19;
