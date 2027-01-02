const Doca16=(()=>{
 const node=typeof module==='object',M=node?require('./oficina16'):globalThis;
 const memory=node?require('../data/memoria_oficina16'):MemoriaOficina16;
 const levels=[
  ['Farol da barra','O nevoeiro fechou o porto. Leve o cobre à prensa e envie as placas ao farol.',[12,8,17],[2,10,19,20,23,27],4,22,8],
  ['Guincho sul','O guincho quebrou. Prense o cobre e corte engrenagens no torno. Acelere a máquina mais lenta.',[24,6,21,5],[1,10,13,16,25,28],5,31,18],
  ['Dique da ilha','A eclusa travou. Leve engrenagens pela passagem central antes da maré alta.',[0,25,4,29],[2,7,16,20,22,26],7,40,21]
 ];
 const names=['Cobre','Prensa','Torno','Destino'];
 const near=(a,b)=>Math.abs(a%6-b%6)+Math.abs(Math.floor(a/6)-Math.floor(b/6))===1;
 function create(id){
  const [name,story,stops,rocks,goal,limit,max]=levels[id];
  return {id,name,story,stops,rocks,goal,limit,max,path:[stops[0]],boost:-1,interval:M.tempo({deadline:limit/60,quota:goal/10}).interval};
 }
 const station=(s,i)=>s.stops.indexOf(i);
 const complete=s=>s.path.at(-1)===s.stops.at(-1);
 const next=s=>s.stops.find(i=>!s.path.includes(i));
 function check(s,i){
  if(!Number.isInteger(i)||i<0||i>=30||s.rocks.includes(i))return 'Pilar de concreto. Contorne o obstáculo.';
  if(s.path.includes(i))return 'Trecho ocupado. Toque na rota para voltar até esse ponto.';
  if(complete(s))return 'Linha completa. Inicie a produção.';
  if(!near(s.path.at(-1),i))return 'Escolha um vizinho iluminado, sem diagonais.';
  if(station(s,i)>=0&&next(s)!==i)return 'Conecte primeiro a estação '+(station(s,next(s))+1)+'.';
  if(s.path.length>s.max)return 'Sem esteiras. Encurte a rota.';
  return '';
 }
 function link(s,i){
  if(check(s,i))return false;
  s.path.push(i);return true;
 }
 const delay=(s,i)=>i===s.boost?1:i===s.stops[1]?(s.id===2?3:2):s.stops.length===4&&i===s.stops[2]?(s.id===2?2:3):0;
 function run(s){
  if(!complete(s))throw Error('Linha incompleta');
  return {tick:0,sent:0,done:0,blocked:0,items:[],status:'running'};
 }
 function step(s,r){
  if(r.status!=='running')return;
  r.tick++;r.jam=-1;r.arrival=false;
  let ahead=-1;
  for(const p of r.items){
   p.from=p.pos;
   const result=M.transfer({busy:p.wait/3,occupied:+(ahead===p.pos+1)});
   if(result.move){
    p.pos++;p.wait=delay(s,s.path[p.pos]);
    if(p.pos===s.path.length-1){r.done++;r.arrival=true;continue}
   }else if(result.blocked){r.blocked++;if(r.jam<0)r.jam=s.path[ahead]}
   else p.wait--;
   ahead=p.pos;
  }
  r.items=r.items.filter(p=>p.pos<s.path.length-1);
  if(ahead!==0&&r.sent<s.goal){r.items.push({pos:0,from:0,wait:0,id:++r.sent})}
  if(r.done===s.goal)r.status='won';else if(r.tick>=s.limit)r.status='lost';
 }
 return {levels,names,create,station,complete,next,check,link,run,step,delay,period:memory.estudo.periodo};
})();
if(typeof module==='object')module.exports=Doca16;
