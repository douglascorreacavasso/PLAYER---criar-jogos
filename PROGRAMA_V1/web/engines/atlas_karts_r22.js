/* R22: original arcade-kart track games. Reference mechanics only, no STK code/assets/music. */
(function(root){"use strict";
const n=typeof module==="object",C=n?require('../studio-runtime/project_socket.js'):root.SGCore,W=n?require('../studio-runtime/workspace.js'):root.SGWorkspace,G=n?require('../studio-runtime/game.js'):root.SGGame;
const ids=["circuito","relogio","cristais"],meta={
 circuito:{title:"Circuito das Lanternas",desc:"Dispute duas voltas em circuito 3D contra três rivais. Controle aceleração e linha, faça derrapagem e use impulso coletável para ganhar tempo."},
 relogio:{title:"Relógio de Bronze",desc:"Duas voltas solo antes do limite. Sem itens ou nitro; escolha trajetórias e use a derrapagem do modelo arcade."},
 cristais:{title:"Rota dos Cristais",desc:"Explore as três linhas do circuito, recolha cinco cristais em pontos distintos e termine a volta no prazo; não é disputa de velocidade."}
};
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),clone=C.clone;
const mats={stone:{kind:"stone",asset:"StudioConcrete",roughness:.8,metallic:0,scale:.75,finish:"natural",uvMode:"metric-planar",repeatMeters:[2,2]},metal:{kind:"metal",asset:"StudioDiamondPlate",roughness:.5,metallic:.55,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[1,1]},wood:{kind:"wood",asset:"StudioWeatheredWood",roughness:.75,metallic:0,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[2,2]}};
const raceItems=[{a:.55,lane:0},{a:2.1,lane:-.9},{a:4.3,lane:.9}],crystals=[{a:.8,lane:-.9},{a:1.8,lane:.9},{a:3.0,lane:-.9},{a:4.3,lane:.9},{a:5.8,lane:0}];
function path(t,lane=0){const angle=t%TAU,x=(16+lane)*Math.sin(angle),z=(12+lane)*Math.cos(angle),vx=(16+lane)*Math.cos(angle),vz=-(12+lane)*Math.sin(angle);return {p:[x,0,z],yaw:Math.atan2(vx,vz)*180/Math.PI};}
const crossed=(start,end,target)=>start<target&&end>=target;
function entity(id,pos,size,mat,color,extra={}){return C.entity(id,{role:"environment",collision:"decoration",position:pos,size,color,surface:mat?clone(mats[mat]):{kind:"solid",roughness:.62,metallic:0,scale:1},...extra});}
function scene(id){
 if(!ids.includes(id))throw Error("Circuito inválido");const p=C.blank(meta[id].title);p.area=48;p.genre="corrida";p.camera="third";p.environment={biome:"flat",sky:id==="relogio"?"#a6bdcb":id==="cristais"?"#8db4c4":"#7595a6",ground:id==="cristais"?"#7e9c69":"#758c6b",light:id==="circuito"?.95:1.2,fog:.025,sunDirection:[.4,.8,.5]};p.render={style:"realistic",quality:"medium",level:6,settings:{tiling:1,normalStrength:1,microStrength:.2,shadowStrength:.6,exposure:1}};
 const add=(...a)=>p.entities.push(entity(...a));
 for(let i=0;i<56;i++){const a=i*TAU/56,v=path(a),next=path(a+TAU/56),len=Math.hypot(next.p[0]-v.p[0],next.p[2]-v.p[2]);add("road-"+i,[v.p[0],-.035,v.p[2]],[4.6,.075,len+0.3],"stone","#797f82",{rotationY:v.yaw,shape:"slab"});for(const side of [-1,1]){const k=path(a,side*2.38);add("curb-"+i+"-"+side,[k.p[0],.025,k.p[2]],[.24,.08,len+.1],null,i%2?"#e7d4a2":"#bd8b83",{rotationY:v.yaw,shape:"slab"});}}
 for(let i=0;i<10;i++){const q=path(i*TAU/10,4.7);add("pole-"+i,q.p,[.18,2.4,.18],"metal","#a5b9b9",{shape:"cylinder"});add("lamp-"+i,[q.p[0],2.4,q.p[2]],[.35,.35,.35],null,"#edc879",{shape:"sphere"});}
 for(let i=0;i<8;i++){const a=i*TAU/8,q=path(a,-6.1);add("tree-"+i,q.p,[.45,1.6,.45],"wood","#ac9669",{shape:"cylinder"});add("leaf-"+i,[q.p[0],1.5,q.p[2]],[1.65,1.6,1.65],null,"#6e986a",{shape:"cone"});}
 const start=path(0);add("player",start.p,[.85,.36,1.05],"metal","#d6a96f",{role:"character",body:"kinematic",shape:"box",rotationY:start.yaw});p.actors=[{id:"player",kind:"player",speed:1,initial:"idle",home:start.p,route:[start.p],rules:[]}];
 const list=id==="circuito"?raceItems:id==="cristais"?crystals:[];list.forEach((it,i)=>{const q=path(it.a,it.lane);add("pickup-"+i,[q.p[0],.17,q.p[2]],[.38,.5,.38],null,id==="circuito"?"#78e5d5":"#ecc877",{shape:id==="circuito"?"cylinder":"sphere"});});
 const pole=path(0,2.6),pole2=path(0,-2.6);for(const q of [pole,pole2])add("start-pole-"+q.p[2],[q.p[0],0,q.p[2]],[.25,2,.25],"metal","#dfb782");add("start-arch",[0,2,12],[.4,.2,5.4],"metal","#d9c6a0",{rotationY:0});
 return C.validate(p);
}
function create(id,replay){
 const native=G.create(W.create(scene(id))),ai=id==="circuito"?[{name:"Rubi",progress:-.18,lane:-.8,rate:.204,color:"#bb817f"},{name:"Sálvia",progress:-.32,lane:.82,rate:.195,color:"#83b9a1"},{name:"Cobalto",progress:-.48,lane:-1.4,rate:.185,color:"#79a7c7"}]:[];
 let status="playing",progress=0,speed=0,throttle=0,lane=0,drifting=false,meter=0,boost=0,nitro=0,driftBoosts=0,nitroUses=0,pickups=[],turns=0,collisions=0,message="Largada preparada.";
 const itemTemplates=native.p.entities.filter(e=>e.id.startsWith("pickup-")).map(clone),actions=[],limit=id==="cristais"?95:id==="relogio"?62:75,targetLap=id==="cristais"?1:2;
 const add=e=>{native.p.entities.push(e);native.runtime.original.push(clone(e));native.runtime.vel[e.id]=[0,0,0]};
 const remove=prefix=>{const ids=native.p.entities.filter(e=>e.id.startsWith(prefix)).map(e=>e.id);native.p.entities=native.p.entities.filter(e=>!e.id.startsWith(prefix));native.runtime.original=native.runtime.original.filter(e=>!e.id.startsWith(prefix));ids.forEach(x=>delete native.runtime.vel[x]);};
 function kart(prefix,t,l,color,player=false){const q=path(t,l),yaw=q.yaw,rad=yaw*Math.PI/180,off=(x,y,z)=>[q.p[0]+Math.cos(rad)*x+Math.sin(rad)*z,y,q.p[2]-Math.sin(rad)*x+Math.cos(rad)*z];
  if(player){const e=native.p.entities.find(e=>e.id==="player");e.position=q.p;e.rotationY=yaw;}else add(entity(prefix+":body",q.p,[.85,.36,1.05],"metal",color,{rotationY:yaw}));
  add(entity(prefix+":nose",off(0,.08,.37),[.66,.22,.72],"metal",color,{shape:"sphere",rotationY:yaw}));
  add(entity(prefix+":seat",off(0,.3,-.16),[.45,.32,.46],null,"#344b50",{shape:"box",rotationY:yaw}));
  for(const side of [-1,1])for(const z of [-.36,.36])add(entity(prefix+":wheel:"+side+":"+z,off(side*.48,.03,z),[.22,.31,.32],null,"#263436",{shape:"sphere",rotationY:yaw}));
 }
 function update(){remove("kart:");kart("kart:player",progress,lane,"#d6a96f",true);ai.forEach((r,i)=>kart("kart:ai"+i,r.progress,r.lane,r.color));}
 update();
 function view(){return {id,status,progress,laps:Math.floor(progress/TAU),targetLap,turns,limit,lane,speed,throttle,drifting,meter,boost,nitro,driftBoosts,nitroUses,pickups:pickups.slice(),collisions,ai:clone(ai),position:path(progress,lane).p,message,nativeTime:native.runtime.t};}
 function tick(){
  const prev=progress,curve=Math.abs(Math.cos(progress))>.35||Math.abs(Math.sin(progress))>.7;
  if(drifting&&curve&&Math.abs(lane)<=1.55&&speed>.8)meter=Math.min(5,meter+1);
  let target=throttle*.9+(boost>0?.85:0);
  if(Math.abs(lane)>1.82)target=Math.min(target,1.1);
  if(drifting)target=Math.max(0,target-.12);
  speed+=clamp(target-speed,-.55,.5);progress+=Math.max(0,speed*.105);
  const items=id==="circuito"?raceItems:id==="cristais"?crystals:[];
  for(let i=0;i<items.length;i++){const it=items[i];for(let lap=Math.max(0,Math.floor(prev/TAU));lap<=Math.floor(progress/TAU);lap++){
    const k=(id==="cristais"?i:lap+":"+i);if(!pickups.includes(k)&&crossed(prev,progress,it.a+lap*TAU)&&Math.abs(lane-it.lane)<=.67){pickups.push(k);if(id==="circuito"){nitro=Math.min(3,nitro+1);remove("pickup-"+i);}else remove("pickup-"+i);message=id==="cristais"?"Cristal coletado.":"Carga de impulso coletada.";}
  }}
  if(id==="circuito"&&Math.floor(prev/TAU)!==Math.floor(progress/TAU)){for(const t of itemTemplates)if(!native.p.entities.some(e=>e.id===t.id))add(clone(t));}
  if(boost>0)boost--;
  for(const r of ai){r.progress+=r.rate*(1+Math.sin(turns*.37+r.rate)*.06);if(Math.abs(r.progress-progress)<.055&&Math.abs(r.lane-lane)<.48){speed*=.7;collisions++;}}
  turns++;G.step(native,.25,{x:0,z:0});update();
  if(progress>=targetLap*TAU){
   if(id==="cristais"&&pickups.length===5||id==="relogio"&&turns<=limit||id==="circuito"&&ai.every(r=>r.progress<targetLap*TAU)){status="won";message="Meta da pista alcançada.";}
   else if(id==="cristais"){message="Faltam cristais; continue a busca.";}else{status="lost";message="Rivais primeiro ou prazo encerrado.";}
  }
  if(status==="playing"&&(turns>=limit||id==="circuito"&&ai.some(r=>r.progress>=targetLap*TAU))){status="lost";message="Tempo ou corrida encerrados.";}
 }
 function act(a){
  if(status!=="playing"||typeof a!=="string"||actions.length>=280)return false;
  if(a==="more"){if(throttle>=3)return false;throttle++;}
  else if(a==="less"){if(throttle<=0)return false;throttle--;}
  else if(a==="left"){if(lane<=-2.7)return false;lane=Math.round(Math.max(-2.7,lane-.9)*10)/10;}
  else if(a==="right"){if(lane>=2.7)return false;lane=Math.round(Math.min(2.7,lane+.9)*10)/10;}
  else if(a==="drift"){if(drifting){if(meter>=2){boost=Math.max(boost,3);driftBoosts++;message="Impulso de derrapagem.";}meter=0;drifting=false;}else{drifting=true;meter=0;message="Derrapagem arcade ativa.";}}
  else if(a==="nitro"&&id==="circuito"&&nitro>0){nitro--;nitroUses++;boost=Math.max(boost,4);message="Impulso consumido.";}
  else if(a==="tick")tick();else return false;
  if(a!=="tick")update();actions.push(a);return true;
 }
 const save=()=>({version:1,id,actions:actions.slice()});if(replay!==undefined){if(!replay||replay.version!==1||replay.id!==id||!Array.isArray(replay.actions)||replay.actions.length>280||replay.actions.some(a=>!act(a)))throw Error("Replay inválido");}
 return Object.freeze({native,view,act,save});
}
const api={ids,meta,scene,create,path};if(n)module.exports=api;else root.PlayerKartsR22=api;
})(globalThis);
