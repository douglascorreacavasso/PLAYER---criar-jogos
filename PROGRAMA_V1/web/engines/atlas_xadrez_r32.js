/* Independent classic chess mechanics and two original grid puzzles; no third-party media. */
(function(root){"use strict";
const node=typeof module==="object",C=node?require('../studio-runtime/project_socket.js'):root.SGCore,W=node?require('../studio-runtime/workspace.js'):root.SGWorkspace,G=node?require('../studio-runtime/game.js'):root.SGGame;
const ids=["duelo","rota","coroas"],meta={duelo:{title:"Duelo do Meridiano",desc:"Xadrez local de duas pessoas em 64 casas. Proteja seu rei, faça capturas, roque, en passant e promoção; encerre com xeque-mate ou empate."},rota:{title:"Rota dos Faróis",desc:"Conduza um cavalo em saltos de L. Visite três faróis e termine no portal em até cinco saltos; não pouse nas rochas."},coroas:{title:"Coroas do Solstício",desc:"Disponha oito coroas no tabuleiro 8×8, de modo que nenhuma compartilhe linha, coluna ou diagonal. Uma escolha sem continuadores encerra a tentativa."}};
const row=i=>i>>3,col=i=>i&7,idx=(x,y)=>y*8+x,inside=(x,y)=>x>=0&&x<8&&y>=0&&y<8,other=t=>t==="w"?"b":"w",sq=i=>"abcdefgh"[col(i)]+(8-row(i)),parse=s=>/^[a-h][1-8]$/.test(s)?idx("abcdefgh".indexOf(s[0]),8-Number(s[1])):-1;
const copy=s=>({b:s.b.slice(),turn:s.turn,castle:s.castle,ep:s.ep,half:s.half}),knightD=[[1,2],[2,1],[-1,2],[-2,1],[-1,-2],[-2,-1],[1,-2],[2,-1]],rookD=[[1,0],[-1,0],[0,1],[0,-1]],bishopD=[[1,1],[1,-1],[-1,1],[-1,-1]],kingD=rookD.concat(bishopD);
const initial=()=>({b:[..."br bn bb bq bk bb bn br bp bp bp bp bp bp bp bp".split(" "),...Array(32).fill(null),..."wp wp wp wp wp wp wp wp wr wn wb wq wk wb wn wr".split(" ")],turn:"w",castle:15,ep:-1,half:0});
function attacked(s,i,by){let x=col(i),y=row(i),b=s.b,d=by==="w"?-1:1;
 for(let dx of [-1,1])if(inside(x-dx,y-d)&&b[idx(x-dx,y-d)]===by+"p")return true;
 for(let [dx,dy] of knightD)if(inside(x+dx,y+dy)&&b[idx(x+dx,y+dy)]===by+"n")return true;
 for(let [dx,dy] of kingD){let xx=x+dx,yy=y+dy,step=1;while(inside(xx,yy)){let q=b[idx(xx,yy)];if(q){if(q[0]===by&&(q[1]==="q"||((dx===0||dy===0)?q[1]==="r":q[1]==="b")||(step===1&&q[1]==="k")))return true;break;}xx+=dx;yy+=dy;step++;}}
 return false;}
function checked(s,t=s.turn){let k=s.b.indexOf(t+"k");return k<0||attacked(s,k,other(t));}
const rights={0:8,7:4,56:2,63:1};
function pseudo(s,from){let p=s.b[from],t=s.turn,b=s.b,o=[];if(!p||p[0]!==t)return o;let x=col(from),y=row(from),kind=p[1],enemy=other(t),d=t==="w"?-1:1;
 const add=(to,flag="")=>{if(b[to]?.[0]===t||b[to]?.[1]==="k")return;if(kind==="p"&&(row(to)===0||row(to)===7)){for(const pr of "qrbn")o.push({from,to,prom:pr,flag});}else o.push({from,to,prom:"",flag});};
 if(kind==="p"){if(inside(x,y+d)&&!b[idx(x,y+d)]){add(idx(x,y+d));if(y===(t==="w"?6:1)&&!b[idx(x,y+2*d)])add(idx(x,y+2*d),"double");}
 for(let dx of [-1,1])if(inside(x+dx,y+d)){let to=idx(x+dx,y+d);if(b[to]?.[0]===enemy)add(to);else if(!b[to]&&to===s.ep&&b[idx(x+dx,y)]===enemy+"p")add(to,"ep");}}
 else if(kind==="n"||kind==="k"){for(let [dx,dy] of kind==="n"?knightD:kingD)if(inside(x+dx,y+dy))add(idx(x+dx,y+dy));
 if(kind==="k"&&from===(t==="w"?60:4)&&!checked(s)){let rank=y,km=t==="w"?1:4,qm=t==="w"?2:8;
 if((s.castle&km)&&b[idx(7,rank)]===t+"r"&&!b[idx(5,rank)]&&!b[idx(6,rank)]&&!attacked(s,idx(5,rank),enemy)&&!attacked(s,idx(6,rank),enemy))add(idx(6,rank),"castleK");
 if((s.castle&qm)&&b[idx(0,rank)]===t+"r"&&!b[idx(1,rank)]&&!b[idx(2,rank)]&&!b[idx(3,rank)]&&!attacked(s,idx(3,rank),enemy)&&!attacked(s,idx(2,rank),enemy))add(idx(2,rank),"castleQ");}}
 else {let dirs=kind==="r"?rookD:kind==="b"?bishopD:kingD;for(let [dx,dy] of dirs){let xx=x+dx,yy=y+dy;while(inside(xx,yy)){let to=idx(xx,yy),occupied=b[to];add(to);if(occupied)break;xx+=dx;yy+=dy;}}}
 return o;}
function apply(s,m){let n=copy(s),b=n.b,p=b[m.from],t=s.turn,capture=!!b[m.to]||m.flag==="ep",fy=row(m.from),tx=col(m.to);
 b[m.from]=null;b[m.to]=m.prom?t+m.prom:p;
 if(m.flag==="ep")b[idx(tx,fy)]=null;
 if(m.flag==="castleK"){b[idx(5,fy)]=b[idx(7,fy)];b[idx(7,fy)]=null;}
 if(m.flag==="castleQ"){b[idx(3,fy)]=b[idx(0,fy)];b[idx(0,fy)]=null;}
 if(p[1]==="k")n.castle&=t==="w"?12:3;
 if(p[1]==="r")n.castle&=~(rights[m.from]||0);
 if(s.b[m.to]?.[1]==="r")n.castle&=~(rights[m.to]||0);
 n.ep=m.flag==="double"?(m.from+m.to)/2:-1;
 n.half=p[1]==="p"||capture?0:s.half+1;n.turn=other(t);return n;}
function legal(s,from){return pseudo(s,from).filter(m=>!checked(apply(s,m),s.turn));}
function allLegal(s){return s.b.flatMap((p,i)=>p?.[0]===s.turn?legal(s,i):[]);}
function posKey(s){let ep=s.ep!==-1&&allLegal(s).some(x=>x.flag==="ep")?s.ep:-1;return s.b.map(q=>q||"--").join("")+"|"+s.turn+"|"+s.castle+"|"+ep;}
function dead(s){let ps=s.b.map((p,i)=>({p,i})).filter(x=>x.p&&x.p[1]!=="k");if(ps.length===0)return true;if(ps.length===1&&"bn".includes(ps[0].p[1]))return true;return ps.length>0&&ps.every(q=>q.p[1]==="b"&&(col(q.i)+row(q.i))%2===(col(ps[0].i)+row(ps[0].i))%2);}
function status(s,count){let ms=allLegal(s);if(!ms.length)return checked(s)?{status:"mate",winner:other(s.turn)}:{status:"draw",winner:null,reason:"afogamento"};if(dead(s))return {status:"draw",winner:null,reason:"material insuficiente"};if(count>=5)return {status:"draw",winner:null,reason:"cinco repetições"};if(s.half>=150)return {status:"draw",winner:null,reason:"75 lances"};return {status:"playing",winner:null,claim:count>=3||s.half>=100};}
const start=parse("a1"),marks=[parse("b3"),parse("d4"),parse("f5")],gate=parse("h6"),rocks=[parse("a3"),parse("c2"),parse("e6"),parse("g4")];
function knightMoves(i){return knightD.map(([dx,dy])=>[col(i)+dx,row(i)+dy]).filter(([x,y])=>inside(x,y)).map(([x,y])=>idx(x,y)).filter(x=>!rocks.includes(x));}
function queenFree(q,i){return !q.some(j=>row(i)===row(j)||col(i)===col(j)||Math.abs(row(i)-row(j))===Math.abs(col(i)-col(j)));}
const clone=C.clone,mats={wood:{kind:"wood",asset:"StudioWeatheredWood",roughness:.72,metallic:0,scale:.65,finish:"natural",uvMode:"metric-planar",repeatMeters:[2,2]},stone:{kind:"stone",asset:"StudioConcrete",roughness:.71,metallic:0,scale:.7,finish:"natural",uvMode:"metric-planar",repeatMeters:[1,1]},solid:{kind:"solid",roughness:.5,metallic:0,scale:1}};
function en(id,pos,size,color,shape="box",m="solid"){return C.entity(id,{role:"environment",collision:"decoration",position:pos,size,color,shape,surface:clone(mats[m])});}
function point(i){return [(col(i)-3.5)*1.14,.03,(row(i)-3.5)*1.14];}
function scene(id){let p=C.blank(meta[id].title);p.area=15;p.genre="simulacao";p.camera="top";p.environment={biome:"flat",sky:"#253745",ground:"#435958",light:1.24,fog:.004,sunDirection:[.35,.9,.55]};p.render={style:"realistic",quality:"medium",level:6,settings:{tiling:1,normalStrength:.6,microStrength:.16,shadowStrength:.5,exposure:1}};
 p.entities.push(en("frame",[0,-.35,0],[10,.38,10],"#b48a4e","box","wood"));for(let i=0;i<64;i++){let q=point(i);p.entities.push(en("square-"+i,q,[1.12,.06,1.12],(row(i)+col(i))%2?"#668383":"#d8c9a9","box",(row(i)+col(i))%2?"stone":"solid"));}return C.validate(p);}
const heights={p:.33,n:.43,b:.47,r:.43,q:.54,k:.62};
function piece(a,i,p){let q=point(i),h=heights[p[1]]||.42,co=p[0]==="w"?"#f4e1bd":"#324d61",cap=p[0]==="w"?"#ccaa65":"#71a9ac",kind=p[1];
 a.push(en("piece-"+i+"-base",[q[0],.09,q[2]],[.75,.11,.75],co,"cylinder"));
 a.push(en("piece-"+i+"-stem",[q[0],.19,q[2]],[.43,h,.43],co,"cylinder"));
 a.push(en("piece-"+i+"-top",[q[0],.19+h,q[2]],[kind==="p"?.40:.58,.18,kind==="n"?.35:.58],cap,kind==="r"||kind==="n"||kind==="k"?"box":"cylinder"));
 if(kind==="k")a.push(en("piece-"+i+"-crest",[q[0],.37+h,q[2]],[.23,.16,.23],co,"box"));}
const labels={p:"P",r:"T",n:"C",b:"B",q:"D",k:"R"};
function label(p){return p?labels[p[1]]:"";}
function create(id,replay){if(!ids.includes(id))throw Error("Jogo inválido");let native=G.create(W.create(scene(id))),base=native.p.entities.slice(),actions=[],s=initial(),past=new Map([[posKey(s),1]]),result=status(s,1),sel=null,here=start,visited=new Set(),energy=5,qs=[],message="Escolha uma ação.";
 function sync(){let a=base.slice();if(id==="duelo")s.b.forEach((p,i)=>{if(p)piece(a,i,p);});if(id==="rota"){for(let i of rocks){let q=point(i);a.push(en("mark-"+i,[q[0],.1,q[2]],[.8,.38,.8],"#565a62","box","stone"));}for(let i of [...marks,gate]){let q=point(i);a.push(en("mark-"+i,[q[0],.1,q[2]],[.7,.11,.7],i===gate?"#e6b858":visited.has(i)?"#72b796":"#e5d17f","cylinder"));}piece(a,here,"wn");}
 if(id==="coroas")for(let q of qs)piece(a,q,"wq");
 native.p.entities=a;native.runtime.original=a.map(clone);native.runtime.vel=Object.fromEntries(a.map(q=>[q.id,[0,0,0]]));C.validate(native.p);}
 function act(a){if(result.status!=="playing"||typeof a!=="string")return false;
 if(id==="duelo"){if(a==="resign"){result={status:"resigned",winner:other(s.turn),reason:"abandono"};message="Partida encerrada por abandono.";}
 else if(a==="claim"&&result.claim){result={status:"draw",winner:null,reason:"empate solicitado (repetição/50 lances)"};message="Empate solicitado.";}
 else{let m=/^([a-h][1-8])-([a-h][1-8])([qrbn]?)$/.exec(a);if(!m)return false;let from=parse(m[1]),to=parse(m[2]),move=legal(s,from).find(x=>x.to===to&&x.prom===m[3]);if(!move){message="Jogada ilegal.";return false;}s=apply(s,move);let key=posKey(s),n=(past.get(key)||0)+1;past.set(key,n);result=status(s,n);message=result.status==="mate"?"Xeque-mate.":result.status==="draw"?"Empate: "+result.reason:checked(s)?"Xeque.":m[1]+" → "+m[2]+(move.prom?" promoção":"");}}
 else{let m=/^([a-h][1-8])$/.exec(a);if(!m)return false;let i=parse(m[1]);if(id==="rota"){if(!knightMoves(here).includes(i)){message="Salto inválido ou rocha.";return false;}here=i;energy--;if(marks.includes(i))visited.add(i);if(here===gate&&visited.size===3){result={status:"won",winner:"w"};message="Todos os faróis e o portal alcançados.";}else if(!energy){result={status:"lost",winner:null};message="Saltos esgotados.";}else message="Faróis: "+visited.size+"/3.";}
 else{if(!queenFree(qs,i)){message="Coroas não podem se ameaçar.";return false;}qs.push(i);if(qs.length===8){result={status:"won",winner:"w"};message="Oito coroas em equilíbrio.";}else if(!Array.from({length:64},(_,j)=>j).some(j=>queenFree(qs,j))){result={status:"lost",winner:null};message="Nenhuma casa livre de ameaça.";}else message=qs.length+"/8 coroas.";}
 }
 actions.push(a);sync();G.step(native,.016,{x:0,z:0});return true;}
 function view(){return {id,board:id==="duelo"?s.b.slice():Array.from({length:64},(_,i)=>id==="rota"?(i===here?"wn":null):qs.includes(i)?"wq":null),turn:id==="duelo"?s.turn:null,check:id==="duelo"&&checked(s),castle:id==="duelo"?s.castle:null,ep:id==="duelo"?s.ep:null,half:id==="duelo"?s.half:null,...result,here:id==="rota"?here:null,marks:id==="rota"?marks.slice():[],gate:id==="rota"?gate:null,rocks:id==="rota"?rocks.slice():[],visited:[...visited],energy:id==="rota"?energy:null,queens:qs.slice(),message,actions:actions.length,nativeTime:native.runtime.t};}
 function targets(from){return id==="duelo"?legal(s,from).map(m=>({to:m.to,prom:m.prom})):id==="rota"?knightMoves(here).map(to=>({to,prom:""})):Array.from({length:64},(_,to)=>to).filter(to=>queenFree(qs,to)).map(to=>({to,prom:""}));}
 function save(){return {schema:"player.xadrez.r32/1",id,actions:actions.slice()};}
 if(id!=="duelo")result={status:"playing",winner:null};sync();if(replay!==undefined){if(!replay||replay.schema!=="player.xadrez.r32/1"||replay.id!==id||!Array.isArray(replay.actions)||replay.actions.length>2000)throw Error("Replay inválido");for(let a of replay.actions)if(!act(a))throw Error("Replay inválido");}
 return Object.freeze({native,act,view,targets,save});}
const api={ids,meta,create,sq,parse,point,label,initial,attacked,checked,pseudo,apply,legal,allLegal,posKey,dead,status,queenFree,knightMoves,heights};
if(node)module.exports=api;else root.PlayerXadrezR32=api;
})(globalThis);
