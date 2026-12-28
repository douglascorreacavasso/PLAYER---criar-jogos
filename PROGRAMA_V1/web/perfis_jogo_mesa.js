// PLAYER: banca de perfis de jogos. Usa o fluxo real App.abrirProjeto e ProjectStore.
'use strict';
(function(){
const {h}=App,P=PlayerGameProfiles;
let box,cat=P.emptyCatalog(),ready=false,loadError='',selection=[],mode='multi',base='plataforma',pendingHistory=null,editDraft=null,loadingSeq=0,saving=false,filter='',onlyRecommended=false;
const get=s=>box.querySelector(s),copy=v=>JSON.parse(JSON.stringify(v)),entries=()=>P.catalog(cat);
const text=(el,t)=>{el.textContent=t;},opt=(v,label)=>h('option',{value:v},label??v);
const status=(msg,kind='')=>{get('#gp-status').className=kind;text(get('#gp-status'),msg);};
const labels={inimigos:'Inimigos',armadilhas:'Armadilhas',chaves:'Chaves e portas',agua:'Água',vidas:'Vidas',tempo:'Tempo limite (s; 0 = sem limite)',fases:'Fases',vel:'Velocidade',pulosExtras:'Pulos extras',coiote:'Tolerância após sair da plataforma (s)',guardaPulo:'Janela de comando de salto (s)',cenario:'Cenário',dimensao:'Dimensão/estilo',dificuldade:'Dificuldade',clima:'Clima',publico:'Público pretendido',visual:'Estilo visual',estiloProgressao:'Progressão',modo:'Modo de jogo',tema:'Tema'};
const valueLabel=v=>v===true?'sim':v===false?'não':v===null?'neutro':String(v);
const newId=()=> 'custom_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,10);
const getEngines=()=>({Generos,PlayerExampleCatalog,PlayerMechanics,PlayerGameplayAudit,PlayerWorld3D});
function profileCard(p){
 const checked=selection.some(s=>s.id===p.id),recommended=p.bases.includes(base), isCustom=p.id.startsWith('custom_');
 return h('article',{class:'gp-card'+(checked?' gp-selected':'')},
   h('label',{class:'gp-top'},h('input',{type:'checkbox','aria-label':'Selecionar '+p.nome,'data-gp-pick':p.id,checked,onchange:e=>choose(p.id,e.target.checked)}),h('b',{},p.nome),h('small',{},isCustom?'Pessoal · rev. '+p.revisao:recommended?'Recomendado':'Outra afinidade')),
   h('p',{},p.descricao),
   h('div',{class:'gp-smallaxes'},...Object.keys(P.AXES).map(k=>h('span',{},P.AXES[k]+' '+p.axes[k]))),
   h('div',{class:'gp-row'},h('small',{},p.categorias.clima+' · '+p.categorias.publico),h('button',{type:'button','data-gp-edit':p.id,onclick:()=>editor(p)},isCustom?'Editar perfil':'Criar versão própria'))
 );
}
function drawCatalog(){
 const area=get('#gp-catalog');area.replaceChildren();
 const q=filter.trim().toLocaleLowerCase('pt-BR');
 const rows=entries().filter(p=>(!onlyRecommended||p.bases.includes(base))&&(!q||[p.nome,p.descricao,...Object.values(p.categorias)].join(' ').toLocaleLowerCase('pt-BR').includes(q)));
 if(!rows.length)area.append(h('p',{class:'fraco'},'Nenhum perfil nessa seleção.'));
 for(const p of rows)area.append(profileCard(p));
}
function choose(id,checked){
 if(checked&&!selection.some(x=>x.id===id)){
   if(mode==='single')selection=[];
   if(selection.length>=12){status('Limite: 12 perfis.','aviso');drawCatalog();return;}
   let priority=1;while(selection.some(x=>x.prioridade===priority))priority++;
   selection.push({id,peso:50,prioridade:priority});
 }else if(!checked)selection=selection.filter(x=>x.id!==id);
 drawCatalog();drawSelection();preview();
}
function drawSelection(){
 const area=get('#gp-selected');area.replaceChildren();
 for(const s of selection){
   const p=entries().find(x=>x.id===s.id);if(!p)continue;
   area.append(h('div',{class:'gp-selection'},
      h('b',{},p.nome),
      h('label',{},'Peso (1–100)',h('input',{type:'number',min:1,max:100,value:s.peso,'aria-label':'Peso '+p.nome,'data-gp-weight':s.id,onchange:e=>{s.peso=Number(e.target.value);preview();}})),
      h('label',{},'Prioridade (1 = maior)',h('input',{type:'number',min:1,max:100,value:s.prioridade,'aria-label':'Prioridade '+p.nome,'data-gp-priority':s.id,onchange:e=>{s.prioridade=Number(e.target.value);preview();}})),
      h('button',{onclick:()=>choose(s.id,false),'aria-label':'Remover '+p.nome},'Remover')));
 }
 if(!selection.length)area.append(h('p',{class:'fraco'},'Selecione um ou mais perfis no catálogo.'));
}
function getComposition(){return P.compose(entries(),selection,base);}
function preview(){
 const area=get('#gp-preview');area.replaceChildren();const create=get('#gp-create');create.disabled=true;
 if(!selection.length){area.append(h('p',{class:'fraco'},'Escolha os perfis para ver os parâmetros efetivos.'));return;}
 try{
   const c=getComposition(),e=P.parameters(c);
   area.append(h('p',{},'Base escolhida: '+P.BASES[c.base].nome+' · '+c.selecao.length+' perfil(is)'),
      h('div',{class:'gp-bars'},...Object.keys(P.AXES).map(k=>h('div',{},h('label',{},P.AXES[k]+' '+c.axes[k]+'%'),h('meter',{min:0,max:100,value:c.axes[k],'aria-label':P.AXES[k]})))),
      h('h4',{},'Será aplicado ao motor'),h('dl',{class:'gp-dl'},...Object.entries(e.aplicado).flatMap(([k,v])=>[h('dt',{},labels[k]||k),h('dd',{},valueLabel(v))])),
      h('h4',{},'Identidade / intenção'),h('dl',{class:'gp-dl'},...Object.entries(c.categorias).flatMap(([k,v])=>[h('dt',{},labels[k]||k),h('dd',{},valueLabel(v))])),
      h('details',{},h('summary',{},'Conflitos de composição ('+c.conflitos.length+')'),c.conflitos.length?h('ul',{},...c.conflitos.map(x=>h('li',{},(labels[x.campo]||x.campo)+': '+valueLabel(x.escolhido)+' ('+x.regra+'); alternativas '+x.opcoes.map(o=>valueLabel(o.valor)+'='+o.peso).join(', ')))):h('p',{class:'fraco'},'Nenhum conflito categórico.')),
      h('h4',{},'Compatibilidade'),h('p',{},'Afinidades: '+c.sugestoes.filter(x=>x.peso>0).slice(0,4).map(x=>P.BASES[x.id].nome+' ('+x.peso+')').join(' · ')),
      h('ul',{class:'gp-warnings'},...[...e.avisos,...e.naoAplicado].map(t=>h('li',{},t))));
   create.disabled=false;
 }catch(e){area.append(h('p',{class:'aviso',role:'alert'},e.message));}
}
function openFromHistory(history){
 pendingHistory=String(history||'').slice(0,5000);
 App.ir('perfis_jogo');
}
App.perfisDeHistoria=openFromHistory;
function showProject(p){
 const area=get('#gp-project-open');area.replaceChildren(h('h3',{},'Projeto aberto'));
 if(!p){area.append(h('p',{class:'fraco'},'Nenhum projeto.'));return;}
 if(!p.perfisJogo){area.append(h('p',{},p.nome+' · sem perfil atribuído. O projeto será preservado.'));return;}
 if(p.creativeRecipe)area.append(h('p',{},'Receita CAIN R19: '+p.creativeRecipe.selected+' • '+p.creativeRecipe.evidence.test.reason));
 const snapshot=p.perfisJogo;const selections=Array.isArray(snapshot.selecao)?snapshot.selecao:[];
 area.append(h('p',{},p.nome+' · '+selections.map(s=>s.perfil?.nome+' (rev. '+s.perfil?.revisao+')').join(' + ')),
 h('p',{class:'fraco'},'O snapshot histórico não muda ao editar o catálogo.'),
 h('details',{},h('summary',{},'Ver parâmetros da composição original'),h('pre',{class:'gp-json'},JSON.stringify(snapshot.snapshotRuntime||{},null,2))));
}
function createGame(){
 try{
   const c=getComposition(),name=get('#gp-name').value.trim();
   const p=P.createProject(c,getEngines(),{nome:name||undefined,historia:get('#gp-story').value,semente:get('#gp-seed').value.trim()?Number(get('#gp-seed').value):undefined});
   if(!App.abrirProjeto(p))return;
   App.mudou();App.toast('Jogo criado com '+p.perfisJogo.selecao.length+' perfil(is). F5 testa; Salvar grava a composição.');
 }catch(e){status(e.message,'erro');}
}

// CAIN R19 is a local opt-in in the existing profile workspace. Original creation remains unchanged.
let caRun=null,caChoice='',caFeedback=[];
function caEngines(){return {...getEngines(),PlayerGameProfiles:P,CAIN_CREATIVE:window.CAIN_CREATIVE,Motor};}
function caOptions(){return {title:get('#gp-name').value.trim()||'Novo cenário CAIN',history:get('#gp-story').value,goal:get('#ca-goal').value,seed:get('#gp-seed').value.trim()?Number(get('#gp-seed').value):2026,budget:24};}
function caRender(){
 const area=get('#ca-result');area.replaceChildren();get('#ca-open').disabled=true;
 if(!caRun){area.append(h('p',{class:'fraco'},'Nenhuma proposta gerada.'));return;}
 const r=caRun;
 if(r.r24)area.append(h('p',{},'CAIN R24: '+r.r24.plannerCalls+' transições + '+r.r24.geometryTrials+' mapas novos; referência R19 '+r.r24.referenceR19Calls+' avaliações. Rede: partida a frio.'));
 area.append(h('p',{},'Busca CAIN: '+r.oracleCalls+' avaliações • '+r.candidates.length+' opções testadas com vitória • comparação sobre o mesmo conjunto.'),
 h('p',{class:'fraco'},r.r24?'Busca adicional R24: diversidade '+r.metrics.portfolioDiversity+' • utilidade '+r.metrics.portfolioMean:'Diversidade (proxy) top 4: '+r.metrics.baselineDiversity+' → '+r.metrics.portfolioDiversity+' • utilidade média: '+r.metrics.baselineMean+' → '+r.metrics.portfolioMean));
 if(!r.candidates.length){area.append(h('p',{class:'aviso'},'Sem candidato aprovado pelo teste após feedback. Ajuste a composição ou semente.'));return;}
 if(!r.candidates.some(c=>c.id===caChoice))caChoice=r.candidates[0].id;
 for(const c of r.candidates){
  const active=c.id===caChoice;
  const mini=h('pre',{class:'gp-json',style:{fontFamily:'monospace',fontSize:'12px',lineHeight:'1.0',whiteSpace:'pre',overflow:'auto'}},c.project.fases[0].mapa.join('\n'));
  const card=h('article',{class:'gp-card'+(active?' gp-selected':'')},
   h('label',{},h('input',{type:'radio',name:'ca-choice','data-ca-pick':c.id,checked:active,onchange:()=>{caChoice=c.id;caRender();}}),'Opção '+c.id+' • vitória observada ('+c.test.steps+' passos)'),
   h('p',{},'Regras: '+c.applied.join(' · ')),mini,
   h('p',{class:'fraco'},c.deferred.length?'Ainda não aplicada: '+c.deferred.join('; '):'Sem mecânicas explicitamente pendentes nesta opção.'));
  area.append(card);
 }
 get('#ca-open').disabled=false;
}
async function caGenerate(r24=false){
 if(App.emAula()){status('Modo aula: criação CAIN não executada.','aviso');return;}
 try{const old=await App.api('/api/player/cain_feedback/ler',{});caFeedback=Array.isArray(old.feedback)?old.feedback:[];caRun=PlayerCainCreative.run(getComposition(),caOptions(),caEngines(),caFeedback);if(r24===true||!caRun.candidates.length){try{const response=await App.api('/api/player/cain_r24/gerar',{composition:getComposition(),options:caOptions()});if(response.run?.candidates.length||!caRun.candidates.length)caRun=response.run;}catch(e){if(r24===true)status('R24 indisponível; R19 preservado: '+e.message,'aviso');}}caChoice='';caRender();status('Propostas testadas pelo motor PLAYER: '+caRun.engine+(r24===true&&!caRun.r24?' (R24 sem mapa aprovado ou indisponível; R19 preservado)':''));}
 catch(e){caRun=null;caChoice='';caRender();status(e.message,'erro');}
}
async function caVote(verdict){
 if(!caRun||!caChoice||App.emAula())return;
 try{
  const f=PlayerCainCreative.feedback(caRun,caChoice,verdict,get('#ca-feedback').value);
  const saved=await App.api('/api/player/cain_feedback/salvar',{feedback:f});caFeedback=saved.feedback;
  // Re-run the exact same search; isolate feedback to the identical brief.
  if(caRun.r24){const rejected=new Set(caFeedback.filter(x=>x.scope===caRun.scope&&x.verdict==='reject').map(x=>x.id));const accepted=new Set(caFeedback.filter(x=>x.scope===caRun.scope&&x.verdict==='accept').map(x=>x.id));caRun.candidates=caRun.portfolio.filter(x=>x.test.won&&!rejected.has(x.id)).sort((a,b)=>Number(accepted.has(b.id))-Number(accepted.has(a.id)));}else caRun=PlayerCainCreative.run(caRun.request.composition,{title:caRun.request.title,history:caRun.request.history,goal:caRun.request.goal,seed:caRun.request.seed,budget:caRun.request.budget},caEngines(),caFeedback);caChoice='';caRender();
  status('Feedback '+(verdict==='accept'?'positivo':'negativo')+' aplicado somente a este pedido; não altera grafo ou rede neural.');
 }catch(e){status(e.message,'erro');}
}
function caOpen(){
 if(!caRun||!caChoice||App.emAula())return;
 try{
  // Refuse stale options after editing profile, seed, goal or title.
  const now=PlayerCainCreative.request(getComposition(),caOptions());
  if(JSON.stringify(now)!==JSON.stringify(caRun.request))throw Error('Pedido alterado. Gere novamente antes de criar.');
  const p=PlayerCainCreative.select(caRun,caChoice,caFeedback);
  if(!App.abrirProjeto(p))return;App.mudou();App.toast('Cenário CAIN aberto no editor real; F5 para jogar, Salvar para manter a receita.');
 }catch(e){status(e.message,'erro');}
}
function caRecipe(){
 if(!caRun||!caChoice)return;
 try{const p=PlayerCainCreative.select(caRun,caChoice,caFeedback);const blob=new Blob([JSON.stringify(p.creativeRecipe,null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='PLAYER-CAIN-'+caChoice+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){status(e.message,'erro');}
}

function editor(source){
 if(App.emAula()){status('Modo aula: o catálogo real não será alterado.','aviso');return;}
 if(!ready){status('Recarregue o catálogo antes de editar. '+loadError,'aviso');return;}
 const c=source?copy(source):{nome:'Meu perfil',descricao:'Identidade personalizada do jogo.',axes:Object.fromEntries(Object.keys(P.AXES).map(k=>[k,50])),mecanicas:Object.fromEntries(P.KEYS.map(k=>[k,null])),categorias:Object.fromEntries(Object.keys(P.CATEGORIES).map(k=>[k,P.CATEGORIES[k][0]])),bases:[]};
 if(!c.id?.startsWith('custom_')){c.id=newId();c.revisao=1;if(source)c.nome=(source.nome+' · minha versão').slice(0,80);}
 editDraft=c;const area=get('#gp-editor');area.hidden=false;drawEditor();
}
function drawEditor(){
 const area=get('#gp-editor'),c=editDraft;area.replaceChildren(h('h3',{},'Perfil personalizado · revisão '+c.revisao),
 h('div',{class:'gp-editgrid'},
 h('label',{},'Nome',h('input',{id:'gp-edit-name',maxlength:80,value:c.nome,oninput:e=>c.nome=e.target.value})),
 h('label',{},'Descrição',h('textarea',{id:'gp-edit-desc',rows:2,maxlength:500,oninput:e=>c.descricao=e.target.value},c.descricao)),
 ...Object.keys(P.AXES).map(k=>h('label',{},P.AXES[k]+' (0–100)',h('input',{type:'number',min:0,max:100,value:c.axes[k],'data-gp-edit-axis':k,onchange:e=>c.axes[k]=Number(e.target.value)}))),
 ...P.KEYS.map(k=>{const sel=h('select',{'aria-label':labels[k],onchange:e=>c.mecanicas[k]=e.target.value==='neutral'?null:e.target.value==='yes'},opt('neutral','Neutro'),opt('yes','Ativar'),opt('no','Desativar'));sel.value=c.mecanicas[k]===null?'neutral':c.mecanicas[k]?'yes':'no';return h('label',{},labels[k],sel);}),
 ...Object.keys(P.CATEGORIES).map(k=>{const sel=h('select',{'aria-label':labels[k],onchange:e=>c.categorias[k]=e.target.value},...P.CATEGORIES[k].map(v=>opt(v)));sel.value=c.categorias[k];return h('label',{},labels[k],sel);}),
 h('label',{},'Bases recomendadas (Ctrl/Cmd permite várias)',h('select',{id:'gp-edit-bases',multiple:true,size:4,onchange:e=>c.bases=[...e.target.selectedOptions].map(x=>x.value)},...Object.entries(P.BASES).map(([id,b])=>h('option',{value:id,selected:c.bases.includes(id)},b.nome))))),
 h('div',{class:'gp-row'},h('button',{id:'gp-edit-save',class:'bt forte',onclick:saveProfile},'Salvar perfil'),h('button',{onclick:()=>{editDraft=null;area.hidden=true;}},'Cancelar')));
}
async function fetchCatalog(){
 const seq=++loadingSeq;get('#gp-reload').disabled=true;
 try{
   const r=await App.api('/api/player/perfis_jogo/ler',{});
   if(seq!==loadingSeq)return;
   cat=P.validateCatalog(r.catalogo);ready=true;loadError='';
   selection=selection.filter(s=>entries().some(p=>p.id===s.id));
   status('Catálogo carregado: '+entries().length+' perfis · revisão '+cat.revisao+'.');
 }catch(e){if(seq===loadingSeq){ready=false;loadError=e.message;status('Catálogo personalizado indisponível: '+e.message+'. Perfis de fábrica continuam disponíveis.','aviso');}}
 finally{if(seq===loadingSeq){get('#gp-reload').disabled=false;drawCatalog();drawSelection();preview();}}
}
async function saveProfile(){
 if(saving||!ready||!editDraft||App.emAula())return;
 try{
   const p=P.validate(editDraft,{custom:true});saving=true;get('#gp-edit-save').disabled=true;
   const r=await App.api('/api/player/perfis_jogo/salvar',{revisao:cat.revisao,perfil:p});
   cat=P.validateCatalog(r.catalogo);editDraft=null;get('#gp-editor').hidden=true;status('Perfil salvo permanentemente no catálogo, revisão '+cat.revisao+'.');
   drawCatalog();drawSelection();preview();refreshProjectFilter();
 }catch(e){status('Perfil não salvo: '+e.message+'; texto mantido para revisão.','erro');}
 finally{saving=false;const b=get('#gp-edit-save');if(b)b.disabled=false;}
}
async function listProjects(){
 const area=get('#gp-saved-list');area.replaceChildren(h('p',{},'Carregando projetos...'));
 const rows=await App.listarProjetos(),target=get('#gp-saved-filter').value;
 const filtered=rows.filter(r=>target==='all'||(target==='unassigned'?!(r.perfis_jogo||[]).length:(r.perfis_jogo||[]).some(p=>p.id===target)));
 area.replaceChildren();
 if(!filtered.length){area.append(h('p',{class:'fraco'},'Nenhum projeto correspondente.'));return;}
 for(const r of filtered)area.append(h('div',{class:'gp-row gp-card'},h('b',{},r.nome),h('small',{},(r.perfis_jogo||[]).map(s=>s.nome).join(' + ')||'Sem perfil'),h('button',{onclick:()=>App.abrirPorId(r.id)},'Abrir')));
}
function refreshProjectFilter(){
 const sel=get('#gp-saved-filter'),old=sel.value;
 sel.replaceChildren(opt('all','Todos os jogos'),opt('unassigned','Sem perfil'),...entries().map(p=>opt(p.id,p.nome)));sel.value=[...sel.options].some(x=>x.value===old)?old:'all';
}
function open(p){
 showProject(p);
 if(pendingHistory!==null){
    get('#gp-story').value=pendingHistory;
    if(pendingHistory.trim()){const identified=Generos.identificar(pendingHistory,{});if(identified[0]?.id&&P.BASES[identified[0].id]){base=identified[0].id;get('#gp-base').value=base;}}
    pendingHistory=null;
 }
 fetchCatalog().then(refreshProjectFilter);
}
App.mesa('perfis_jogo',{nome:'Perfis de jogos',grupo:'Começar',icone:'◈',dica:'Combine uma ou várias identidades de jogo; veja os conflitos e crie um projeto jogável com parâmetros reais.',montar(el){
 box=el;
 const css=h('style',{},'#mesa-perfis_jogo{--gp-line:var(--linha,#35425b);--gp-ac:var(--acento,#5b8cff)} #mesa-perfis_jogo .gp-layout{display:grid;grid-template-columns:minmax(280px,1fr) minmax(300px,1fr);gap:14px;align-items:start} #mesa-perfis_jogo .gp-panel,#mesa-perfis_jogo .gp-card{border:1px solid var(--gp-line);border-radius:12px;padding:12px;background:var(--painel,#1b1e26)} #mesa-perfis_jogo .gp-card{margin:6px 0} #mesa-perfis_jogo .gp-selected{border-color:var(--gp-ac);box-shadow:0 0 0 1px var(--gp-ac) inset} #mesa-perfis_jogo .gp-top,#mesa-perfis_jogo .gp-row{display:flex;align-items:center;flex-wrap:wrap;gap:9px} #mesa-perfis_jogo .gp-top small{margin-left:auto} #mesa-perfis_jogo .gp-smallaxes{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px} #mesa-perfis_jogo .gp-smallaxes span{font-size:12px;border:1px solid var(--gp-line);border-radius:8px;padding:3px 7px} #mesa-perfis_jogo .gp-scroll{max-height:570px;overflow-y:auto} #mesa-perfis_jogo .gp-selection{display:grid;grid-template-columns:minmax(100px,1fr) 94px 94px auto;gap:6px;align-items:end;margin:8px 0} #mesa-perfis_jogo .gp-selection label,#mesa-perfis_jogo .gp-editgrid label,#mesa-perfis_jogo .gp-form label{display:flex;flex-direction:column;gap:4px} #mesa-perfis_jogo input:not([type=checkbox]),#mesa-perfis_jogo select,#mesa-perfis_jogo textarea{width:100%;max-width:100%;background:var(--fundo,#12141a);color:var(--texto,#e8eaf0);border:1px solid var(--gp-line);border-radius:7px;padding:7px} #mesa-perfis_jogo .gp-selection input{min-width:0} #mesa-perfis_jogo .gp-bars{display:grid;grid-template-columns:1fr 1fr;gap:7px} #mesa-perfis_jogo .gp-bars meter{display:block;width:100%;accent-color:var(--gp-ac)} #mesa-perfis_jogo .gp-dl{display:grid;grid-template-columns:minmax(150px,1fr) 1fr;gap:5px;margin:8px 0} #mesa-perfis_jogo .gp-dl dd{margin:0;text-align:right;overflow-wrap:anywhere} #mesa-perfis_jogo .gp-editgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px} #mesa-perfis_jogo ul.gp-warnings{font-size:13px;line-height:1.4} #mesa-perfis_jogo .gp-json{white-space:pre-wrap;overflow-wrap:anywhere} #mesa-perfis_jogo .gp-form{display:grid;gap:9px;margin-bottom:10px} #mesa-perfis_jogo button:disabled{opacity:.48;cursor:not-allowed} @media(max-width:1000px){#mesa-perfis_jogo .gp-layout{grid-template-columns:1fr}#mesa-perfis_jogo .gp-scroll{max-height:460px}} @media(max-width:600px){#mesa-perfis_jogo .gp-selection{grid-template-columns:1fr 1fr}#mesa-perfis_jogo .gp-bars{grid-template-columns:1fr}}');
 el.append(css,h('h2',{},'Perfis de jogo — identidade e composição'),
 h('p',{},'Crie um jogo a partir de um perfil ou combine vários. Gênero/base, ritmo, mecânicas, dificuldade e experiência são eixos distintos; perfil de jogo não é perfil de jogador.'),
 h('p',{id:'gp-status',role:'status','aria-live':'polite'},'Carregando catálogo...'),
 h('div',{class:'gp-layout'},
  h('section',{class:'gp-panel'},h('h3',{},'1 · Catálogo'),
   h('div',{class:'gp-row'},h('button',{id:'gp-new',onclick:()=>editor(null)},'Novo perfil personalizado'),h('button',{id:'gp-reload',onclick:()=>fetchCatalog().then(refreshProjectFilter)},'Recarregar')),
   h('div',{class:'gp-form'},h('label',{},'Buscar perfil',h('input',{id:'gp-filter',placeholder:'Ex.: ação, relaxante, quebra-cabeça',oninput:e=>{filter=e.target.value;drawCatalog();}})),
    h('label',{style:{display:'flex',flexDirection:'row'}},h('input',{type:'checkbox',id:'gp-affinity',onchange:e=>{onlyRecommended=e.target.checked;drawCatalog();}}),'Só recomendados para a base')),
   h('div',{id:'gp-catalog',class:'gp-scroll'})),
  h('section',{class:'gp-panel'},h('h3',{},'2 · Compor'),
   h('div',{class:'gp-form'},h('label',{},'Tipo de composição',h('select',{id:'gp-mode',onchange:e=>{mode=e.target.value;if(mode==='single'&&selection.length>1)selection=[selection.slice().sort((a,b)=>a.prioridade-b.prioridade)[0]];drawCatalog();drawSelection();preview();}},opt('multi','Vários perfis'),opt('single','Um perfil'))),
   h('label',{},'Base jogável (motor)',h('select',{id:'gp-base',onchange:e=>{base=e.target.value;drawCatalog();preview();}},...Object.entries(P.BASES).map(([k,b])=>opt(k,b.nome))))),
   h('div',{id:'gp-selected'}),h('p',{class:'fraco'},'Eixos numéricos: média por peso. Categorias: maior peso somado; empate decidido pela prioridade. Nenhum perfil altera o motor sem mostrar os parâmetros.'),
   h('section',{id:'gp-preview','aria-live':'polite'}))),
 h('section',{id:'gp-editor',class:'gp-panel',hidden:true,style:{marginTop:'12px'}}),
 h('section',{class:'gp-panel',style:{marginTop:'12px'}},h('h3',{},'3 · Criar o jogo'),h('div',{class:'gp-form'},
   h('label',{},'Nome (opcional)',h('input',{id:'gp-name',maxlength:100,placeholder:'Minha criação'})),
   h('label',{},'História e objetivo (opcional; não executa IA livre)',h('textarea',{id:'gp-story',rows:3,maxlength:5000})),
   h('label',{},'Semente (opcional, bases nativas)',h('input',{id:'gp-seed',type:'number',min:1,max:999999999,step:1}))),
   h('button',{id:'gp-create',class:'bt forte',onclick:createGame,disabled:true},'Criar jogo com esta composição'),h('p',{class:'fraco'},'Para testar, use F5 ou Testar. Salve para manter o snapshot de perfis. Nenhuma alteração automática do projeto aberto.')),
 h('section',{class:'gp-panel',style:{marginTop:'12px'}},h('h3',{},'4 — Criatividade CAIN R19 / R24 (opcional)'),h('p',{class:'fraco'},'Aventura / labirinto 2D. CAIN gera alternativas de geometria e PLAYER testa o jogo real. O fluxo original acima permanece disponível; não altera IA/ML nem o grafo.'),h('label',{},'Objetivo real',h('select',{id:'ca-goal'},opt('chegada','Chegar à saída'),opt('moedas','Coletar moedas'))),h('button',{id:'ca-generate',class:'bt forte',onclick:()=>caGenerate(false)},'Gerar alternativas com CAIN'),h('button',{id:'ca-r24',onclick:()=>caGenerate(true)},'Gerar mapa inédito com CAIN R24'),h('div',{id:'ca-result','aria-live':'polite'}),h('label',{},'Feedback (até 300 caracteres)',h('textarea',{id:'ca-feedback',rows:2,maxlength:300})),h('div',{class:'gp-row'},h('button',{id:'ca-accept',onclick:()=>caVote('accept')},'Gostei da opção'),h('button',{id:'ca-reject',onclick:()=>caVote('reject')},'Rejeitar opção'),h('button',{id:'ca-recipe',onclick:caRecipe},'Exportar receita JSON'),h('button',{id:'ca-open',class:'bt forte',disabled:true,onclick:caOpen},'Criar e abrir opção testada'))),
 h('section',{id:'gp-project-open',class:'gp-panel',style:{marginTop:'12px'}}),
 h('section',{class:'gp-panel',style:{marginTop:'12px'}},h('h3',{},'Projetos salvos por perfil'),h('div',{class:'gp-row'},h('select',{id:'gp-saved-filter','aria-label':'Filtrar projetos por perfil',onchange:listProjects},opt('all','Todos os jogos')),h('button',{id:'gp-saved-refresh',onclick:listProjects},'Listar projetos')),h('div',{id:'gp-saved-list'})));
 get('#gp-base').value=base;get('#gp-mode').value=mode;drawCatalog();drawSelection();preview();refreshProjectFilter();
},abrir:open});
})();

