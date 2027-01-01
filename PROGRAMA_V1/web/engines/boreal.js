const Boreal=(()=>{
 const plan=typeof module==='object'?require('./vigilia').partyPlan:partyPlan;
 const modes=[
 ['O primeiro sino','A torre acordou. Corra até o círculo azul e ataque o núcleo.',230,3.6],
 ['Geada viva','A torre absorve 16 de vida por onda. Ataquem juntos.',310,3],
 ['Noite polar','Uma tempestade fecha a passagem após 8 ondas. Acertem o pulso final.',390,2.65]];
 const names=['Luma','Raul'];
 const patterns=[[1,0,2,1,2,0],[2,1,0,2,0,1],[0,2,1,2,0,1,0,2]];
 function create(m){
  const hero=x=>({x,to:x,hp:100,energy:2,cool:0,cast:0,pain:0,aid:0,score:0});
  return {m,h:[hero(0),hero(2)],wave:0,progress:0,elapsed:0,boss:modes[m][2],state:'ready',msg:modes[m][1]};
 }
 function safe(s){return patterns[s.m][s.wave%patterns[s.m].length]}
 function command(s,i,key){
  const a=s.h[i],b=s.h[1-i];
  if(s.state!=='live'||!a.hp||!Number.isInteger(key)||key<0||key>4)return false;
  if(key<3){a.to=key;return true}
  if(a.cool>0)return false;
  if(key===4){
   if(a.energy<2||a.hp+b.hp===200)return false;
   a.energy-=2;a.aid=.76;
   for(const p of s.h)p.hp=Math.min(100,p.hp+36);
   s.msg=names[i]+' curou a dupla em 36.';
  }else{
   a.cast=.76;a.energy=Math.min(4,a.energy+1);
   const combo=b.cast>.35,perfect=s.progress>=.68&&Math.abs(a.x-safe(s))<.16;
   const power=12+(combo?8:0)+(perfect?11:0);
   a.score+=power;s.boss=Math.max(0,s.boss-power);
   s.msg=names[i]+(combo?' · Combo':'')+(perfect?' · Pulso exato':'')+' · −'+power;
   if(!s.boss){s.state='won';s.msg=['O sino voltou a guiar as caravanas.','O gelo cedeu. O vale voltou a respirar.','O céu se abriu antes da última onda.'][s.m]}
  }
  a.cool=1.12;return true;
 }
 function advice(s,i){
  const a=s.h[i];
  return plan({progress:s.progress,danger:+(Math.abs(a.x-safe(s))>.16),ally:Math.min(a.hp,s.h[1-i].hp)/100,energy:a.energy/4});
 }
 function tick(s,dt,bot){
  if(s.state!=='live')return;
  s.elapsed+=dt;s.progress+=dt/modes[s.m][3];
  if(s.progress>=1){
   for(const a of s.h)if(Math.abs(a.x-safe(s))>.16&&a.hp){a.hp=Math.max(0,a.hp-35);a.pain=.78}
   s.wave++;s.progress-=1;
   if(s.m===1)s.boss=Math.min(modes[1][2],s.boss+16);
   if(!s.h.some(a=>a.hp)||s.wave>=(s.m===2?8:12)){
    s.state='lost';s.msg='A torre congelou a passagem. Tente antecipar a próxima onda.';return;
   }
   s.msg='Onda '+(s.wave+1)+' · Abrigo '+(safe(s)+1);
  }
  for(const a of s.h){
   for(const k of ['cool','cast','pain','aid'])a[k]=Math.max(0,a[k]-dt);
   if(a.hp)a.x+=Math.max(-dt*2.1,Math.min(dt*2.1,a.to-a.x));
  }
  if(bot){
   const p=advice(s,1);
   if(p.evade)command(s,1,safe(s));
   if(p.heal)command(s,1,4);
   else if(p.cast&&(s.h[0].cast>.1||!s.h[0].hp))command(s,1,3);
  }
 }
 return {create,modes,names,safe,advice,command,tick};
})();
if(typeof module==='object')module.exports=Boreal;
