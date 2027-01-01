/* Original falling polyomino core and two independently defined variants.
Mechanics studied from public publisher controls/scoring; own rendering, no copied code/branding/music. */
(function(G){"use strict";
const ids=["torre","estufa","patio"],meta={torre:{title:"Torre de Poliominós",desc:"Deslize, gire e encaixe peças; limpe linhas, avance nível e compare seu tempo de 40 linhas."},estufa:{title:"Estufa de Peças",desc:"Cubra cinco sementes antes de usar 12 peças. Linhas completas viram composto."},patio:{title:"Pátio de Polígonos",desc:"Gire e coloque peças estáticas sobre regiões marcadas; sem gravidade, sem sobreposição."}},cp=x=>JSON.parse(JSON.stringify(x));
const forms={I:[[0,0],[1,0],[2,0],[3,0]],O:[[0,0],[1,0],[0,1],[1,1]],T:[[0,0],[1,0],[2,0],[1,1]],J:[[0,0],[0,1],[1,1],[2,1]],L:[[2,0],[0,1],[1,1],[2,1]],S:[[1,0],[2,0],[0,1],[1,1]],Z:[[0,0],[1,0],[1,1],[2,1]],D:[[0,0],[1,0]],V:[[0,0],[0,1],[1,1]],B:[[0,0],[1,0],[2,0]]};
const core=["I","O","T","J","L","S","Z"],garden=["D","V","B","O","L","I"];
function cells(kind,rot){if(!forms[kind])throw Error("Peça desconhecida");let a=cp(forms[kind]);for(let i=0;i<((rot%4)+4)%4;i++){a=a.map(([x,y])=>[-y,x]);let mx=Math.min(...a.map(p=>p[0])),my=Math.min(...a.map(p=>p[1]));a=a.map(([x,y])=>[x-mx,y-my])}return a}
function fit(board,w,h,p){return cells(p.kind,p.rot).every(([x,y])=>{x+=p.x;y+=p.y;return x>=0&&x<w&&y<h&&(y<0||board[y*w+x]===0)})}
function dropY(board,w,h,p){let y=p.y;while(fit(board,w,h,{...p,y:y+1}))y++;return y}
function clearRows(board,w,h){let rows=Array.from({length:h},(_,y)=>board.slice(y*w,(y+1)*w)),kept=rows.filter(r=>r.some(v=>!v)),count=h-kept.length;return {board:Array.from({length:count},()=>Array(w).fill(0)).concat(kept).flat(),count}}
function rand(seed){let n=seed>>>0;return ()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return (n>>>0)/4294967296}}
function bag(kinds,rnd){let a=kinds.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function seedOk(seed){return Number.isInteger(seed)&&seed>0&&seed<=0xffffffff}
function falling(id,seed,mode,replay){
 const isGarden=id==="estufa",w=isGarden?8:10,h=isGarden?14:20,list=isGarden?garden:core,rnd=rand(seed);
 const seeds=isGarden?[[0,13],[2,13],[4,13],[6,13],[1,12],[5,12]]:[],bloom=[],actions=[];
 let s={id,mode,w,h,board:Array(w*h).fill(0),piece:null,queue:[],hold:null,canHold:true,status:"playing",paused:false,score:0,lines:0,level:1,pieces:0,lockWait:0,lastRotate:false,b2b:false,ticks:0,elapsedMs:0,compost:0,goal:isGarden?5:mode==="sprint"?40:null,msg:"Prepare a próxima peça."};
 function fill(){while(s.queue.length<7)s.queue.push(...bag(list,rnd))}
 function spawn(kind){fill();kind=kind||s.queue.shift();fill();let span=Math.max(...cells(kind,0).map(p=>p[0]))+1;s.piece={kind,rot:0,x:Math.floor((w-span)/2),y:-1};s.lockWait=0;s.lastRotate=false;if(!fit(s.board,w,h,s.piece)){s.status="lost";s.msg="Topo bloqueado."}}
 function occupied(x,y){return x<0||x>=w||y>=h||y>=0&&s.board[y*w+x]!==0}
 function spin(p){if(p.kind!=="T"||!s.lastRotate)return false;let a=cells(p.kind,p.rot),rows=a.map(v=>v[1]),cols=a.map(v=>v[0]),cx=p.x+Math.floor((Math.min(...cols)+Math.max(...cols))/2),cy=p.y+Math.floor((Math.min(...rows)+Math.max(...rows))/2);return [[-1,-1],[1,-1],[-1,1],[1,1]].filter(([x,y])=>occupied(cx+x,cy+y)).length>=3}
 function lock(){
  let p=s.piece,a=cells(p.kind,p.rot).map(([x,y])=>[x+p.x,y+p.y]);if(a.some(([,y])=>y<0)){s.status="lost";s.msg="Peça acima do limite.";return}
  const tSpin=!isGarden&&spin(p);
  for(const [x,y] of a){s.board[y*w+x]=p.kind;if(isGarden){let i=seeds.findIndex(([sx,sy])=>sx===x&&sy===y);if(i>=0&&!bloom.includes(i))bloom.push(i)}}
  let cleared=clearRows(s.board,w,h),n=cleared.count;s.board=cleared.board;s.pieces++;s.lines+=n;
  if(isGarden){s.compost+=n;if(bloom.length>=5){s.status="won";s.msg="Cinco sementes germinaram!";return}if(s.pieces>=12){s.status="lost";s.msg="Acabaram as peças da estufa.";return}}
  else {let base=tSpin?[400,800,1200,1600][Math.min(n,3)]:[0,100,300,500,800][n]||0,difficult=n===4||tSpin&&n>0;s.score+=Math.floor(base*s.level*(difficult&&s.b2b?1.5:1));if(n>0)s.b2b=difficult;s.level=1+Math.floor(s.lines/10);if(mode==="sprint"&&s.lines>=40){s.status="won";s.msg="Sprint de 40 linhas concluído!";return}}
  s.msg=n?n+" linha(s) removida(s).":"Peça encaixada.";s.canHold=true;spawn()
 }
 function rotate(delta){let p=s.piece;for(const [dx,dy] of [[0,0],[-1,0],[1,0],[-2,0],[2,0],[0,-1],[0,-2]]){let q={...p,rot:(p.rot+delta+4)%4,x:p.x+dx,y:p.y+dy};if(fit(s.board,w,h,q)){s.piece=q;s.lastRotate=true;s.lockWait=0;return true}}return false}
 function stepMs(){return Math.max(85,Math.round(800*Math.pow(.82,s.level-1)))}
 function act(a){if(s.status!=="playing"||actions.length>=10000||typeof a!=="string")return false;
  if(a==="pause"){s.paused=!s.paused;actions.push(a);return true}if(s.paused)return false;let p=s.piece;
  if(a==="left"||a==="right"){let q={...p,x:p.x+(a==="left"?-1:1)};if(!fit(s.board,w,h,q))return false;s.piece=q;s.lastRotate=false;s.lockWait=0}
  else if(a==="cw"||a==="ccw"){if(!rotate(a==="cw"?1:-1))return false}
  else if(a==="hold"){if(isGarden||!s.canHold)return false;let old=p.kind,k=s.hold;s.hold=old;spawn(k);s.canHold=false}
  else if(a==="drop"){let y=dropY(s.board,w,h,p);if(!isGarden)s.score+=2*Math.max(0,y-p.y);s.piece={...p,y};lock()}
  else if(a==="down"||a==="tick"){let q={...p,y:p.y+1};if(a==="tick"){s.elapsedMs+=stepMs();s.ticks++}if(fit(s.board,w,h,q)){s.piece=q;s.lockWait=0;if(a==="down"&&!isGarden)s.score+=1}else{s.lockWait++;if(s.lockWait>=2)lock()}}
  else return false;
  actions.push(a);return true
 }
 spawn();if(replay!==undefined){if(!replay||replay.id!==id||replay.mode!==mode||replay.seed!==seed||replay.version!==1||!Array.isArray(replay.actions)||replay.actions.length>10000)throw Error("Replay inválido");for(const a of replay.actions)if(!act(a))throw Error("Ação inválida")}
 return Object.freeze({act,view:()=>({...cp(s),seeds:cp(seeds),bloom:bloom.slice(),ghost:dropY(s.board,w,h,s.piece),stepMs:stepMs()}),save:()=>({id,mode,seed,version:1,actions:actions.slice()})})
}
function patio(seed,replay){
 const w=6,h=6,marks=[[0,0],[1,0],[0,1],[4,0],[5,0],[4,1],[2,4],[3,4],[2,5]],rnd=rand(seed),queue=bag(["D","V","V","B","O","L"],rnd),board=Array(w*h).fill(0),actions=[];
 let i=0,rot=0,status="playing",covered=0,msg="Gire e encaixe uma peça sobre as regiões.";
 function act(a){if(status!=="playing"||!a||typeof a!=="object")return false;if(a.type==="rotate"){rot=(rot+1)%4}
  else if(a.type==="place"){if(!Number.isInteger(a.x)||!Number.isInteger(a.y))return false;let p={kind:queue[i],rot,x:a.x,y:a.y};let b=cells(p.kind,p.rot).map(([x,y])=>[x+p.x,y+p.y]);if(b.some(([x,y])=>x<0||x>=w||y<0||y>=h||board[y*w+x]))return false;b.forEach(([x,y])=>board[y*w+x]=p.kind);i++;rot=0;covered=marks.filter(([x,y])=>board[y*w+x]!==0).length;msg="Peça colocada; "+covered+" marcas cobertas.";if(covered>=8){status="won";msg="Pátio modelado!"}else if(i>=queue.length){status="lost";msg="Acabaram as peças."}}
  else return false;actions.push(cp(a));return true}
 if(replay!==undefined){if(!replay||replay.id!=="patio"||replay.seed!==seed||replay.version!==1||!Array.isArray(replay.actions)||replay.actions.length>100)throw Error("Replay inválido");for(const a of replay.actions)if(!act(a))throw Error("Ação inválida")}
 return Object.freeze({act,view:()=>({id:"patio",w,h,board:board.slice(),marks:cp(marks),covered,remaining:queue.length-i,kind:queue[i]||null,rot,status,msg}),save:()=>({id:"patio",seed,version:1,actions:cp(actions)})})
}
function create(id,seed=1,mode="sprint",replay){if(!ids.includes(id)||!seedOk(seed))throw Error("Configuração inválida");if(id==="patio")return patio(seed,replay);if(id==="torre"&&!["sprint","marathon"].includes(mode))throw Error("Modo inválido");return falling(id,seed,id==="estufa"?"garden":mode,replay)}
const api=Object.freeze({create,cells,fit,dropY,clearRows,ids:Object.freeze(ids),meta:cp(meta)});if(typeof module==="object")module.exports=api;else G.PlayerBlocosR17=api;
})(globalThis);