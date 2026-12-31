'use strict';
const Salvage=(()=>{
const M=typeof module==='object'?require('./resgate.js'):globalThis;
const zones=[
 ['Escada das águas',0,'O reservatório parou de responder. A vila tem água até amanhã.','As bombas voltam a girar antes que o último poço seque.'],
 ['Porto de cinza',2,'As gruas largaram a carga no canal. O ferry está preso.','O primeiro barco atravessa trazendo os operários do turno da noite.'],
 ['Linha da geada',3,'A neve fechou o ramal da serra. Dez famílias esperam pelo trem.','A locomotiva rompe a neve com os faróis acesos.'],
 ['Bairro do cobre',2,'O elevador da mina ficou preso entre dois níveis.','A primeira gaiola sobe com doze mineiros e um canário.'],
 ['Vale das brasas',1,'A brigada perdeu o sinal quando o céu ficou vermelho.','No vale, três luzes verdes confirmam o retorno da brigada.'],
 ['Pomar elétrico',0,'As abelhas mecânicas travaram nas copas. A safra depende delas.','O zumbido volta antes que as últimas flores se fechem.'],
 ['Refúgio nove',3,'O gerador do abrigo está falhando a cada rajada de vento.','As janelas voltam a brilhar na encosta.'],
 ['Oficina da maré',2,'O estaleiro tem uma hora para soltar o casco antes da vazante.','A quilha flutua com vinte minutos de folga.'],
 ['Sol do oeste',1,'A luz do entardecer cegou os sensores do comboio.','O comboio cruza a passagem ao cair da noite.'],
 ['Bosque dos ecos',0,'O rádio repete o mesmo pedido de socorro há seis dias.','Uma voz interrompe a repetição para agradecer.'],
 ['Bacia de vidro',3,'Uma sonda sumiu no gelo com o mapa do fundo do lago.','A equipe marca a posição da velha ponte no mapa.'],
 ['Ferro e sal',2,'A ferrugem selou as comportas da salina.','O canal volta a refletir o céu.'],
 ['Farpa dourada',1,'As torres de navegação deixaram os planadores sem orientação.','Sete asas recortam o céu na volta à base.'],
 ['Galpão do norte',2,'O último lote de ferramentas ficou preso no depósito automatizado.','Os moradores reabrem a oficina comunitária.'],
 ['Jardim suspenso',0,'O viveiro das árvores antigas perdeu a alimentação elétrica.','O primeiro broto recebe a névoa dos aspersores.'],
 ['Antena polar',3,'Os balões de pesquisa atravessam a fronteira sem transmitir.','O mapa de ventos chega às comunidades da fronteira.'],
 ['Margem rubra',1,'Uma caravana aguarda o código para cruzar o rio.','A ponte se abre e os animais atravessam em fila.'],
 ['Pátio do último trem',2,'Um vagão frigorífico está parado sem energia na plataforma.','A cozinha do bairro recebe a entrega a tempo do jantar.'],
 ['Armazém zero',2,'O inventário da cidade desapareceu com o arquivo central.','A cooperativa abre o depósito e devolve as reservas aos bairros.']
];
const effects=['Folhagem densa · drones detectam a 7 m.','Calor · recarga demora mais.','Interferência · radar de drones limitado a 12 m.','Neve · deslocamento 15% mais lento.'];
const modes=['Coleta','Reconexão','Recuperação'],dt=1/30;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const id=k=>'06.'+String(k+1).padStart(2,'0');
function create(k,m){
 if(!Number.isInteger(k)||!zones[k]||![0,1,2].includes(m))throw RangeError();
 let seed=11593+k*919;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const walls=[];
 for(const x of [-12,-4,4,12])for(const z of [-12,-4,4,12]){
  if(rand()<.17)continue;
  const size=1.3+rand()*1.3;
  walls.push([x,z,size,rand()>.5?1.4:2.35]);
 }
 const slots=[];
 for(let x=-16;x<=16;x+=8)for(let z=-16;z<=16;z+=8)if(z<16||Math.abs(x)>8)slots.push({x,z});
 for(let j=slots.length-1;j>0;j--){const r=Math.floor(rand()*(j+1));[slots[j],slots[r]]=[slots[r],slots[j]]}
 const s={k,m,x:0,z:16,yaw:0,walls,exit:{x:0,z:16},drones:[],items:[],bag:[],health:100,capacity:8,
  remaining:m===1?125:105,hold:0,ammo:12,reload:0,fire:0,flash:0,hit:0,tick:0,end:'',bank:0,done:0,need:m===1?3:2,notice:'',life:0,shots:0};
 for(let j=0;j<5;j++){
  const pos=slots.pop();
  s.drones.push({...pos,origin:pos.x,hp:3,delay:2+j*.27,index:j});
 }
 if(m!==2)for(let i=0;i<s.need;i++)s.items.push({...slots.pop(),kind:m===0?'caixa':'relé',order:i});
 for(const kind of ['peças','peças','reparo','reparo','bateria'])s.items.push({...slots.pop(),kind});
 return s;
}
function walkable(s,x,z){
 return Math.abs(x)<=18&&Math.abs(z)<=18&&!s.walls.some(([a,b,w,h])=>Math.abs(a-x)<w+.37&&Math.abs(b-z)<h+.37);
}
function trace(s){
 const targets=s.drones.map(d=>[d.x,d.z,.88]);
 return M.horizon({x:s.x,z:s.z,yaw:s.yaw,walls:s.walls,range:45,targets});
}
function objective(s){
 if(s.done>=s.need)return s.exit;
 const options=s.items.filter(o=>o.kind==='núcleo'||o.kind==='caixa'||o.kind==='relé'&&o.order===s.done);
 if(!options.length&&s.m===2)options.push(...s.drones);
 return options.sort((a,b)=>distance(s,a)-distance(s,b))[0];
}
function pickup(s){
 const priority=o=>['caixa','núcleo'].includes(o.kind)||o.kind==='relé'&&o.order===s.done?0:1;
 return s.items.filter(o=>distance(o,s)<1.75).sort((a,b)=>priority(a)-priority(b)||distance(a,s)-distance(b,s))[0];
}
function info(s,msg){s.notice=msg;s.life=66}
function step(s,input={}){
 if(s.end)return;
 s.tick++;s.remaining=(s.m===1?125:105)-s.tick*dt;
 s.yaw+=input.turn||0;
 if(s.life>0)s.life--;
 if(s.hit>0)s.hit--;
 if(s.flash>0)s.flash--;
 if(s.fire>0)s.fire--;
 if(s.reload>0&&!--s.reload)s.ammo=12;
 if(input.reload&&!s.reload&&s.ammo<12)s.reload=zones[s.k][1]===1?48:35;
 if(input.drop){
  const j=s.bag.findIndex(v=>v[2]==='peças'||v[2]==='bateria');
  if(j>=0){const b=s.bag.splice(j,1)[0];s.items.push({x:s.x,z:s.z,kind:b[2]});info(s,'Carga opcional deixada no chão.')}
 }
 const a=input.forward||0,b=input.side||0;
 const speed=(zones[s.k][1]===3?.85:1)*M.payload({bag:s.bag,capacity:s.capacity}).speed*dt/Math.max(1,Math.hypot(a,b));
 const dx=(a*Math.sin(s.yaw)+b*Math.cos(s.yaw))*speed,dz=(-a*Math.cos(s.yaw)+b*Math.sin(s.yaw))*speed;
 if(walkable(s,s.x+dx,s.z))s.x+=dx;
 if(walkable(s,s.x,s.z+dz))s.z+=dz;
 if(input.fire&&!s.reload&&!s.fire&&s.ammo){
  s.shots++;s.ammo--;s.flash=3;s.fire=6;
  if(!s.ammo)s.reload=zones[s.k][1]===1?48:35;
  const shot=trace(s);
  if(shot.hit!==-1){
   const d=s.drones[shot.hit];d.spark=5;
   if(!--d.hp){
    if(s.m===2)s.items.push({x:d.x,z:d.z,kind:'núcleo'});
    s.drones.splice(shot.hit,1);info(s,'Drone desligado.');
   }
  }
 }
 let damage=false;
 for(const d of s.drones){
  if(d.spark>0)d.spark--;
  d.x=Math.max(-17.5,Math.min(17.5,d.origin+1.2*Math.sin(s.tick*.039+d.index)));
  const dist=distance(s,d);
  if(dist>(zones[s.k][1]===0?7:9.5)||M.cover({x:d.x,z:d.z,yaw:Math.atan2(s.x-d.x,d.z-s.z),range:dist,walls:s.walls}).stop<dist){
   d.lock=false;d.delay=Math.max(1.25,d.delay);continue;
  }
  d.lock=true;d.delay-=dt;
  if(d.delay<=0){
   s.health=Math.max(0,s.health-9);s.hit=10;damage=true;d.delay=2.7;
  }
 }
 const item=pickup(s);
 if(item&&input.take&&s.health>0){
  const type=item.kind,required=['caixa','relé','núcleo'].includes(type);
  const mass={caixa:3,relé:0,núcleo:2,peças:2,bateria:3,reparo:0}[type];
  if(type==='relé'&&item.order!==s.done)info(s,'Ative primeiro o relé indicado.');
  else if(type==='reparo'&&s.health===100)info(s,'Integridade completa.');
  else if(M.payload({bag:s.bag,capacity:s.capacity}).spare<mass)info(s,'Sem espaço. Descarte itens opcionais.');
  else{
   if(type==='reparo')s.health=Math.min(100,s.health+36);
   else{
    if(required)s.done++;
    s.bag.push([mass,required?100:type==='peças'?35:65,type]);
   }
   s.items.splice(s.items.indexOf(item),1);info(s,type==='relé'?'Relé conectado.':'Obtido · '+type);
  }
 }
 const result=M.harbor({bag:s.bag,capacity:s.capacity,health:s.health,remaining:s.remaining,inside:distance(s,s.exit)<=2.1,
  ready:s.done>=s.need,dt,damage,hold:s.hold});
 s.hold=result.hold;
 if(result.complete){s.bank=result.bank;s.end='extração'}
 else if(!s.health||s.remaining<=0){s.end=s.health?'tempo':'queda';s.bag=[]}
}
return {zones,effects,modes,create,step,walkable,objective,pickup,trace,distance,id,dt};
})();
if(typeof module==='object')module.exports=Salvage;
