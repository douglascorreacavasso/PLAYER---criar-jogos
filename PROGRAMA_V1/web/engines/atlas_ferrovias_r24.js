/* R24: original 3D logistics network simulation, not OpenTTD code/assets. */
(function(root){"use strict";
const n=typeof module==="object",C=n?require('../studio-runtime/project_socket.js'):root.SGCore,W=n?require('../studio-runtime/workspace.js'):root.SGWorkspace,G=n?require('../studio-runtime/game.js'):root.SGGame;
const ids=["companhia","pomar","linha"],meta={
 companhia:{title:"Companhia do Estuário",desc:"Construa rede ferroviária, estações, depósito e sinal, compre trem e programe carga completa/entrega correta; mantenha saldo operacional positivo."},
 pomar:{title:"Cargas do Pomar",desc:"Rede multimodal: caminhão coleta no produtor, transfere no entreposto e trem entrega ao consumidor. Transferência sem receita, idade preservada."},
 linha:{title:"Janelas da Linha",desc:"Programe duas ferrovias e dois veículos para destinos distintos, com sinais e ocupação conservadora; atenda as duas demandas dentro do prazo."}
};
const mats={stone:{kind:"stone",asset:"StudioConcrete",roughness:.83,metallic:0,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[2,2]},metal:{kind:"metal",asset:"StudioDiamondPlate",roughness:.52,metallic:.6,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[1,1]},wood:{kind:"wood",asset:"StudioWeatheredWood",roughness:.75,metallic:0,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[1,1]}};
const key=p=>p.join(","),coord=k=>k.split(",").map(Number),valid=p=>p.every(v=>Number.isInteger(v)&&v>=-4&&v<=4),adj=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])===1,neighbors=([x,z])=>[[x-1,z],[x+1,z],[x,z-1],[x,z+1]].filter(valid),clone=C.clone;
const cost={rail:2,road:1,stationRail:5,stationRoad:4,hub:7,depotRail:5,depotRoad:4};
const modes={rail:["rail"],road:["road"],stationRail:["rail"],stationRoad:["road"],hub:["rail","road"],depotRail:["rail"],depotRoad:["road"]};
const spec={
 companhia:{sources:{"-3,-2":"ore"},consumers:{"3,2":"ore"},limit:65,goal:8},
 pomar:{sources:{"-3,-2":"fruit"},consumers:{"3,2":"fruit"},limit:75,goal:4},
 linha:{sources:{"-3,-2":"ore","-3,2":"grain"},consumers:{"3,-2":"ore","3,2":"grain"},limit:66,goal:8}
};
function entity(id,pos,size,mat,color,extra={}){return C.entity(id,{role:"environment",collision:"decoration",position:pos,size,color,surface:mat?clone(mats[mat]):{kind:"solid",roughness:.68,metallic:0,scale:1},...extra});}
function scene(id){
 if(!ids.includes(id))throw Error("Cenário inválido");const p=C.blank(meta[id].title);p.area=25;p.genre="simulacao";p.camera="orbit";p.environment={biome:"flat",sky:"#adc8cc",ground:"#89a17a",light:1.16,fog:.025,sunDirection:[.4,.8,.5]};p.render={style:"realistic",quality:"medium",level:6,settings:{tiling:1,normalStrength:1,microStrength:.2,shadowStrength:.6,exposure:1}};
 const add=(...x)=>p.entities.push(entity(...x));
 for(let x=-4;x<=4;x++)for(let z=-4;z<=4;z++)add("tile:"+key([x,z]),[x*2,-.03,z*2],[1.88,.035,1.88],null,(x+z)%2?"#8ba17a":"#98ae83",{shape:"slab"});
 for(const [k,t] of Object.entries(spec[id].sources)){const [x,z]=coord(k).map(v=>v*2),side=x<0?-1:1;add("producer:"+k,[x+side*2,0,z],[2,1.6,1.9],"stone",t==="fruit"?"#bdb47e":"#a6a9a5");add("producer-roof:"+k,[x+side*2,1.6,z],[2.2,.5,2.1],"wood","#9d8970",{shape:"ramp"});}
 for(const [k,t] of Object.entries(spec[id].consumers)){const [x,z]=coord(k).map(v=>v*2),side=x<0?-1:1;add("consumer:"+k,[x+side*2,0,z],[2,1.8,1.9],"metal","#91b4b9");add("consumer-roof:"+k,[x+side*2,1.8,z],[2.2,.4,2.1],"metal","#bac4bc",{shape:"ramp"});}
 for(let i=0;i<6;i++){const x=-9+(i%3)*9,z=i<3?-10:10;add("tree-"+i,[x,0,z],[.45,1.4,.45],"wood","#a18e65",{shape:"cylinder"});add("leaf-"+i,[x,1.4,z],[1.5,1.5,1.5],null,"#6c946b",{shape:"cone"});}
 return C.validate(p);
}
function create(id,replay){
 const native=G.create(W.create(scene(id))),config=spec[id],cells=new Map,signals=new Set,buffers=new Map,vehicles=[],actions=[];
 let status="playing",day=0,cash=150,net=0,delivered=0,transferred=0,expired=0,waits=0,signalWaits=0,perType={ore:0,fruit:0,grain:0},message="Empresa pronta para construir.";
 function station(k){return ["stationRail","stationRoad","hub"].includes(cells.get(k));}
 function compatible(k,type){return modes[cells.get(k)]?.includes(type)||false;}
 function route(from,to,type){
  if(!compatible(from,type)||!compatible(to,type))return null;const q=[[from]],seen=new Set([from]);while(q.length){let r=q.shift(),last=r.at(-1);if(last===to)return r;for(const v of neighbors(coord(last))){const k=key(v);if(seen.has(k)||!compatible(k,type))continue;seen.add(k);q.push(r.concat(k));}}return null;
 }
 const add=e=>{native.p.entities.push(e);native.runtime.original.push(clone(e));native.runtime.vel[e.id]=[0,0,0]};
 function remove(prefix){const gone=native.p.entities.filter(e=>e.id.startsWith(prefix)).map(e=>e.id);native.p.entities=native.p.entities.filter(e=>!e.id.startsWith(prefix));native.runtime.original=native.runtime.original.filter(e=>!e.id.startsWith(prefix));gone.forEach(k=>delete native.runtime.vel[k]);}
 function infrastructure(){
  remove("infra:");
  for(const [k,t] of cells){const [x,z]=coord(k).map(v=>v*2),prefix="infra:"+k+":";const mk=(suffix,pos,size,mat,color,o)=>add(entity(prefix+suffix,pos,size,mat,color,o));
   mk("bed",[x,-.002,z],[1.85,.08,1.85],"stone",modes[t].includes("rail")?"#9ea5a4":"#a7a29a",{shape:"slab"});
   if(modes[t].includes("rail"))for(const v of neighbors(coord(k))){const nk=key(v);if(!compatible(nk,"rail")||nk<k)continue;const [xx,zz]=v.map(q=>q*2),dx=xx-x,dz=zz-z,yaw=Math.atan2(dx,dz)*180/Math.PI;for(const side of [-1,1])mk("rail:"+nk+":"+side,[(x+xx)/2+(dz?side*.27:0),.09,(z+zz)/2+(dx?side*.27:0)],[.1,.08,2.1],"metal","#c5bf9d",{rotationY:yaw});}
   if(station(k)){mk("platform",[x,.08,z],[1.65,.16,1.65],"metal","#c2c9bd",{shape:"slab"});mk("roof",[x+.65,1.1,z],[.5,.16,1.6],"wood","#b0986f");}
   if(t.startsWith("depot"))mk("depot",[x,.12,z],[1.35,1.3,1.35],"metal","#849fac");
   if(signals.has(k)){mk("pole",[x+.7,.1,z],[.1,.9,.1],"metal","#b3c6c8");mk("signal",[x+.7,1,z],[.22,.22,.22],null,vehicles.some(v=>v.pos===k)?"#d48072":"#81d9a7",{shape:"sphere"});}
  }
 }
 function drawVehicles(){remove("vehicle:");for(const v of vehicles){let [x,z]=coord(v.pos).map(q=>q*2);if(cells.get(v.pos)==='hub')x+=v.type==='rail'?.48:-.48;const color=v.type==="rail"?"#d6b183":"#86c8bb";add(entity("vehicle:"+v.id+":body",[x,.16,z],v.type==="rail"?[.7,.55,1.4]:[.66,.5,.9],"metal",color,{rotationY:v.yaw||0}));add(entity("vehicle:"+v.id+":cab",[x,.7,z],[.48,.28,.45],null,v.cargo.length?"#e3ce8f":"#809ca1",{rotationY:v.yaw||0}));}}
 function age(list){return list.filter(c=>{c.age++;if(c.age>(c.type==='ore'?60:c.type==='grain'?42:26)){expired++;return false;}return true;});}
 function tick(){
  day++;G.step(native,.25,{x:0,z:0});let income=0;
  for(const [k,b] of buffers)buffers.set(k,age(b));
  for(const [k,type] of Object.entries(config.sources))if(station(k)){let b=buffers.get(k);for(let i=0;i<2&&b.length<20;i++)b.push({type,age:0,origin:k});}
  const slot=(v,k)=>cells.get(k)==='hub'?k+':'+v.type:k;
  const occupied=new Set(vehicles.map(v=>slot(v,v.pos)));
  for(const v of vehicles){v.cargo=age(v.cargo);if(!v.order)continue;const o=v.order,target=v.stage==="dest"?o.to:o.from;
   if(v.pos===target){
    if(v.stage==="source"){const b=buffers.get(target)||[];while(v.cargo.length<v.cap&&b.length){const i=b.findIndex(x=>x.type===o.cargo);if(i<0)break;v.cargo.push(b.splice(i,1)[0]);}if(v.cargo.length===v.cap)v.stage="dest";else waits++;}
    else{if(o.mode==="transfer"){const b=buffers.get(target);b.push(...v.cargo);transferred+=v.cargo.length;}
      else for(const c of v.cargo)if(config.consumers[target]===c.type){const distance=Math.abs(coord(c.origin)[0]-coord(target)[0])+Math.abs(coord(c.origin)[1]-coord(target)[1]);income+=Math.max(1,6+distance-Math.floor(c.age/3));delivered++;perType[c.type]++;}
      v.cargo=[];v.stage="source";}
    continue;
   }
   const r=route(v.pos,target,v.type);if(!r||r.length<2){waits++;continue;}const next=r[1];if(occupied.has(slot(v,next))){waits++;if(v.type==='rail'&&signals.has(next))signalWaits++;continue;}
   occupied.delete(slot(v,v.pos));occupied.add(slot(v,next));const a=coord(v.pos),b=coord(next);v.yaw=Math.atan2(b[0]-a[0],b[1]-a[1])*180/Math.PI;v.pos=next;
  }
  const expenses=vehicles.length+(day%5===0?buffers.size:0);cash+=income-expenses;net+=income-expenses;infrastructure();drawVehicles();
  if(goals()){status="won";message="Rede de transporte atingiu a meta.";}else if(cash<0||day>=config.limit){status="lost";message=cash<0?"Caixa esgotado.":"Prazo encerrado.";}else message="Dia "+day+" · receita "+income+" · despesas "+expenses;
 }
 function goals(){if(id==="companhia")return delivered>=config.goal&&net>0&&signals.size>=1&&vehicles.some(v=>v.type==="rail"&&v.order);
  if(id==="pomar")return delivered>=config.goal&&transferred>=4&&vehicles.some(v=>v.type==="road"&&v.order?.mode==="transfer")&&vehicles.some(v=>v.type==="rail"&&v.order?.mode==="deliver");
  return delivered>=config.goal&&perType.ore>=4&&perType.grain>=4&&vehicles.filter(v=>v.type==="rail"&&v.order).length>=2&&signals.size>=2;}
 function view(){return {id,status,day,limit:config.limit,cash,net,delivered,transferred,expired,waits,signalWaits,perType:clone(perType),signals:[...signals],cells:[...cells],buffers:[...buffers].map(([k,b])=>[k,b.map(clone)]),vehicles:clone(vehicles),message,nativeTime:native.runtime.t};}
 function act(a){
  if(status!=="playing"||typeof a!=="string"||actions.length>=240)return false;
  const build=/^build:(rail|road|stationRail|stationRoad|hub|depotRail|depotRoad):(-?[0-4]),(-?[0-4])$/.exec(a),signal=/^signal:(-?[0-4]),(-?[0-4])$/.exec(a),buy=/^buy:(rail|road):(-?[0-4]),(-?[0-4])$/.exec(a),order=/^order:(\d+):(-?[0-4],-?[0-4]):(-?[0-4],-?[0-4]):(ore|fruit|grain):(deliver|transfer)$/.exec(a);
  if(build){const type=build[1],k=key([+build[2],+build[3]]);if(cells.has(k)||cash<cost[type]||id!=="pomar"&&modes[type].includes("road"))return false;cash-=cost[type];cells.set(k,type);if(station(k))buffers.set(k,[]);infrastructure();message="Infraestrutura construída.";}
  else if(signal){const k=key([+signal[1],+signal[2]]);if(!compatible(k,"rail")||signals.has(k)||cash<1)return false;cash--;signals.add(k);infrastructure();message="Sinal de jogo colocado.";}
  else if(buy){const type=buy[1],k=key([+buy[2],+buy[3]]),price=type==="rail"?12:8;if(cells.get(k)!==(type==="rail"?"depotRail":"depotRoad")||cash<price||vehicles.some(v=>v.pos===k)||vehicles.length>=4)return false;cash-=price;vehicles.push({id:vehicles.length,type,pos:k,yaw:0,cap:type==="rail"?4:2,stage:"source",cargo:[],order:null});drawVehicles();message="Veículo comprado.";}
  else if(order){const v=vehicles.find(v=>v.id===+order[1]),from=order[2],to=order[3],cargo=order[4],mode=order[5];if(!v||v.cargo.length||from===to||!station(from)||!station(to)||!route(v.pos,from,v.type)||!route(from,to,v.type)||mode==="deliver"&&config.consumers[to]!==cargo||mode==="transfer"&&cells.get(to)!=="hub")return false;const intended=route(from,to,v.type);if(v.type==="rail"&&vehicles.some(other=>other!==v&&other.type==="rail"&&other.order&&route(other.order.from,other.order.to,"rail")?.some(k=>intended.includes(k))&&!intended.some(k=>signals.has(k))))return false;v.order={from,to,cargo,mode};v.stage="source";message="Ordens de carga completa e destino programadas.";}
  else if(a==="day")tick();else return false;
  actions.push(a);C.validate(native.p);return true;
 }
 const save=()=>({version:1,id,actions:actions.slice()});if(replay!==undefined){if(!replay||replay.version!==1||replay.id!==id||!Array.isArray(replay.actions)||replay.actions.length>240||replay.actions.some(a=>!act(a)))throw Error("Replay inválido");}
 return Object.freeze({native,view,act,save});
}
const api={ids,meta,scene,create};if(n)module.exports=api;else root.PlayerFerroviasR24=api;
})(globalThis);
