const Amber=(()=>{
 const names=['Nara','Ivo'],spells=['Maré','Brasa'];
 const modes=[
 ['As salinas','A arraia de vidro roubou a chuva. Acerte sua fraqueza para interromper a investida.','A primeira chuva desfaz o sal dos telhados.',160],
 ['O viveiro','Os ovos estão secando. A arraia recupera 8 de vida após cada ataque sem interrupção.','Os filhotes rompem a casca e seguem a corrente.',188],
 ['O eclipse','A sombra engole o farol. A cada três turnos a arraia golpeia os dois viajantes.','O farol volta a brilhar e guia a revoada.',216]];
 function start(m){return {m,turn:0,hp:[90,90],mana:2,boss:modes[m][3],actor:0,status:'play',msg:modes[m][1]}}
 function intent(s){
  const {turn:t,m}=s;
  let target=[1,0,0,1,1,0][(t+m)%6];
  if(!s.hp[target])target=1-target;
  return {target,all:m===2&&t%3===2,weak:[0,1,1,0,1,0,0][(t+2*m)%7],strike:t%3===2?38:24};
 }
 function move(s,key){
  if(s.status!=='play'||![0,1,2,3].includes(key)||([1,3].includes(key)&&s.mana<2))return false;
  const {target,all,weak,strike}=intent(s),a=s.actor;
  const stop=key===1&&weak===a;
  const damage=[a?22:19,stop?51:28,9,0][key];
  const hit=[0,0];
  s.boss=Math.max(0,s.boss-damage);
  s.mana=Math.min(6,s.mana+[1,-2,2,-2][key]);
  if(key===3)s.hp=s.hp.map(h=>Math.min(90,h+33));
  if(s.boss&&!stop){
   for(let i=0;i<2;i++)if(all||i===target){
    hit[i]=Math.min(s.hp[i],key===2?4:strike);s.hp[i]-=hit[i];
   }
   if(s.m===1)s.boss=Math.min(modes[s.m][3],s.boss+8);
  }
  s.turn++;
  s.last={a,key,hit,damage,stop};
  s.actor=s.hp[1-a]?1-a:a;
  s.msg=names[a]+' · '+['Corte','Magia','Barreira','Cura'][key]+(key===3?' +33 de vida':' −'+damage)+(stop?' · Investida interrompida!':' · Equipe −'+(hit[0]+hit[1]))+(s.m===1&&!stop&&s.boss?' · Arraia +8':'');
  if(!s.boss){s.status='won';s.msg=modes[s.m][2]}
  else if(!s.hp.some(Boolean)){s.status='lost';s.msg='O céu escureceu. Use a barreira para recuperar energia.'}
  return true;
 }
 return {names,spells,modes,start,intent,move};
})();
if(typeof module==='object')module.exports=Amber;
