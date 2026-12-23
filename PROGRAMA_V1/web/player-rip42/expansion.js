'use strict';
(()=>{const defs=[
 ['Hierarquia de cenas e objetos','Organize cenas, nós e propriedades em um rascunho de trabalho.',21,'Integrar a árvore à representação canônica do projeto.'],
 ['Eventos visuais sem código','Componha eventos, condições e ações em folhas editáveis.',1,'Compilar eventos declarativos e validar contra o motor oficial.'],
 ['Máquinas de estados e comportamentos','Defina estados, transições e eventos disparadores.',19,'Validar transições, conflitos e ciclo no runtime NPC.'],
 ['Acervo, recursos e dependências','Catalogue metadados e origem de recursos; sem ler arquivos de terceiros.',24,'Resolver dependências autorizadas e hashes de conteúdo.'],
 ['Tileset, camadas e terreno','Pinte um mapa local com camadas separadas e máscara de colisão.',5,'Compilar o tileset e sua colisão para o motor 2D.'],
 ['Prefabs e variantes de instâncias','Crie modelos reutilizáveis e sobrescreva instâncias locais.',17,'Vincular IDs, instâncias e alterações à memória de componentes.'],
 ['Timeline, curvas e keyframes','Edite quadros e percorra a interpolação de uma amostra.',15,'Vincular curvas ao sistema de animação e rig existente.'],
 ['Mapa de entrada e controles','Planeje entradas de teclado, controle e toque; detecte conflitos.',39,'Aplicar mapa ao motor e testar dispositivos reais.'],
 ['Debugger e profiler','Observe a latência de quadro do próprio painel e variáveis de amostra.',18,'Instrumentar o jogo real por subsistema e breakpoints.'],
 ['Localização e acessibilidade','Edite traduções e prévias de contraste e tamanho.',6,'Vincular chaves de idioma ao HUD e runtime; testar leitores de tela.'],
 ['Editor de menus e UI responsiva','Edite elementos, âncoras e proporções de menus locais.',29,'Vincular eventos, foco, navegação e layout ao jogo.'],
 ['Inventário, missões e recompensas','Modele itens, requisitos e recompensas de um rascunho.',38,'Conectar estado persistente de missões, inventário e economia do jogo.']
];
const states=new Map(),names=defs.map(x=>x[0]);
const clone=x=>JSON.parse(JSON.stringify(x));
const n=(tag,t='',cls='')=>{const e=document.createElement(tag);if(t)e.textContent=t;if(cls)e.className=cls;return e};
const id=(s,p='item')=>p+'_'+(++s.serial);
const clamp=(v,min,max)=>Math.max(min,Math.min(max,Number(v)||0));
const bounded=(a)=>{if(a.length>=64)throw Error('Limite de 64 registros no rascunho.')};
const label=(txt,el,p)=>{const l=n('label',txt,'exp-field');el.setAttribute('aria-label',txt);l.append(el);p.append(l);return el};
const field=(txt,value,p,type='text')=>{const e=n('input');e.type=type;e.value=value;e.maxLength=80;return label(txt,e,p)};
const select=(txt,opts,value,p)=>{const e=n('select');for(const [k,t] of opts.map(x=>Array.isArray(x)?x:[x,x])){const o=n('option',t);o.value=k;e.append(o)}e.value=value;return label(txt,e,p)};
const button=(p,txt,fn,primary=false)=>{const e=n('button',txt,'btn'+(primary?' c':''));e.type='button';e.addEventListener('click',()=>{try{const r=fn();if(r?.catch)r.catch(err=>{p.closest('.exp-host')?.querySelector('.exp-status')?.replaceChildren(document.createTextNode(err.message))})}catch(err){p.closest('.exp-host')?.querySelector('.exp-status')?.replaceChildren(document.createTextNode(err.message))}});p.append(e);return e};
const panel=(p,t,cls='')=>{const e=n('section','','exp-panel '+cls);e.append(n('h3',t));p.append(e);return e};
const note=(p,t)=>p.append(n('p',t,'exp-note'));
function init(i){let s={serial:2,selected:0};
 if(i===43)s.rows=[{id:'root',name:'Cena inicial',parent:null,x:0,y:0,type:'Cena'},{id:'obj1',name:'Personagem',parent:'root',x:26,y:60,type:'Sprite'},{id:'obj2',name:'Chegada',parent:'root',x:75,y:60,type:'Objeto'}];
 if(i===44)s.rows=[{id:'e1',event:'Ao iniciar',condition:'Sempre',action:'Definir variável',value:'vidas = 3',enabled:true},{id:'e2',event:'Ao tocar objeto',condition:'Colisão',action:'Adicionar moeda',value:'1',enabled:true}];
 if(i===45){s.rows=[{id:'s1',name:'Parado'},{id:'s2',name:'Andar'},{id:'s3',name:'Pular'}];s.serial=3;s.transitions=[{from:'s1',to:'s2',event:'Mover'}];s.start='s1'}
 if(i===46)s.rows=[{id:'r1',name:'tile-pedra',type:'Textura',rights:'Autoral',size:0},{id:'r2',name:'heroi-local',type:'Sprite',rights:'Autoral',size:0}];
 if(i===47){s.layer='Fundo';s.brush='1';s.layers={Fundo:Array(144).fill(0),Fase:Array(144).fill(0),Colisão:Array(144).fill(0)};s.layers.Fase.fill(1,120)}
 if(i===48)s.rows=[{id:'i1',name:'Plataforma A',x:15,y:65,scale:1,color:'#00e5ff'},{id:'i2',name:'Plataforma B',x:62,y:40,scale:1,color:'#9b7bf7'}];
 if(i===49){s.rows=[{id:'k1',t:0,x:12},{id:'k2',t:100,x:85}];s.time=35}
 if(i===50)s.rows=[{id:'m1',action:'Mover',device:'Teclado',key:'ArrowRight'},{id:'m2',action:'Pular',device:'Teclado',key:'Space'}];
 if(i===51){s.rows=[{id:'v1',name:'vidas',value:'3'},{id:'v2',name:'moedas',value:'0'}];s.metrics=null}
 if(i===52){s.rows=[{id:'l1',key:'play',pt:'Jogar',en:'Play',es:'Jugar'},{id:'l2',key:'exit',pt:'Sair',en:'Exit',es:'Salir'}];s.lang='pt';s.scale=100;s.contrast=false}
 if(i===53){s.rows=[{id:'u1',name:'Jogar',type:'Botão',x:28,y:32,w:44,h:16},{id:'u2',name:'Opções',type:'Botão',x:28,y:55,w:44,h:16}];s.device='wide'}
 if(i===54){s.rows=[{id:'q1',name:'Cristal',amount:2},{id:'q2',name:'Chave',amount:1}];s.quest={name:'Coletar recursos',need:'Cristal',count:3,reward:40}}
 return s;
}
function state(i){if(!states.has(i))states.set(i,init(i));return states.get(i)}
function download(i){const data={schema:'player.ui-preview-draft/1',mesa:i,titulo:names[i-43],preview:true,engineApplied:false,state:clone(state(i))};const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=n('a');a.href=u;a.download='player-mesa-'+i+'-rascunho.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function attach(i,host){if(!host)return;const s=state(i),d=defs[i-43];host.replaceChildren();
 const top=n('div','','exp-head');const text=n('div');text.append(n('h2',d[0]),n('p',d[1],'exp-note'));top.append(text);
 const tools=n('div','','exp-tools');button(tools,'Baixar rascunho JSON',()=>download(i),true);button(tools,'Reiniciar prévia',()=>{states.set(i,init(i));attach(i,host)});const link=n('a','Mesa relacionada '+d[2],'btn');link.href='#'+d[2];tools.append(link);top.append(tools);host.append(top);
 const badge=n('div','PRÉVIA • rascunho de interface independente; não aplica ao jogo nem altera saves.','exp-warning');host.append(badge);
 const layout=n('div','','exp-layout');host.append(layout);const left=panel(layout,'Biblioteca / edição','exp-left'),middle=panel(layout,'Viewport / organização','exp-center'),right=panel(layout,'Inspetor / propriedades','exp-right');
 const status=n('output','Pronto. Alterações apenas no rascunho desta sessão.','exp-status');status.setAttribute('role','status');host.append(status);
 const refresh=(msg)=>{attach(i,host);host.querySelector('.exp-status').textContent=msg||'Rascunho atualizado; nenhum motor externo acionado.'};
 const list=(p,rows,format)=>{const t=n('div','','exp-list');p.append(t);rows.forEach((r,j)=>{const b=button(t,format(r,j),()=>{s.selected=j;refresh('Registro selecionado.')});b.classList.toggle('exp-selected',j===s.selected);b.setAttribute('aria-pressed',String(j===s.selected))});return t};
 const remove=(p,rows)=>button(p,'Remover selecionado',()=>{if(rows.length<=1)throw Error('Preserve ao menos um registro.');rows.splice(s.selected,1);s.selected=Math.max(0,s.selected-1);refresh()});
 const edit=(p,r,fields)=>{if(!r){note(p,'Selecione um registro.');return}const inputs={};for(const [k,t,type] of fields){const f=field(t,r[k],p,type||'text');inputs[k]=f}
 button(p,'Aplicar alterações',()=>{for(const [k,t,type] of fields)r[k]=type==='number'?clamp(inputs[k].value,-10000,10000):inputs[k].value.slice(0,80);refresh()},true)};
 const board=(p)=>{const b=n('div','','exp-board');p.append(b);return b};
 const dot=(b,x,y,t,col='#00e5ff',w=17,h=10)=>{const a=n('div',t,'exp-block');Object.assign(a.style,{left:clamp(x,0,95)+'%',top:clamp(y,0,95)+'%',width:clamp(w,5,90)+'%',height:clamp(h,5,90)+'%',borderColor:col});b.append(a);return a};
 const graph=(p,nodes,edges,start)=>{const b=board(p);const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');svg.classList.add('exp-wires');b.append(svg);const pos=new Map(nodes.map((r,j)=>[r.id,[12+(j%3)*30,16+Math.floor(j/3)*26]]));for(const e of edges){const a=pos.get(e.from),z=pos.get(e.to);if(!a||!z)continue;const line=document.createElementNS(svg.namespaceURI,'line');for(const [k,v] of Object.entries({x1:a[0]+10,y1:a[1]+6,x2:z[0]+10,y2:z[1]+6,stroke:'#57cde5','stroke-width':'.6'}))line.setAttribute(k,v);svg.append(line)}
 for(const [j,r] of nodes.entries()){const [x,y]=pos.get(r.id);dot(b,x,y,r.name,r.id===start?'#f7c86c':'#9b7bf7',23,14)}return b};

 if(i===43){
  list(left,s.rows,r=>(r.parent?'↳ ':'◈ ')+r.name+' · '+r.type);
  const name=field('Nome do novo objeto','Novo objeto',left),type=select('Tipo',['Sprite','Objeto','Câmera','Grupo','Cena'],'Objeto',left);
  button(left,'Adicionar objeto',()=>{bounded(s.rows);s.rows.push({id:id(s,'obj'),name:name.value||'Objeto',type:type.value,parent:'root',x:40,y:45});s.selected=s.rows.length-1;refresh()},true);
  button(left,'Copiar estrutura do rascunho 2D',()=>{const p=window.playerDraft?.getProjectSnapshot?.();if(!p)throw Error('Contrato do rascunho indisponível');s.rows=[{id:'root',name:p.nome,type:'Projeto',parent:null,x:0,y:0},...p.fases.map((f,j)=>({id:'phase'+j,name:f.nome||'Fase '+(j+1),type:'Fase 2D',parent:'root',x:12+j*12,y:45}))];s.selected=0;refresh('Cópia de metadados do rascunho nativo; original intacto.')});
  const b=board(middle);note(middle,'Grade esquemática de objetos locais.');for(const r of s.rows.filter(r=>r.parent))dot(b,r.x,r.y,r.name,'#43cfe8',17,12);
  edit(right,s.rows[s.selected],[['name','Nome'],['x','Posição X','number'],['y','Posição Y','number']]);
  button(right,'Remover objeto',()=>{if(s.selected===0)throw Error('A raiz é preservada.');s.rows.splice(s.selected,1);s.selected=0;refresh()});
 }else if(i===44){
  const ev=select('Evento',['Ao iniciar','A cada quadro','Ao tocar objeto','Ao receber sinal'],'Ao iniciar',left),co=select('Condição',['Sempre','Colisão','Variável igual','Tempo atingido'],'Sempre',left),ac=select('Ação',['Definir variável','Adicionar moeda','Trocar cena','Reproduzir som'],'Definir variável',left),val=field('Parâmetro','valor',left);
  button(left,'Adicionar evento',()=>{bounded(s.rows);s.rows.push({id:id(s,'e'),event:ev.value,condition:co.value,action:ac.value,value:val.value,enabled:true});s.selected=s.rows.length-1;refresh()},true);
  const table=n('div','','exp-event-table');middle.append(table);
  for(const [j,r] of s.rows.entries()){const row=n('button','','exp-event');row.type='button';row.append(n('span',r.enabled?'●':'○'),n('strong',r.event),n('span',r.condition),n('span','→ '+r.action),n('small',r.value));if(j===s.selected)row.classList.add('exp-selected');row.onclick=()=>{s.selected=j;refresh()};table.append(row)}
  const r=s.rows[s.selected];edit(right,r,[['event','Evento'],['condition','Condição'],['action','Ação'],['value','Parâmetro']]);
  button(right,r.enabled?'Desativar evento':'Ativar evento',()=>{r.enabled=!r.enabled;refresh()});remove(right,s.rows);note(right,'Não compila nem executa eventos ainda.');
 }else if(i===45){
  list(left,s.rows,r=>'◈ '+r.name);const name=field('Nome do estado','Novo estado',left);button(left,'Adicionar estado',()=>{bounded(s.rows);s.rows.push({id:id(s,'s'),name:name.value||'Estado'});s.selected=s.rows.length-1;refresh()},true);
  graph(middle,s.rows,s.transitions,s.start);note(middle,'Linhas representam transições declaradas, sem execução de máquina de estados.');
  const opts=s.rows.map(r=>[r.id,r.name]),from=select('Origem',opts,s.rows[s.selected].id,right),to=select('Destino',opts,s.rows.at(-1).id,right),event=field('Disparador','Sinal',right);
  button(right,'Conectar estados',()=>{if(from.value===to.value)throw Error('Escolha estados distintos.');bounded(s.transitions);s.transitions.push({from:from.value,to:to.value,event:event.value});refresh()},true);
  button(right,'Definir estado inicial',()=>{s.start=s.rows[s.selected].id;refresh()});for(const r of s.transitions)note(right,r.from+' → '+r.to+' · '+r.event);
 }else if(i===46){
  const name=field('Nome do recurso','novo_recurso',left),type=select('Tipo',['Sprite','Textura','Áudio','Malha','Documento'],'Sprite',left),rights=select('Origem',['Autoral','Licença permite','A verificar'],'Autoral',left);
  button(left,'Cadastrar metadados',()=>{bounded(s.rows);s.rows.push({id:id(s,'r'),name:name.value,type:type.value,rights:rights.value,size:0});s.selected=s.rows.length-1;refresh()},true);
  const fi=n('input');fi.type='file';label('Arquivo local (só metadados)',fi,left);button(left,'Anotar arquivo',()=>{const f=fi.files[0];if(!f)throw Error('Selecione um arquivo local.');bounded(s.rows);s.rows.push({id:id(s,'r'),name:f.name.slice(0,80),type:type.value,rights:rights.value,size:f.size});s.selected=s.rows.length-1;refresh('Somente nome e tamanho; conteúdo não lido.')});
  const cards=n('div','','exp-assets');middle.append(cards);for(const [j,r] of s.rows.entries()){const x=button(cards,r.type+' · '+r.name,()=>{s.selected=j;refresh()});x.classList.toggle('exp-selected',j===s.selected);x.append(n('small',r.rights+' · '+r.size+' bytes'))}
  edit(right,s.rows[s.selected],[['name','Nome'],['type','Tipo'],['rights','Origem declarada']]);remove(right,s.rows);note(right,'Sem download, importação de conteúdo ou verificação automática de licença.');
 }else if(i===47){
  const ls=select('Camada ativa',['Fundo','Fase','Colisão'],s.layer,left);ls.onchange=()=>{s.layer=ls.value;refresh()};
  const br=select('Pincel',[['0','Borracha'],['1','Pedra'],['2','Grama'],['3','Água'],['4','Marcador']],s.brush,left);br.onchange=()=>{s.brush=br.value;refresh()};
  button(left,'Limpar camada',()=>{s.layers[s.layer].fill(0);refresh()});
  button(left,'Copiar grade atual 2D',()=>{const p=window.playerDraft?.getProjectSnapshot?.();const g=p?.fases?.[0]?.mapa;if(!g||g.length!==6||g.some(x=>x.length!==24))throw Error('Grade nativa 24×6 indisponível.');s.layers.Fase=g.join('').split('').map(x=>x==='#'?1:x==='.'?0:4);refresh('Grade 2D copiada para prévia; sem aplicar ao jogo.')});
  const grid=n('div','','exp-tilegrid');middle.append(grid);s.layers[s.layer].forEach((v,k)=>{const b=n('button','','exp-tile v'+v);b.type='button';b.dataset.tile=k;b.setAttribute('aria-label','Célula '+(k%24+1)+','+(Math.floor(k/24)+1));b.onclick=()=>{s.layers[s.layer][k]=Number(s.brush);refresh()};grid.append(b)});
  note(right,'Camada '+s.layer);for(const [k,v] of Object.entries(s.layers))note(right,k+': '+v.filter(Boolean).length+' células preenchidas');note(right,'Colisão é uma máscara editável de interface, sem física ligada.');
 }else if(i===48){
  list(left,s.rows,r=>r.name);button(left,'Nova instância',()=>{bounded(s.rows);s.rows.push({id:id(s,'i'),name:'Instância '+(s.rows.length+1),x:30,y:40,scale:1,color:'#00e5ff'});s.selected=s.rows.length-1;refresh()},true);
  const b=board(middle);for(const r of s.rows)dot(b,r.x,r.y,r.name,r.color,18*r.scale,12*r.scale);
  const r=s.rows[s.selected];edit(right,r,[['name','Nome da variante'],['x','X','number'],['y','Y','number'],['scale','Escala','number'],['color','Cor']]);remove(right,s.rows);note(right,'As variantes não alteram o prefab do jogo.');
 }else if(i===49){
  list(left,s.rows,r=>'◆ '+r.t+'% · X '+r.x);const kt=field('Tempo (%)',s.time,left,'number'),kx=field('Posição X (%)',50,left,'number');
  button(left,'Adicionar keyframe',()=>{bounded(s.rows);const t=clamp(kt.value,0,100);if(s.rows.some(r=>r.t===t))throw Error('Já existe quadro neste tempo.');s.rows.push({id:id(s,'k'),t,x:clamp(kx.value,0,95)});s.rows.sort((a,b)=>a.t-b.t);refresh()},true);
  const b=board(middle),ar=s.rows.slice().sort((a,b)=>a.t-b.t),lo=ar.filter(r=>r.t<=s.time).at(-1)||ar[0],hi=ar.find(r=>r.t>=s.time)||ar.at(-1),x=lo.t===hi.t?lo.x:lo.x+(hi.x-lo.x)*(s.time-lo.t)/(hi.t-lo.t);
  dot(b,x,43,'Objeto','#f7c86c',12,18);
  const time=n('input');time.type='range';time.min=0;time.max=100;time.value=s.time;label('Percorrer tempo',time,middle);time.onchange=()=>{s.time=Number(time.value);refresh()};
  const timeline=n('div','','exp-timeline');for(const r of ar){const k=n('span','◆');k.style.left=r.t+'%';timeline.append(k)}middle.append(timeline,n('p','Tempo '+s.time+'% · posição X '+x.toFixed(1)+'%','exp-note'));
  remove(right,s.rows);note(right,'Interpolação linear da prévia visual; não anima jogo, rig ou sprite exportado.');
 }else if(i===50){
  const a=field('Nova ação','Interagir',left),dev=select('Dispositivo',['Teclado','Controle','Toque'],'Teclado',left),k=field('Nova entrada','KeyE',left);
  button(left,'Adicionar mapeamento',()=>{bounded(s.rows);s.rows.push({id:id(s,'m'),action:a.value,device:dev.value,key:k.value});s.selected=s.rows.length-1;refresh()},true);
  list(middle,s.rows,r=>r.action+'  ·  '+r.device+'  ·  '+r.key);
  const duplicates=s.rows.filter((r,j)=>s.rows.some((x,k)=>k!==j&&x.device===r.device&&x.key===r.key));note(middle,duplicates.length?'Conflito: '+duplicates.length+' mapeamentos partilham entrada.':'Nenhum conflito neste rascunho.');
  edit(right,s.rows[s.selected],[['action','Ação mapeada'],['device','Dispositivo mapeado'],['key','Entrada mapeada']]);remove(right,s.rows);note(right,'Sem captura de controles físicos; não substitui o simulador Mobile.');
 }else if(i===51){
  list(left,s.rows,r=>r.name+' = '+r.value);const name=field('Variável de amostra','energia',left),val=field('Valor de amostra','10',left);button(left,'Adicionar variável',()=>{bounded(s.rows);s.rows.push({id:id(s,'v'),name:name.value,value:val.value});refresh()});
  const meter=n('div',s.metrics?'Mediana '+s.metrics.median.toFixed(2)+' ms / '+s.metrics.frames+' quadros':'Sem medição nesta sessão.','exp-meter');middle.append(meter);
  button(middle,'Medir 30 quadros do painel',async()=>{const samples=[];let prev=await new Promise(requestAnimationFrame);for(let j=0;j<30;j++){const t=await new Promise(requestAnimationFrame);samples.push(t-prev);prev=t}samples.sort((a,b)=>a-b);s.metrics={frames:30,median:(samples[14]+samples[15])/2};if(host.isConnected)refresh('RAF real da interface, não do jogo.')},true);
  note(middle,'Mede requestAnimationFrame do navegador nesta bancada. Nenhum FPS do jogo/GPU inventado.');
  edit(right,s.rows[s.selected],[['name','Nome da variável'],['value','Valor']]);remove(right,s.rows);
 }else if(i===52){
  const opts=[['pt','Português'],['en','English'],['es','Español']],lang=select('Idioma da prévia',opts,s.lang,left);lang.onchange=()=>{s.lang=lang.value;refresh()};
  list(left,s.rows,r=>r.key+' · '+r[s.lang]);button(left,'Adicionar tradução',()=>{bounded(s.rows);s.rows.push({id:id(s,'l'),key:'chave_'+s.serial,pt:'Texto',en:'Text',es:'Texto'});s.selected=s.rows.length-1;refresh()},true);
  const preview=n('div','','exp-language');preview.style.fontSize=s.scale+'%';preview.classList.toggle('exp-highcontrast',s.contrast);for(const r of s.rows)preview.append(n('div',r[s.lang],'exp-menu-item'));middle.append(preview);
  const size=field('Tamanho (%)',s.scale,right,'number');button(right,'Aplicar tamanho',()=>{s.scale=clamp(size.value,80,200);refresh()});button(right,s.contrast?'Contraste normal':'Alto contraste',()=>{s.contrast=!s.contrast;refresh()});
  edit(right,s.rows[s.selected],[['key','Chave'],['pt','Português'],['en','English'],['es','Español']]);remove(right,s.rows);
 }else if(i===53){
  const name=field('Nome do elemento','Novo botão',left),type=select('Tipo',['Botão','Texto','Painel','Imagem local ilustrativa'],'Botão',left);
  button(left,'Adicionar elemento',()=>{bounded(s.rows);s.rows.push({id:id(s,'u'),name:name.value,type:type.value,x:20,y:20,w:60,h:15});s.selected=s.rows.length-1;refresh()},true);
  list(left,s.rows,r=>r.type+' · '+r.name);const dv=select('Viewport',[['wide','Desktop'],['tall','Celular retrato']],s.device,middle);dv.onchange=()=>{s.device=dv.value;refresh()};
  const b=board(middle);b.classList.add(s.device==='tall'?'exp-tall':'exp-wide');for(const r of s.rows)dot(b,r.x,r.y,r.name,'#57d9eb',r.w,r.h);
  edit(right,s.rows[s.selected],[['name','Texto'],['x','Âncora X (%)','number'],['y','Âncora Y (%)','number'],['w','Largura (%)','number'],['h','Altura (%)','number']]);remove(right,s.rows);
 }else if(i===54){
  const name=field('Item','Recompensa',left),amt=field('Quantidade inicial',1,left,'number');button(left,'Adicionar item',()=>{bounded(s.rows);s.rows.push({id:id(s,'q'),name:name.value,amount:clamp(amt.value,0,9999)});s.selected=s.rows.length-1;refresh()},true);
  list(left,s.rows,r=>r.name+' × '+r.amount);const cards=n('div','','exp-assets');middle.append(cards);for(const r of s.rows)cards.append(n('div',r.name+' × '+r.amount,'exp-inventory'));
  const q=s.quest;middle.append(n('h3',q.name),n('p','Objetivo: '+q.need+' × '+q.count+' · recompensa proposta: '+q.reward+' moedas','exp-note'));
  edit(right,s.rows[s.selected],[['name','Nome do item'],['amount','Quantidade','number']]);remove(right,s.rows);
  const qn=field('Nome da missão',q.name,right),need=field('Item exigido',q.need,right),count=field('Quantidade exigida',q.count,right,'number'),reward=field('Ouro de recompensa',q.reward,right,'number');
  button(right,'Definir missão',()=>{s.quest={name:qn.value,need:need.value,count:clamp(count.value,0,9999),reward:clamp(reward.value,0,999999)};refresh()},true);
  note(right,'Sem conceder ouro/XP, executar missão ou alterar Dungeon.');
 }
 note(right,'Próximo contrato: '+d[3]);
 globalThis.PlayerCreatorUI?.mount(i,host);
}
globalThis.PlayerExpansion={names,attach,download,count:names.length};
})();
