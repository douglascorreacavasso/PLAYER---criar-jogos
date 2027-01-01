/* Original interactive native 3D workshop and magical archive. No external assets. */
(function(G){"use strict";
const node=typeof module==="object",C=node?require("../studio-runtime/project_socket.js"):G.SGCore,W=node?require("../studio-runtime/workspace.js"):G.SGWorkspace,Game=node?require("../studio-runtime/game.js"):G.SGGame;
const ids=["cozinha","torre"],meta={cozinha:{title:"Cozinha das Marés",ref:"WEB-029",intro:"Prepare dois pedidos em sequência, cozinhe no tempo certo e entregue antes do prazo."},torre:{title:"Torre do Silêncio",ref:"WEB-024",intro:"Leia dois glifos mágicos e alcance a saída sem saturar o medidor de brilho do vigia."}};
const material={wood:{kind:"wood",asset:"Planks011",roughness:.78,metallic:0,scale:.7,finish:"natural",uvMode:"metric-planar",repeatMeters:[2,2]},stone:{kind:"stone",asset:"Bricks063",roughness:.84,metallic:0,scale:.7,finish:"natural",uvMode:"metric-planar",repeatMeters:[2,2]},metal:{kind:"metal",asset:"PaintedMetal015",roughness:.36,metallic:.68,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[1,1]}};
const cp=x=>JSON.parse(JSON.stringify(x)),dirs={north:[0,1],south:[0,-1],west:[-1,0],east:[1,0],idle:[0,0]},kitchenStations=[{id:"storage",x:-3,z:-3},{id:"prep",x:3,z:-3},{id:"stove",x:3,z:2},{id:"service",x:-3,z:2}];
function scene(id){
 if(!ids.includes(id))throw Error("Jogo inexistente");let p=C.blank(meta[id].title),cook=id==="cozinha";p.area=24;p.genre=cook?"simulacao":"aventura";p.camera=cook?"third":"first";
 p.environment={biome:"flat",sky:cook?"#8396a4":"#2b3547",ground:"#6d7775",light:cook?1.08:.52,fog:cook?0:.09,sunDirection:[.4,.8,.2],atmosphere:{count:0,speed:0,size:1,opacity:0,color:"#b1c6d0",reflection:.3,haze:0,seed:32},lights:[{id:"hand-light",name:"Luz viajante",position:[0,1.5,-5],color:cook?"#ffedc8":"#e7d4ff",intensity:cook?2.5:3.7,range:7,enabled:true,attachment:{entityId:"player",localOffset:[0,1.55,.35]}},{id:"ceiling",name:"Luminária ambiente",position:[0,3.2,1],color:cook?"#ffe5bb":"#9aafff",intensity:cook?3.5:.7,range:9,enabled:true}]};
 p.render={style:"realistic",quality:"medium",level:6,settings:{tiling:1,normalStrength:1,microStrength:.22,shadowStrength:.6,exposure:1.1}};
 const add=(name,pos,size,m,color,extra={})=>{let e=C.entity(name,{role:"environment",position:pos,size,color,surface:m?cp(material[m]):{kind:"solid",roughness:.58,metallic:0,scale:1},...extra});p.entities.push(e);return e};
 const dec={collision:"decoration"};add("floor",[0,-.13,0],[16,.1,18],cook?"stone":"wood",cook?"#b1aaa0":"#97785e",{...dec,shape:"slab"});
 for(const x of [-7.5,7.5])add("wall"+x,[x,0,0],[.25,3.9,17.4],"stone","#b3bdba");
 add("backwall",[0,0,8.5],[15.5,4,.25],"stone","#c4c8be");
 if(cook){
  for(const [idx,s] of kitchenStations.entries()){
   let x=s.x+(s.x>0?1.2:-1.2),z=s.z;
   add(s.id+"-cabinet",[x,0,z],[1.45,.99,2.1],"wood","#a0a591");
   add(s.id+"-counter",[x,.99,z],[1.7,.12,2.28],s.id==="stove"?"metal":"stone","#b4c4c4",dec);
   add(s.id+"-marker",[s.x,.02,z],[.8,.06,.8],null,["#e3b975","#94dce1","#f5a273","#9eeab6"][idx],{shape:"slab",...dec});
   for(let j=0;j<2;j++)add(s.id+"-handle-"+j,[x+(s.x>0?-.75:.75),.56,z-.55+j*1.1],[.08,.1,.4],"metal","#cacfce",dec);
  }
  for(let i=0;i<3;i++)add("food-"+i,[-4.2,1.13,-3.7+i*.62],[.24,.36,.26],null,i===0?"#efbd65":i===1?"#7bd6a1":"#d8bbab",{shape:"cylinder",...dec});
  add("cut-board",[4.2,1.12,-3],[.85,.06,1.25],"wood","#bc8555",dec);
  add("pot",[4.2,1.11,2],[.68,.55,.68],"metal","#9caab0",{shape:"cylinder",...dec});
  add("plate",[-4.2,1.12,2],[.7,.05,.7],null,"#f2e2d0",{shape:"cylinder",...dec});
  for(let i=0;i<4;i++){add("lamp-"+i,[-4.5+i*3,3.4,1],[.42,.25,.42],"metal","#d6b88d",{shape:"cone",...dec});}
  add("service-wall",[0,0,6.6],[2,.95,.65],"wood","#a4b29c");
 }else{
  for(let i=0;i<6;i++){
   const x=i%2?-5:5,z=-5+Math.floor(i/2)*5;add("column-"+i,[x,0,z],[.72,3.3,.72],"stone","#9298a8",{shape:"cylinder"});
   add("cap-"+i,[x,3.25,z],[1.15,.25,1.15],"metal","#b9b7cb",dec);
  }
  add("screen-center",[0,0,-1.1],[1.2,2,1.4],"stone","#a9a5bb");
  for(const [i,x] of [[0,-3],[1,3]]){add("console-"+i,[x+(x>0?1:-1),0,0],[.9,1.1,.9],"wood","#947f65");add("glyph-"+i,[x+(x>0?1:-1),1.16,0],[.42,.42,.42],null,"#db9eff",{shape:"sphere",...dec});add("glyph-mark-"+i,[x,.01,0],[.7,.04,.7],null,"#daacf5",{shape:"slab",...dec})}
  add("exit",[0,.03,6.6],[1.3,.05,1.3],null,"#a7e8d9",{shape:"slab",...dec});
  add("exit-left",[-1.1,0,7.1],[.45,2.5,.45],"stone","#b5afc9");add("exit-right",[1.1,0,7.1],[.45,2.5,.45],"stone","#b5afc9");add("exit-top",[0,2.5,7.1],[2.65,.35,.45],"metal","#c4b4d4",dec);
  add("watcher",[0,0,3],[.52,1.1,.52],null,"#b772eb",{role:"npc",shape:"cylinder",body:"kinematic"});
  p.actors.push({id:"watcher",kind:"npc",speed:1.1,initial:"patrol",home:[0,0,3],route:[[-2.5,0,3],[2.5,0,3]],rules:[]})
 }
 const start=[0,0,-5.5];add("player",start,[.4,1.1,.4],null,cook?"#f4dbb0":"#cfc4ec",{role:"character",body:"kinematic"});
 p.actors.push({id:"player",kind:"player",speed:4,initial:"idle",home:start,route:[start],rules:[]});
 return C.validate(p)
}
function create(id,replay){
 let native=Game.create(W.create(scene(id))),actions=[],status="playing",carried=null,order=0,prep=0,heatAt=null,heatState="idle",lamp=true,exposure=0,glyphs=[],msg=meta[id].intro,deadline=id==="cozinha"?30:28;
 const player=()=>native.p.entities.find(e=>e.id==="player"),watcher=()=>native.p.entities.find(e=>e.id==="watcher"),near=(x,z)=>Math.hypot(player().position[0]-x,player().position[2]-z)<1.4;
 const time=()=>native.runtime.t;
 function setLamp(){native.p.environment.lights[0].enabled=lamp}
 function view(){return {id,status,pose:player().position.slice(),seconds:time(),deadline,carried,order,prep,heatState,lamp,exposure,glyphs:[...glyphs],msg,watcher:watcher()?.position.slice()||null}}
 function cooking(){
  if(heatAt===null)return;let t=time()-heatAt,needed=order===0?1:1.5;
  heatState=t+1e-7>=needed?"ready":"heating";
  if(t>needed+1.5){status="lost";msg="Prato passou do ponto."}
 }
 function useKitchen(){
  const s=kitchenStations.find(s=>near(s.x,s.z));if(!s)return false;
  if(s.id==="storage"&&carried===null&&heatAt===null){carried="raw";prep=0;msg="Ingrediente fresco recolhido."}
  else if(s.id==="prep"&&carried==="raw"){prep++;if(prep>=order+1){carried="prepared";msg="Ingrediente preparado."}else msg="Mais uma operação de preparo."}
  else if(s.id==="stove"&&carried==="prepared"&&heatAt===null){heatAt=time();heatState="heating";carried=null;msg="Cozimento iniciado."}
  else if(s.id==="stove"&&carried===null&&heatState==="ready"){carried="cooked";heatAt=null;heatState="idle";msg="Retirado no ponto."}
  else if(s.id==="service"&&carried==="cooked"){order++;carried=null;msg="Pedido servido!";if(order===2){status="won";msg="Dois pedidos servidos!"}}
  else return false
  return true
 }
 function useTower(){
  if(!lamp)return false
  let i=[-3,3].findIndex(x=>near(x,0));if(i!==-1&&!glyphs.includes(i)){glyphs.push(i);msg="Glifo "+(i+1)+" copiado.";return true}
  if(near(0,6.6)&&glyphs.length===2){status="won";msg="Arquivo de magia concluído.";return true}
  return false
 }
 function act(a){if(status!=="playing"||actions.length>=160||typeof a!=="string")return false;
  let d=dirs[a];if(a==="interact"){let ok=id==="cozinha"?useKitchen():useTower();if(!ok)return false;d=[0,0]}
  else if(a==="lamp"&&id==="torre"){lamp=!lamp;setLamp();msg=lamp?"Luz acesa.":"Luz reduzida.";d=[0,0]}
  if(!d)return false;Game.step(native,.25,{x:d[0],z:d[1]});actions.push(a);
  if(status==="playing"){if(id==="cozinha")cooking();else{const w=watcher(),p=player();if(lamp&&Math.hypot(w.position[0]-p.position[0],w.position[2]-p.position[2])<3.6)exposure+=.25;else exposure=Math.max(0,exposure-.125);if(exposure>=1.5){status="lost";msg="Vigia mágico saturou o medidor de brilho."}}
  if(time()>deadline&&status==="playing"){status="lost";msg="Prazo encerrado."}}
  return true
 }
 if(replay!==undefined){if(!replay||replay.id!==id||replay.version!==1||!Array.isArray(replay.actions)||replay.actions.length>160)throw Error("Replay inválido");for(const a of replay.actions)if(!act(a))throw Error("Ação inválida no replay")}
 return Object.freeze({act,view,save:()=>({id,version:1,actions:[...actions]}),native})
}
const api=Object.freeze({ids:Object.freeze(ids),meta:cp(meta),scene,create});if(node)module.exports=api;else G.PlayerInteracoes3DR11=api;
})(globalThis);
