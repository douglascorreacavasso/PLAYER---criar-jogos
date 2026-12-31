'use strict';
const Cais=(()=>{
 const motion=typeof module==='object'?require('./cais').stroke:stroke;
 const zones=[['Maré de Aço','A cooperativa precisa do rádio de volta. Cruze os três setores do cais e vença os cobradores.'],['Lona de Ouro','A última bolsa da temporada pode salvar o ginásio. Vença dois assaltos.']];
 const modes=[['Travessia','Carga urgente','Sem descanso'],['Disputa','Pontos','Peso pesado']];
 const rules=[['Avance à direita após cada setor.','Atravesse em 55 segundos.','Sem cura entre setores.'],['Cada assalto dura até 40 segundos.','Marque seis golpes limpos por assalto.','Só golpes fortes atravessam a guarda rival.']];
 const id=i=>'WEB-00'+(i+1);
 const make=(x,z,hp,style)=>({x,z,hp,max:hp,style,lock:0,action:null,stun:0,walk:0,guard:false,points:0,dir:style?-1:1});
 function reset(s){
  const pos=s.i?0:s.stage*5;
  s.p=make(pos-.9,0,s.i?120:155,0);
  s.foes=s.i?[make(.9,0,s.m===2?170:135,1+s.stage%2)]:[make(pos+.75,-.18,55+s.stage*9,1),make(pos+1.75,.56,45+s.stage*8,2)];
  s.foes.forEach((f,i)=>f.lock=28+i*27);
  s.round=0;s.energy=100;s.advance=false;s.combo=0;
 }
 function start(i,m){
  const s={i,m,time:0,stage:0,wins:0,losses:0,end:'',flash:'',until:0};
  reset(s);return s;
 }
 function move(a,x,z){
  a.x+=x;a.z+=z;a.walk+=Math.hypot(x,z);a.speed=Math.hypot(x,z)*60;
 }
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 function attack(a,strong,wind){
  a.action={strong,tick:0,wind,recover:strong?22:12};
  a.lock=wind+a.action.recover;a.guard=false;
 }
 function step(s,k){
  if(s.end)return;
  s.contacts=[];s.time++;s.round++;
  if(s.time>=s.until)s.flash='';
  const note=msg=>{s.flash=msg;s.until=s.time+40};
  const p=s.p,all=[p,...s.foes],pos=s.i?0:s.stage*5;
  const clamp=a=>{
   a.x=Math.max(pos-2.25,Math.min(pos+(s.advance?4.2:2.25),a.x));
   a.z=s.i?0:Math.max(-1,Math.min(1,a.z));
  };
  if(!s.i&&s.m===1&&s.time>=3300){s.end='Tempo esgotado';return}
  for(const a of all){
   a.speed=0;if(a.lock)a.lock--;if(a.stun)a.stun--;
   if(!a.lock)a.action=null;
  }
  const target=s.foes.slice().sort((a,b)=>dist(a,p)-dist(b,p))[0];
  if(!p.lock&&!p.stun){
   if(target)p.dir=Math.sign(target.x-p.x)||1;
   p.guard=!!k.guard&&s.energy>=2;
   const speed=p.guard?.018:.047;
   const length=Math.max(1,Math.hypot(k.x||0,s.i?0:k.z||0));
   move(p,(k.x||0)*speed/length,s.i?0:(k.z||0)*speed/length);clamp(p);
   if(!p.guard&&target&&(k.hit||k.heavy)&&s.energy>=(k.heavy?24:10)){
    attack(p,k.heavy,k.heavy?16:7);s.energy-=k.heavy?24:10;
   }
  }
  s.energy=Math.min(100,s.energy+(p.guard?.1:p.action?.28:.77));
  if(s.advance){
   if(p.x>=pos+4){
    const life=p.hp;s.stage++;reset(s);s.p.hp=Math.min(155,life+(s.m===2?0:22));note('Setor '+(s.stage+1));
   }
   return;
  }
  for(const f of s.foes){
   if(f.stun||f.action)continue;
   f.dir=Math.sign(p.x-f.x)||-1;
   f.guard=!!s.i&&(s.m===2||s.round%160<36);
   const d=dist(f,p);
   if(d>.84){
    move(f,(p.x-f.x)*.026/d,(p.z-f.z)*.026/d);clamp(f);
   }else if(!f.lock){
    const strong=(s.round+f.style)%3===0;
    attack(f,strong,(strong?40:29)-s.stage*2);
   }
  }
  for(let i=1;i<all.length;i++)for(let j=0;j<i;j++){
   const a=all[i],b=all[j],d=dist(a,b);
   if(d<.62){move(a,(a.x-b.x||.01)*(.62-d)/(d||.01),(a.z-b.z)*(.62-d)/(d||.01));clamp(a)}
  }
  for(const a of all){
   const act=a.action;if(!act||a.hp<=0)continue;
   act.tick++;
   if(!motion(act).impact)continue;
   for(const b of a===p?s.foes:[p]){
    if((b.x-a.x)*a.dir<-.02||dist(a,b)>(act.strong?1.08:.98))continue;
    const blocked=b.guard&&(!act.strong||b===p&&s.energy>=20);
    s.contacts.push({x:b.x-a.dir*.21,z:b.z,y:blocked?1.42:1.52,dir:a.dir,blocked,strong:act.strong});
    if(b.guard&&!act.strong){if(b===p)s.energy=Math.max(0,s.energy-12);note('Bloqueio');continue}
    if(b.guard&&b===p&&s.energy>=20){s.energy-=20;note('Defesa');continue}
    b.hp=Math.max(0,b.hp-(act.strong?21:11));b.stun=7;b.guard=false;
    a.points++;if(a===p)s.combo++;else s.combo=0;
    move(b,a.dir*(act.strong?.24:.065),0);clamp(b);
    note(a===p?(act.strong?'Cruzado':'Direto')+' × '+s.combo:'Impacto');
    if(!act.strong)break;
   }
  }
  if(s.i){
   const f=s.foes[0],points=s.m===1;
   if(!p.hp||!f.hp||s.round>=2400||points&&Math.max(p.points,f.points)>=6){
    const win=points?p.points>f.points:p.hp/p.max>f.hp/f.max;
    const tie=points?p.points===f.points:p.hp/p.max===f.hp/f.max;
    if(!tie){if(win)s.wins++;else s.losses++}
    if(s.wins===2||s.losses===2)s.end=s.wins===2?'Vitória':'Derrota';
    else{s.stage=(s.stage+1)%3;reset(s);note(tie?'Empate':win?'Assalto ganho':'Assalto perdido')}
   }
  }else{
   s.foes=s.foes.filter(f=>f.hp>0);
   if(!p.hp)s.end='Derrota';
   else if(!s.foes.length){if(s.stage===2)s.end='Vitória';else s.advance=true}
  }
 }
 return {zones,modes,rules,id,start,step};
})();
if(typeof module==='object')module.exports=Cais;
