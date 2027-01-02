/* Original 3D tile solitaire, cluster-path puzzle and finite memory game. */
(function(root){"use strict";
const node=typeof module==="object",C=node?require('../studio-runtime/project_socket.js'):root.SGCore,W=node?require('../studio-runtime/workspace.js'):root.SGWorkspace,G=node?require('../studio-runtime/game.js'):root.SGGame;
const ids=["salao","ambar","memoria"],meta={salao:{title:"Salão dos 144 Selos",desc:"Remova pares correspondentes de 144 peças empilhadas. Uma peça só está livre sem outra acima e com ao menos um lado lateral aberto. Flores e estações combinam dentro de sua própria família."},ambar:{title:"Caminho de Âmbar",desc:"Remova grupos ortogonais de duas ou mais peças da mesma cor para conectar os dois portais. Você tem apenas três ações; rochas não podem ser removidas."},memoria:{title:"Memória do Observatório",desc:"Revele duas placas por vez e encontre oito pares. Placas diferentes voltam a ficar ocultas. Você tem 12 tentativas."}};
const clone=C.clone,xy=(x,y)=>x+","+y;
function random(seed){let s=seed>>>0||1;return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296}}
function shuffle(a,r){for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function tileSet(){let a=[];for(let f=0;f<34;f++)for(let k=0;k<2;k++)a.push([{match:f,face:f},{match:f,face:f}]);a.push([{match:34,face:34},{match:34,face:35}],[{match:34,face:36},{match:34,face:37}],[{match:35,face:38},{match:35,face:39}],[{match:35,face:40},{match:35,face:41}]);return a;}
function layout(seed){let t=[];for(let [z,x0,x1,y0,y1] of [[0,0,11,0,7],[1,2,9,2,5],[2,4,7,2,4],[3,5,6,3,4]])for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)t.push({id:t.length,x,y,z});
 let r=random(seed),pairs=null;
 for(let tries=0;tries<64&&!pairs;tries++){let remain=t.slice(),order=[];while(remain.length){let f=remain.filter(a=>free(a,remain));if(f.length<2)break;let a=f.splice(Math.floor(r()*f.length),1)[0],b=f[Math.floor(r()*f.length)];order.push([a.id,b.id]);remain=remain.filter(q=>q.id!==a.id&&q.id!==b.id);}if(!remain.length)pairs=order;}
 if(!pairs){let remain=t.slice();pairs=[];while(remain.length){let a=remain.find(q=>q.x<6&&free(q,remain)),b=remain.find(q=>q.x===11-a?.x&&q.y===a?.y&&q.z===a?.z);if(!a||!b||!free(b,remain))throw Error("Disposição sem prova");pairs.push([a.id,b.id]);remain=remain.filter(q=>q.id!==a.id&&q.id!==b.id);}}
 let faces=shuffle(tileSet(),r);pairs.forEach((p,i)=>p.forEach((id,j)=>Object.assign(t[id],faces[i][j])));return {tiles:t,solution:pairs};}
function covered(a,tiles){return tiles.some(b=>b.x===a.x&&b.y===a.y&&b.z>a.z);}
function free(a,tiles){return !covered(a,tiles)&&(!tiles.some(b=>b.z===a.z&&b.y===a.y&&b.x===a.x-1)||!tiles.some(b=>b.z===a.z&&b.y===a.y&&b.x===a.x+1));}
function legalPairs(tiles){let f=tiles.filter(a=>free(a,tiles)),out=[];for(let i=0;i<f.length;i++)for(let j=i+1;j<f.length;j++)if(f[i].match===f[j].match)out.push([f[i].id,f[j].id]);return out;}
const width=7,rock=-1,open=0,portals=[[0,3],[6,3]],gridTemplate=[
 [-1,1,1,-1,2,2,-1],
 [-1,-1,-1,-1,-1,-1,-1],
 [-1,3,3,-1,1,1,-1],
 [0,2,2,3,3,3,0],
 [-1,-1,-1,-1,-1,-1,-1],
 [1,1,-1,2,2,-1,3],
 [1,1,-1,2,2,-1,3]
];
/* Two possible rows: central corridor deliberately requires two contiguous groups,
   while a third move is allowed for an unrelated cluster. */
function mosaic(){return gridTemplate.flat().map((v,i)=>({id:i,x:i%width,y:Math.floor(i/width),z:0,face:v,match:v})).filter(q=>q.face!==open);}
function near(a,b){return Math.abs(a.x-b.x)+Math.abs(a.y-b.y)===1;}
function cluster(a,tiles){let seen=new Set([a.id]),q=[a];while(q.length){let u=q.pop();for(let v of tiles)if(v.match===a.match&&!seen.has(v.id)&&near(u,v)){seen.add(v.id);q.push(v);}}return seen;}
function pathFree(tiles){let obstacles=new Set(tiles.map(t=>xy(t.x,t.y))),seen=new Set(["0,3"]),q=[[0,3]];while(q.length){let [x,y]=q.pop();if(x===6&&y===3)return true;for(let [a,b] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]])if(a>=0&&a<width&&b>=0&&b<width&&!obstacles.has(xy(a,b))&&!seen.has(xy(a,b))){seen.add(xy(a,b));q.push([a,b]);}}return false;}
function memoryLayout(seed){let f=shuffle(Array.from({length:16},(_,i)=>i%8),random(seed));return f.map((face,id)=>({id,x:id%4,y:Math.floor(id/4),z:0,face,match:face}));}
const mats={wood:{kind:"wood",asset:"StudioWeatheredWood",roughness:.75,metallic:0,scale:.65,finish:"natural",uvMode:"metric-planar",repeatMeters:[2,2]},stone:{kind:"stone",asset:"StudioConcrete",roughness:.77,metallic:0,scale:.6,finish:"natural",uvMode:"metric-planar",repeatMeters:[1,1]},solid:{kind:"solid",roughness:.49,metallic:0,scale:1}};
function entity(id,pos,size,color,shape="box",m="solid"){return C.entity(id,{role:"environment",collision:"decoration",position:pos,size,color,shape,surface:clone(mats[m])});}
function dims(id){return id==="salao"?[12,8]:id==="ambar"?[7,7]:[4,4]}
function point(id,t){let [w,h]=dims(id),spacing=id==="salao"?[1.06,1.27]:id==="ambar"?[1.14,1.14]:[1.75,1.85];return [(t.x-(w-1)/2)*spacing[0],.04+t.z*.31,(t.y-(h-1)/2)*spacing[1]];}
function faceLabel(id,t){if(id==="ambar")return t.face===rock?"◆":({1:"Sol",2:"Rio",3:"Folha"}[t.face]||"");if(id==="memoria")return t.face===null?"?":("✦"+(t.face+1));let f=t.face;if(f<27)return ["A","B","C"][Math.floor(f/9)]+(f%9+1);if(f<34)return ["N","S","L","O","Céu","Mar","Lua"][f-27];return f<38?"F"+(f-33):"E"+(f-37);}
function scene(id){let p=C.blank(meta[id].title),[w,h]=dims(id),baseW=id==="salao"?14:id==="ambar"?9:8,baseH=id==="salao"?11:id==="ambar"?9:8;p.area=18;p.genre="simulacao";p.camera="top";p.environment={biome:"flat",sky:"#263e43",ground:"#3c5953",light:1.18,fog:.006,sunDirection:[.35,.9,.55]};p.render={style:"realistic",quality:"medium",level:6,settings:{tiling:1,normalStrength:.7,microStrength:.18,shadowStrength:.55,exposure:1}};
 p.entities.push(entity("wood-base",[0,-.35,0],[baseW,.39,baseH],"#b78956","box","wood"));
 p.entities.push(entity("felt",[0,-.005,0],[baseW-.35,.045,baseH-.35],"#45675b","box","stone"));
 if(id==="ambar")for(let i=0;i<portals.length;i++){let [x,y]=portals[i],q=point(id,{x,y,z:0});p.entities.push(entity("portal-"+i,[q[0],.055,q[2]],[.9,.08,.9],"#d7c761","cylinder"));}
 return C.validate(p);}
