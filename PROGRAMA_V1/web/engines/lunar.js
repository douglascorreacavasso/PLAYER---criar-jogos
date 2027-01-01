const Lunar=(()=>{
 const modes=[
 ['Porto de sal','O minério tomou a voz dos barqueiros. Quebre os três lacres para devolver o canto ao porto.','O primeiro barco parte ao som de um coro.'],
 ['Jardim de vidro','Cada golpe forte custa fôlego extra. Abra caminho até a nascente petrificada.','A fonte volta a correr entre os cristais.'],
 ['Torre da lua','Os sentinelas atacam mais depressa. Liberte a luz presa no alto da torre.','As aldeias voltam a navegar à luz da lua.']];
 function create(m){
  return {m,hp:100,energy:100,foe:62,max:62,level:1,clock:2,action:0,guard:0,pain:0,hit:0,power:0,armor:0,status:'ready',message:modes[m][1]};
 }
 function play(s,key){
  if(s.status==='ready'){s.status='fight';s.message='Observe a contagem de ataque. Proteja-se no último instante.';return}
  if(s.status==='loot'){
   if(key===0)s.power+=9;
   else if(key===1)s.armor+=6;
   else s.hp=Math.min(100,s.hp+45);
   s.level++;s.foe=s.max=62+24*(s.level-1);s.clock=1.8;s.energy=100;s.guard=s.action=s.hit=s.pain=0;
   s.status='fight';s.message='Lacre '+s.level+' · A sentinela desperta.';return;
  }
  if(s.status!=='fight'||s.action>0||s.guard>0)return;
  if(key===1){s.guard=.72;s.message='Escudo erguido';return}
  const cost=key===0?15:s.m===1?60:45;
  if(s.energy<cost){s.message='Recupere fôlego.';return}
  s.energy-=cost;s.heavy=key===2;s.duration=s.heavy?.92:.55;s.action=s.duration;
 }
 function tick(s,dt){
  s.hit=Math.max(0,s.hit-dt*2);s.pain=Math.max(0,s.pain-dt*1.6);
  if(s.status!=='fight')return;
  s.energy=Math.min(100,s.energy+dt*21);
  s.guard=Math.max(0,s.guard-dt);
  if(s.action>0){
   const before=s.action;
   s.action=Math.max(0,s.action-dt);
   if(before>s.duration*.42&&s.action<=s.duration*.42){
    const damage=(s.heavy?42:17)+s.power;
    s.foe=Math.max(0,s.foe-damage);s.hit=1;s.message='Acerto · '+damage+' de dano';
    if(!s.foe){s.status=s.level===3?'won':'loot';s.message=s.status==='won'?modes[s.m][2]:'Lacre rompido. Escolha uma recompensa.';s.action=0;return}
   }
  }
  s.clock-=dt;s.recovery=Math.max(0,(s.recovery||0)-dt);
  if(s.clock<=0){
   const damage=s.guard>0?0:Math.max(3,19+s.level*3-s.armor);
   s.hp=Math.max(0,s.hp-damage);s.pain=damage?1:.16;
   s.message=damage?'Ferimento · −'+damage+' de vida':'Defesa perfeita · +25 de fôlego';
   if(!damage)s.energy=Math.min(100,s.energy+25);
   s.recovery=.32;s.clock=(s.m===2?1.68:2.24)-s.level*.1;
   if(!s.hp){s.status='lost';s.message='A lua se apagou. Tente defender quando o relógio ficar âmbar.'}
  }
 }
 return {modes,create,play,tick};
})();
if(typeof module==='object')module.exports=Lunar;
