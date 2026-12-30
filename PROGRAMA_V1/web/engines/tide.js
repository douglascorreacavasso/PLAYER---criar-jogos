'use strict';
const Tide=(()=>{
const {aegis,lighthouse}=typeof module==='object'?require('./ondas.js'):globalThis;
const chapters=[
 ['Relógio abissal','Pêndulo de prata','Minuto roubado','O sino submerso toca um segundo antes de cada naufrágio. Iara mergulha para soltar o mecanismo.','As engrenagens voltam a marcar a hora dos vivos.','Espirais alternam o sentido a cada seis pulsos.','#91aaff','#f8a9ee'],
 ['As duas coroas','Tratado de sal','Voto de âmbar','Duas regentes fecharam a passagem do sal. As ilhas a leste já não têm como conservar a pesca.','A primeira jangada atravessa com sal para as duas margens.','Duas fontes cruzam leques sobre a última posição da nave.','#ff7074','#ffdc67'],
 ['Cartas celestes','Vigília das Plêiades','Correio de luz','Uma chuva de estrelas rasgou o mapa do céu. Teo procura as coordenadas do barco da irmã.','A última estrela aponta para uma enseada. Alguém acende uma lanterna na praia.','Estrelas se abrem em fragmentos na metade da queda.','#73dfff','#ff87db'],
 ['Doca de coral','Evacuação do dique','A última comporta','O dique acordou e confundiu os pescadores com invasores. Há barcos presos nas eclusas.','A ferrugem cede e os barcos chegam ao mar aberto.','Muralhas deixam uma brecha móvel. O feixe acende após o aviso.','#ff7da6','#75e5ff'],
 ['Sol de cobre','Comboio da aurora','Cinzas solares','O reator que aquecia a colônia começou a derreter as amarras do porto.','A chama baixa até caber na primeira lareira da cidade.','Lanças aceleram na descida. Afaste-se da faixa marcada.','#ffbe51','#ff704d'],
 ['Orquídea polar','Jardim à deriva','Pólen das luas','As estufas congelaram. Uma única flor guarda sementes que suportam a noite polar.','Seis brotos atravessam o gelo na manhã seguinte.','Pétalas curvas mudam de direção durante o voo.','#4cf4dc','#d095ff'],
 ['Hélice do poente','Fio de retorno','Vento contrário','As turbinas puxam a maré para dentro do vale. O moinho está girando para trás.','O rio reencontra a foz. A roda volta a moer o trigo.','Duas hélices giram em sentidos opostos e em velocidades diferentes.','#ff698d','#70aaff'],
 ['Espelhos do estreito','Balsa de cristal','Reflexo final','Uma muralha de vidro devolve os sinais de socorro. A frota segue o próprio eco em círculos.','O vidro se parte. Pela primeira vez, a frota vê a outra margem.','Os tiros ricocheteiam nas paredes até duas vezes.','#ff94d2','#83ffca']
];
const tau=Math.PI*2,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function create(k,m){
 if(!Number.isInteger(k)||!chapters[k]||![0,1,2].includes(m))throw RangeError();
 const s={k,m,x:320,y:585,life:5,hp:120,time:0,tick:0,immune:0,charge:50,pulse:0,shots:[],lasers:[],beams:[],phase:0,wave:0,graze:0,saved:0,bx:320,by:100,end:'',advice:null,history:[]};
 const speed=4.7;
 function add(x,y,a,v,type=0,r=6,curve=0){
  s.shots.push({x,y,r,dx:v*Math.cos(a)/60,dy:v*Math.sin(a)/60,type,curve,age:0,bounces:0});
 }
 function spawn(){
  // Predict straight-line segments 0.4 seconds ahead, never consume the preview as a guaranteed route.
  const d=lighthouse({x:s.x,y:s.y,dx:0,dy:0,r:5,range:90,life:s.life,phase:s.phase,
   shots:s.shots.map(b=>({...b,dx:b.dx*24,dy:b.dy*24}))});
  s.advice=d;s.history.push(d.count);
  const n=s.wave++,v=d.speed,x=s.bx,y=s.by,a=n*.32;
  s.next=s.tick+Math.round(60*d.delay*(k===6?.61:1));
  const fan=(count,fn)=>{for(let i=0;i<count;i+=d.thin?2:1)fn(i)};
  switch(k){
   case 0:fan(24,i=>add(x,y,i*tau/24+(n%12<6?a:3.52-a),v,i%2));break;
   case 1:for(const sign of [-1,1]){
    const u=x+sign*86,t=Math.atan2(s.y-y,s.x-u);
    fan(9,i=>add(u,y,t+(i-4)*.145,v+(i%2)*24,sign===1?1:0,i===4?10:5));
   }break;
   case 2:fan(7,i=>add(50+i*90,45,Math.PI/2+.23*Math.sin(a+i),v,2,10));break;
   case 3:fan(22,i=>{if(Math.abs(i-10-7*Math.sin(a))>2)add(8+i*30,70,Math.PI/2,v,i%2)});break;
   case 4:fan(11,i=>add(x,y,.4+i*.23,v*.58,i%2,5));break;
   case 5:fan(24,i=>add(x,y,i*tau/24+a,v*(.9+.26*Math.sin(i*5*tau/24)),i%2,6,i%2?.009:-.009));break;
   case 6:for(const sign of [-1,1])fan(8,i=>add(x,y,i*tau/8+sign*a,v+sign*22,sign>0?1:0,5));break;
   case 7:fan(12,i=>add(x,y,.28+i*.23+.1*Math.cos(a),v*1.25,i%2,7));break;
  }
  if((k===3||k===4)&&n%4===2)s.beams.push({x:s.x,age:0});
 }
 function step(mx=0,my=0,pulse=false,focus=false){
  if(s.end)return;
  s.time=++s.tick/60;
  s.phase=Math.min(2,Math.floor(Math.max(s.time/(m===2?10:15),m===0?(120-s.hp)/40:s.saved/2)));
  s.bx=320+150*Math.sin(s.time*(.68+k*.037));s.by=92+23*Math.sin(2*s.time);
  if(pulse&&s.charge>=100){
   s.shots=[];s.beams=[];s.charge=0;s.immune=75;s.pulse=32;
  }
  if(s.pulse)s.pulse--;
  if(s.tick>=(s.next||0))spawn();
  const factor=(focus?2.1:speed)/Math.max(1,Math.hypot(mx,my));
  const nx=clamp(s.x+mx*factor,12,628),ny=clamp(s.y+my*factor,148,708);
  for(const b of s.shots){
   b.age++;
   if(b.curve){
    const a=Math.atan2(b.dy,b.dx)+b.curve,v=Math.hypot(b.dx,b.dy);
    b.dx=Math.cos(a)*v;b.dy=Math.sin(a)*v;
   }
   if(k===4)b.dy+=.033;
   if(k===7&&(b.x+b.dx<5||b.x+b.dx>635)&&b.bounces<2){b.dx*=-1;b.bounces++}
  }
  const result=aegis({x:s.x,y:s.y,dx:nx-s.x,dy:ny-s.y,r:4,shots:s.shots,immune:s.immune>0,charge:s.charge});
  s.x=nx;s.y=ny;s.charge=result.charge;
  for(const i of result.near){s.shots[i].used=true;if(!result.hits.length)s.graze++}
  s.beams=s.beams.filter(b=>++b.age<85);
  if(!s.immune&&(result.damage||s.beams.some(b=>b.age>=60&&Math.abs(nx-b.x)<27))){
   s.life--;s.immune=95;
  }
  if(s.immune)s.immune--;
  const splits=[];
  s.shots=s.shots.filter(b=>{
   b.x+=b.dx;b.y+=b.dy;
   if(k===2&&b.type===2&&b.age===82){splits.push(b);return false}
   return b.y<740&&b.y>-30&&b.x>-30&&b.x<670&&b.age<420;
  });
  for(const b of splits)for(const sign of [-1,1])add(b.x,b.y,Math.PI/2+sign*.68,180,sign>0?1:0,5);
  if(m===0){
   if(s.tick%6===1)s.lasers.push({x:nx,y:ny-10});
   s.lasers=s.lasers.filter(b=>{
    b.y-=13;
    if(Math.hypot(b.x-s.bx,b.y-s.by)<48){s.hp--;return false}
    return b.y>0;
   });
  }
  if(m===1){
   if(!s.pod&&s.tick>=(s.release||1))s.pod={x:70+(k*103+s.saved*217)%500,y:168};
   if(s.pod){
    s.pod.y+=1.32;
    if(Math.hypot(nx-s.pod.x,ny-s.pod.y)<35){s.saved++;s.release=s.tick+75;s.pod=null}
    else if(s.pod.y>730){s.release=s.tick+15;s.pod=null}
   }
  }
  const won=[s.hp<=0,s.saved===6,s.graze>=30&&s.tick>=1800][m];
  if(!s.life)s.end='queda';
  else if(won)s.end='vitória';
  else if(s.tick>=3600)s.end='tempo';
 }
 s.step=step;return s;
}
return {chapters,create};
})();
if(typeof module==='object')module.exports=Tide;
