// PLAYER Perfis R1 - composição de identidade de jogo, sem inferir personalidade do jogador.
'use strict';
(function(G){
const VERSION=1, SLOT='catalogo_perfis_jogos_v1';
const AXES={ritmo:'Ritmo',desafio:'Desafio',exploracao:'Exploração',precisao:'Precisão',progressao:'Progressão',acolhimento:'Acessibilidade'};
const KEYS=['inimigos','armadilhas','chaves','agua'];
const BASES={plataforma:{nome:'Plataforma · 2D',tipo:'native'},corredor:{nome:'Corredor automático · 2D',tipo:'native'},aventura:{nome:'Aventura vista de cima · 2D',tipo:'native'},labirinto:{nome:'Labirinto · 2D',tipo:'native'},nave:{nome:'Nave fictícia · 2D',tipo:'native'},'3d':{nome:'Aventura · 3D',tipo:'native'},linha:{nome:'Trilha de pulsos · 1D',tipo:'special'},voo:{nome:'Voo entre torres · 2D',tipo:'special'},lancamento:{nome:'Alvos de estilingue · 2D',tipo:'special'},engrenagens:{nome:'Oficina de engrenagens · 2D',tipo:'special'},misterio:{nome:'Mistério do farol · 2D',tipo:'special'},caixas:{nome:'Depósito de caixas · 2D',tipo:'special'}};
const CATEGORIES={clima:['neutro','relaxante','tenso','aventuroso','misterioso','lúdico','épico'],publico:['geral','iniciante','experiente','familiar'],visual:['padrão','pixel','estilizado'],estiloProgressao:['livre','por fases','sessão curta','desafio de precisão'],modo:['individual'],tema:['padrão','neve','floresta','deserto','noite','espaco','caverna','praia','cidade']};
const cp=v=>JSON.parse(JSON.stringify(v)),own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),isText=(v,n)=>typeof v==='string'&&v.trim()&&v.length<=n;
function base(id,nome,desc,bases,vals,mecanicas,clima,publico,visual,estiloProgressao,tema){return {id,nome,descricao:desc,revisao:1,axes:Object.fromEntries(Object.keys(AXES).map((k,i)=>[k,vals[i]])),mecanicas:Object.fromEntries(KEYS.map((k,i)=>[k,mecanicas[i]])),categorias:{clima,publico,visual,estiloProgressao,modo:'individual',tema},bases};}
const BUILTINS=[
base('acao','Ação dinâmica','Movimento frequente, obstáculos e reação rápida.',['plataforma','corredor','nave','voo'],[85,65,35,70,65,30],[true,true,null,null],'épico','geral','padrão','por fases','cidade'),
base('exploracao','Exploração e descoberta','Descobrir caminhos, espaços e segredos.',['aventura','labirinto','3d'],[35,45,95,35,75,70],[false,false,true,true],'aventuroso','geral','estilizado','livre','floresta'),
base('cozy','Acolhedor / cozy','Ritmo próprio, baixa pressão e leitura confortável.',['aventura','labirinto','3d','plataforma'],[20,15,70,20,35,95],[false,false,false,null],'relaxante','iniciante','estilizado','livre','praia'),
base('precisao','Precisão e habilidade','Domínio dos controles, timing e repetição.',['plataforma','corredor','voo','lancamento'],[75,90,20,95,65,15],[true,true,null,null],'tenso','experiente','padrão','desafio de precisão','padrão'),
base('quebra_cabeca','Quebra-cabeça lógico','Resolver relações e restrições antes de avançar.',['labirinto','caixas','engrenagens','linha'],[20,65,60,80,70,55],[false,false,true,null],'neutro','geral','padrão','por fases','padrão'),
base('narrativo','Narrativa e mistério','Progressão guiada pela descoberta de pistas.',['misterio','aventura','labirinto'],[25,40,85,35,80,65],[false,false,true,null],'misterioso','geral','estilizado','por fases','noite'),
base('arcade','Arcade de sessão curta','Partidas simples, objetivo imediato, movimento intenso.',['corredor','nave','linha','voo'],[95,65,15,65,20,45],[true,true,false,false],'lúdico','geral','pixel','sessão curta','espaco'),
base('aventura','Aventura clássica','Percurso, chaves, coleta e variedade de fases.',['aventura','plataforma','3d'],[55,50,85,50,85,55],[true,null,true,true],'aventuroso','geral','padrão','por fases','caverna'),
base('tensao','Tensão e sobrevivência','Evitar perigos, gerir tempo e margem de erro.',['plataforma','corredor','nave','labirinto'],[70,85,40,75,60,20],[true,true,null,null],'tenso','experiente','padrão','por fases','noite'),
base('educativo','Didático e acessível','Experimentar mecanismos com tolerância e feedback.',['engrenagens','caixas','linha','lancamento','plataforma'],[25,25,55,35,55,95],[false,false,null,null],'lúdico','familiar','estilizado','por fases','padrão'),
base('estrategia','Estratégia e planejamento','Escolher rotas, observar restrições e planejar a solução.',['labirinto','aventura','engrenagens','caixas'],[30,70,70,75,80,45],[null,false,true,null],'neutro','experiente','padrão','por fases','padrão'),
base('familia','Casual familiar','Regras claras, margem de recuperação e sessão leve.',['plataforma','aventura','labirinto','linha','caixas'],[40,20,50,30,40,90],[false,false,false,null],'lúdico','familiar','pixel','sessão curta','floresta'),
base('colecao','Coleção e jornada','Progredir com descoberta, repetição e variedade.',['aventura','labirinto','plataforma','3d'],[45,40,80,40,95,75],[false,false,true,null],'aventuroso','geral','padrão','por fases','floresta'),
base('desafio_tempo','Desafio de tempo','Reação e velocidade com limite explícito.',['corredor','plataforma','nave','voo','linha'],[95,85,15,85,40,20],[true,true,null,false],'tenso','experiente','padrão','sessão curta','padrão')
];
const STATIC_IDS=new Set(BUILTINS.map(p=>p.id));
function validate(p,{custom=false}={}){
 if(!p||typeof p!=='object'||Array.isArray(p)||typeof p.id!=='string'||!/^[a-z][a-z0-9_]{1,59}$/.test(p.id)||!isText(p.nome,80)||!isText(p.descricao,500)||!Number.isInteger(p.revisao)||p.revisao<1)throw Error('Perfil inválido');
 if(custom&&(STATIC_IDS.has(p.id)||!p.id.startsWith('custom_')))throw Error('ID reservado ou inválido');
 if(!p.axes||!p.mecanicas||!p.categorias||!Array.isArray(p.bases)||p.bases.length>Object.keys(BASES).length||new Set(p.bases).size!==p.bases.length||p.bases.some(x=>!own(BASES,x)))throw Error('Eixos ou bases inválidos');
 const axes={},mecanicas={},categorias={};
 for(const k of Object.keys(AXES)){const v=p.axes[k];if(!Number.isFinite(v)||v<0||v>100)throw Error('Eixo fora de 0–100: '+k);axes[k]=Math.round(v);}
 for(const k of KEYS){const v=p.mecanicas[k];if(v!==true&&v!==false&&v!==null)throw Error('Mecânica inválida: '+k);mecanicas[k]=v;}
 for(const k of Object.keys(CATEGORIES)){const v=p.categorias[k];if(!CATEGORIES[k].includes(v))throw Error('Categoria inválida: '+k);categorias[k]=v;}
 return {id:p.id,nome:p.nome.trim(),descricao:p.descricao.trim(),revisao:p.revisao,axes,mecanicas,categorias,bases:[...p.bases]};
}
function emptyCatalog(){return {schema:VERSION,revisao:0,perfis:[]};}
function validateCatalog(v){if(v==null)return emptyCatalog();if(v.schema!==VERSION||!Number.isInteger(v.revisao)||v.revisao<0||!Array.isArray(v.perfis)||v.perfis.length>100)throw Error('Catálogo incompatível; original não alterado.');const perfis=v.perfis.map(p=>validate(p,{custom:true}));if(new Set(perfis.map(p=>p.id)).size!==perfis.length)throw Error('IDs duplicados');return {schema:VERSION,revisao:v.revisao,perfis};}
function upsert(cat,draft){const c=validateCatalog(cat);let p=validate(draft,{custom:true});const idx=c.perfis.findIndex(x=>x.id===p.id);if(idx>=0){if(p.revisao!==c.perfis[idx].revisao)throw Error('Revisão modificada');p.revisao++;c.perfis[idx]=p;}else{if(p.revisao!==1||c.perfis.length>=100)throw Error('Novo perfil inválido ou catálogo cheio');c.perfis.push(p);}c.revisao++;return validateCatalog(c);}
function catalog(cat){return [...BUILTINS.map(p=>validate(p)),...validateCatalog(cat).perfis];}
function compose(catalogItems,selections,baseId){
 if(!own(BASES,baseId)||!Array.isArray(selections)||selections.length<1||selections.length>12||new Set(selections.map(x=>x.id)).size!==selections.length)throw Error('Escolha uma base e de 1 a 12 perfis distintos.');
 const selected=selections.map(s=>{const p=catalogItems.find(x=>x.id===s.id);if(!p||!Number.isFinite(s.peso)||s.peso<1||s.peso>100||!Number.isInteger(s.prioridade)||s.prioridade<1||s.prioridade>100)throw Error('Peso/prioridade inválidos');return {perfil:validate(p),peso:Math.round(s.peso),prioridade:s.prioridade};});
 if(new Set(selected.map(s=>s.prioridade)).size!==selected.length)throw Error('As prioridades precisam ser distintas (1 é a maior).');
 selected.sort((a,b)=>a.prioridade-b.prioridade);
 const total=selected.reduce((s,v)=>s+v.peso,0),axes={},mecanicas={},categorias={},conflitos=[],avisos=[];
 for(const k of Object.keys(AXES))axes[k]=Math.round(selected.reduce((a,s)=>a+s.perfil.axes[k]*s.peso,0)/total);
 function vote(section,k){const votes=new Map();for(const s of selected){const v=s.perfil[section][k];if(v===null)continue;const old=votes.get(v)||{v,mass:0,p:s.prioridade,ids:[]};old.mass+=s.peso;old.ids.push(s.perfil.id);votes.set(v,old);}const a=[...votes.values()].sort((x,y)=>y.mass-x.mass||x.p-y.p);if(!a.length)return null;if(a.length>1)conflitos.push({campo:k,opcoes:a.map(x=>({valor:x.v,peso:x.mass,perfis:x.ids})),escolhido:a[0].v,regra:a[0].mass===a[1].mass?'empate: prioridade explícita':'maior soma de pesos'});return a[0].v;}
 for(const k of KEYS)mecanicas[k]=vote('mecanicas',k);
 for(const k of Object.keys(CATEGORIES))categorias[k]=vote('categorias',k);
 for(const s of selected)if(s.perfil.bases.length&&!s.perfil.bases.includes(baseId))avisos.push(s.perfil.nome+': a base escolhida não é uma das recomendações do perfil. Os eixos serão aplicados apenas onde houver suporte.');
 const sugestoes=Object.keys(BASES).map(id=>({id,peso:selected.reduce((a,s)=>a+(s.perfil.bases.includes(id)?s.peso:0),0)})).sort((a,b)=>b.peso-a.peso||a.id.localeCompare(b.id));
 return {schema:VERSION,base:baseId,selecao:selected,axes,mecanicas,categorias,conflitos,avisos,sugestoes};
}
const supports={plataforma:['inimigos','armadilhas','chaves','agua'],corredor:[],aventura:['inimigos','chaves','agua'],labirinto:[],nave:[],'3d':[]};
function parameters(c){
 const a=c.axes,is3=c.base==='3d',special=BASES[c.base].tipo==='special',warnings=[...c.avisos],naoAplicado=[],aplicado={};
 const diff=a.desafio<35?'facil':a.desafio>65?'dificil':'normal';
 if(special){
   aplicado.dificuldade=diff;
   for(const k of KEYS)if(c.mecanicas[k]!==null)naoAplicado.push('Mecânica '+k+': a base especializada mantém seu contrato.');
   naoAplicado.push('Ritmo, exploração, precisão, progressão e acessibilidade: intenção de design; a variante especializada aplica somente a dificuldade.');
   if(c.categorias.visual==='pixel')naoAplicado.push('Pixel é intenção visual; esta base não troca o renderizador.');
 }else{
   aplicado.vidas=clamp(Math.round(5-3*a.desafio/100+2*a.acolhimento/100),1,7);
   aplicado.tempo=a.ritmo>=78 ? 50+Math.round((100-a.desafio)*.8) : 0;
   if(c.base==='labirinto'&&a.ritmo>=78)aplicado.tempo+=90;
   aplicado.fases=is3?1:clamp(1+Math.round((a.progressao*.75+a.exploracao*.25)/34),1,4);
   if(!is3){
      aplicado.vel=c.base==='corredor'?Math.round(165+a.ritmo*.45):Math.round(190+a.ritmo*.35);
      if(c.base==='plataforma'||c.base==='corredor'){
         aplicado.dificuldade=diff;aplicado.pulosExtras=a.acolhimento>=65?1:0;
         aplicado.coiote=Number((.06+.10*(100-a.precisao)/100+.04*a.acolhimento/100).toFixed(3));
         aplicado.guardaPulo=Number((.06+.08*(100-a.precisao)/100+.04*a.acolhimento/100).toFixed(3));
      }else naoAplicado.push('Precisão: esta base não utiliza a janela de tolerância ao salto. O desafio ainda altera vidas e tempo.');
      for(const k of KEYS)if(c.mecanicas[k]!==null){if(supports[c.base].includes(k))aplicado[k]=c.mecanicas[k];else naoAplicado.push(k+': a base '+BASES[c.base].nome+' não aceita esse modificador.');}
      if(c.categorias.tema!=='padrão')aplicado.cenario=c.categorias.tema;
      if(c.categorias.visual==='pixel')aplicado.dimensao='pixel';
   }else{
      for(const k of KEYS)if(c.mecanicas[k]!==null)naoAplicado.push(k+': o mundo 3D base não gera esse modificador.');
      naoAplicado.push('Mundo 3D atual usa uma fase e física própria; ritmo só altera limite de tempo.');
      if(c.categorias.tema!=='padrão')naoAplicado.push('Cenário: não alterado no mundo 3D padrão.');
      if(c.categorias.visual==='pixel')naoAplicado.push('Estilo pixel não é troca automática de renderizador 3D.');
   }
   naoAplicado.push(is3?'Exploração e precisão: intenção; o mundo 3D base não recebe estes eixos.':'Exploração contribui à quantidade de fases, não cria mecanicamente mundo aberto; valide a geometria no editor.');
 }
 naoAplicado.push('Clima, público e estilo de progressão são identidade documentada; não constituem classificação etária nem capacidade multiplayer.');
 return {aplicado,naoAplicado,avisos:warnings};
}
function createProject(c,engines,{nome,historia='',semente}={}){
 if(!c||c.schema!==VERSION||!own(BASES,c.base)||!engines?.Generos)throw Error('Composição ou motor ausente.');
 // Recompute using saved snapshots; reject forged preview.
 c=compose(c.selecao.map(x=>x.perfil),c.selecao.map(x=>({id:x.perfil.id,peso:x.peso,prioridade:x.prioridade})),c.base);
 const effect=parameters(c),a=effect.aplicado;let p,seed;
 if(BASES[c.base].tipo==='special'){
    p=engines.PlayerExampleCatalog.project(engines.PlayerMechanics,engines.Generos,c.base,a.dificuldade);
    engines.PlayerMechanics.validate(p.mechanics.type,p.mechanics.config);
 }else{
    seed=semente===undefined?Math.max(1,Math.floor(Math.random()*999999999)):Number(semente);
    if(!Number.isSafeInteger(seed)||seed<1||seed>999999999)throw Error('Semente deve ser inteira de 1 a 999999999.');
    const r={vidas:a.vidas,tempo:a.tempo,fases:a.fases,pulosExtras:a.pulosExtras??0,facil:a.dificuldade==='facil',dificil:a.dificuldade==='dificil',dimensao:a.dimensao,cenario:a.cenario};
    if(own(a,'inimigos'))r.semInimigos=!a.inimigos;if(own(a,'armadilhas'))r.espinhos=a.armadilhas;if(own(a,'chaves'))r.chaves=a.chaves;if(own(a,'agua'))r.agua=a.agua;
    p=engines.Generos.projetoDe(c.base,r,{semente:seed,origem:'composição de perfis'});
    p.regras.tempo=a.tempo;
    for(const k of ['vel','coiote','guardaPulo'])if(own(a,k))p.fisica[k]=a[k];
    if(c.base==='3d'){
      const w=engines.PlayerWorld3D.audit(p.mundo3d);if(!w.ok)throw Error(w.errors.join('; '));
    }else{
      for(let i=0;i<p.fases.length;i++){const w=engines.PlayerGameplayAudit.inspect(p,i);if(!w.ok)throw Error('Fase '+(i+1)+': '+w.errors.join('; '));}
    }
 }
 if(nome!==undefined){if(!isText(nome,100))throw Error('Nome do projeto inválido');p.nome=nome.trim();}
 if(typeof historia!=='string'||historia.length>5000)throw Error('História deve ter até 5000 caracteres.');
 if(historia.trim())p.historia=historia.trim();
 p.origem='composição de perfis';p.perfisJogo={schema:VERSION,versaoCatalogo:VERSION,base:c.base,semente:seed??null,selecao:cp(c.selecao),axes:cp(c.axes),mecanicas:cp(c.mecanicas),categorias:cp(c.categorias),conflitos:cp(c.conflitos),efeitos:cp(effect),snapshotRuntime:p.mechanics?{mechanics:cp(p.mechanics)}:{regras:cp(p.regras),fisica:cp(p.fisica),fases:p.fases.length,dimensao:p.dimensao}};
 return p;
}
const api={VERSION,SLOT,AXES,KEYS,BASES,CATEGORIES,validate,validateCatalog,emptyCatalog,upsert,catalog,compose,parameters,createProject};
if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerGameProfiles=api;
})(typeof globalThis!=='undefined'?globalThis:this);

