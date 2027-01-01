/* Original native 3D games on SGCore/SGGame. Pure session data and validated replay. */
(function(root){"use strict";
const node=typeof module==="object",C=node?require('../studio-runtime/project_socket.js'):root.SGCore,W=node?require('../studio-runtime/workspace.js'):root.SGWorkspace,G=node?require('../studio-runtime/game.js'):root.SGGame;
const ids=["farol","pista"],meta={farol:{title:"Farol de Névoa",refs:["WEB-038"],desc:"Explore a velha estação costeira, observe três registros e decida por que o farol não acende."},pista:{title:"Pista de Aurora",refs:["WEB-054"],desc:"Controle a velocidade, contorne as balizas e atravesse quatro arcos em ordem antes de 12 segundos simulados."}};
const materials={stone:{kind:"stone",asset:"Bricks063",roughness:.82,metallic:0,scale:.7,finish:"natural",uvMode:"metric-planar",repeatMeters:[2,2]},wood:{kind:"wood",asset:"Planks011",roughness:.72,metallic:0,scale:.7,finish:"natural",uvMode:"metric-planar",repeatMeters:[2,2]},metal:{kind:"metal",asset:"PaintedMetal015",roughness:.55,metallic:.6,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[2,2]}};
const copy=x=>JSON.parse(JSON.stringify(x));
function scene(id){
 if(!ids.includes(id))throw Error("Jogo inexistente");const p=C.blank(meta[id].title),far=id==="farol";p.area=22;p.genre=far?"aventura":"corrida";p.camera=far?"first":"third";
 p.environment={biome:"flat",sky:far?"#304858":"#567d9b",ground:"#53676c",light:far?.68:1.1,fog:far?.08:.025,sunDirection:[.5,.8,.3],atmosphere:{count:0,speed:0,size:1,opacity:0,color:"#b4c4cb",reflection:.3,haze:0,seed:18},lights:[{id:"traveler-lamp",name:"Luz viajante",position:[0,1.6,-6],color:"#ffd8a8",intensity:3.8,range:7,enabled:true,attachment:{entityId:"player",localOffset:[0,1.5,.5]}}]};
 p.render={style:"realistic",quality:"medium",level:6,settings:{tiling:1,normalStrength:1,microStrength:.18,shadowStrength:.6,exposure:1.1}};
 const add=(n,pos,size,mat,color,extra={})=>{const e=C.entity(n,{role:"environment",position:pos,size,color,surface:mat?copy(materials[mat]):{kind:"solid",roughness:.7,metallic:0,scale:1},...extra});p.entities.push(e);return e};
 const deco={collision:"decoration"};
 add("floor",[0,-.12,0],[15,.1,20],far?"wood":"stone","#7b807e",{...deco,shape:"slab"});
 for(const x of [-7,7])add("wall"+x,[x,0,0],[.25,3.4,19],far?"stone":"metal",far?"#91a19e":"#8093a3");
 add("end-wall",[0,0,9.6],[14,4,.25],"stone","#a7a799");
 if(far){
  add("station-roof",[0,3.2,4.7],[9,.25,5.6],"wood","#b8a17b",deco);
  for(let i=0;i<4;i++){
   const x=i%2?-4.4:4.4,z=1.5+Math.floor(i/2)*5;
   add("station-pillar-"+i,[x,0,z],[.45,3.2,.45],"stone","#b7b3a2");
   add("station-base-"+i,[x,0,z],[.85,.25,.85],"metal","#7e979e");
  }
  add("desk",[3.1,0,2],[1.5,1,.8],"wood","#b09975");
  add("cylinder",[-4,0,3],[.9,1.8,.9],"metal","#91adad",{shape:"cylinder"});
  add("tower",[-4.2,0,7.4],[1.4,5,1.4],"stone","#c5bcab",{shape:"cylinder"});
  add("cap",[-4.2,5,7.4],[2.2,.8,2.2],"metal","#a2bbad",{shape:"cone",...deco});
  add("dividing-wall",[0,0,0],[.5,1.6,1.3],"stone","#bdbbab");
 }else{
  for(let i=0;i<5;i++){
   const z=-6+i*3.5;
   for(const x of [-4.4,4.4]){add("rail-"+i+"-"+x,[x,0,z],[.25,1.3,2.1],"metal","#8b9fa1");add("light-"+i+"-"+x,[x,1.3,z],[.22,.25,.22],null,"#79e9e2",{shape:"sphere",...deco})}
   add("stripe-"+i,[0,-.02,z],[8,.02,.11],null,"#efdb95",{shape:"slab",...deco});
  }
  for(const [i,x,z] of [[0,1,-2],[1,-1,2],[2,2,5]])add("barrier-"+i,[x,0,z],[.65,.8,.65],"metal","#7b9bb0");
 }
 const start=far?[0,0,-7]:[0,0,-8];
 add("player",start,far?[.42,1.1,.42]:[.65,.55,.9],null,"#e7c798",{role:"character",body:"kinematic"});
 p.actors=[{id:"player",kind:"player",speed:4,initial:"idle",home:start,route:[start],rules:[]}];
 const targets=(far?[[0,-4],[2,1],[-2,5]]:[[0,-5],[2,-1],[-2,3],[0,7]]).map(([x,z],i)=>{
  const n="mark-"+(i+1);
  add(n,[x,.05,z],far?[.7,.7,.7]:[.65,.65,.65],null,far?"#ffdb94":"#92ffda",{role:"item",shape:far?"sphere":"cylinder",...deco});
  return n
 });
 p.challenge={id:1,mode:far?"collect":"ordered",description:far?"Recolha os três registros luminosos":"Atravesse os quatro marcadores numerados",seconds:far?30:12,targets};
 return C.validate(p)
}
const directions={north:[0,1],south:[0,-1],west:[-1,0],east:[1,0],idle:[0,0]};
const evidence=["Registro: a lente está inteira.","Registro: a alimentação está presente.","Registro: o filtro de sal bloqueia o feixe."];
function create(id,replay){
 const native=G.create(W.create(scene(id))),actions=[];let verdict=null,speed=4;
 function view(){const c=native.challenge,e=native.p.entities.find(e=>e.id==="player");let status=c.status;
  if(id==="farol"&&status==="won")status=verdict===null?"question":verdict?"won":"lost";
  return {id,status,pose:e.position.slice(),yaw:e.rotationY,seconds:c.elapsed,done:[...c.done],speed,clues:id==="farol"?c.done.map(k=>evidence[Number(k.split("-")[1])-1]):[],deadline:c.spec.seconds};
 }
 function act(a){let v=view();if(typeof a!=="string"||actions.length>=160)return false;
  if(v.status==="question"){if(!["filtro","lente","alimentacao"].includes(a))return false;verdict=a==="filtro";actions.push(a);return true}
  if(v.status!=="playing")return false;let d=directions[a];
  if(id==="pista"){if(a==="accelerate"){speed=Math.min(6,speed+1);d=[0,1]}else if(a==="brake"){speed=Math.max(2,speed-2);d=[0,0]}}
  if(!d)return false;
  native.p.actors.find(a=>a.id==="player").speed=id==="pista"?speed:4;
  G.step(native,.25,{x:d[0],z:d[1]});actions.push(a);return true
 }
 if(replay!==undefined){if(!replay||replay.id!==id||replay.version!==1||!Array.isArray(replay.actions)||replay.actions.length>160)throw Error("Replay inválido");for(const a of replay.actions)if(!act(a))throw Error("Ação incompatível no replay")}
 return Object.freeze({act,view,save:()=>({id,version:1,actions:[...actions]}),native})
}
const api=Object.freeze({ids:Object.freeze(ids),meta:copy(meta),scene,create});
if(node)module.exports=api;else root.PlayerRotas3DR9=api;
})(globalThis);