/* R16: original 3D amusement-park management and two distinct inspired scenarios. */
(function(root){"use strict";
const n=typeof module==="object",C=n?require('../studio-runtime/project_socket.js'):root.SGCore,W=n?require('../studio-runtime/workspace.js'):root.SGWorkspace,G=n?require('../studio-runtime/game.js'):root.SGGame;
const ids=["parque","jardim","trilhos"],meta={
 parque:{title:"Parque Horizonte",desc:"Construa caminhos, atrações, estação e circuito, conecte serviços, contrate equipe, defina ingresso e faça o parque prosperar."},
 jardim:{title:"Jardim das Marés",desc:"Faça um parque acolhedor: caminhos, jardins, serviços, atrações, limpeza e visitantes satisfeitos; priorize qualidade ambiental."},
 trilhos:{title:"Festival dos Trilhos",desc:"Projete um percurso elevado fechado de seis peças com pico nível 2, conecte estação ao acesso, contrate operação e atenda visitantes antes da data do festival."}
};
const mats={stone:{kind:"stone",asset:"StudioCobblestone",roughness:.85,metallic:0,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[1,1]},wood:{kind:"wood",asset:"StudioWeatheredWood",roughness:.75,metallic:0,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[1,1]},metal:{kind:"metal",asset:"StudioDiamondPlate",roughness:.5,metallic:.5,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[1,1]}};
const specs={path:2,ride:12,stall:6,garden:4,station:8},entry=[0,-3],key=(x,z)=>x+","+z,coord=k=>k.split(",").map(Number),valid=(x,z)=>Number.isInteger(x)&&Number.isInteger(z)&&x>=-3&&x<=3&&z>=-3&&z<=3,adj=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])===1;
const neighbors=([x,z])=>[[x-1,z],[x+1,z],[x,z-1],[x,z+1]].filter(p=>valid(...p)),clone=C.clone;
function entity(id,pos,size,mat,color,o={}){return C.entity(id,{role:"environment",collision:"decoration",position:pos,size,color,surface:mat?clone(mats[mat]):{kind:"solid",roughness:.65,metallic:0,scale:1},...o});}
function scene(id){
 if(!ids.includes(id))throw Error("Cenário inválido");const p=C.blank(meta[id].title);p.area=24;p.genre="simulacao";p.camera="orbit";
 p.environment={biome:"flat",sky:id==="jardim"?"#adcaca":id==="trilhos"?"#647d9b":"#9cbecb",ground:id==="jardim"?"#7e9d70":"#6f895a",light:id==="trilhos"?1.08:1.22,fog:.025,sunDirection:[.4,.8,.5]};
 p.render={style:"realistic",quality:"medium",level:6,settings:{tiling:1,normalStrength:1,microStrength:.2,shadowStrength:.6,exposure:1}};
 for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++)p.entities.push(entity("tile:"+key(x,z),[x*2,-.035,z*2],[1.85,.035,1.85],null,(x+z)%2?"#769264":"#829b6c",{shape:"slab"}));
 for(const side of [-1,1])for(let i=0;i<5;i++){let x=side*8,z=-6+i*3;p.entities.push(entity("tree-"+side+"-"+i,[x,0,z],[.42,1.5,.42],"wood","#b29870",{shape:"cylinder"}),entity("leaf-"+side+"-"+i,[x,1.4,z],[1.7,1.5,1.7],null,id==="jardim"?"#82bd8a":"#6f9a66",{shape:"sphere"}));}
 p.entities.push(entity("entrance-base",[0,0,-7],[2.5,.15,1.5],"stone","#9cadac",{shape:"slab"}));
 for(const x of [-1.25,1.25])p.entities.push(entity("entrance-"+x,[x,0,-7],[.3,2.4,.3],"wood","#d0bf93"));
 p.entities.push(entity("entrance-roof",[0,2.4,-7],[2.85,.3,.5],"metal","#d6b477"));
 return C.validate(p);
}
function create(id,replay){
 const native=G.create(W.create(scene(id))),cells=new Map([[key(...entry),"path"]]),track=[],guests=[],staff={operators:0,cleaners:0},actions=[];
 let closed=false,cash=id==="trilhos"?100:110,price=3,day=0,served=0,abandoned=0,joy=0,food=0,litter=0,net=0,status="playing",nextGuest=1,coasterCar=0,message="Parque pronto para planejar.";
 const budgetStart=cash,limit=id==="trilhos"?15:16;
 function removePrefix(prefix){const gone=native.p.entities.filter(e=>e.id.startsWith(prefix)).map(e=>e.id);native.p.entities=native.p.entities.filter(e=>!e.id.startsWith(prefix));native.runtime.original=native.runtime.original.filter(e=>!e.id.startsWith(prefix));for(const i of gone)delete native.runtime.vel[i];}
 function visual(prefix,pos,type,level=0){
  const [x,z]=pos.map(v=>v*2),base=[x,0,z],a=[];
  const add=(suffix,p,s,mat,c,o)=>a.push(entity(prefix+suffix,p,s,mat,c,o));
  if(type==="path")add(":path",[x,-.005,z],[1.85,.06,1.85],"stone","#c7c1ad",{shape:"slab"});
  else if(type==="garden"){add(":plot",[x,0,z],[1.6,.18,1.6],null,"#b6c793");for(let k=0;k<3;k++)add(":plant"+k,[x-.5+k*.5,.2,z],[.45,.75,.45],null,["#d48f9b","#efd083","#9c8dcb"][k],{shape:"cone"});}
  else if(type==="stall"){add(":base",base,[1.5,1.15,1.5],"wood","#cbac76");add(":roof",[x,1.15,z],[1.75,.4,1.75],"metal","#d98578",{shape:"ramp"});add(":sign",[x,1.6,z+.64],[1.2,.3,.16],null,"#f2ddb0");}
  else if(type==="ride"){add(":plinth",base,[1.6,.25,1.6],"stone","#a6b0af");add(":post",[x,.25,z],[.25,2.4,.25],"metal","#a8c0c4",{shape:"cylinder"});add(":disc",[x,1.4,z],[1.5,.2,1.5],"metal","#ddc18a",{shape:"cylinder"});for(let k=0;k<4;k++){const t=k*Math.PI/2;add(":pod"+k,[x+.6*Math.cos(t),1.4,z+.6*Math.sin(t)],[.35,.5,.35],null,["#c8868f","#71b2c1","#bca46e","#91b89b"][k],{shape:"sphere"});}add(":roof",[x,2.4,z],[1.6,.65,1.6],null,"#82c6bb",{shape:"cone"});}
  else if(type==="station"){add(":base",base,[1.6,.32,1.6],"stone","#a9b6ba");add(":roof",[x,1.35,z],[1.65,.3,1.65],"metal","#8ec4d0");for(const sx of [-.65,.65])add(":support"+sx,[x+sx,.32,z],[.15,1.1,.15],"metal","#a2afb0");}
  else if(type==="track"){const y=.32+level*.75;add(":support",base,[.24,y,.24],"metal","#a4b7ba",{shape:"cylinder"});add(":deck",[x,y,z],[1.75,.14,1.75],"metal","#c2d7d8");add(":rail",[x,y+.12,z],[1.55,.07,.13],null,"#e8bb72");}
  for(const e of a){native.p.entities.push(e);native.runtime.original.push(clone(e));native.runtime.vel[e.id]=[0,0,0];}return a;
 }
 visual("cell:"+key(...entry),entry,"path");
 function trackLink(a,b,index){
  const dx=b.x-a.x,dz=b.z-a.z,angle=Math.atan2(dx,dz)*180/Math.PI,y0=.44+a.h*.75,y1=.44+b.h*.75,low=Math.min(y0,y1)-.06,height=Math.abs(y1-y0)+.12;
  const lo=(y0-.06-low)/height,hi=(y1-.06-low)/height,t=.12/height;
  const vertices=[[-.5,lo,-.5],[.5,lo,-.5],[.5,hi,.5],[-.5,hi,.5],[-.5,lo+t,-.5],[.5,lo+t,-.5],[.5,hi+t,.5],[-.5,hi+t,.5]].map(v=>[v[0],Math.max(0,Math.min(1,v[1])),v[2]]);
  const faces=[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]];
  for(const side of [-1,1]){const e=entity("track-link:"+index+":"+side,[(a.x+b.x)+dz*.22*side,low,(a.z+b.z)-dx*.22*side],[.12,height,2.04],"metal","#e4c38b",{rotationY:angle,mesh:{vertices,faces}});native.p.entities.push(e);native.runtime.original.push(clone(e));native.runtime.vel[e.id]=[0,0,0];}
 }
 function pathTo(target){ // orthogonal path graph, from entrance to any adjacent path cell.
  const q=[[key(...entry)]],seen=new Set([key(...entry)]);
  while(q.length){let route=q.shift(),last=coord(route.at(-1));if(adj(last,target))return route;
   for(const v of neighbors(last)){const k=key(...v);if(cells.get(k)!=="path"||seen.has(k))continue;seen.add(k);q.push(route.concat(k));}
  }return null;
 }
 function accesses(){
  return [...cells].filter(([k,t])=>["ride","station","stall","garden"].includes(t)).map(([k,t])=>({k,t,route:pathTo(coord(k))})).filter(x=>x.route);
 }
 function rideList(){return accesses().filter(x=>x.t==="ride"||x.t==="station"&&closed);}
 function updateGuests(){
  removePrefix("visitor:");for(const g of guests){const [x,z]=coord(g.route[Math.min(g.step,g.route.length-1)]),offset=(g.id%3-.8)*.28;
   const e=entity("visitor:"+g.id,[x*2+offset,.05,z*2-offset],[.28,.6,.28],null,["#f0d8a9","#d49aa5","#7dd6e0","#f1eeaf"][g.id%4],{shape:"cylinder"});
   native.p.entities.push(e);native.runtime.original.push(clone(e));native.runtime.vel[e.id]=[0,0,0];
  }
  removePrefix("coaster-car");if(closed&&track.length){const v=track[coasterCar%track.length];const e=entity("coaster-car",[v.x*2,.5+v.h*.75,v.z*2],[.65,.38,.45],"metal","#c7776e");
   native.p.entities.push(e);native.runtime.original.push(clone(e));native.runtime.vel[e.id]=[0,0,0];}
 }
 function metrics(){const access=accesses(),rides=rideList();return {connected:access.map(x=>x.k),rides:rides.length,stalls:access.filter(x=>x.t==="stall").length,gardens:access.filter(x=>x.t==="garden").length,happiness:served?Math.round(joy/served):0,queue:guests.filter(g=>g.step===g.route.length-1).length};}
 function goals(){
  const m=metrics();if(id==="parque")return closed&&m.rides>=2&&m.stalls>=1&&staff.operators>=1&&served>=12&&net>0&&m.happiness>=70;
  if(id==="jardim")return m.gardens>=3&&m.stalls>=1&&staff.cleaners>=1&&m.rides>=1&&served>=10&&litter<=3&&m.happiness>=80;
  return closed&&track.length>=6&&Math.max(...track.map(t=>t.h))===2&&m.rides>=1&&staff.operators>=1&&served>=10&&net>0;
 }
 function view(){return {id,status,day,limit,cash,price,budgetStart,net,staff:clone(staff),served,abandoned,food,litter,closed,track:clone(track),cells:[...cells],guests:clone(guests),...metrics(),message};}
 function build(type,x,z){
   const k=key(x,z);if(!valid(x,z)||!Object.hasOwn(specs,type)||cells.has(k)||cash<specs[type]||id==="trilhos"&&type==="ride"||id==="jardim"&&type==="station"||type==="station"&&track.length)return false;
   cash-=specs[type];cells.set(k,type);visual("cell:"+k,[x,z],type);
   if(type==="station")track.push({x,z,h:0});return true;
 }
 function tick(){
  day++;G.step(native,.25,{x:0,z:0});
  const rides=rideList(),m=metrics();let income=0,expenses=staff.operators+staff.cleaners+[...cells.values()].filter(x=>x==="ride"||x==="station").length;
  // New visitors use a real connected BFS route, never teleport through closed path.
  if(rides.length&&price<=6){for(let i=0;i<3;i++){const target=rides[(nextGuest-1)%rides.length],g={id:nextGuest++,route:target.route.slice(),target:target.k,step:0,wait:0};guests.push(g);income+=1;}}
  const capacity=new Map(rides.map(x=>[x.k,staff.operators>0?(x.t==="station"?4:2)*staff.operators:0]));
  const kept=[];
  for(const g of guests){
    if(g.step<g.route.length-1){g.step++;kept.push(g);continue;}
    if((capacity.get(g.target)||0)>0){capacity.set(g.target,capacity.get(g.target)-1);served++;income+=price;if(m.stalls){food++;income+=1;}joy+=Math.max(0,Math.min(100,74+(m.stalls?9:0)+Math.min(9,m.gardens*3)-g.wait*6-litter*1.5));litter+=1;}
    else {g.wait++;if(g.wait>3)abandoned++;else kept.push(g);}
  }
  guests.splice(0,guests.length,...kept);
  litter=Math.max(0,litter-staff.cleaners*4);net+=income-expenses;cash+=income-expenses;coasterCar++;updateGuests();
  if(cash<0||day>=limit&&!goals()){status="lost";message=cash<0?"Caixa esgotado.":"Prazo do cenário terminou.";}
  else if(goals()){status="won";message="Meta do cenário alcançada.";}else message="Dia "+day+" · receita "+income+" · despesas "+expenses;
 }
 function act(a){
  if(status!=="playing"||typeof a!=="string"||actions.length>=180)return false;
  const b=/^build:(path|ride|stall|garden|station):(-?[0-3]),(-?[0-3])$/.exec(a),t=/^track:(-?[0-3]),(-?[0-3]),([0-2])$/.exec(a),p=/^price:([1-8])$/.exec(a);
  if(b){if(!build(b[1],+b[2],+b[3]))return false;message="Construído: "+b[1];}
  else if(t){const [x,z,h]=t.slice(1).map(Number),k=key(x,z),last=track.at(-1);if(!last||closed||cells.has(k)||!adj([last.x,last.z],[x,z])||Math.abs(last.h-h)>1||cash<2)return false;cash-=2;cells.set(k,"track");track.push({x,z,h});visual("cell:"+k,[x,z],"track",h);trackLink(last,track.at(-1),track.length-1);message="Trecho instalado.";}
  else if(a==="close-track"){if(closed||track.length<4||!adj([track[0].x,track[0].z],[track.at(-1).x,track.at(-1).z])||Math.abs(track.at(-1).h-track[0].h)>1)return false;closed=true;trackLink(track.at(-1),track[0],track.length);updateGuests();message="Circuito fictício fechado.";}
  else if(a==="hire-operator"||a==="hire-cleaner"){const k=a==="hire-operator"?"operators":"cleaners";if(cash<5||staff[k]>=3)return false;cash-=5;staff[k]++;message="Funcionário contratado.";}
  else if(p){price=+p[1];message="Preço ajustado.";}
  else if(a==="clean"&&id==="jardim"&&litter>0&&cash>=1){cash--;litter=Math.max(0,litter-6);message="Área limpa.";}
  else if(a==="day")tick();else return false;
  actions.push(a);C.validate(native.p);return true;
 }
 const save=()=>({version:1,id,actions:actions.slice()});
 if(replay!==undefined){if(!replay||replay.version!==1||replay.id!==id||!Array.isArray(replay.actions)||replay.actions.length>180||replay.actions.some(a=>!act(a)))throw Error("Replay inválido");}
 return Object.freeze({native,view,act,save});
}
const api={ids,meta,scene,create,specs};if(n)module.exports=api;else root.PlayerParquesR16=api;
})(globalThis);
