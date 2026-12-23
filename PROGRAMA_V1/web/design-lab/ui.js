'use strict';
(function(){
 const C=globalThis.PlayerDesignCore, ids=[10,13,14,15,16], clone=x=>JSON.parse(JSON.stringify(x));
 let ref=null,recipe=null,receipt=null,baseline=null;
 const maxRead=64_000;
 function attach(id,{bar,run,on,project,download,jump,applyDesign,launch,status}){
  if(!ids.includes(id))return;
  const host=on('section');host.className='design-lab';host.setAttribute('aria-label','Bancada Design e Mimetismo');
  const node=(tag,label,where=host)=>{const e=on(tag,label);where.append(e);return e;};
  const label=(text,tag,value,where=host)=>{const l=node('label',text,where),e=node(tag,'',l);if(value!==undefined)e.value=value;e.setAttribute('aria-label',text);return e;};
  const info=node('div','',host);info.className='design-summary';
  const message=node('output','Sem receita comprovada nesta sessão.');message.setAttribute('role','status');
  const perform=(name,fn,where=host)=>{const b=node('button',name,where);b.type='button';b.className='btn';b.onclick=async()=>{try{const s=await fn();message.textContent=typeof s==='string'?s:'Concluído.';}catch(e){message.textContent=e.message;}};return b;};
  node('h2','Design e Mimetismo · laboratório de receitas',info);
  node('p','Observação → componentes → ações → teste nativo → receita reutilizável. Reprodução de técnicas, não cópia de software ou treino neural.',info);
  const box=node('div','',host);box.className='design-columns';
  const input=node('section','',box);node('h3','01. Referência e marcação',input);
  const title=label('Nome da referência','input',ref?.title||'Referência autoral',input);title.maxLength=100;
  const permission=label('Tenho direito de usar esta referência','select',undefined,input);
  for(const [v,t] of [['','Selecione'],['autoral','É de minha autoria'],['licenca-permite','Licença permite este uso']]){const e=node('option',t,permission);e.value=v;}permission.value=ref?.permission||'';
  const mark=label('Grade observada (. # o P F ^)','textarea',(ref?.grid||project().fases[0].mapa).join('\n'),input);mark.rows=6;mark.cols=25;
  const refFile=label('JSON de referência local','input',undefined,input);refFile.type='file';refFile.accept='.json,application/json';
  const imageFile=label('Foto PNG/JPEG/WebP local (opcional)','input',undefined,input);imageFile.type='file';imageFile.accept='image/png,image/jpeg,image/webp';
  const image=node('canvas','',input);image.width=480;image.height=180;image.hidden=true;image.setAttribute('aria-label','Imagem local de referência, usada apenas para marcação humana');
  function parseGrid(){return C.grid(mark.value.trimEnd().split(/\r?\n/));}
  const capture=()=>C.reference({schema:'player.design.reference/1',title:title.value,permission:permission.value,grid:parseGrid()});
  const color={'#':'#66889c','o':'#ffcf66','P':'#42ddfa','F':'#62dcaa','^':'#f875a4'};
  const svg=node('canvas','',input);svg.width=480;svg.height=120;svg.setAttribute('aria-label','Editor visual dos componentes marcados');
  const code=label('Pincel de marcação','select',undefined,input);for(const k of '.#oPF^'){const opt=node('option',k,code);opt.value=k;}
  let imageData=null;
  function paint(){
   const g=parseGrid(),ctx=svg.getContext('2d');ctx.fillStyle='#101925';ctx.fillRect(0,0,480,120);
   for(let y=0;y<6;y++)for(let x=0;x<24;x++){ctx.fillStyle=color[g[y][x]]||'#152633';ctx.fillRect(x*20+1,y*20+1,18,18);}
   if(imageData){const ctx2=image.getContext('2d');ctx2.clearRect(0,0,image.width,image.height);ctx2.drawImage(imageData,0,0,image.width,image.height);ctx2.strokeStyle='#00e5ff80';for(let i=0;i<=24;i++){ctx2.beginPath();ctx2.moveTo(i*20,0);ctx2.lineTo(i*20,180);ctx2.stroke()}for(let i=0;i<=6;i++){ctx2.beginPath();ctx2.moveTo(0,i*30);ctx2.lineTo(480,i*30);ctx2.stroke()}}
  }
  function click(e){const r=e.currentTarget.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*24/r.width),y=Math.floor((e.clientY-r.top)*6/r.height);if(x<0||x>=24||y<0||y>=6)return;try{const g=parseGrid().map(s=>s.split(''));g[y][x]=code.value;mark.value=g.map(s=>s.join('')).join('\n');mark.dispatchEvent(new Event('input'));paint();}catch(err){message.textContent=err.message;}}
  svg.addEventListener('click',click);image.addEventListener('click',click);mark.addEventListener('input',()=>{try{paint();}catch{}});
  perform('Carregar referência JSON autorizada',async()=>{if(!permission.value)throw Error('Confirme seu direito de uso primeiro.');const f=refFile.files?.[0];if(!f||f.size>maxRead)throw Error('Selecione JSON de até 64 KB.');const j=JSON.parse(await f.text());if(j.permission!==permission.value)throw Error('Permissão declarada diverge.');ref=C.reference(j);title.value=ref.title;mark.value=ref.grid.join('\n');receipt=null;paint();return 'Referência carregada em memória. Nenhum envio.';},input);
  perform('Carregar foto para mapear manualmente',async()=>{if(!permission.value)throw Error('Confirme seu direito de uso primeiro.');const f=imageFile.files?.[0];if(!f||f.size>4_000_000||!['image/png','image/jpeg','image/webp'].includes(f.type))throw Error('Escolha imagem PNG/JPEG/WebP de até 4 MB.');const url=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Falha ao ler imagem local.'));reader.readAsDataURL(f);});const img=new Image();img.src=url;await img.decode();if(img.width>4096||img.height>4096)throw Error('Dimensão máxima: 4096 px.');imageData=img;image.hidden=false;paint();return 'Foto local; marque células com o pincel. Não é reconhecimento automático.';},input);
  perform('Carregar exemplo próprio de aprendizagem',()=>{const f=C.fixture();ref=f.reference;recipe=f.recipe;baseline=f.base;receipt=null;title.value=ref.title;permission.value=ref.permission;mark.value=ref.grid.join('\n');loadRecipe(recipe);paint();return 'Exemplo autoral: instância de moeda em três posições e evento de coleta.';},input);
  const controls=node('section','',box);node('h3','02. Componentes e eventos',controls);
  const group=node('div','',controls);group.className='design-compact';
  const x=label('X da região','input','4',group),y=label('Y da região','input','4',group),w=label('Largura','input','1',group),h=label('Altura','input','1',group);
  for(const e of [x,y,w,h]){e.type='number';e.min='0';e.max='24';}
  const pview=node('pre','Nenhum prefab.',controls);
  const coords=label('Instâncias X,Y (uma por linha)','textarea','4,4\n9,4\n14,4',controls);coords.rows=3;
  const ev=label('Condição para vencer','select',undefined,controls);for(const [v,t] of [['chegada','Chegar à bandeira'],['moedas','Coletar N moedas'],['tempo','Sobreviver N segundos']]){const o=node('option',t,ev);o.value=v;}ev.value='moedas';
  const grp2=node('div','',controls);grp2.className='design-compact';
  const count=label('Moedas para meta','input','3',grp2),lives=label('Vidas iniciais','input','3',grp2),time=label('Limite de tempo em segundos (0 = sem)','input','0',grp2);for(const e of [count,lives,time])e.type='number';
  let prefab=recipe?.prefab||null;
  function loadRecipe(r){prefab=r.prefab;pview.textContent=prefab.tiles.join('\n');coords.value=r.instances.map(p=>p.x+','+p.y).join('\n');ev.value=r.rule.event;count.value=r.rule.count;lives.value=r.rule.lives;time.value=r.rule.time;}
  if(recipe)loadRecipe(recipe);
  perform('Capturar componente reutilizável',()=>{ref=capture();prefab=C.crop(ref,Number(x.value),Number(y.value),Number(w.value),Number(h.value));pview.textContent=prefab.tiles.join('\n');receipt=null;return 'Componente '+prefab.w+'×'+prefab.h+' capturado; escolha as posições.';},controls);
  const recipeFile=label('Importar receita revisada JSON','input',undefined,controls);recipeFile.type='file';recipeFile.accept='.json,application/json';
  perform('Reabrir receita autorizada',async()=>{if(!permission.value)throw Error('Confirme seu direito de uso.');const f=recipeFile.files?.[0];if(!f||f.size>maxRead)throw Error('Selecione receita JSON de até 64 KB.');const j=JSON.parse(await f.text());recipe=C.recipe(j);if(recipe.permission!==permission.value)throw Error('Permissão declarada diverge.');loadRecipe(recipe);receipt=null;return 'Receita carregada, sem execução automática.';},controls);
  function readRecipe(){if(!prefab)throw Error('Capture o componente primeiro.');const lines=coords.value.trim().split(/\r?\n/);return C.recipe({schema:'player.design.recipe/1',title:title.value,permission:permission.value,prefab,instances:lines.map(l=>{if(!/^\d{1,2},\d{1,2}$/.test(l.trim()))throw Error('Use coordenadas inteiras X,Y.');const [x,y]=l.split(',').map(Number);return{x,y}}),rule:{event:ev.value,count:ev.value==='moedas'?Number(count.value):0,lives:Number(lives.value),time:Number(time.value)}});}
  const result=node('pre','Nenhum teste nesta sessão.',host);result.className='design-result';
  const changes=node('canvas','',host);changes.width=480;changes.height=120;changes.hidden=true;changes.setAttribute('aria-label','Prévia do projeto gerado');
  const play=node('div','',host);play.className='real-game';
  function summarize(){
   if(!receipt)return;
   const a=receipt.metrics.before,b=receipt.metrics.after;
   result.textContent=(receipt.learned?'RECEITA COMPROVADA':'AINDA NÃO COMPROVADA')+'\nReferência rotulada: '+a.exact+'/'+a.cells+' → '+b.exact+'/'+b.cells+' células, '+receipt.changes+' alteradas\n'+receipt.candidate.runs.map(r=>r.policy+': '+r.status+' · moedas '+r.coins).join('\n')+'\nRepetição e idempotência: OK. Sem treino neural.';
   const g=receipt.project.fases[0].mapa,ctx=changes.getContext('2d');ctx.fillStyle='#101925';ctx.fillRect(0,0,480,120);for(let y=0;y<6;y++)for(let x=0;x<24;x++){ctx.fillStyle=color[g[y][x]]||'#152633';ctx.fillRect(x*20+1,y*20+1,18,18);}changes.hidden=false;
  }
  perform('Usar projeto atual como base',()=>{baseline=project().fases[0].mapa.slice();receipt=null;return 'Base capturada sem alterar o projeto.';});
  perform('Testar e aprender receita',()=>{ref=capture();recipe=readRecipe();baseline=baseline||project().fases[0].mapa.slice();receipt=C.proof(baseline,recipe,ref,{motor:globalThis.Motor,audit:globalThis.PlayerGameplayAudit,smoke:globalThis.PlayerGameplaySmoke});summarize();return receipt.learned?'Receita comprovada em teste nativo limitado; pronta para aplicar em cópia.':'Não comprovada. Revise componentes, referência e evento.';});
  perform('Aplicar receita comprovada ao rascunho atual',()=>{if(!receipt?.learned)throw Error('Comprove primeiro.');const current=project().fases[0].mapa;if(JSON.stringify(current)!==JSON.stringify(baseline))throw Error('Rascunho divergiu da base provada. Capture a base atual e teste novamente.');applyDesign(receipt.project);return 'Grade e regras aplicadas ao rascunho. Abra Mesa 2D ou Testar.';});
  perform('Jogar cópia gerada',()=>{if(!receipt?.learned)throw Error('Comprove primeiro.');launch(play,status,clone(receipt.project));return 'Executando cópia no motor PLAYER.';});
  perform('Baixar receita comprovada',()=>{if(!receipt?.learned)throw Error('Comprove primeiro.');download('player-design-receita.json',JSON.stringify(receipt.recipe,null,2),'application/json');return 'Receita reutilizável; não contém fotos nem caminhos.';});
  perform('Baixar recibo técnico',()=>{if(!receipt)throw Error('Teste primeiro.');const {project,...publicReceipt}=receipt;download('player-design-recibo.json',JSON.stringify(publicReceipt,null,2),'application/json');return 'Recibo local, sem foto e sem mapa integral.';});
  perform('Baixar projeto 2D editável',()=>{if(!receipt?.learned)throw Error('Comprove primeiro.');download('player-design-projeto.json',JSON.stringify(receipt.project,null,2),'application/json');return 'Projeto 2D nativo em JSON.';});
  perform('Ir à Mesa 2D',()=>{location.hash='#5';});
  for(const e of [title,permission,mark,coords,ev,count,lives,time])e.addEventListener('input',()=>{receipt=null;result.textContent='Alterações pendentes: comprove novamente.';changes.hidden=true;});
  window.PlayerMotrizContour?.attach(host,{readGrid:parseGrid});bar.append(host);try{paint();summarize();}catch(e){message.textContent=e.message;}
 }
 window.playerDesignLab={ids,attach,validateRules:(r,g)=>C.inputRules(r,g)};
})();
