'use strict';
const Veil=(()=>{
const V=typeof module==='object'?require('./vigia.js'):globalThis;
const scenes=[
 ['Pátio das figueiras','O jardineiro escondeu a lista de despejos entre as mudas. Antes do amanhecer, o pátio será cimentado.','A associação suspende a obra. Cada nome na lista virou uma placa junto a uma árvore.',0x62897a,
 ['..A...#...X','.##.G.#.##.','..s.......B','.#..#..#.h.','H..~#..g...','.##...##.#.','...#s....#.','.#...##.s..','P..~....C..']],
 ['Estação violeta','No último trem, uma criança deixou um bilhete com o nome de uma plataforma que desapareceu dos mapas.','A linha esquecida volta a operar. O primeiro trem traz de volta os moradores do túnel.',0x90679e,
 ['A...#..C..X','.##.#.##.#.','..G...~..#.','s.#.#..#.g.','..#.s..#..B','H.~..#..h..','.#.#.#.###.','...#..s....','P.....#..~.']],
 ['Casa das bombas','O nível do canal subiu mesmo com as comportas abertas. Há alguém alterando os registros da estação.','O operador encontra uma válvula invertida nos registros e desvia a cheia para o reservatório.',0x367c83,
 ['...B.#....X','.#.#.#.##..','G..#s~...g.','.##...##.#.','A...#....s.','.#.##.##.#.','..H..~.h...','s##.#..#.#.','P...#..C...']],
 ['Arquivo noturno','A cidade apaga à meia-noite todos os depoimentos que ainda não receberam um número. Restam três sem protocolo.','Uma cópia da ata chega à praça. A audiência terá de ser reaberta.',0x426859,
 ['..C....#..X','.###.#.#.#.','....G#.s.#.','.#.#.~...g.','A#.s.#.###.','...#.#...B.','.H.#.~..h#.','.#...##..s.','P..#....#..']],
 ['Telhados de anil','Os vigias da torre cobram por cada sinal de neblina. A frota de pesca só tem mais uma hora de combustível.','Os barcos respondem com três lampejos. Toda a frota encontrou a entrada do porto.',0x44589b,
 ['A...#...B.X','.#..#.#.##.','.G.~..#..g.','##.#s...#..','...#..#...s','.#..~.#.#..','..H.#...h#.','s.#.#.#..#.','P...C.#....']],
 ['Teatro das máscaras','O elenco sumiu durante o intervalo. Os cenários de madeira escondem passagens antigas para o cais.','Quando a cortina sobe, os atores atravessam a plateia com os nomes dos desaparecidos.',0x915349,
 ['..A..#..C.X','.###...###.','G...~#....g','..#.s#..#..','.#..B..s.#.','..#..#..#..','H....#~...h','.###...###.','P....s.....']],
 ['Mosteiro de vidro','A neve isolou o abrigo. Quem controla o sino do desfiladeiro controla também o caminho das caravanas.','O sino toca duas vezes. Da encosta surge uma fila de lanternas e trenós.',0x7494b1,
 ['...C..#...X','.##.#.#.#..','..G.#.s.#B.','.#..~.#..g.','.#.#..#.##.','A..#s....#.','.H..##.~h..','.##....#.#.','P...#..s...']],
 ['O último corredor','O túnel de evacuação foi lacrado por dentro. Alguém ainda responde batendo nos tubos de ventilação.','O lacre cai. As batidas se transformam em passos e o corredor volta a ter duas saídas.',0x804354,
 ['..A...#...X','.#.##.#.#..','.#.G..~.#g.','...#.#..#..','##.s.#.s.B.','..#..#.#.#.','H.#.~..h.#.','..#.##.#...','P....C...#.']]
];
const w=11,dist=(a,b)=>Math.abs(a%w-b%w)+Math.abs(Math.floor(a/w)-Math.floor(b/w));
const dir=(a,b)=>[b%w-a%w,Math.floor(b/w)-Math.floor(a/w)];
const modes=['Arquivo','Escolta','Apagão'];
function create(k,m){
 if(!Number.isInteger(k)||!scenes[k]||![0,1,2].includes(m))throw RangeError();
 const map=scenes[k][4],cells=map.join(''),find=t=>cells.indexOf(t);
 const points=(m===0?'A':m===1?'BC':'CAB').split('').map(find);
 const guards=['G','H'].map((t,i)=>{
  const pos=find(t);
  return {pos,posts:[pos,find(t.toLowerCase())],index:1,face:[i?-1:1,0],alert:0,memory:0,last:pos};
 });
 return {k,m,map,cells,points,exit:find('X'),pos:find('P'),guards,turn:0,collected:0,decoys:2,limit:[42,54,64][m],end:'',note:'',partner:null};
}
function range(s){return s.m===2&&s.collected===3?2:s.k===6?5:4}
function seen(s,g,to){return V.sight({map:s.map,from:g.pos,to,face:g.face,range:range(s)}).visible}
function action(s,dest,decoy=false){
 if(s.end||!Number.isInteger(dest)||!s.cells[dest]||s.cells[dest]==='#')return null;
 const gap=dist(s.pos,dest);
 if(decoy?(!s.decoys||gap<1||gap>4||!clearThrow(s,dest)):gap>1)return null;
 const pos=decoy?s.pos:dest;
 const n={...s,turn:s.turn+1,pos,decoys:s.decoys-Number(decoy),note:''};
 if(s.m===1&&s.collected===1&&pos!==s.pos)n.partner=s.pos;
 if(pos===s.points[s.collected]){
  n.collected++;
  n.note=['Prova recolhida.',n.collected===1?'A testemunha segue seus passos.':'Testemunha a salvo.',n.collected===3?'Os refletores apagaram.':'Relé desligado.'][s.m];
  if(s.m===1)n.partner=n.collected===1?pos:null;
 }
 const noise=decoy?7:pos!==s.pos&&s.cells[pos]==='~'?5:0;
 if(noise)n.note=decoy?'Isca lançada.':'O metal ecoou no corredor.';
 const reserved=new Set(s.guards.map(g=>g.pos));
 n.guards=s.guards.map(g=>{
  reserved.delete(g.pos);
  const post=g.posts[g.index];
  const base={map:s.map,from:g.pos,face:g.face,range:range(n),alert:g.alert,last:g.last,memory:g.memory,post};
  const exposed=p=>p!==null&&s.cells[p]!=='s'&&seen(n,g,p);
  const target=exposed(pos)||n.partner===null?pos:exposed(n.partner)?n.partner:pos;
  const lure=decoy&&!exposed(target)&&V.echo({...base,to:dest,noise}).heard;
  const r=V.tracker({...base,to:lure?dest:target,hidden:lure||s.cells[target]==='s',noise:lure||!decoy?noise:0});
  // A distraction landing at the guard's feet is a sound, not body contact.
  if(lure&&dest===g.pos){
   r.alert=V.suspicion({alert:g.alert,visible:false,heard:true,hidden:true,close:false}).alert;
   r.step=g.pos;
  }
  const next=reserved.has(r.step)?g.pos:r.step;
  reserved.add(next);
  if(r.alert>=100||[g.pos,next].includes(pos)||[g.pos,next].includes(n.partner))n.end='captura';
  return {...g,pos:next,face:next===g.pos?g.face:dir(g.pos,next),index:next===post?1-g.index:g.index,alert:r.alert,memory:r.memory,last:r.target};
 });
 if(!n.end&&pos===s.exit&&n.collected===s.points.length)n.end='vitória';
 if(!n.end&&n.turn>=s.limit)n.end='tempo';
 return n;
}
function clearThrow(s,to){
 const [dx,dy]=dir(s.pos,to);
 const face=Math.abs(dx)>=Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)];
 return V.sight({map:s.map,from:s.pos,to,range:4,face}).visible;
}
return {create,action,seen,dist,scenes,modes,clearThrow};
})();
if(typeof module==='object')module.exports=Veil;
