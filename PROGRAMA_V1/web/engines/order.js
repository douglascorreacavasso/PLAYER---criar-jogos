'use strict';
const Order=(()=>{
const M=typeof module==='object'?require('./estandarte'):globalThis;
const places=[
 ['Pátio da Coroa',0,'Um regente vendeu o portão durante a madrugada. A guarda que ainda veste azul vai retomá-lo.','O portão reabre e a chave fica com os moradores.'],
 ['Campina de Sal',1,'A caravana do litoral foi cercada antes da travessia. As mulas carregam a última colheita.','A vila guarda sal para o inverno inteiro.'],
 ['Forja da Serra',2,'O mestre apagou a forja e levou os moldes. Defenda os aprendizes enquanto refazem as peças.','As primeiras ferramentas levam o nome de cada aprendiz.'],
 ['Torre da Névoa',0,'Os sinos tocaram sozinhos à meia-noite. Agora as sentinelas marcham contra a própria torre.','O último sino se cala quando a névoa se dissipa.'],
 ['Bosque das Sete Fontes',1,'O rio secou a montante. Proteja a nascente enquanto os barqueiros retiram a barragem.','A água toma o caminho antigo e alcança as hortas.'],
 ['Porto do Eclipse',2,'A frota chega sem bandeira. Segure o cais até o sinal da faroleira.','Uma luz verde responde do outro lado da enseada.'],
 ['Mesa dos Gigantes',0,'Cada casa do vale mandou um campeão para decidir o destino da ponte.','As duas margens assinam uma trégua sobre a ponte.'],
 ['Jardim do Exílio',1,'A rainha deposta pediu uma noite para tirar as crianças da cidade.','Ao amanhecer, só as pegadas ficaram no jardim.'],
 ['Vale Âmbar',1,'A escolta perdeu o estandarte na última curva do vale. Reúna o grupo antes da próxima onda.','As nove companhias voltam sob a mesma bandeira.']
];
const modes=['Cerco','Regência','Tempestade'];
const roles=[['Guarda',125,15,1,'Reduz dano. Dois guardas dão +3 de defesa.'],['Lanceira',88,23,2,'Ataca a duas casas.'],['Oráculo',57,20,4,'Dispara a distância e atinge vizinhos.'],['Batedor',77,18,1,'Prioriza oráculos. Avança duas casas.']];
const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
function setup(k,m,wave=0){
 if(!places[k]||![0,1,2].includes(m)||![0,1,2].includes(wave))throw RangeError();
 const foes=[],cells=[8,9,1,4,7,10];
 const plans=['01230','30211','11022','03132','20013','12303','32110','22310','03012'];
 for(let i=0;i<Math.max(4,3+wave);i++){
  const idx=cells[i],x=idx%6;
  foes.push({role:+plans[(k+wave*2+m)%9][i],pos:6*Math.floor(idx/6)+(k%2?5-x:x),level:i===0&&wave>0?2:1});
 }
 return {k,m,wave,foes,budget:5+wave,army:[]};
}
function cost(army){return army.reduce((n,u)=>n+u.level,0)}
function recruit(s,pos,role){
 if(!Number.isInteger(pos)||pos<24||pos>=36||!Number.isInteger(role)||role<0||role>3)return false;
 const found=s.army.find(u=>u.pos===pos);
 if(found?.role===role){
  if(found.level===3||cost(s.army)>=s.budget)return false;
  found.level++;return true;
 }
 if(found){found.role=role;return true}
 if(s.army.length===5||cost(s.army)>=s.budget)return false;
 s.army.push({pos,role,level:1});return true;
}
function battle(s){
 const units=[];
 for(const [team,army] of [s.army,s.foes].entries()){
  for(const {pos,role,level} of army){
   const [,life,atk,range]=roles[role],max=Math.round(life*(1+.58*(level-1)));
   units.push({id:units.length,x:pos%6,y:Math.floor(pos/6),team,role,level,hp:max,max,atk:Math.round(atk*(1+.44*(level-1))),range});
  }
 }
 return {units,turn:0,m:s.m,events:[],end:'',crown:0};
}
function step(b){
 if(b.end)return;
 b.turn++;b.events=[];
 const living=t=>b.units.filter(u=>u.team===t&&u.hp>0);
 const attacks=new Map();
 for(const u of b.units){
  if(u.hp<=0)continue;
  const allies=living(u.team),foes=living(1-u.team);
  if(!foes.length)break;
  const a=M.banner({self:u,allies,foes,defense:M.formation({allies:foes}).armor});
  const target=foes[a.target];
  if(a.range<=u.range){
   const hit=(v,n)=>attacks.set(v,(attacks.get(v)||0)+n);
   hit(target,a.damage);
   if(u.role===2)for(const v of foes)if(dist(v,target)===1)hit(v,5);
   b.events.push({from:u.id,to:target.id,damage:a.damage});
  }else{
   for(let j=0;j<(u.role===3?2:1)&&dist(u,target)>u.range;j++){
    const free=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>({x:u.x+x,y:u.y+y})).filter(p=>p.x>=0&&p.x<6&&p.y>=0&&p.y<6&&!b.units.some(v=>v.hp>0&&!dist(v,p)));
    free.sort((v,w)=>dist(v,target)-dist(w,target));
    if(!free.length||dist(free[0],target)>dist(u,target))break;
    Object.assign(u,free[0]);
   }
  }
 }
 for(const u of b.units){
  const edge=Math.min(u.x,u.y,5-u.x,5-u.y);
  const storm=b.m===2&&b.turn>=3&&edge<(b.turn>=8?2:1)?10:0;
  u.hp=Math.max(0,u.hp-(attacks.get(u)||0)-storm-(b.turn>25?12:0));
 }
 if(!living(0).length||b.m===1&&!b.units[b.crown]?.hp)b.end='derrota';
 else if(!living(1).length)b.end='vitória';
 else if(b.turn>=48)b.end='derrota';
}
return {setup,recruit,cost,battle,step,places,modes,roles};
})();
if(typeof module==='object')module.exports=Order;
