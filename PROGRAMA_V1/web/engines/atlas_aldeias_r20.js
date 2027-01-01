/* R20: original 3D settlement strategy cores, not 0 A.D. code/assets. */
(function(root){"use strict";
const n=typeof module==="object",C=n?require('../studio-runtime/project_socket.js'):root.SGCore,W=n?require('../studio-runtime/workspace.js'):root.SGWorkspace,G=n?require('../studio-runtime/game.js'):root.SGGame;
const ids=["aldeia","mercado","fronteira"],meta={
 aldeia:{title:"Aldeias de Âmbar",desc:"Coordene trabalhadores, quatro recursos com transporte, construção, treino, pesquisa e ampliação de território em disputa abstrata."},
 mercado:{title:"Mercadores do Vale",desc:"Produza recursos, construa mercado, troque mercadorias e forme reservas coletivas sem disputa territorial."},
 fronteira:{title:"Cartógrafos do Horizonte",desc:"Explore zonas desconhecidas, descubra três marcos e amplie postos conectados antes da expedição rival."}
};
const types=["food","wood","stone","metal"],nodePos={food:[-2,-2],wood:[2,-2],stone:[-2,1],metal:[2,1]},costs={house:{wood:3},workshop:{wood:2,stone:1},market:{wood:3,stone:1},outpost:{wood:2,stone:2}},base=[0,-3],beacons=[[-3,-1],[0,1],[3,-1]];
const mats={stone:{kind:"stone",asset:"StudioCobblestone",roughness:.82,metallic:0,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[2,2]},wood:{kind:"wood",asset:"StudioWeatheredWood",roughness:.76,metallic:0,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[1,1]},metal:{kind:"metal",asset:"StudioDiamondPlate",roughness:.55,metallic:.5,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[1,1]}};
const key=p=>p.join(","),eq=(a,b)=>key(a)===key(b),d=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1]),valid=p=>p.every(v=>Number.isInteger(v)&&v>=-4&&v<=4),clone=C.clone;
const neighbors=([x,z])=>[[x-1,z],[x+1,z],[x,z-1],[x,z+1]].filter(valid);
function entity(id,pos,size,mat,color,extra={}){return C.entity(id,{role:"environment",collision:"decoration",position:pos,size,color,surface:mat?clone(mats[mat]):{kind:"solid",roughness:.7,metallic:0,scale:1},...extra});}
function scene(id){
 if(!ids.includes(id))throw Error("Cenário inválido");const p=C.blank(meta[id].title);p.area=25;p.genre="estrategia";p.camera="orbit";p.environment={biome:"flat",sky:"#b5c7cf",ground:id==="fronteira"?"#8a9a6d":"#92a97d",light:1.15,fog:.025,sunDirection:[.4,.8,.5]};p.render={style:"realistic",quality:"medium",level:6,settings:{tiling:1,normalStrength:1,microStrength:.2,shadowStrength:.6,exposure:1}};
 for(let x=-4;x<=4;x++)for(let z=-4;z<=4;z++)p.entities.push(entity("tile:"+key([x,z]),[x*2,-.02,z*2],[1.87,.025,1.87],null,(x+z)%2?"#89a274":"#92ab7d",{shape:"slab"}));
 for(const side of [-1,1])for(let i=0;i<5;i++){const x=side*10,z=-8+i*4;p.entities.push(entity("outer-tree-"+side+"-"+i,[x,0,z],[.45,1.5,.45],"wood","#ab9368",{shape:"cylinder"}),entity("leaf-"+side+"-"+i,[x,1.45,z],[1.8,1.9,1.8],null,"#638b63",{shape:"cone"}));}
 return C.validate(p);
}
function create(id,replay){
 const native=G.create(W.create(scene(id))),buildings=new Map([[key(base),"base"]]),stock={food:6,wood:6,stone:4,metal:2},gathered={food:0,wood:0,stone:0,metal:0},resource={food:24,wood:24,stone:24,metal:24};
 const units=[{id:0,pos:[0,-2],job:null,carry:0,path:[]},{id:1,pos:[-1,-3],job:null,carry:0,path:[]},{id:2,pos:[1,-3],job:null,carry:0,path:[]}],queue=[],seen=new Set,found=new Set,actions=[];
 let status="playing",tickNo=0,tech=false,trades=0,message="Comunidade pronta.",rival=0;
 const limit=id==="aldeia"?44:id==="mercado"?38:33,cap=()=>3+[...buildings.values()].filter(x=>x==="house").length*3,has=t=>[...buildings.values()].includes(t);
 function add(e){native.p.entities.push(e);native.runtime.original.push(clone(e));native.runtime.vel[e.id]=[0,0,0];}
 function remove(prefix){const ids=native.p.entities.filter(e=>e.id.startsWith(prefix)).map(e=>e.id);native.p.entities=native.p.entities.filter(e=>!e.id.startsWith(prefix));native.runtime.original=native.runtime.original.filter(e=>!e.id.startsWith(prefix));ids.forEach(i=>delete native.runtime.vel[i]);}
 function visualBuilding(k,type){
  const [x,z]=k.split(",").map(Number).map(v=>v*2),prefix="building:"+k+":",base=[x,0,z];
  if(type==="base"){add(entity(prefix+"plaza",base,[1.85,.22,1.85],"stone","#d0c4a3",{shape:"slab"}));add(entity(prefix+"hall",[x,.22,z],[1.6,1.6,1.45],"stone","#d4ba8e"));add(entity(prefix+"roof",[x,1.82,z],[1.85,.6,1.65],"wood","#ab8558",{shape:"ramp"}));}
  else if(type==="outpost"){add(entity(prefix+"tower",base,[.7,2.5,.7],"wood","#b89c78"));add(entity(prefix+"top",[x,2.5,z],[1.05,.3,1.05],"stone","#d3caac"));add(entity(prefix+"signal",[x,2.8,z],[.25,.45,.25],null,"#77d8ca",{shape:"sphere"}));}
  else{const color=type==="house"?"#d5c4a3":type==="workshop"?"#b3a6a0":"#cfb17d";add(entity(prefix+"body",base,[1.55,1.25,1.5],type==="workshop"?"stone":"wood",color));add(entity(prefix+"roof",[x,1.25,z],[1.75,.48,1.7],null,type==="market"?"#c77d78":"#a18a6a",{shape:"ramp"}));}
 }
 visualBuilding(key(base),"base");
 for(const [type,pos] of Object.entries(nodePos)){const [x,z]=pos.map(v=>v*2),pr="resource:"+type;
  if(type==="wood"){add(entity(pr+":trunk",[x,0,z],[.5,1.7,.5],"wood","#987c5c",{shape:"cylinder"}));add(entity(pr+":leaf",[x,1.55,z],[1.6,1.6,1.6],null,"#739a62",{shape:"cone"}));}
  else add(entity(pr,[x,0,z],[1.3,.95,1.25],type==="food"?null:type==="stone"?"stone":"metal",type==="food"?"#d5c475":type==="stone"?"#9aaab0":"#c5a178",{shape:type==="food"?"sphere":"box"}));
 }
 function blocked(p){return buildings.has(key(p))||Object.values(nodePos).some(x=>eq(x,p));}
 function route(from,targets){const wanted=new Set(targets.filter(p=>valid(p)&&!blocked(p)).map(key));if(wanted.has(key(from)))return [];
  const q=[[from]],visited=new Set([key(from)]);while(q.length){const path=q.shift(),last=path.at(-1);for(const p of neighbors(last)){const k=key(p);if(visited.has(k)||blocked(p))continue;visited.add(k);const a=path.concat([p]);if(wanted.has(k))return a.slice(1);q.push(a);}}return null;}
 function reveal(pos){for(let x=-4;x<=4;x++)for(let z=-4;z<=4;z++)if(d([x,z],pos)<=2)seen.add(key([x,z]));if(id==="fronteira")beacons.forEach((p,i)=>{if(d(p,pos)<=1)found.add(i)});}
 units.forEach(u=>reveal(u.pos));
 function unitVisuals(){remove("citizen:");for(const u of units){const [x,z]=u.pos.map(v=>v*2),off=(u.id%3-1)*.25,color=u.carry?"#e6c46c":"#7bc2c4";add(entity("citizen:"+u.id,[x+off,.03,z-off],[.45,.9,.45],null,color,{shape:"cylinder"}));}
 if(id==="fronteira"){remove("fog:");for(let x=-4;x<=4;x++)for(let z=-4;z<=4;z++)if(!seen.has(key([x,z])))add(entity("fog:"+key([x,z]),[x*2,.04,z*2],[1.85,1.0,1.85],null,"#41584e"));}
 }
 unitVisuals();
 function pay(c){return Object.entries(c).every(([k,v])=>stock[k]>=v);}
 function spend(c){for(const [k,v] of Object.entries(c))stock[k]-=v;}
 function controlled(p){return [...buildings].some(([k,t])=>(t==="base"||t==="outpost")&&d(k.split(",").map(Number),p)<=3);}
 function moveOne(u,targets){const r=route(u.pos,targets);if(r===null)return false;if(r.length){u.pos=r[0];reveal(u.pos);return true;}return false;}
 function goals(){
  if(id==="aldeia")return types.every(k=>gathered[k]>0)&&units.length>=4&&tech&&[...buildings.values()].filter(x=>x==="outpost").length>=2&&influence()>rival;
  if(id==="mercado")return has("market")&&trades>=4&&gathered.food+gathered.wood>=12&&stock.food>=1&&stock.wood>=1;
  return found.size===3&&[...buildings.values()].filter(x=>x==="outpost").length>=2&&influence()>rival;
 }
 const influence=()=>1+[...buildings.values()].filter(x=>x==="outpost").length*3+(tech?2:0);
 function tick(){
  tickNo++;G.step(native,.25,{x:0,z:0});
  for(const u of units){
   if(!u.job)continue;
   if(u.job.kind==="scout"){if(eq(u.pos,u.job.target)){u.job=null;continue;}if(!moveOne(u,[u.job.target]))u.job=null;continue;}
   const type=u.job.type;
   if(u.carry){if(d(u.pos,base)<=1){stock[type]+=u.carry;gathered[type]+=u.carry;u.carry=0;}else if(!moveOne(u,neighbors(base)))u.job=null;}
   else if(resource[type]>0){if(d(u.pos,nodePos[type])===1){const take=Math.min(2,resource[type]);resource[type]-=take;u.carry=take;if(!resource[type])remove("resource:"+type);}else if(!moveOne(u,neighbors(nodePos[type])))u.job=null;}
   else u.job=null;
  }
  for(const q of queue)q.remaining--;
  while(queue.length&&queue[0].remaining<=0){queue.shift();units.push({id:units.length,pos:base.slice(),job:null,carry:0,path:[]});reveal(base);}
  if(id!=="mercado"&&tickNo%7===0){rival++;remove("rival:");for(let i=0;i<Math.min(rival,4);i++)add(entity("rival:"+i,[7,0,6-i*2],[.65,1.15,.65],null,"#ca997c",{shape:"cylinder"}));}
  unitVisuals();if(goals()){status="won";message="Meta da comunidade alcançada.";}else if(tickNo>=limit){status="lost";message="Prazo da comunidade esgotado.";}else message="Ciclo "+tickNo+" · trabalho e transporte em curso.";
 }
 function view(){return {id,status,tickNo,limit,stock:clone(stock),gathered:clone(gathered),resource:clone(resource),units:clone(units),queue:clone(queue),cap:cap(),buildings:[...buildings],tech,trades,seen:[...seen],found:[...found],rival,influence:influence(),message,nativeTime:native.runtime.t}}
 function act(a){
  if(status!=="playing"||typeof a!=="string"||actions.length>=220)return false;
  const job=/^gather:(\d+):(food|wood|stone|metal)$/.exec(a),sc=/^scout:(\d+):(-?[0-4]),(-?[0-4])$/.exec(a),build=/^build:(house|workshop|market|outpost):(-?[0-4]),(-?[0-4])$/.exec(a),trade=/^trade:(food|wood|stone|metal):(food|wood|stone|metal)$/.exec(a);
  if(job){const u=units.find(u=>u.id===+job[1]),type=job[2];if(!u||u.carry||!resource[type]||route(u.pos,neighbors(nodePos[type]))===null)return false;u.job={kind:"gather",type};message="Trabalho atribuído.";}
  else if(sc){const u=units.find(u=>u.id===+sc[1]),target=[+sc[2],+sc[3]];if(!u||u.carry||blocked(target)||route(u.pos,[target])===null)return false;u.job={kind:"scout",target};message="Exploração atribuída.";}
  else if(build){const type=build[1],p=[+build[2],+build[3]],k=key(p);if(blocked(p)||!controlled(p)||id==="fronteira"&&!seen.has(k)||units.some(u=>eq(u.pos,p))||!pay(costs[type]))return false;spend(costs[type]);buildings.set(k,type);visualBuilding(k,type);reveal(p);unitVisuals();message="Estrutura construída.";}
  else if(a==="train"){if(units.length+queue.length>=cap()||!pay({food:2}))return false;spend({food:2});queue.push({remaining:2});message="Treino enfileirado.";}
  else if(a==="research"){if(tech||!has("workshop")||!pay({food:3,metal:2}))return false;spend({food:3,metal:2});tech=true;message="Pesquisa concluída.";}
  else if(trade){const [,from,to]=trade;if(!has("market")||from===to||stock[from]<2)return false;stock[from]-=2;stock[to]++;trades++;message="Troca comercial concluída.";}
  else if(a==="tick")tick();else return false;
  actions.push(a);C.validate(native.p);return true;
 }
 const save=()=>({version:1,id,actions:actions.slice()});
 if(replay!==undefined){if(!replay||replay.version!==1||replay.id!==id||!Array.isArray(replay.actions)||replay.actions.length>220||replay.actions.some(a=>!act(a)))throw Error("Replay inválido");}
 return Object.freeze({native,view,act,save});
}
const api={ids,meta,scene,create};if(n)module.exports=api;else root.PlayerAldeiasR20=api;
})(globalThis);
