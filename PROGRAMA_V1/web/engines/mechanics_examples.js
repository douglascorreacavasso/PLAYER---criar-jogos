'use strict';
(function(G){
const copy=x=>JSON.parse(JSON.stringify(x)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b,num=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b,keys=['esq','dir','cima','baixo','pulo','acao'];
const defs={
 linha:{dim:'1d',name:'Trilha de pulsos',help:'← → deslocam uma casa; X aguarda. O portão abre apenas em certos pulsos. Colete os pontos e chegue ao fim. Se houver guarda, entre no abrigo para ele passar.',defaults:{length:14,coins:[3,10],gate:7,period:3,limit:40}},
 voo:{dim:'2d',name:'Voo entre torres',help:'Espaço dá um impulso para cima; atravesse todas as aberturas sem tocar as torres.',defaults:{gates:[{x:250,y:230},{x:440,y:265},{x:630,y:220}],gap:150,speed:125,gravity:560,impulse:235}},
 lancamento:{dim:'2d',name:'Alvos de estilingue',help:'← → ângulo, ↑ ↓ força, X lança. Acerte os alvos com os disparos disponíveis.',defaults:{targets:[{x:360,y:340,r:24},{x:510,y:340,r:26}],shots:5,gravity:240,angle:45,power:280}},
 engrenagens:{dim:'2d',name:'Oficina de engrenagens',help:'← → escolhem eixo; ↑ ↓ escolhem dentes; X testa o trem. A soma de dentes de cada par deve corresponder à distância e a saída à relação pedida.',defaults:{input:12,options:[12,18,24,30],spacing:[30,42],ratio:.5,direction:1}},
 misterio:{dim:'2d',name:'Mistério do farol',help:'← → escolhem pista, X investiga. Depois de ler todas, ↑ ↓ escolhem hipótese, Espaço confirma.',defaults:{clues:['A lanterna apagou antes da meia-noite.','O fusível estava rompido; não havia marcas de arrombamento.','O diário relata uma sobrecarga durante a tempestade.'],choices:['Falha elétrica','Porta trancada','Relógio atrasado'],answer:0}},
 caixas:{dim:'2d',name:'Depósito de caixas',help:'Setas movem. Empurre (não puxe) cada caixa até um alvo; caixas e paredes são sólidas.',defaults:{map:['#######','#.....#','#.P...#','#.B.G.#','#.B.G.#','#.....#','#######'],limit:100}}
};

// jogos de regra própria (arcade_*.js) entram na mesma lista; sem eles, este motor funciona sozinho
const X=(()=>{try{return typeof module==='object'&&module.exports?(require('./arcade_acao.js'),require('./arcade_mente.js'),require('./arcade_mundo.js'),require('./arcade_fluido.js'),require('./arcade_fluido2.js'),require('./arcade_dados.js'),require('./arcade_quebra.js'),require('./cartas_core.js'),require('./arcade_baralho.js'),require('./arcade_baralho2.js'),require('./arcade_arena.js'),require('./arcade_tatica.js'),require('./arcade_oficio.js'),require('./arcade_cabeca.js')):G.PlayerArcade;}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;return null;}})()||{ORDEM:[],tem:()=>false};
for(const id of X.ORDEM)defs[id]=X.TIPOS[id].defs;
const difficulties=['facil','normal','dificil'];
function variant(type,difficulty='normal'){
 if(!Object.prototype.hasOwnProperty.call(defs,type)||!difficulties.includes(difficulty))throw Error('Variação inválida');
 if(X.tem(type))return X.variar(type,difficulty);
 const c=copy(defs[type].defaults);
 if(difficulty==='normal')return c;
 const easy=difficulty==='facil';
 switch(type){
 case 'linha':Object.assign(c,easy?{length:10,coins:[2,6],gate:4,period:2,limit:30}:{length:20,coins:[3,10,16],gate:9,period:5,limit:50});break;
 case 'voo':Object.assign(c,easy?{gap:200,speed:100}:{gap:120,speed:145});break;
 case 'lancamento':c.shots=easy?8:2;break;
 case 'engrenagens':Object.assign(c,easy?{spacing:[30],ratio:2/3,direction:-1}:{spacing:[30,42,54],ratio:.4,direction:-1});break;
 case 'misterio':if(easy){c.clues=c.clues.slice(1);c.choices=['Falha elétrica','Porta trancada'];}else{c.clues.push('O medidor registrou um pico de tensão.');c.choices=['Relógio atrasado','Falha elétrica','Porta trancada','Falta de combustível'];c.answer=1;}break;
 case 'caixas':c.map=easy?['#######','#.....#','#.P...#','#.B.G.#','#.....#','#######']:['#######','#.....#','#.P...#','#.B.G.#','#.B.G.#','#.B.G.#','#.....#','#######'];c.limit=easy?100:35;break;
 }
 return validate(type,c);
}
function validate(type,c){
 if(!Object.prototype.hasOwnProperty.call(defs,type)||!c||typeof c!=='object'||Array.isArray(c))throw Error('Modelo de mecânica inválido');
 if(X.tem(type))return X.validar(type,copy(c));
 const fail=()=>{throw Error('Parâmetros inválidos para '+type);};
 switch(type){
 case 'linha':if(!int(c.length,8,40)||!Array.isArray(c.coins)||c.coins.length>10||new Set(c.coins).size!==c.coins.length||c.coins.some(x=>!int(x,1,c.length-2))||!int(c.gate,1,c.length-2)||!int(c.period,2,8)||!int(c.limit,c.length,200))fail();if(c.guards!==undefined&&(!Array.isArray(c.guards)||c.guards.length>6||c.guards.some(g=>!g||!int(g.a,1,c.length-2)||!int(g.b,g.a,c.length-2)||!int(g.f===undefined?0:g.f,0,80))))fail();if(c.shelters!==undefined&&(!Array.isArray(c.shelters)||c.shelters.length>12||c.shelters.some(x=>!int(x,1,c.length-2))))fail();break;
 case 'voo':if(!Array.isArray(c.gates)||!c.gates.length||c.gates.length>8||!num(c.gap,100,250)||!num(c.speed,60,240)||!num(c.gravity,300,900)||!num(c.impulse,150,380)||c.gates.some((q,i)=>!q||!num(q.x,150,700)||(i&&q.x-c.gates[i-1].x<100)||!num(q.y,c.gap/2+10,450-c.gap/2-10)))fail();break;
 case 'lancamento':if(!Array.isArray(c.targets)||!c.targets.length||c.targets.length>8||!int(c.shots,1,20)||!num(c.gravity,100,600)||!int(c.angle,10,80)||!int(c.power,100,500)||c.targets.some(q=>!q||!num(q.r,10,35)||!num(q.x,150,760)||!num(q.y,q.r,423-q.r)))fail();for(let i=0;i<c.targets.length;i++)for(let j=i+1;j<c.targets.length;j++)if(Math.hypot(c.targets[i].x-c.targets[j].x,c.targets[i].y-c.targets[j].y)<c.targets[i].r+c.targets[j].r)fail();break;
 case 'engrenagens':if(!int(c.input,8,60)||!Array.isArray(c.options)||!c.options.length||c.options.length>12||new Set(c.options).size!==c.options.length||c.options.some(x=>!int(x,8,60))||!Array.isArray(c.spacing)||!c.spacing.length||c.spacing.length>5||c.spacing.some(x=>!int(x,16,120))||!num(c.ratio,.1,8)||![1,-1].includes(c.direction))fail();break;
 case 'misterio':if(!Array.isArray(c.clues)||!c.clues.length||c.clues.length>8||!Array.isArray(c.choices)||c.choices.length<2||c.choices.length>6||[...c.clues,...c.choices].some(x=>typeof x!=='string'||!x.trim()||x.length>160)||!int(c.answer,0,c.choices.length-1))fail();break;
 case 'caixas':{const m=c.map;if(!Array.isArray(m)||m.length<3||m.length>12||typeof m[0]!=='string'||m[0].length<3||m[0].length>16||m.some((r,y)=>typeof r!=='string'||r.length!==m[0].length||!/^[#.PBG]+$/.test(r)||r[0]!=='#'||r.at(-1)!=='#'||((y===0||y===m.length-1)&&/[^#]/.test(r)))||!int(c.limit,1,500))fail();const s=m.join('');if(s.split('P').length!==2||s.split('B').length<2||s.split('B').length!==s.split('G').length)fail();break;}
 }
 return copy(c);
}
// guarda da linha: vai e volta entre duas casas, um passo por pulso
const guardaEm=(g,t)=>{const n=g.b-g.a;if(n<=0)return g.a;const k=(t+(g.f||0))%(2*n);return g.a+(k<=n?k:2*n-k);};
const COR=/^#[0-9a-f]{6}$/i;
// jogo de várias fases da mesma mecânica: confere e copia só o que é conhecido
const FIG=/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/;
function limpaArte(a){const r={};if(a&&typeof a==='object')for(const quem of ['heroi','vilao','morador']){if(!a[quem]||typeof a[quem]!=='object')continue;const o={};for(const pose of ['parado','andar','pulo','dano']){const l=a[quem][pose];if(Array.isArray(l)&&l.length&&l.length<=8&&l.every(x=>typeof x==='string'&&x.length<400000&&FIG.test(x)))o[pose]=[...l];}if(o.parado)r[quem]=o;}return Object.keys(r).length?r:null;}
function sequencia(m){const limpa=q=>{const tipo=q.type||m.type,r={type:tipo,config:validate(tipo,q.config)};if(typeof q.nome==='string')r.nome=q.nome.slice(0,80);if(q.tema&&typeof q.tema==='object'){r.tema={};for(const k of ['fundo','fundo2','trilha','heroi','guarda','moeda','chao','bloco','inimigo','item','extra','texto'])if(COR.test(q.tema[k]||''))r.tema[k]=q.tema[k];}return r;},r=limpa(m);if(m.proximas!==undefined){if(!Array.isArray(m.proximas)||m.proximas.length>11)throw Error('Sequência de fases inválida');r.proximas=m.proximas.map(q=>{const {type,...o}=limpa(q);if(type!==m.type)o.type=type;return o;});}const arte=limpaArte(m.arte);if(arte)r.arte=arte;if(typeof m.historia==='string')r.historia=m.historia.slice(0,500);return r;}
function create(type,config){
 if(X.tem(type))return X.criar(type,validate(type,config));
 const c=validate(type,config),s={t:0,pausa:false,fim:null,pontos:0,vidas:1,moedas:0},prev={};const end=(win,motivo)=>{if(!s.fim)s.fim={venceu:win,motivo,t:s.t,pontos:s.pontos,vidas:win?1:0,moedas:s.moedas};};
 if(type==='linha')Object.assign(s,{x:0,turn:0,coins:[],gateOpen:false});
 if(type==='voo')Object.assign(s,{x:65,y:225,vy:0,passed:0});
 if(type==='lancamento')Object.assign(s,{angle:c.angle,power:c.power,shots:c.shots,ball:null,hits:[]});
 if(type==='engrenagens')Object.assign(s,{selection:0,chosen:c.spacing.map(()=>0),attempts:0,feedback:'Monte o trem.'});
 if(type==='misterio')Object.assign(s,{selection:0,seen:[],choice:0,feedback:'Investigue as pistas.'});
 if(type==='caixas'){const boxes=[],goals=[],walls=[];c.map.forEach((r,y)=>[...r].forEach((v,x)=>{const k=y*c.map[0].length+x;if(v==='B')boxes.push(k);if(v==='G')goals.push(k);if(v==='#')walls.push(k);if(v==='P')s.pos=k;}));Object.assign(s,{boxes,goals,walls,moves:0});}
 function step(input={}){
 if(s.fim||s.pausa)return s;const dt=1/60;s.t+=dt;
 const press=Object.fromEntries(keys.map(k=>[k,!!input[k]&&!prev[k]]));for(const k of keys)prev[k]=!!input[k];
 const dx=Number(press.dir)-Number(press.esq),dy=Number(press.baixo)-Number(press.cima);
 if(type==='linha'&&(dx||press.acao)){s.turn++;s.gateOpen=s.turn%c.period===0;const next=clamp(s.x+dx,0,c.length-1);if(next!==c.gate||s.gateOpen||next===s.x){const antes=s.x,ab=c.shelters||[];s.x=next;if((c.guards||[]).some(g=>{const a=guardaEm(g,s.turn-1),b=guardaEm(g,s.turn);return b===s.x&&!ab.includes(s.x)||(a===s.x&&b===antes&&!ab.includes(s.x)&&!ab.includes(antes));})){end(false,'guarda');return s;}}else if((c.guards||[]).some(g=>guardaEm(g,s.turn)===s.x&&!(c.shelters||[]).includes(s.x))){end(false,'guarda');return s;}if(c.coins.includes(s.x)&&!s.coins.includes(s.x)){s.coins.push(s.x);s.pontos+=10;s.moedas++;}if(s.x===c.length-1&&s.coins.length===c.coins.length)end(true,'trilha concluída');else if(s.turn>=c.limit)end(false,'limite de pulsos');}
 if(type==='voo'){if(press.pulo||press.acao)s.vy=-c.impulse;s.vy+=c.gravity*dt;s.y+=s.vy*dt;s.x+=c.speed*dt;const r=10;if(s.y-r<=0||s.y+r>=450)end(false,'limite de voo');for(const q of c.gates)if(s.x+r>q.x&&s.x-r<q.x+30&&(s.y-r<q.y-c.gap/2||s.y+r>q.y+c.gap/2))end(false,'torre');s.passed=c.gates.filter(q=>s.x-r>=q.x+30).length;s.pontos=s.passed*10;if(s.passed===c.gates.length)end(true,'voo concluído');}
 if(type==='lancamento'){
 if(!s.ball){s.angle=clamp(s.angle+dx*5,10,80);s.power=clamp(s.power-dy*20,100,500);if(press.acao&&s.shots){const a=s.angle*Math.PI/180;s.shots--;s.ball={x:80,y:380,vx:Math.cos(a)*s.power,vy:-Math.sin(a)*s.power};}}
 if(s.ball){const b=s.ball,ox=b.x,oy=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt+.5*c.gravity*dt*dt;b.vy+=c.gravity*dt;const vx=b.x-ox,vy=b.y-oy;let hit=-1,best=Infinity;for(let i=0;i<c.targets.length;i++){if(s.hits.includes(i))continue;const q=c.targets[i],x=ox-q.x,y=oy-q.y,A=vx*vx+vy*vy,B=2*(x*vx+y*vy),C=x*x+y*y-(q.r+7)**2,D=B*B-4*A*C;if(C<=0){hit=i;best=0;break;}if(A>0&&D>=0){const t=(-B-Math.sqrt(D))/(2*A);if(t>=0&&t<=1&&t<best){best=t;hit=i;}}}if(hit>=0){s.hits.push(hit);s.pontos+=100;s.ball=null;}else if(b.x>793||b.y+7>=430||b.y< -800)s.ball=null;}
 if(s.hits.length===c.targets.length)end(true,'todos os alvos');else if(!s.ball&&!s.shots)end(false,'disparos esgotados');}
 if(type==='engrenagens'){s.selection=clamp(s.selection+dx,0,c.spacing.length-1);if(dy)s.chosen[s.selection]=(s.chosen[s.selection]+dy+c.options.length)%c.options.length;if(press.acao){s.attempts++;const teeth=[c.input,...s.chosen.map(i=>c.options[i])],mesh=c.spacing.every((d,i)=>teeth[i]+teeth[i+1]===d),ratio=c.input/teeth.at(-1),dir=(-1)**c.spacing.length;s.feedback=mesh?'Relação '+ratio.toFixed(3)+' · sentido '+dir:'Eixos incompatíveis: ajuste o número de dentes.';if(mesh&&Math.abs(ratio-c.ratio)<1e-6&&dir===c.direction){s.pontos=100;end(true,'transmissão correta');}}}
 if(type==='misterio'){s.selection=clamp(s.selection+dx,0,c.clues.length-1);s.choice=clamp(s.choice+dy,0,c.choices.length-1);if(press.acao&&!s.seen.includes(s.selection)){s.seen.push(s.selection);s.pontos+=10;}if(press.pulo){if(s.seen.length!==c.clues.length)s.feedback='Leia todas as pistas primeiro.';else if(s.choice===c.answer){s.pontos+=100;end(true,'mistério resolvido');}else{s.feedback='Hipótese incorreta; revise as evidências.';}}}
 if(type==='caixas'&&(dx||dy)){const w=c.map[0].length,d=dx||dy*w,next=s.pos+d;if(!s.walls.includes(next)){const i=s.boxes.indexOf(next),after=next+d;if(i<0||(!s.walls.includes(after)&&!s.boxes.includes(after))){if(i>=0)s.boxes[i]=after;s.pos=next;s.moves++;}}if(s.boxes.every(k=>s.goals.includes(k))){s.pontos=100;end(true,'caixas nos alvos');}else if(s.moves>=c.limit)end(false,'limite de movimentos');}
 return s;
 }
 return {type,config:c,state:s,step};
}
const api={defs,difficulties,variant,validate,create,copy,guardaEm,sequencia};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerMechanics=api;
})(typeof globalThis!=='undefined'?globalThis:this);
