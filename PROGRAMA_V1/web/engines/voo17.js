const Voo17=(()=>{
 const node=typeof module==='object',M=node?require('./bruma'):globalThis;
 const memory=node?require('../data/memoria_bruma'):MemoriaBruma;
 const dt=memory.aplicacao.passo,cruise=memory.estudo.velocidade;
 const routes=[
  ['Farol do Sul','O barco do faroleiro ficou no cais. Leve as cartas antes da neblina.',0,19,4,[[0,50],[32,64],[-8,51],[-38,38],[4,30]]],
  ['Costa do Sol','A rádio da vila está sem sinal. Transporte as válvulas pelo canal com vento lateral.',3,16,5,[[-22,58],[26,79],[62,62],[12,38],[-41,60],[-12,33]]],
  ['Última luz','A tempestade se aproxima. Entregue o mapa de evacuação aos guardas da ilha.',5,13,7,[[20,72],[68,51],[18,31],[-42,56],[-68,86],[-8,66],[55,48],[12,28]]]
 ];
 const clamp=x=>Math.min(1,Math.max(-1,x));
 function start(id){
  const [name,story,wind,radius,need,points]=routes[id];
  return {name,story,id,wind,radius,need,gates:points.map(([x,y],i)=>({x,y,z:150+185*i})),x:0,y:50,z:0,v:cruise,bank:0,pitch:0,time:0,hit:0,n:0,score:0,status:'ready',event:'',until:0};
 }
 const gustAt=s=>s.wind*Math.sin(s.time*.72+s.id);
 function guide(s){
  const a=s.gates[s.n];if(!a)return [0,0];
  const t=Math.max(.65,(a.z-s.z)/s.v*.64);
  return [clamp(((a.x-s.x)/t-gustAt(s))/18),clamp(((a.y-s.y)/t+2*s.bank*s.bank)/12)];
 }
 function step(s,x,y){
  if(s.status!=='fly')return;
  s.time+=dt;
  s.bank+=(clamp(x)-s.bank)*dt*4;s.pitch+=(clamp(y)-s.pitch)*dt*4;
  const {vx}=M.drift({bank:(s.bank+1)/2,wind:.5+gustAt(s)/12});
  const {vy}=M.climb({pitch:(s.pitch+1)/2,tilt:Math.abs(s.bank)});
  s.v+=(cruise-6*s.pitch-2*s.bank*s.bank-s.v)*dt;
  s.x+=vx*dt;s.y+=vy*dt;s.z+=s.v*dt;
  if(s.y<3||s.y>127||Math.abs(s.x)>108){
   s.status='lost';s.event=s.y<3?'Contato com a água.':s.y>127?'Acima do corredor.':'Fora do canal.';return;
  }
  const a=s.gates[s.n];
  if(s.z>=a.z){
   const d=Math.hypot(s.x-a.x,s.y-a.y);
   if(d<=s.radius){s.hit++;s.score+=Math.round(100-50*d/s.radius);s.event='Arco cruzado'}
   else s.event='Arco perdido';
   s.until=s.time+1;s.n++;
   if(s.n===s.gates.length){
    s.status=s.hit>=s.need?'won':'lost';
    s.event=s.status==='won'?['Cartas entregues ao farol.','A rádio voltou ao ar.','Mapa entregue aos guardas.'][s.id]:'Faltaram arcos para a entrega.';
   }
  }
 }
 return {routes,start,step,guide,dt,gustAt};
})();
if(typeof module==='object')module.exports=Voo17;