function create(id,replay,seed=371){if(!ids.includes(id))throw Error("Jogo inválido");if(replay!==undefined){if(!replay||replay.schema!=="player.selos.r31/1"||replay.id!==id||!Number.isInteger(replay.seed)||!Array.isArray(replay.actions)||replay.actions.length>1000)throw Error("Replay inválido");seed=replay.seed;}
 if(!Number.isInteger(seed)||seed<1||seed>2147483647)throw Error("Semente inválida");const actions=[],native=G.create(W.create(scene(id))),base=native.p.entities.slice();let tiles=id==="salao"?layout(seed).tiles:id==="ambar"?mosaic():memoryLayout(seed),status="playing",selected=null,revealed=[],attempts=0,energy=id==="ambar"?3:id==="memoria"?12:null,message=id==="salao"?"Selecione duas peças livres.":id==="ambar"?"Escolha um agrupamento.":"Revele duas placas.",removed=0;
 function isVisible(q){return id!=="salao"||!covered(q,tiles);}
 function mask(q){return {...q,face:id==="memoria"&&!revealed.includes(q.id)?null:q.face,match:id==="memoria"?null:q.match,visible:isVisible(q),free:id==="salao"?free(q,tiles):id==="ambar"?q.face!==rock:true};}
 function sync(){let out=base.slice();for(let t of tiles){let pos=point(id,t),s=id==="salao"?[.99,.29,1.2]:id==="ambar"?[1.04,.31,1.04]:[1.58,.28,1.66],visible=id!=="memoria"||revealed.includes(t.id),col=id==="salao"?"#d7bc87":id==="ambar"?({[-1]:"#666e6c",1:"#b78b46",2:"#3f8097",3:"#5e9865"}[t.face]):visible?"#e4d7ac":"#35665b";
 out.push(entity("tile-"+t.id,pos,s,col,"box",id==="ambar"&&t.face===rock?"stone":"solid"));
 if(id==="salao"||id==="memoria"){let inset=[pos[0],pos[1]+s[1]-.022,pos[2]];out.push(entity("face-"+t.id,inset,[s[0]*.88,.027,s[2]*.88],id==="salao"?"#f0dfbd":visible?"#f4e8c8":"#547f70"));}
 }
 native.p.entities=out;native.runtime.original=out.map(clone);native.runtime.vel=Object.fromEntries(out.map(q=>[q.id,[0,0,0]]));C.validate(native.p);}
 function remove(set){tiles=tiles.filter(x=>!set.has(x.id));removed+=set.size;}
 function act(a){if(status!=="playing"||typeof a!=="string")return false;let m=/^tile:(\d+)$/.exec(a);if(!m)return false;let k=Number(m[1]),t=tiles.find(q=>q.id===k);if(!t)return false;
 if(id==="salao"){if(!free(t,tiles)){message="Peça bloqueada por uma vizinha ou uma camada superior.";return false;}if(selected===k){selected=null;message="Seleção desfeita.";}else if(selected===null){selected=k;message="Escolha a segunda peça livre.";}else{let first=tiles.find(q=>q.id===selected);if(first.match!==t.match){selected=k;message="Selos diferentes; nova seleção.";}else{remove(new Set([selected,k]));selected=null;message="Par removido.";if(!tiles.length){status="won";message="Todos os 144 selos foram removidos.";}else if(!legalPairs(tiles).length){status="lost";message="Sem pares livres; recomece ou desfaça.";}sync();}}}
 else if(id==="ambar"){if(t.face===rock){message="Rocha fixa.";return false;}let g=cluster(t,tiles);if(g.size<2){message="O grupo deve conter ao menos duas peças.";return false;}remove(g);energy--;if(pathFree(tiles)){status="won";message="Portais conectados por um corredor livre.";}else if(energy===0){status="lost";message="Ações esgotadas sem corredor.";}else message=g.size+" peças de mesma cor removidas.";sync();}
 else {if(revealed.length===2)revealed=[];if(revealed.includes(k)){message="Escolha outra placa.";return false;}revealed.push(k);if(revealed.length===2){attempts++;energy--;let other=tiles.find(q=>q.id===revealed[0]);if(other.match===t.match){remove(new Set(revealed));revealed=[];message="Par de memória encontrado.";}else message="Placas diferentes: memorize antes do próximo clique.";if(!tiles.length){status="won";message="Os oito pares foram encontrados.";}else if(energy===0){status="lost";message="Tentativas esgotadas.";}}else message="Revele outra placa.";sync();}
 actions.push(a);G.step(native,.016,{x:0,z:0});return true;}
 function view(){return {id,seed,status,selected,revealed:revealed.slice(),tiles:tiles.map(mask),removed,remaining:tiles.length,attempts,energy,message,actions:actions.length,pairsAvailable:id==="salao"?legalPairs(tiles).length:null,nativeTime:native.runtime.t};}
 function save(){return {schema:"player.selos.r31/1",id,seed,actions:actions.slice()};}
 sync();if(replay!==undefined)for(const a of replay.actions)if(!act(a))throw Error("Replay inválido");return Object.freeze({native,view,act,save});}
const api={ids,meta,create,layout,free,covered,legalPairs,cluster,mosaic,pathFree,memoryLayout,point,faceLabel};if(node)module.exports=api;else root.PlayerSelosR31=api;
})(globalThis);