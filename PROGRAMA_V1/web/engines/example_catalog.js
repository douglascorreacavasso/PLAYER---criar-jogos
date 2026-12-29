'use strict';
(function(G){
const special=['linha','voo','lancamento','engrenagens','misterio','caixas'];
const especiais=M=>[...special,...Object.keys(M.defs).filter(id=>!special.includes(id))];
const native=[
 {id:'plataforma',nome:'Ilhas de salto',dim:'pixel',genre:'plataforma',desc:'Correr, saltar um buraco e alcançar a bandeira; arte e fase editáveis.',map:['..................','..................','..P.............F.','######..##########','######..##########'],rules:{vidas:3,meta:{tipo:'chegada'}}},
 {id:'corredor',nome:'Corrida do bosque',dim:'2d',genre:'corredor',desc:'Corrida automática e obstáculo; sobreviver ao tempo.',map:['..............................','..............................','.P.......^..................F.','##############################'],rules:{vidas:3,tempo:2,meta:{tipo:'tempo'}}},
 {id:'aventura',nome:'Câmara da chave',dim:'2d',genre:'aventura',desc:'Chave necessária para atravessar a porta e alcançar a saída.',map:['############','#P.C.D...F.#','############'],rules:{vidas:3,meta:{tipo:'chegada'}}},
 {id:'labirinto',nome:'Caminhos cruzados',dim:'2d',genre:'labirinto',desc:'Percorrer corredores e escolher o caminho até a saída.',map:['#########','#P..#..F#','###.#.###','#.......#','#########'],rules:{vidas:3,meta:{tipo:'chegada'}}},
 {id:'nave',nome:'Patrulha estelar',dim:'2d',genre:'nave',desc:'Rolagem e disparos fictícios contra inimigo voador.',map:['########################','........................','..P........V.........F..','........................','########################'],rules:{vidas:3,meta:{tipo:'chegada'}}},
 {id:'3d',nome:'Ilha de plataformas',dim:'3d',genre:'3d',desc:'Mundo de blocos, saltos, gravidade, moedas e chegada.'}
];
function entries(M){return [...especiais(M).map(id=>({id,nome:M.defs[id].name,dim:M.defs[id].dim,genre:'mecanica',grupo:M.defs[id].grupo||'clássico',desc:M.defs[id].help})),...native];}
function project(M,Generos,id,difficulty='normal'){const e=entries(M).find(e=>e.id===id);if(!e)throw Error('Exemplo inexistente');const p={versao:1,id:Generos.novoId(),nome:e.nome,genero:e.genre,dimensao:e.dim,historia:e.desc,origem:'biblioteca_v2:'+id,exemploBase:id,tile:24,fases:[],faseAtual:0,cores:{},fisica:{},regras:{vidas:3,meta:{tipo:'chegada'}},hud:{},sons:{ligado:false},blocos:[],sprites:{}};
 if(e.genre==='mecanica'){p.mechanics={type:id,config:M.variant(id,difficulty)};p.dificuldadeBase=difficulty;if(difficulty!=='normal')p.nome+=' — '+difficulty;}
 else if(difficulty!=='normal')throw Error('Esta base utiliza a dificuldade padrão');
 else if(id==='3d'){p.mundo3d=Generos.mundo3dPadrao(9);p.regras.meta={tipo:'moedas',n:7};}
 else {p.fases=[{nome:'Fase 1',mapa:[...e.map],fundo:'#203448',fundo2:'#365d6c'}];p.regras=M.copy(e.rules);if(id==='nave')p.fisica.rolagem=80;if(id==='corredor')p.fisica.vel=190;}
 return p;}
function change(M,p,text){const q=M.copy(p),parts=String(text).split(/[;\n]/).map(s=>s.trim()).filter(Boolean);if(!parts.length)throw Error('Escreva uma alteração');for(const s of parts){let m;if((m=s.match(/^nome\s*[:=]\s*(.{1,100})$/i)))q.nome=m[1];else if((m=s.match(/^história\s*[:=]\s*(.{1,500})$/i)))q.historia=m[1];else if((m=s.match(/^([a-z]+)\s*[:=]\s*(-?\d+(?:\.\d+)?)$/i))){const k=m[1].toLowerCase(),v=Number(m[2]);if(q.mechanics&&Object.prototype.hasOwnProperty.call(q.mechanics.config,k)&&typeof q.mechanics.config[k]==='number')q.mechanics.config[k]=v;else if(!q.mechanics&&k==='vidas'&&Number.isInteger(v)&&v>=1&&v<=99)q.regras.vidas=v;else if(!q.mechanics&&k==='tempo'&&v>=0&&v<=3600)q.regras.tempo=v;else if(!q.mechanics&&k==='vel'&&v>=1&&v<=1500)q.fisica.vel=v;else throw Error('Parâmetro não suportado: '+k);}else throw Error('Comando não reconhecido: '+s);}
 if(q.mechanics)M.validate(q.mechanics.type,q.mechanics.config);return q;}
const api={entries,project,change};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerExampleCatalog=api;
})(typeof globalThis!=='undefined'?globalThis:this);
