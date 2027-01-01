/* R12: fidelity-oriented generic mechanics and four inspired 3D variants. */
(function(root){"use strict";
const node=typeof module==="object",C=node?require('../studio-runtime/project_socket.js'):root.SGCore,W=node?require('../studio-runtime/workspace.js'):root.SGWorkspace,G=node?require('../studio-runtime/game.js'):root.SGGame;
const ids=["fendas","habitat","refugio","terracos"];
const meta={
 fendas:{ref:"GAP-006",title:"Fendas de Nácar",desc:"Desça em dois estratos, escaneie amostras, faça recarga de ar no cais e regresse. A profundidade muda por um acesso de mergulho."},
 habitat:{ref:"GAP-006",title:"Habitat das Correntes",desc:"Recolha dois minerais, fabrique o módulo pressurizado, instale-o no fundo, reabasteça o oxigênio e complete uma leitura ambiental."},
 refugio:{ref:"WEB-018",title:"Refúgio de Âmbar",desc:"Minere blocos de madeira e pedra, fabrique ferramenta e paredes, construa o abrigo antes da tempestade."},
 terracos:{ref:"WEB-018",title:"Arquitetura dos Terraços",desc:"Projete uma estrutura livre de blocos no painel de construção. A instalação exige apoio real no grid, material disponível e um percurso elevado estável."}
};
const mats={stone:{kind:"stone",asset:"StudioCobblestone",roughness:.8,metallic:0,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[2,2]},wood:{kind:"wood",asset:"StudioWeatheredWood",roughness:.72,metallic:0,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[1,1]},metal:{kind:"metal",asset:"StudioDiamondPlate",roughness:.55,metallic:.5,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[1,1]}};
const dirs={north:[0,1],south:[0,-1],west:[-1,0],east:[1,0],wait:[0,0]},base=[0,0,-5],samplePos=[0,0,-1],habitatPos=[0,0,1],mineralPos=[[-2,0,-3],[2,0,-3]],minePos=[[-2,0,-3],[2,0,-3]],wallPos=[[-1,0,1],[1,0,1]];
const near=(a,b,r=1.15)=>Math.hypot(a[0]-b[0],a[2]-b[2])<=r,clone=C.clone;
function scene(id,depth=0){
 if(!ids.includes(id))throw Error("Jogo inválido");const sea=id==="fendas"||id==="habitat",p=C.blank(meta[id].title);p.area=20;p.genre=sea?"aventura":"simulacao";p.camera="third";
 p.environment={biome:"flat",sky:sea?["#2b6e83","#1d506d","#152e56"][depth]:"#a2c3b4",ground:sea?["#4a8990","#466c80","#334957"][depth]:"#71836b",light:sea?[.9,.65,.48][depth]:1.05,fog:sea?.12:.03,sunDirection:[.5,.8,.3],lights:[{id:"traveler-lamp",name:"Luz móvel",position:[0,1.4,-5],color:sea?"#bbf3ff":"#ffe9aa",range:7,intensity:3.5,enabled:true,attachment:{entityId:"player",localOffset:[0,1.3,.5]}}]};
 p.render={style:"realistic",quality:"medium",level:6,settings:{tiling:1,normalStrength:1,microStrength:.18,shadowStrength:.6,exposure:1}};
 function add(name,position,size,mat,color,o={}){const e=C.entity(name,{role:"environment",collision:"solid",position,size,color,surface:mat?clone(mats[mat]):{kind:"solid",roughness:.6,metallic:0,scale:1},...o});p.entities.push(e);return e;}
 const deco={collision:"decoration"};
 add("floor",[0,-.1,0],[17,.08,17],sea?"stone":"wood",sea?"#507d88":"#768b69",{shape:"slab",...deco});
 for(const side of [-1,1])for(let i=0;i<4;i++){let x=side*(6+i%2),z=-5+i*3.4;
  add("wall-rock-"+side+"-"+i,[x,0,z],[1.8,1.5+i%2,1.6],sea?"stone":"wood",sea?"#728aa6":"#8c795e",{shape:sea?"sphere":"box"});
  add("accent-"+side+"-"+i,[x,1.5+i%2,z],[1.1,1.2,1.1],null,sea?"#d7979f":"#719a55",{shape:sea?"cone":"box",...deco});
 }
 add("base",[base[0],-.01,base[2]],[2.5,.06,2.2],"metal","#8ac2bd",{shape:"slab",...deco});
 const player=id==="terracos"?[0,0,-4]:base.slice();
 add("player",player,sea?[.65,.7,.95]:[.5,1.2,.5],"metal","#eac86b",{role:"character",body:"kinematic",shape:sea?"sphere":"box"});
 p.actors=[{id:"player",kind:"player",speed:4,initial:"idle",home:player.slice(),route:[player.slice()],rules:[]}];
 if(id==="fendas"){if(depth>0)add("sample",[samplePos[0],.1,samplePos[2]],[.7,.8,.7],"metal",depth===1?"#ebbf85":"#a9eef4",{shape:"sphere",...deco});add("dive-gate",[0,.05,-5],[1.8,1.1,1.8],"metal","#7fdbe5",{shape:"cylinder",...deco});}
 if(id==="habitat"){mineralPos.forEach((v,i)=>add("mineral-"+i,v.slice(),[.75,.8,.75],"stone","#c2d486",{shape:"sphere",...deco}));add("habitat-pad",[0,-.02,1],[2,.05,2],"metal","#87d8c7",{shape:"slab",...deco});add("beacon",[0,.05,4],[.6,1,.6],null,"#9be9eb",{shape:"cylinder",...deco});}
 if(id==="refugio"){minePos.forEach((v,i)=>add("mine-"+i,v.slice(),[1,1.3,1],i===0?"wood":"stone",i===0?"#c29868":"#a4b6b4"));wallPos.forEach((v,i)=>add("wall-pad-"+i,[v[0],-.02,v[2]],[.95,.05,.95],null,"#8ad3a5",{shape:"slab",...deco}));}
 if(id==="terracos"){for(let x=-2;x<=2;x++)for(let z=0;z<=2;z++)add("grid-"+x+"-"+z,[x,-.01,z],[.87,.035,.87],null,(x+z)%2?"#9cca89":"#6c8c58",{shape:"slab",...deco});}
 return C.validate(p);
}
function create(id,replay){
 let depth=0,native=G.create(W.create(scene(id,depth))),status="playing",left=id==="fendas"?18:id==="habitat"?35:id==="refugio"?28:24,actions=[],done=[],stock=0,wood=0,stone=0,tool=false,crafted=0,charged=false,built=[],blocks={},message="Jornada iniciada.";
 const pose=()=>native.p.entities.find(e=>e.id==="player").position;
 const remove=n=>{native.p.entities=native.p.entities.filter(e=>e.id!==n)};
 function solid(n,position,size,mat,color,shape="box"){const e=C.entity(n,{role:"environment",collision:"solid",position,size,shape,color,surface:clone(mats[mat])});native.p.entities.push(e);native.runtime.original.push(clone(e));native.runtime.vel[n]=[0,0,0];C.validate(native.p);}
 function view(){return {id,status,depth,left,pose:pose().slice(),done:done.slice(),stock,wood,stone,tool,crafted,charged,built:built.slice(),blocks:clone(blocks),message};}
 function changeDepth(d){depth=d;native=G.create(W.create(scene(id,depth)));if(done.includes(depth))remove("sample");}
 function act(a){
 if(status!=="playing"||typeof a!=="string"||actions.length>=200)return false;
 let p=pose(),spent=true,moved=false;
 if(Object.hasOwn(dirs,a)){const [x,z]=dirs[a];G.step(native,.25,{x,z});moved=true;message="Deslocamento nativo.";}
 else if(id==="fendas"){
   if(a==="dive"&&near(p,base)&&depth<2){changeDepth(depth+1);message="Estrato "+depth;}
   else if(a==="ascend"&&near(p,base)&&depth>0){changeDepth(depth-1);message="Estrato "+depth;}
   else if(a==="scan"&&depth>0&&near(p,samplePos)&&!done.includes(depth)){done.push(depth);remove("sample");message="Amostra "+depth+" registrada.";}
   else if(a==="recharge"&&depth===0&&near(p,base)&&left<18){left=18;spent=false;message="Ar reabastecido.";}
   else if(a==="finish"&&depth===0&&done.length===2&&near(p,base)){status="won";message="Duas amostras recuperadas.";}
   else return false;
 }else if(id==="habitat"){
   if(a==="collect"){const i=mineralPos.findIndex((v,i)=>!done.includes(i)&&near(p,v));if(i<0)return false;done.push(i);stock++;remove("mineral-"+i);message="Mineral recolhido.";}
   else if(a==="craft"&&stock>=2&&near(p,base)&&crafted===0){stock-=2;crafted=1;message="Módulo fabricado.";}
   else if(a==="build"&&crafted===1&&!built.length&&near(p,habitatPos,1.9)&&!near(p,habitatPos,1.05)){solid("habitat",habitatPos.slice(),[1.35,1.6,1.35],"metal","#8fd2d0","cylinder");built.push(0);crafted=0;message="Habitat instalado.";}
   else if(a==="recharge"&&built.length===1&&near(p,habitatPos,1.9)&&left<35){left=35;spent=false;charged=true;message="Ar recarregado no habitat.";}
   else if(a==="scan"&&built.length===1&&charged&&near(p,[0,0,4])){status="won";message="Leitura ambiental concluída.";}
   else return false;
 }else if(id==="refugio"){
   if(a==="mine"){const i=minePos.findIndex((v,i)=>!done.includes(i)&&near(p,v,1.6));if(i<0||i===1&&!tool)return false;done.push(i);remove("mine-"+i);if(i===0)wood+=3;else stone+=2;message="Bloco minerado.";}
   else if(a==="tool"&&!tool&&wood>=1&&near(p,base)){wood--;tool=true;message="Ferramenta fabricada.";}
   else if(a==="craft"&&tool&&wood>=1&&stone>=1&&near(p,base)){wood--;stone--;crafted++;message="Parede fabricada.";}
   else if(a==="build"&&crafted>0){const i=wallPos.findIndex((v,i)=>!built.includes(i)&&near(p,v,1.8)&&!near(p,v,.85));if(i<0)return false;solid("shelter-wall-"+i,wallPos[i].slice(),[.85,1.8,.85],"wood","#c0a980");built.push(i);crafted--;message="Parede levantada.";if(built.length===2)status="won";}
   else return false;
 }else{
   // Free voxel placement / removal on a bounded x-z grid, two vertical levels.
   if(/^place:-?[0-2],[0-2],[0-1]$/.test(a)){const [x,z,y]=a.slice(6).split(",").map(Number),k=[x,z,y].join(",");if(Object.hasOwn(blocks,k)||near(p,[x,y,z],.85)&&y<1.3||Object.keys(blocks).length>=8||y>0&&!Object.hasOwn(blocks,[x,z,y-1].join(",")))return false;blocks[k]=1;solid("voxel:"+k,[x,y,z],[.9,1,.9],"stone",y?"#e2c77d":"#a1b3aa");message="Bloco colocado.";}
   else if(/^remove:-?[0-2],[0-2],[0-1]$/.test(a)){const [x,z,y]=a.slice(7).split(",").map(Number),k=[x,z,y].join(",");if(!Object.hasOwn(blocks,k)||Object.hasOwn(blocks,[x,z,y+1].join(",")))return false;delete blocks[k];remove("voxel:"+k);message="Bloco removido.";}
   else if(a==="verify"){const tops=Object.keys(blocks).filter(k=>k.endsWith(",1"));const connected=tops.some(k=>{const [x,z]=k.split(",").map(Number);return Object.hasOwn(blocks,[x+1,z,1].join(","))&&Object.hasOwn(blocks,[x+2,z,1].join(","))});if(!connected)return false;status="won";message="Três módulos superiores ligados e sustentados.";}
   else return false;
 }
 if(!moved)G.step(native,.25,{x:0,z:0});
 actions.push(a);if(spent)left--;if(status==="playing"&&left<=0){status="lost";message="Reserva da missão esgotada.";}return true;
 }
 const save=()=>({version:1,id,actions:actions.slice()});if(replay!==undefined){if(!replay||replay.version!==1||replay.id!==id||!Array.isArray(replay.actions)||replay.actions.length>200||replay.actions.some(a=>!act(a)))throw Error("Replay inválido");}
 return Object.freeze({get native(){return native},view,act,save});
}
const api={ids,meta,scene,create};if(node)module.exports=api;else root.PlayerVariantesR12=api;
})(globalThis);
