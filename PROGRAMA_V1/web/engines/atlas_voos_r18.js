/* R18: original civil flight games. Dimensionless game flight dynamics, not aviation training. */
(function(root){"use strict";
const node=typeof module==="object",C=node?require('../studio-runtime/project_socket.js'):root.SGCore,W=node?require('../studio-runtime/workspace.js'):root.SGWorkspace,G=node?require('../studio-runtime/game.js'):root.SGGame,S=node?require('../studio-runtime/solidity.js'):root.SGSolid;
const ids=["horizonte","correio","nuvens"],meta={
 horizonte:{title:"Horizonte Civil",desc:"Decole em pista fictícia, atravesse dois portões tridimensionais e pouse no destino com controle de energia e altitude."},
 correio:{title:"Correio das Serras",desc:"Carregue encomenda civil, ajuste velocidade/rumo diante de vento simulado e entregue após pousar."},
 nuvens:{title:"Observatório de Nuvens",desc:"Realize duas leituras meteorológicas dentro de regiões tridimensionais e retorne à pista, preservando energia de voo."}
};
const mats={wood:{kind:"wood",asset:"StudioWeatheredWood",roughness:.73,metallic:0,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[1,1]},stone:{kind:"stone",asset:"StudioCobblestone",roughness:.8,metallic:0,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[2,2]},metal:{kind:"metal",asset:"StudioDiamondPlate",roughness:.52,metallic:.55,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[1,1]}};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),clone=C.clone,dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const gates=[[0,3,-8],[0,4,4]],cargoGates=[[1,3,-8],[2,4,4]],sampleGates=[[0,5,-4],[1,5,8]],runways={A:{x:0,zMin:-30,zMax:-16},B:{x:0,zMin:17,zMax:30}};
function inRunway(p,name){const r=runways[name];return Math.abs(p[0]-r.x)<=3&&p[2]>=r.zMin&&p[2]<=r.zMax;}
function entity(id,position,size,mat,color,extra={}){return C.entity(id,{role:"environment",collision:"decoration",position,size,color,surface:mat?clone(mats[mat]):{kind:"solid",roughness:.72,metallic:0,scale:1},...extra});}
function scene(id){
 if(!ids.includes(id))throw Error("Missão inválida");const p=C.blank(meta[id].title);p.area=76;p.genre="simulacao";p.camera="third";
 p.environment={biome:"flat",sky:id==="nuvens"?"#6a859b":id==="correio"?"#bfc6b8":"#8cbdd0",ground:id==="correio"?"#718460":"#8aa17a",light:id==="nuvens"?.85:1.2,fog:.022,sunDirection:[.4,.85,.35]};
 p.environment.atmosphere={count:id==="nuvens"?48:18,speed:.18,size:5,opacity:.24,color:"#d5e2e9",reflection:.2,haze:.14,seed:1837};p.environment.lights=[{id:"flight-marker",name:"Luz móvel da aeronave fictícia",position:[0,2,-25],color:"#fff0b2",intensity:1.7,range:7,enabled:true}];
 p.render={style:"realistic",quality:"medium",level:6,settings:{tiling:1,normalStrength:1,microStrength:.2,shadowStrength:.6,exposure:1}};
 const add=(...a)=>p.entities.push(entity(...a));
 for(const [name,z] of [["A",-23],["B",23.5]]){add("runway-"+name,[0,-.04,z],[6.2,.06,14],"stone","#7f8788",{shape:"slab"});for(let i=-5;i<=5;i+=2)add("stripe-"+name+i,[0,.025,z+i],[.2,.02,.8],null,"#f8eed3",{shape:"slab"});for(const x of [-3,3])add("edge-"+name+x,[x,.023,z],[.12,.02,13],null,"#dfd1a5",{shape:"slab"});}
 for(let i=0;i<16;i++){const x=(i%2?1:-1)*(16+i%4*2.7),z=-34+(i%8)*9.5;
  add("hill-"+i,[x,0,z],[8,3+i%5,10],"stone","#81918c",{shape:"sphere",collision:"solid"});
 }
 for(const side of [-1,1])for(let i=0;i<8;i++){const x=side*(8+i%3*2),z=-27+i*7.7;add("trunk-"+side+"-"+i,[x,0,z],[.45,1.7,.45],"wood","#8d7e62",{shape:"cylinder"});add("crown-"+side+"-"+i,[x,1.55,z],[1.6,2,1.6],null,"#77976b",{shape:"cone"});}
 for(const z of [-23,23])for(const x of [-6,6]){add("hangar-"+x+"-"+z,[x,0,z],[3,2,3],"metal","#acb9bb",{collision:"solid"});add("roof-"+x+"-"+z,[x,2,z],[3.25,.45,3.25],"metal","#819d9c",{shape:"ramp"});add("door-"+x+"-"+z,[x,.1,z-1.55],[2.1,1.8,.12],"wood","#c8b58d");for(const dx of [-1.2,1.2])add("frame-"+x+"-"+z+"-"+dx,[x+dx,0,z-1.66],[.13,2,.13],"wood","#b6a27d");}
 const targets=id==="horizonte"?gates:id==="correio"?cargoGates:sampleGates;
 for(let k=0;k<targets.length;k++){const [x,y,z]=targets[k];for(const side of [-1,1])add("gate-post-"+k+"-"+side,[x+side*1.7,y-1.2,z],[.12,2.5,.14],null,id==="nuvens"?"#e1d5a3":"#84e1cb");add("gate-top-"+k,[x,y+1.2,z],[3.5,.12,.14],null,"#e8c67b");}
 if(id==="nuvens")for(let i=0;i<6;i++)add("cloud-"+i,[6+(i%3)*2,8.5+(i%2),-12+i*5],[3.6,1.1,2.8],null,"#b4c5d2",{shape:"sphere"});
 const start=id==="nuvens"?[0,5,-14]:[0,0,-25];
 add("plane",start.slice(),[.85,.5,1.65],"metal","#e7d4aa",{role:"character",body:"kinematic",collision:"solid",shape:"sphere"});
 p.actors=[{id:"plane",kind:"player",speed:1,initial:"idle",home:start.slice(),route:[start.slice()],rules:[]}];
 // Original visual components, updated together with the kinematic aircraft.
 for(const [name,size,color] of [["wing",[2.5,.12,.52],"#c4dad7"],["tail",[1.05,.13,.37],"#c6c9ad"],["fin",[.14,.55,.43],"#d8a26c"],["canopy",[.48,.28,.58],"#80c6d0"],["nose",[.32,.32,.4],"#e6b475"],["blade1",[.12,.12,.12],"#f4dd9d"],["blade2",[.12,.12,.12],"#f4dd9d"],["blade3",[.12,.12,.12],"#f4dd9d"]])add("body:"+name,start.slice(),size,"metal",color,{shape:name==="canopy"||name==="nose"?"sphere":"box"});
 return C.validate(p);
}
function create(id,replay){
 const native=G.create(W.create(scene(id))),targets=id==="horizonte"?gates:id==="correio"?cargoGates:sampleGates;
 let status="playing",steps=0,throttle=id==="nuvens"?2:0,speed=id==="nuvens"?1.4:0,pitch=0,heading=0,bank=0,fuel=id==="correio"?58:64,airborne=id==="nuvens",landed=false,cargo=false,delivered=false,done=[],samples=[],message="Aeronave fictícia pronta.",wind=[0,0],actions=[];
 const plane=()=>native.p.entities.find(e=>e.id==="plane");
 function updateParts(){const e=plane(),r=heading*Math.PI/180,cs=Math.cos(r),sn=Math.sin(r),offsets={wing:[0,.22,.08],tail:[0,.25,-.65],fin:[0,.36,-.65],canopy:[0,.37,.3],nose:[0,.16,.76],blade1:[0,.25,1],blade2:[0,.25,1],blade3:[0,.25,1]};
  native.p.environment.lights[0].position=[e.position[0]+sn*.7,e.position[1]+.65,e.position[2]+cs*.7];
  for(const o of native.p.entities.filter(x=>x.id.startsWith("body:"))){const part=o.id.slice(5),q=offsets[part].slice();if(part.startsWith("blade")){const a=steps*(.3+throttle*.32)+(Number(part.at(-1))-1)*Math.PI*2/3;q[0]+=.35*Math.cos(a);q[1]+=.35*Math.sin(a);}const [x,y,z]=q,yLocal=y+pitch*z*.1+bank*x*.12;o.position=[e.position[0]+cs*x+sn*z,e.position[1]+yLocal,e.position[2]-sn*x+cs*z];o.rotationY=heading;}}
 updateParts();
 function view(){return {id,status,steps,pose:plane().position.slice(),throttle,speed,pitch,heading,bank,fuel,airborne,landed,cargo,delivered,done:done.slice(),samples:samples.slice(),wind:wind.slice(),message,nativeTime:native.runtime.t};}
 function tick(){
  const e=plane(),old=e.position.slice(),target=throttle*.75,acc=cargo?.36:.5;speed+=clamp(target-speed,-acc,acc);
  let r=heading*Math.PI/180;wind=id==="correio"?[.11,0]:id==="nuvens"?[(steps%8<4?.12:-.12),.025]:[0,0];
  const move=[Math.sin(r)*speed+wind[0],0,Math.cos(r)*speed+wind[1]];
  let dy=0;if(old[1]>0||speed>=1.15&&pitch>0){dy=pitch*speed*.52;if(old[1]>0&&speed<.9)dy-=.55;}
  const next=[old[0]+move[0],old[1]+dy,old[2]+move[2]],landing=old[1]>0&&next[1]<=0;
  if(!airborne&&old[1]===0&&next[1]>.05){if(!inRunway(old,"A")){status="lost";message="Decolagem fora da pista fictícia.";}else{airborne=true;message="Aeronave no ar.";}}
  if(landing){next[1]=0;if(inRunway(next,"B")&&speed<=1.6&&pitch<0){landed=true;message="Pouso aceito pelo simulador.";}else{status="lost";message="Toque fora da janela de pouso do jogo.";}}
  if(old[1]===0&&next[1]<0)next[1]=0;
  if(next[1]>13||Math.abs(next[0])>34||Math.abs(next[2])>34){status="lost";message="Limite do espaço de treino excedido.";}
  const q={...e,position:next,rotationY:heading},blocked=native.p.entities.some(o=>o!==e&&S.solid(o)&&S.angularSweep(e,o,q,o,{boxA:S.bounds(e),boxB:S.bounds(o)})!==false);
  if(blocked){status="lost";message="Colisão geométrica detectada.";}
  else if(status==="playing"){e.position=next;e.rotationY=heading;
   if(id!=="nuvens"){const i=done.length;if(i<targets.length&&dist(next,targets[i])<2.65){done.push(i);message="Portão "+(i+1)+" alcançado."}}
  }
  steps++;fuel=Math.max(0,fuel-(.2+throttle*.27+(cargo?.15:0)));if(fuel<=0&&status==="playing"){status="lost";message="Energia de voo esgotada.";}if(steps>=65&&status==="playing"){status="lost";message="Prazo de missão esgotado.";}
  if(status==="playing"&&landed){if(id==="horizonte"&&done.length===2){status="won";message="Rota e pouso validados.";}else if(id==="nuvens"&&samples.length===2){status="won";message="Leituras e pouso validados.";}else if(id!=="correio"||done.length!==2||!cargo){status="lost";message="Pouso sem completar a missão."}}
  G.step(native,.25,{x:0,z:0});G.step(native,.25,{x:0,z:0});
  for(const cloud of native.p.entities.filter(e=>e.id.startsWith("cloud-")))cloud.position[0]+=wind[0]*.3;
  updateParts();bank*=.6;
 }
 function act(a){
  if(status!=="playing"||typeof a!=="string"||actions.length>=220)return false;
  if(a==="more"){if(throttle===3)return false;throttle++;}
  else if(a==="less"){if(throttle===0)return false;throttle--;}
  else if(a==="pitch-up"){if(pitch===1)return false;pitch++;}
  else if(a==="pitch-down"){if(pitch===-1)return false;pitch--;}
  else if(a==="level")pitch=0;
  else if(a==="turn-left"){heading-=15;bank=-1;}
  else if(a==="turn-right"){heading+=15;bank=1;}
  else if(a==="tick"){if(landed)return false;tick();}
  else if(a==="load"&&id==="correio"&&!airborne&&!cargo&&inRunway(plane().position,"A")){cargo=true;message="Encomenda civil a bordo.";}
  else if(a==="deliver"&&id==="correio"&&landed&&cargo&&done.length===2){cargo=false;delivered=true;status="won";message="Entrega concluída.";}
  else if(a==="sample"&&id==="nuvens"&&samples.length<targets.length&&dist(plane().position,targets[samples.length])<2.5){samples.push(samples.length);fuel=Math.max(0,fuel-2);message="Leitura de nuvem "+samples.length+" registrada.";}
  else return false;
  if(a!=="tick"){const e=plane();e.rotationY=heading;updateParts();}
  actions.push(a);return true;
 }
 const save=()=>({version:1,id,actions:actions.slice()});if(replay!==undefined){if(!replay||replay.version!==1||replay.id!==id||!Array.isArray(replay.actions)||replay.actions.length>220||replay.actions.some(a=>!act(a)))throw Error("Replay inválido");}
 return Object.freeze({native,view,act,save});
}
const api={ids,meta,scene,create};if(node)module.exports=api;else root.PlayerVoosR18=api;
})(globalThis);
