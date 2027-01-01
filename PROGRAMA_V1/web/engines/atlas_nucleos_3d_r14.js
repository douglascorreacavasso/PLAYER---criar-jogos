/* R14: independent native mechanics cores, original expression, no music/assets copied. */
(function(root){"use strict";
const node=typeof module==="object",C=node?require('../studio-runtime/project_socket.js'):root.SGCore,W=node?require('../studio-runtime/workspace.js'):root.SGWorkspace,G=node?require('../studio-runtime/game.js'):root.SGGame,S=node?require('../studio-runtime/solidity.js'):root.SGSolid;
const ids=["ocean","voxel"],meta={ocean:{ref:"GAP-006",title:"Oceano de Âmbar",desc:"Navegue continuamente em três eixos por volume subaquático, recolha minerais, fabrique habitat, recarregue oxigênio, investigue o marcador profundo e retorne à superfície."},voxel:{ref:"WEB-018",title:"Terras de Argila",desc:"Mundo cúbico gerado por semente: minere e reconstrua blocos, fabrique ferramentas/painéis, sobreviva à noite e forme abrigo. Modo criativo permite voo e edição livre na área."}};
const mats={
 stone:{kind:"stone",asset:"StudioCobblestone",roughness:.85,metallic:0,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[1,1]},
 wood:{kind:"wood",asset:"StudioWeatheredWood",roughness:.7,metallic:0,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[1,1]},
 metal:{kind:"metal",asset:"StudioDiamondPlate",roughness:.54,metallic:.65,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[1,1]},
 ground:{kind:"ground",asset:"StudioClayDry",roughness:.87,metallic:0,scale:.7,finish:"natural",uvMode:"metric-planar",repeatMeters:[1,1]}
};
const types={soil:{mat:"ground",color:"#93856b"},wood:{mat:"wood",color:"#b79b73"},stone:{mat:"stone",color:"#92a5a6"},panel:{mat:"wood",color:"#e0be8d"},berry:{mat:null,color:"#be646f"}};
const dirs={north:[0,0,1],south:[0,0,-1],west:[-1,0,0],east:[1,0,0],up:[0,1,0],down:[0,-1,0]};
const clone=C.clone,dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i])),near=(a,b,r=1.4)=>dist(a,b)<=r,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),coord=(x,y,z)=>[x,y,z].join(",");
const seaStart=[0,7,-5],orePos=[[0,4,-3],[2,2,-1]],pad=[0,0,3],beacon=[0,1,4],seaSurface=7;
const darkAt=29,shelterWalls=[[-1,0,2],[-1,1,2],[1,0,2],[1,1,2],[0,0,3],[0,1,3]],shelterRoof=[0,2,2];
const seedOK=s=>Number.isInteger(s)&&s>=0&&s<=4294967295;
function entity(id,pos,size,mat,color,extra={}){
 return C.entity(id,{position:pos.slice(),size:size.slice(),role:"environment",collision:"solid",color,surface:mat?clone(mats[mat]):{kind:"solid",roughness:.7,metallic:0,scale:1},...extra});
}
function baseScene(title,sea){
 const p=C.blank(title);p.area=22;p.genre=sea?"aventura":"sobrevivencia";p.camera="third";
 p.environment={biome:"flat",sky:sea?"#17506b":"#9bc5d1",ground:sea?"#436c7a":"#74896a",light:sea?.65:1.15,fog:sea?.16:.03,sunDirection:[.5,.8,.3],lights:[{id:"traveler-lamp",name:"Luz móvel",position:sea?[0,7.3,-5]:[0,1.5,-3],color:sea?"#b8eeff":"#ffe8b9",intensity:3.6,range:7,enabled:true,attachment:{entityId:"player",localOffset:[0,sea?.55:1.25,.45]}}]};
 p.render={style:"realistic",quality:"medium",level:6,settings:{tiling:1,normalStrength:1,microStrength:.2,shadowStrength:.6,exposure:1}};
 return p;
}
function player(p,start,sea){
 p.entities.push(entity("player",start,sea?[.65,.65,.85]:[.52,1.25,.52],"metal","#e7cb89",{role:"character",body:"kinematic",shape:sea?"sphere":"box"}));
 p.actors=[{id:"player",kind:"player",speed:4,initial:"idle",home:start.slice(),route:[start.slice()],rules:[]}];
}
function seaScene(){
 const p=baseScene(meta.ocean.title,true),add=(...a)=>p.entities.push(entity(...a)),deco={collision:"decoration"};
 add("floor",[0,-.15,0],[18,.1,18],"stone","#517987",{shape:"slab",...deco});
 for(const side of [-1,1])for(let i=0;i<5;i++){
  const x=side*(5.5+i%2),z=-6+i*3.3;
  add("reef-"+side+"-"+i,[x,0,z],[1.6,1.4+i*.45,1.6],"stone","#708d9d",{shape:"sphere"});
  add("frond-"+side+"-"+i,[x-side*.8,0,z+.55],[.4,2.6+(i%2),.4],null,["#d6a0a8","#6da6aa","#a4c68a"][i%3],{shape:"cone",...deco});
  add("surface-float-"+side+"-"+i,[x,7.6,z],[.55,.18,.55],"metal","#80d8de",{shape:"cylinder",...deco});
 }
 add("central-rock",[0,0,-1],[1.3,2.5,1.1],"stone","#688a9b",{shape:"box"});
 add("vent",[-4,0,2],[.7,2.7,.7],"metal","#785f66",{shape:"cylinder"});
 add("habitat-pad",[0,-.02,3],[2.1,.06,2.1],"metal","#7dd8cf",{shape:"slab",...deco});
 for(let i=0;i<2;i++)add("mineral-"+i,orePos[i],[.65,.65,.65],"stone",i?"#e8b77b":"#9edbec",{shape:"sphere",...deco});
 add("beacon",beacon,[.55,.7,.55],"metal","#82ece1",{shape:"cylinder",...deco});
 add("surface-buoy",[-2,7,-5],[.8,.5,.8],null,"#ecc67f",{shape:"sphere",...deco});
 player(p,seaStart,true);return C.validate(p);
}
function generate(seed){
 if(!seedOK(seed))throw Error("Semente inválida");let state=seed>>>0,m=new Map;
 const next=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state>>>8};
 for(let x=-4;x<=4;x++)for(let z=-4;z<=4;z++)m.set(coord(x,-1,z),"soil");
 // Procedural ridge and trees outside central corridor and starter zone.
 for(let x=-4;x<=4;x++)for(let z=-4;z<=4;z++)if(Math.abs(x)>=3){const h=next()%3;for(let y=0;y<h;y++)m.set(coord(x,y,z),y===0?"stone":"soil");if(z>=0&&next()%5===0)m.set(coord(x,h,z),"wood");}
 for(const [x,z] of [[-1,-3],[-2,-3],[-1,-2],[-2,-2]])m.set(coord(x,0,z),"wood");
 for(const x of [1,2])m.set(coord(x,0,-3),"stone");
 for(const [x,z] of [[1,-1],[-1,-1],[2,1]])m.set(coord(x,0,z),"berry");
 return m;
}
function block(id,type,position){
 const t=types[type];if(!t)throw Error("Material inválido");
 return entity("voxel:"+id,position,type==="berry"?[.65,.75,.65]:[1,1,1],t.mat,t.color,type==="berry"?{shape:"sphere",collision:"decoration"}:{shape:"box"});
}
function voxelScene(seed){
 const p=baseScene(meta.voxel.title,false),blocks=generate(seed);
 for(const [k,type] of blocks)p.entities.push(block(k,type,k.split(",").map(Number)));
 player(p,[0,0,-3],false);return {p:C.validate(p),blocks};
}
function remove(native,id){native.p.entities=native.p.entities.filter(e=>e.id!==id);native.runtime.original=native.runtime.original.filter(e=>e.id!==id);delete native.runtime.vel[id];}
function put(native,e){if(native.p.entities.some(x=>x.id===e.id))throw Error("ID duplicado");native.p.entities.push(e);native.runtime.original.push(clone(e));native.runtime.vel[e.id]=[0,0,0];C.validate(native.p);}
function actor(native){return native.p.entities.find(e=>e.id==="player");}
// Native collision geometry and continuous swept volume in all axes; SGGame clock advances separately with idle input.
function translate(native,delta,limits,turn=true){
 const e=actor(native),pos=e.position.map((x,i)=>x+delta[i]);if(pos.some((v,i)=>v<limits[i][0]||v>limits[i][1]))return false;
 const angle=turn&&(delta[0]||delta[2])?Math.atan2(delta[0],delta[2])*180/Math.PI:e.rotationY;
 const dy=((angle-e.rotationY+180)%360+360)%360-180,q={...e,position:pos,rotationY:e.rotationY+dy};
 for(const o of native.p.entities)if(o!==e&&S.solid(o)&&S.angularSweep(e,o,q,o,{boxA:S.bounds(e),boxB:S.bounds(o)})!==false)return false;
 e.position=pos;e.rotationY=q.rotationY;return true;
}
function create(id,options={},replay){
 if(!ids.includes(id))throw Error("Jogo inexistente");const sea=id==="ocean",mode=sea?"survival":(options.mode||"survival"),seed=options.seed??17;
 if(!seedOK(seed)||!["survival","creative"].includes(mode))throw Error("Modo/semente inválido");const world=sea?{p:seaScene(),blocks:new Map}:voxelScene(seed),native=G.create(W.create(world.p)),blocks=world.blocks,placed=new Set,actions=[];
 let status="playing",turns=0,oxygen=26,health=5,hunger=12,stock={crystal:0,metal:0,soil:0,wood:0,stone:0,panel:0,berry:0},tools=0,kit=0,habitat=false,charged=false,scan=false,message="Jornada iniciada.";
 const limits=sea?[[-8,8],[0,7],[-8,8]]:[[-4.4,4.4],[0,5],[-4.4,4.4]];
 const playerCenter=()=>actor(native).position.map((x,i)=>i===1?x+actor(native).size[1]/2:x);
 const underwater=()=>actor(native).position[1]<seaSurface-.01;
 const shelter=()=>shelterWalls.every(v=>["panel","stone","wood","soil"].includes(blocks.get(coord(...v))))&&["panel","stone","wood","soil"].includes(blocks.get(coord(...shelterRoof)));
 const inShelter=()=>shelter()&&near(actor(native).position,[0,0,2],.7);
 function view(){return {id,mode,seed,status,turns,pose:actor(native).position.slice(),yaw:actor(native).rotationY,depth:sea?seaSurface-actor(native).position[1]:null,oxygen:sea?oxygen:null,health,hunger,stock:clone(stock),tools,kit,habitat,charged,scan,blocks:blocks.size,placed:[...placed],sheltered:!sea&&inShelter(),day:turns<darkAt?"dia":"noite",message,nativeTime:native.runtime.t};}
 function reachable(pos,r=3.2){return mode==="creative"||dist(playerCenter(),pos.map((v,i)=>i===1?v+.5:v))<=r;}
 function tick(){
   G.step(native,.25,{x:0,z:0});turns++;
   if(sea){if(underwater()){oxygen-=actor(native).position[1]<2?2:1;if(near(actor(native).position,[-4,1,2],1.5))oxygen--;if(oxygen<=0){oxygen=0;status="lost";message="Oxigênio esgotado."}}else oxygen=26;}
   else if(mode==="survival"){
    // A supported actor remains in place; unsupported actor settles downward by bounded swept increments.
    for(let i=0;i<5&&actor(native).position[1]>0;i++)if(!translate(native,[0,-Math.min(.2,actor(native).position[1]),0],limits,false))break;
    if(turns%4===0)hunger=Math.max(0,hunger-1);if(hunger===0&&turns%2===0)health--;
    if(turns>=darkAt&&turns%4===0&&!inShelter())health--;
    if(turns===darkAt){native.p.environment.light=.45;native.p.environment.sky="#243d60";}
    if(health<=0){health=0;status="lost";message="Sobrevivência encerrada."}
   }
 }
 function act(a){
  if(status!=="playing"||typeof a!=="string"||actions.length>=400)return false;
  const pos=actor(native).position;let spent=true;
  if(Object.hasOwn(dirs,a)){
   if(!sea&&mode==="survival"&&(a==="up"||a==="down")){
    // Jump is a bounded step onto raised block, not free flight in survival.
    if(a==="down"||!translate(native,[0,1,0],limits,false))return false;
   }else if(!translate(native,dirs[a],limits))return false;
   message="Movimento volumétrico validado.";
  }else if(!sea&&mode==="survival"&&/^jump:(north|south|west|east)$/.test(a)){
   const before=actor(native).position.slice(),yaw=actor(native).rotationY;
   if(!translate(native,[0,1,0],limits,false))return false;
   if(!translate(native,dirs[a.slice(5)],limits)){actor(native).position=before;actor(native).rotationY=yaw;return false;}
   message="Salto sobre degrau validado.";
  }else if(a==="wait"){message="Aguardando.";}
  else if(sea){
    if(a==="collect"){const i=orePos.findIndex((v,i)=>native.p.entities.some(e=>e.id==="mineral-"+i)&&near(pos,v,1.2));if(i<0)return false;remove(native,"mineral-"+i);stock[i?"metal":"crystal"]++;message="Mineral recuperado.";}
    else if(a==="craft"&&!underwater()&&stock.crystal>=1&&stock.metal>=1&&!kit&&!habitat){stock.crystal--;stock.metal--;kit=1;message="Módulo pressurizado fabricado.";}
    else if(a==="build"&&kit===1&&!habitat&&dist(pos,pad)<=2.5){const e=entity("habitat",pad,[1.7,1.5,1.7],"metal","#90cec8",{shape:"cylinder"});if(S.volume(S.bounds(e),S.bounds(actor(native)))>0||native.p.entities.some(o=>S.solid(o)&&o.id!=="player"&&S.volume(S.bounds(e),S.bounds(o))>0))return false;put(native,e);kit=0;habitat=true;native.p.environment.lights.push({id:"habitat-light",name:"Habitat",position:[0,1.7,3],range:4,color:"#a2f6d2",intensity:2,enabled:true});message="Habitat construído.";}
    else if(a==="recharge"&&habitat&&dist(pos,pad)<=2.6&&oxygen<26){oxygen=26;charged=true;spent=false;message="Oxigênio reabastecido no habitat.";}
    else if(a==="scan"&&habitat&&charged&&!scan&&near(pos,beacon,1.35)){scan=true;message="Leitura profunda realizada.";}
    else if(a==="finish"&&scan&&!underwater()){status="won";message="Expedição concluída.";}
    else return false;
  }else{
    const m=/^(mine|place):(soil|wood|stone|panel|berry|any):(-?[0-4]),(-?1|[0-4]),(-?[0-4])$/.exec(a);
    if(m){
      const [,kind,type,x,y,z]=m,v=[+x,+y,+z],k=coord(...v);
      if(!reachable(v))return false;
      if(kind==="mine"){
       const old=blocks.get(k);if(!old||mode==="survival"&&old==="stone"&&!tools)return false;
       blocks.delete(k);placed.delete(k);remove(native,"voxel:"+k);if(mode==="survival")stock[old]++;message="Bloco "+old+" minerado.";
      }else{
       if(!["soil","wood","stone","panel"].includes(type)||blocks.has(k)||mode==="survival"&&stock[type]<1)return false;
       const e=block(k,type,v);if(S.volume(S.bounds(e),S.bounds(actor(native)))>0)return false;
       put(native,e);blocks.set(k,type);placed.add(k);if(mode==="survival")stock[type]--;message="Bloco "+type+" colocado.";
      }
    }else if(a==="tool"&&mode==="survival"&&!tools&&stock.wood>=2){stock.wood-=2;tools=1;message="Ferramenta fabricada.";}
    else if(a==="panel"&&mode==="survival"&&stock.wood>=1){stock.wood--;stock.panel+=3;message="Três painéis fabricados.";}
    else if(a==="eat"&&mode==="survival"&&stock.berry>=1&&hunger<12){stock.berry--;hunger=Math.min(12,hunger+5);message="Energia restaurada.";}
    else if(a==="finish"&&(mode==="creative"?placed.size>=3:inShelter()&&tools)){status="won";message=mode==="creative"?"Exposição criada.":"Abrigo construído e validado.";}
    else return false;
  }
  actions.push(a);
  if(spent&&status==="playing")tick();else if(spent)G.step(native,.25,{x:0,z:0});
  return true;
 }
 const save=()=>({version:1,id,mode,seed,actions:actions.slice()});
 if(replay!==undefined){if(!replay||replay.version!==1||replay.id!==id||replay.mode!==mode||replay.seed!==seed||!Array.isArray(replay.actions)||replay.actions.length>400||replay.actions.some(a=>!act(a)))throw Error("Replay inválido");}
 return Object.freeze({native,view,act,save});
}
const api={ids,meta,create,generate,seaScene,voxelScene,translate,shelterWalls,shelterRoof};if(node)module.exports=api;else root.PlayerNucleosR14=api;
})(globalThis);
