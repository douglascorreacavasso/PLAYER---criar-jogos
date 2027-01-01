/* Atlas R10: two original 3D native games, no external assets or audio. */
(function(root){"use strict";
const node=typeof module==="object",C=node?require('../studio-runtime/project_socket.js'):root.SGCore,W=node?require('../studio-runtime/workspace.js'):root.SGWorkspace,G=node?require('../studio-runtime/game.js'):root.SGGame;
const ids=["GAP-006","WEB-018"],meta={
 "GAP-006":{title:"Abismo de Safira",desc:"Pilote o veículo de pesquisa no fundo marinho, escaneie dois módulos e volte ao cais antes de acabar o oxigênio simulado."},
 "WEB-018":{title:"Oficina do Vale Cúbico",desc:"Colete três minérios, construa três módulos nas bases indicadas e conclua a oficina antes do fim da jornada."}
};
const mats={stone:{kind:"stone",asset:"StudioCobblestone",roughness:.85,metallic:0,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[2,2]},metal:{kind:"metal",asset:"StudioDiamondPlate",roughness:.52,metallic:.6,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[1,1]},wood:{kind:"wood",asset:"StudioWeatheredWood",roughness:.72,metallic:0,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[2,2]}};
const directions={north:[0,1],south:[0,-1],west:[-1,0],east:[1,0],wait:[0,0]};
const solid={kind:"solid",roughness:.7,metallic:0,scale:1};
const start=[0,0,-6], scans=[[0,0,-3],[3,0,1]], ores=[[0,0,-4],[2,0,-4],[-2,0,-4]],pads=[[3,0,2],[0,0,4],[-3,0,2]];
const clone=C.clone,marker=(id,p)=>p.entities.find(x=>x.id===id),near=(a,b,r=1.1)=>Math.hypot(a[0]-b[0],a[2]-b[2])<=r;
function scene(id){
 if(!ids.includes(id))throw Error("Jogo inexistente");let sea=id==="GAP-006",p=C.blank(meta[id].title);p.area=22;p.genre=sea?"aventura":"simulacao";p.camera="third";
 p.environment={biome:"flat",sky:sea?"#1b5068":"#a9c9cd",ground:sea?"#496c72":"#6c8753",light:sea?.65:1.2,fog:sea?.18:.03,sunDirection:[.5,.8,.3],atmosphere:{count:0,speed:0,size:1,opacity:0,color:"#b4c4cb",reflection:.3,haze:0,seed:11},lights:[{id:"traveler-lamp",name:"Luz móvel",position:[0,1.4,-6],color:sea?"#c2f6ff":"#fff1c4",intensity:3.5,range:7,enabled:true,attachment:{entityId:"player",localOffset:[0,1.3,.5]}}]};
 p.render={style:"realistic",quality:"medium",level:6,settings:{tiling:1,normalStrength:1,microStrength:.18,shadowStrength:.6,exposure:1.0}};
 const add=(n,position,size,mat,color,extra={})=>{const e=C.entity(n,{role:"environment",collision:"solid",position,size,color,surface:mat?clone(mats[mat]):clone(solid),...extra});p.entities.push(e);return e};
 const deco={collision:"decoration"};
 add("floor",[0,-.12,0],[19,.1,19],"stone",sea?"#426e77":"#71865a",{shape:"slab",...deco});
 for(const side of [-1,1])for(let i=0;i<5;i++){
  const x=side*(6.4+(i%2)),z=-7+i*3.6;
  if(sea){add("rock-"+side+"-"+i,[x,0,z],[1.6,1.3+(i%3)*.5,1.7],"stone","#527f91",{shape:"sphere"});
   add("coral-"+side+"-"+i,[x-side*.9,0,z+.9],[.35,1.7+(i%2),.35],null,["#dd8479","#d0a45e","#ac83c2"][i%3],{shape:"cone",...deco});
  }else{add("trunk-"+side+"-"+i,[x,0,z],[.7,2,.7],"wood","#b79a6f");
   add("crown-"+side+"-"+i,[x,1.8,z],[1.8,1.8,1.8],null,"#759d59",{shape:"box",...deco});}
 }
 add("dock",[0,-.02,-6],[2.7,.06,2],"metal",sea?"#9de3e2":"#cbbf8e",{shape:"slab",...deco});
 if(sea){add("reef-central",[0,0,1],[1.4,1.6,1.4],"stone","#7f9ca6",{shape:"sphere"});add("wreck",[5.5,0,5],[2.1,1.7,2.7],"metal","#8aaebc");for(let i=0;i<2;i++)add("scan-"+i,[scans[i][0],.15,scans[i][2]],[.65,.9,.65],"metal","#69e0ed",{shape:"cylinder",...deco});}
 else {add("tool-bench",[5.3,0,5],[2.2,1,1.1],"wood","#c9a77a");
  ores.forEach((v,i)=>add("ore-"+i,[v[0],.12,v[2]],[.65,.75,.65],"stone","#d6c66a",{shape:"box",...deco}));
  pads.forEach((v,i)=>add("pad-"+i,[v[0],-.015,v[2]],[1.35,.04,1.35],null,"#6ed8a9",{shape:"slab",...deco}));
 }
 add("player",start.slice(),sea?[.7,.62,1.05]:[.55,1.25,.55],"metal",sea?"#e6ba67":"#d9bc75",{role:"character",body:"kinematic",shape:sea?"sphere":"box"});
 p.actors=[{id:"player",kind:"player",speed:4,initial:"idle",home:start.slice(),route:[start.slice()],rules:[]}];
 return C.validate(p);
}
function create(id,replay){
 const native=G.create(W.create(scene(id))),sea=id==="GAP-006",actions=[];let status="playing",done=[],built=[],stock=0,remaining=sea?36:56,feedback="Jornada iniciada.";
 const person=()=>marker("player",native.p);
 function view(){return {id,status,pose:person().position.slice(),yaw:person().rotationY,remaining,done:done.slice(),built:built.slice(),stock,feedback,nativeTime:native.runtime.t};}
 function act(a){
  if(status!=="playing"||typeof a!=="string"||actions.length>=100)return false;
  const pose=person().position;
  if(Object.hasOwn(directions,a)){const [x,z]=directions[a];G.step(native,.25,{x,z});feedback=a==="wait"?"Aguardando.":"Deslocamento nativo.";}
  else if(a==="interact"){
   if(sea){
    const index=scans.findIndex((v,i)=>!done.includes(i)&&near(pose,v));
    if(index>=0){done.push(index);native.p.entities=native.p.entities.filter(e=>e.id!=="scan-"+index);feedback="Módulo "+(index+1)+" escaneado.";}
    else if(done.length===2&&near(pose,start)){status="won";feedback="Retorno ao cais concluído.";}
    else return false;
   }else{
    const ore=ores.findIndex((v,i)=>!done.includes(i)&&near(pose,v));
    if(ore>=0){done.push(ore);stock++;native.p.entities=native.p.entities.filter(e=>e.id!=="ore-"+ore);feedback="Minério "+(ore+1)+" coletado.";}
    else{
     // Placement is from an adjacent position; never embed the actor in the new solid.
     const place=pads.findIndex((v,i)=>!built.includes(i)&&near(pose,v,1.8)&&!near(pose,v,.95));
     if(place<0||stock===0)return false;
     const v=pads[place],block=C.entity("module-"+place,{role:"environment",collision:"solid",shape:"box",position:v.slice(),size:[1,1.4,1],color:"#b99266",surface:clone(mats.wood)});
     native.p.entities.push(block);native.runtime.original.push(clone(block));native.runtime.vel[block.id]=[0,0,0];C.validate(native.p);
     stock--;built.push(place);feedback="Módulo "+(place+1)+" construído.";if(built.length===3)status="won";
    }
   }
   G.step(native,.25,{x:0,z:0});
  }else return false;
  actions.push(a);remaining--;if(status==="playing"&&remaining<=0){status="lost";feedback=sea?"Oxigênio simulado esgotado.":"Jornada encerrada.";}return true;
 }
 const save=()=>({version:1,id,actions:actions.slice()});
 if(replay!==undefined){if(!replay||replay.version!==1||replay.id!==id||!Array.isArray(replay.actions)||replay.actions.length>100||replay.actions.some(a=>!act(a)))throw Error("Registro de partida inválido");}
 return Object.freeze({native,view,act,save});
}
const api={ids,meta,scene,create};if(node)module.exports=api;else root.PlayerExpedicoesR10=api;
})(globalThis);
