/* Independent Go rules and two original board puzzles. No imported source or protected media. */
(function(root){"use strict";
const node=typeof module==="object",C=node?require('../studio-runtime/project_socket.js'):root.SGCore,W=node?require('../studio-runtime/workspace.js'):root.SGWorkspace,G=node?require('../studio-runtime/game.js'):root.SGGame;
const ids=["pedras","jardim","pontes"],meta={
 pedras:{title:"Pedras do Silêncio",size:19,desc:"Go clássico local: duas pessoas alternam pedras, capturam grupos sem liberdades e encerram com dois passes. Regra lógica de superko posicional, área e komi 6,5."},
 jardim:{title:"Jardim dos Recintos",size:9,desc:"Desafio de território: feche as três aberturas do jardim com no máximo três pedras; conquiste nove espaços internos sem aprisionar os espaços externos."},
 pontes:{title:"Pontes de Jade",size:7,desc:"Conecte os dois portais verdes por um caminho ortogonal de jade; rochas bloqueiam e água custa duas unidades. Você tem dez unidades de energia."}
};
const clone=C.clone,coord=(i,n)=>[i%n,Math.floor(i/n)],ix=(x,y,n)=>y*n+x,inside=(x,y,n)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<n&&y<n;
function neighbors(i,n){let [x,y]=coord(i,n);return [[x-1,y],[x+1,y],[x,y-1],[x,y+1]].filter(([a,b])=>inside(a,b,n)).map(([a,b])=>ix(a,b,n));}
function group(board,n,i){const color=board[i],members=new Set([i]),lib=new Set(),q=[i];while(q.length){let k=q.pop();for(const j of neighbors(k,n)){if(board[j]===0)lib.add(j);else if(board[j]===color&&!members.has(j)){members.add(j);q.push(j);}}}return {members:[...members],liberties:[...lib]};}
const key=b=>b.join("");
function place(board,n,i,color,history){
 if(!Number.isInteger(i)||i<0||i>=board.length||board[i]!==0)return {ok:false,reason:"Interseção ocupada ou inválida."};
 const next=board.slice();next[i]=color;let removed=0,self=0;const seen=new Set;
 for(const j of neighbors(i,n))if(next[j]===3-color&&!seen.has(j)){let g=group(next,n,j);g.members.forEach(k=>seen.add(k));if(!g.liberties.length){g.members.forEach(k=>next[k]=0);removed+=g.members.length;}}
 const own=group(next,n,i);if(!own.liberties.length){own.members.forEach(k=>next[k]=0);self=own.members.length;}
 if(history.has(key(next)))return {ok:false,reason:"Superko: repetição de posição."};
 return {ok:true,board:next,removed,self};
}
function area(board,n){let stones=[0,0],territory=[0,0],neutral=0,seen=new Set;for(let i=0;i<board.length;i++){if(board[i]){stones[board[i]-1]++;continue;}if(seen.has(i))continue;let border=new Set,q=[i],cells=[i];seen.add(i);while(q.length){let k=q.pop();for(let j of neighbors(k,n)){if(board[j])border.add(board[j]);else if(!seen.has(j)){seen.add(j);cells.push(j);q.push(j);}}}if(border.size===1)territory[[...border][0]-1]+=cells.length;else neutral+=cells.length;}
 return {stones,territory,neutral,black:stones[0]+territory[0],white:stones[1]+territory[1]};}
const gaps=[[4,2],[6,4],[2,5]],jardinInside=[];for(let y=3;y<6;y++)for(let x=3;x<6;x++)jardinInside.push(ix(x,y,9));
const rock=new Set([[3,3],[3,4],[1,1],[5,5]].map(([x,y])=>ix(x,y,7))),water=new Set([[2,2],[4,2],[3,5],[0,0],[6,6]].map(([x,y])=>ix(x,y,7)));
const gates=[ix(0,3,7),ix(6,3,7)];
function connected(board,n,a,b){let seen=new Set([a]),q=[a];while(q.length){let i=q.pop();if(i===b)return true;for(let j of neighbors(i,n))if(board[j]===1&&!seen.has(j)){seen.add(j);q.push(j);}}return false;}
const surfaces={wood:{kind:"wood",asset:"StudioWeatheredWood",roughness:.71,metallic:0,scale:.7,finish:"natural",uvMode:"metric-planar",repeatMeters:[3,3]},stone:{kind:"stone",asset:"StudioConcrete",roughness:.87,metallic:0,scale:.8,finish:"natural",uvMode:"metric-planar",repeatMeters:[2,2]},solid:{kind:"solid",roughness:.37,metallic:0,scale:1}};
function e(id,pos,size,color,shape="box",mat="solid"){return C.entity(id,{role:"environment",collision:"decoration",position:pos,size,color,shape,surface:clone(surfaces[mat])});}
function scene(id){const n=meta[id].size,p=C.blank(meta[id].title),h=(n-1)/2;p.area=n+6;p.genre="simulacao";p.camera="top";p.environment={biome:"flat",sky:"#263e3c",ground:"#334440",light:1.18,fog:.008,sunDirection:[.5,.9,.3]};p.render={style:"realistic",quality:"medium",level:6,settings:{tiling:1,normalStrength:.75,microStrength:.15,shadowStrength:.55,exposure:1}};
 const add=(...v)=>p.entities.push(e(...v));
 add("base",[0,-.44,0],[n+1,.42,n+1],"#74503b","box","wood");add("board",[0,-.02,0],[n,.42,n],"#d9ac6e","box","wood");
 for(let i=0;i<n;i++){let q=i-h;add("line-x-"+i,[q,.404,0],[.025,.025,n-1],"#654536");add("line-y-"+i,[0,.405,q],[n-1,.025,.025],"#654536");}
 const stars=n===19?[3,9,15]:n===9?[2,4,6]:[3];for(let x of stars)for(let y of stars)add("star-"+x+"-"+y,[x-h,.42,y-h],[.115,.025,.115],"#6b4731","cylinder");
 if(id==="pontes"){for(let i of rock){let [x,y]=coord(i,n);add("rock-"+i,[x-h,.43,y-h],[.82,.24,.82],"#616968","box","stone");}for(let i of water){let [x,y]=coord(i,n);add("water-"+i,[x-h,.42,y-h],[.76,.025,.76],"#417a91","cylinder");}}
 if(id==="jardim"){for(const i of jardinInside){let [x,y]=coord(i,n);add("garden-"+i,[x-h,.42,y-h],[.68,.025,.68],"#789f65","cylinder");}}
 return C.validate(p);}
function create(id,replay){if(!ids.includes(id))throw Error("Jogo inválido");const n=meta[id].size,actions=[],native=G.create(W.create(scene(id)));let board=Array(n*n).fill(0),turn=1,passes=0,captures=[0,0],energy=id==="jardim"?3:id==="pontes"?10:null,status="playing",winner=null,message="Escolha uma interseção.";
 if(id==="jardim"){for(let y=2;y<=6;y++)for(let x=2;x<=6;x++)if((x===2||x===6||y===2||y===6)&&!gaps.some(([a,b])=>a===x&&b===y))board[ix(x,y,n)]=1;board[0]=2;}
 if(id==="pontes")gates.forEach(i=>board[i]=1);
 const history=new Set([key(board)]),base=native.p.entities.slice(),h=(n-1)/2;
 function sync(){const stones=[];for(let i=0;i<board.length;i++)if(board[i]){let [x,y]=coord(i,n),col=id==="pontes"?(gates.includes(i)?"#8cf7cc":"#2eae88"):board[i]===1?"#22292c":"#ece9dd";stones.push(e("stone-"+i,[x-h,.43,y-h],[.81,.29,.81],col,"sphere"));}native.p.entities=base.concat(stones);native.runtime.original=native.p.entities.map(clone);native.runtime.vel=Object.fromEntries(native.p.entities.map(q=>[q.id,[0,0,0]]));C.validate(native.p);}
 function finish(){let a=area(board,n),w=a.white+6.5;status="complete";winner=a.black>w?1:a.black<w?2:0;message=winner===1?"Pedras escuras venceram.":winner===2?"Pedras claras venceram.":"Empate.";}
 function containsInterior(){let vis=new Set([jardinInside[0]]),q=[jardinInside[0]],bounds=new Set;while(q.length){let i=q.pop();for(let j of neighbors(i,n)){if(board[j])bounds.add(board[j]);else if(!vis.has(j)){vis.add(j);q.push(j);}}}return jardinInside.every(i=>board[i]===0&&vis.has(i))&&vis.size===9&&bounds.size===1&&bounds.has(1);}
 function act(a){if(status!=="playing"||typeof a!=="string")return false;
 if(a==="pass"){if(id!=="pedras")return false;passes++;turn=3-turn;if(passes===2)finish();else message="Vez passada.";}
 else{let m=/^p:(\d+),(\d+)$/.exec(a);if(!m)return false;let x=Number(m[1]),y=Number(m[2]);if(!inside(x,y,n))return false;const i=ix(x,y,n);if(board[i])return false;
 if(id==="pedras"){let r=place(board,n,i,turn,history);if(!r.ok){message=r.reason;return false;}board=r.board;captures[turn-1]+=r.removed;captures[2-turn]+=r.self;history.add(key(board));passes=0;turn=3-turn;message=r.removed?r.removed+" pedra(s) capturada(s).":"Jogada registrada.";}
 else if(id==="jardim"){if(jardinInside.includes(i)){message="O jardim interior deve continuar vazio.";return false;}board[i]=1;energy--;if(containsInterior()){status="won";winner=1;message="Recinto fechado: nove espaços protegidos.";}else if(energy===0){status="lost";message="As três pedras acabaram; recinto aberto.";}else message="Feche as aberturas restantes.";}
 else {const cost=water.has(i)?2:1;if(rock.has(i)||cost>energy){message="Rocha ou energia insuficiente.";return false;}board[i]=1;energy-=cost;if(connected(board,n,...gates)){status="won";winner=1;message="Portais conectados por jade.";}else if(energy===0){status="lost";message="Energia esgotada sem ligação.";}else message="Amplie a ponte.";}
 }
 actions.push(a);G.step(native,.016,{x:0,z:0});sync();return true;}
 function view(){let a=area(board,n);return {id,n,board:board.slice(),turn,passes,captures:captures.slice(),energy,status,winner,area:a,komi:id==="pedras"?6.5:0,message,actions:actions.length,nativeTime:native.runtime.t,rock:id==="pontes"?[...rock]:[],water:id==="pontes"?[...water]:[],gates:id==="pontes"?gates.slice():[]};}
 function save(){return {schema:"player.go.r30/1",id,actions:actions.slice()};}
 sync();if(replay!==undefined){if(!replay||replay.schema!=="player.go.r30/1"||replay.id!==id||!Array.isArray(replay.actions)||replay.actions.length>3000)throw Error("Replay inválido");for(const a of replay.actions)if(!act(a))throw Error("Replay inválido");}
 return Object.freeze({native,act,view,save});
}
const api={ids,meta,create,group,place,area,connected,key};if(node)module.exports=api;else root.PlayerGoR30=api;
})(globalThis);