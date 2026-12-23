'use strict';
(() => {
const d={name:'Meu jogo novo',goal:'Alcance a bandeira',grid:['........................','........................','........................','........................','.P........o.......F.....','########################'],sketch:null,pixel:null,frames:[],rules:null};
const pages=new Set([1,2,4,5,7,14,15,18,20,22,23,25,26,29,31,35,...window.playerF3.ids,...window.playerF4.ids,...window.playerF5.ids,...window.playerF6.ids]);
let hudPatch=null;
let active=null,pending=false,checkpoint=null;
const clone=x=>JSON.parse(JSON.stringify(x));
const on=(tag,text='')=>{const e=document.createElement(tag);e.textContent=text;return e;};
const action=(label,f)=>{const b=on('button',label);b.type='button';b.className='btn';b.onclick=f;return b;};
const record=()=>clone(d);
const imgOk=x=>typeof x==='string'&&x.length<300000&&/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(x);
function project(){
 const p={nome:d.name,dimensao:d.frames.length?'pixel':'2d',genero:'plataforma',tile:32,faseAtual:0,fases:[{nome:d.goal,mapa:d.grid.slice()}]};
 if(hudPatch)p.hud=clone(hudPatch);
 if(d.rules)p.regras=clone(d.rules);
 if(d.frames.length)p.sprites={jogador:{fps:8,quadros:{parado:d.frames,andar:d.frames}}};
 return p;
}
const native=()=>globalThis.Motor&&globalThis.PlayerGameplayAudit&&globalThis.PlayerGameplaySmoke&&globalThis.PlayerGameExport;
function check(){if(!native())throw Error('Núcleo oficial ausente. Abra pelo checkout indicado.');return PlayerGameplayAudit.inspect(project());}
function replaceGrid(g,r=d.rules){if(!Array.isArray(g)||g.length!==6||g.some(r=>typeof r!=='string'||r.length!==24||/[^.#oPF^]/.test(r)))throw Error('Use uma grade 24 × 6 e apenas . # o P F ^');const valid=r===null||r===undefined?null:window.playerDesignLab.validateRules(r,g);d.grid=g.slice();d.rules=valid;}
function restore(data){
 if(!data||typeof data!=='object'||typeof data.name!=='string'||data.name.length>80||!data.name.trim()||typeof data.goal!=='string'||data.goal.length>140||
 !Array.isArray(data.frames)||data.frames.length>8||!data.frames.every(imgOk)||[data.sketch,data.pixel].some(x=>x!==null&&!imgOk(x)))throw Error('Checkpoint incompatível');
 replaceGrid(data.grid,data.rules??null);for(const k of ['name','goal','frames','sketch','pixel'])d[k]=clone(data[k]);
}
function download(filename,contents,type){const a=on('a');const u=URL.createObjectURL(new Blob([contents],{type}));a.href=u;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);}
function stop(){window.playerF6.stop();window.playerF4.stop();if(active){active.parar();active=null;}}
function visualTitle(){const title=document.querySelector('.project');if(title)title.textContent=d.name;}
function launch(host,status,p=null){
 stop();const valid=p?PlayerGameplayAudit.inspect(p):check();if(!valid.ok)throw Error(valid.errors.join('; '));
 host.replaceChildren();const c=on('canvas');c.width=768;c.height=230;c.tabIndex=0;c.setAttribute('aria-label','Jogo 2D executando no motor PLAYER');
 active=Motor.criar(c,p||project(),{semSom:true,aoFim:r=>{status.textContent=(r.venceu?'Vitória':'Fim')+' · '+r.motivo;}});
 const row=on('div');row.className='real-controls';
 const prefs=window.playerF6.touch();
 const keys=[['esq','← Esquerda'],['dir','→ Direita'],['pulo','Pular']];if(prefs.layout==='jump-left')keys.unshift(keys.pop());
 for(const [k,label] of keys){
  const b=action(label,()=>{});b.style.touchAction='none';if(prefs.size)b.style.minHeight=prefs.size+'px';
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);active?.pressionar(k,true);};
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>active?.pressionar(k,false);row.append(b);
 }
 row.append(action('Pausar / retomar',()=>{if(active)active.estado.pausa=!active.estado.pausa;}),action('Parar jogo',()=>{stop();status.textContent='Parado';}));host.append(c,row);
 status.textContent='Jogando · motor 2D nativo · setas ou botões de toque';
 active.iniciar();c.focus();
}
function applySketch(){
 const c=document.querySelector('canvas.sketch');if(!c)throw Error('Abra a Mesa Desenhar');
 const im=c.getContext('2d').getImageData(0,0,c.width,c.height),target={'#9ba5b3':'#','#f5789e':'^','#f8c867':'o','#64dca1':'F','#37dcf3':'P'};
 const rows=d.grid.map(r=>r.split('').map(x=>x==='P'||x==='F'?'.':x));const found={P:null,F:null};let edits=0;
 for(let y=0;y<6;y++)for(let x=0;x<24;x++){
  const tally={};
  for(let v=Math.floor(y*c.height/6);v<(y+1)*c.height/6;v+=2)for(let u=Math.floor(x*c.width/24);u<(x+1)*c.width/24;u+=2){
   const k=(v*c.width+u)*4;if(im.data[k+3]<200)continue;
   const hex='#'+Array.from(im.data.slice(k,k+3)).map(q=>q.toString(16).padStart(2,'0')).join('');const code=target[hex];if(code)tally[code]=(tally[code]||0)+1;
  }
  const top=Object.keys(tally).sort((a,b)=>tally[b]-tally[a])[0];if(!top)continue;
  if(top==='P'||top==='F')found[top]=[x,y];else rows[y][x]=top;
  edits++;
 }
 if(!edits)throw Error('Nenhum traço reconhecido. Escolha Chão, Perigo, Moeda, Início ou Chegada antes de desenhar.');
 for(const key of ['P','F']){
  const old=d.grid.findIndex(r=>r.includes(key));const [x,y]=found[key]||[d.grid[old]?.indexOf(key)??-1,old];
  if(x>=0&&y>=0)rows[y][x]=key;
 }
 replaceGrid(rows.map(r=>r.join('')));return edits;
}
function render(id,open=false){
 stop();visualTitle();if(!pages.has(id))return;
 const work=document.querySelector('.work'), stage=work?.querySelector('.stage');if(!stage)return;
 if(id===29&&pending)open=true;
 const drawer=on('aside');drawer.className='operate-drawer';drawer.hidden=!open;drawer.id='operate-drawer';
 drawer.setAttribute('aria-label','Operação local da mesa');
 const toggle=action('Operar',()=>{drawer.hidden=!drawer.hidden;toggle.setAttribute('aria-expanded',String(!drawer.hidden));if(drawer.hidden){stop();drawer.querySelector('.real-game')?.replaceChildren();}else drawer.querySelector('button')?.focus();});
 toggle.className='btn operate-toggle';toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-controls',drawer.id);
 work.querySelector('.screen-label').append(toggle);
 const close=action('Fechar operação',()=>toggle.click());close.className='btn operate-close';
 drawer.append(close);
 const bar=on('section');bar.className='real-work';bar.setAttribute('aria-label','Projeto 2D funcional');
 const status=on('p',native()?'Projeto candidato local · original intacto':'Abra ao lado dos motores oficiais para executar.');
 status.className='real-status';status.setAttribute('role','status');
 const run=(label,fn)=>bar.append(action(label,async()=>{try{const s=await fn();if(typeof s==='string')status.textContent=s;}catch(e){status.textContent=e.message;}}));
 const jump=(label,i)=>run(label,()=>go(i));
 if(id===35){jump('Começar: História e regras',1);jump('Aula prática pixel',4);jump('Tutorial de teste 2D',29);}
 if(id===1){const n=on('input'),g=on('input');n.value=d.name;g.value=d.goal;n.maxLength=80;g.maxLength=140;n.setAttribute('aria-label','Título do jogo');g.setAttribute('aria-label','Objetivo narrativo');bar.append(n,g);run('Guardar história',()=>{if(!n.value.trim())throw Error('Defina um título');d.name=n.value.trim();d.goal=g.value.trim();visualTitle();return 'Título e objetivo guardados neste rascunho.';});jump('Ir para Desenhar',2);}
 if(id===2){run('Aplicar traços à grade',()=>applySketch()+' células interpretadas no rascunho; confira na Mesa 2D.');jump('Revisar na Mesa 2D',5);}
 if([5,25].includes(id)){
  const ta=on('textarea');ta.rows=6;ta.cols=26;ta.value=d.grid.join('\n');ta.setAttribute('aria-label','Grade 24 por 6');bar.append(ta,on('small','P início · F chegada · # sólido · o moeda · ^ perigo · . vazio'));
  run('Aplicar grade',()=>{replaceGrid(ta.value.trimEnd().split(/\r?\n/));const r=check();return r.ok?'Grade aprovada na inspeção estrutural.':r.errors.join('; ');});jump('Executar jogo 2D',29);
 }
 if(id===4){run('Guardar quadro pixel',()=>{const c=document.querySelector('canvas.pixel-paint');if(!c||!c.getContext('2d').getImageData(0,0,24,24).data.some((x,i)=>i%4===3&&x))throw Error('Pinte pelo menos um pixel primeiro');if(d.frames.length>=8)throw Error('Limite de oito quadros');d.frames.push(c.toDataURL());return d.frames.length+' quadro(s) no rascunho.';});jump('Montar animação',15);}
 if(id===15){const still=on('img');still.alt='Primeiro quadro desenhado';still.className='real-pixel';if(d.frames[0]){still.src=d.frames[0];bar.append(still);}run('Validar quadros do jogador',()=>{if(d.frames.length<2)throw Error('Guarde pelo menos dois quadros na Mesa Pixel');return 'Quadros válidos; o motor 2D recebe a sequência em tempo de execução.';});jump('Testar animação no jogo',29);}
 if(id===7){run('Medir diferença entre dois quadros',async()=>{if(d.frames.length<2)throw Error('Pinte e guarde dois quadros na Mesa Pixel');const c=on('canvas');c.width=c.height=24;const ctx=c.getContext('2d'),buf=[];for(const url of d.frames.slice(-2)){const i=new Image();i.src=url;await i.decode();ctx.clearRect(0,0,24,24);ctx.drawImage(i,0,0);buf.push(ctx.getImageData(0,0,24,24).data);}const r=PlayerMotionEngine.compare(buf[0],buf[1],24,24);return (r.fraction*100).toFixed(2)+'% de pixels mudaram; '+r.regions.length+' regiões. Medição da fixture, não telemetria de motor.';});}
 if(id===14){run('Comparar duas artes sintéticas',()=>{
  const w=16,h=16,a=new Uint8ClampedArray(w*h*4),b=new Uint8ClampedArray(a.length);
  for(let k=0;k<a.length;k+=4){a[k+3]=b[k+3]=255;}
  for(let y=5;y<9;y++)for(let x=3;x<7;x++)for(let c=0;c<3;c++){a[(y*w+x)*4+c]=220;b[(y*w+x+2)*4+c]=220;}
  const same=PlayerSimilarityEngine.compare(a,a,w,h),r=PlayerSimilarityEngine.compare(a,b,w,h);
  if(same.changedFraction!==0||r.changedFraction!==16/256)throw Error('Prova de comparação divergente');
  return 'Comparador nativo · '+(r.changedFraction*100).toFixed(2)+'% alterados em grade 16×16; controle idêntico 0%. Arte da prévia não foi analisada.';
 });}
 if(id===20){run('Testar contato com parede estática',()=>{
  const body={min:[0,0,0],max:[1,1,1]}, wall={min:[3,-1,-1],max:[4,2,2]}, before=JSON.stringify(body);
  const r=PlayerSolidContact.move(body,[wall],[5,0,0]), free=PlayerSolidContact.move(body,[],[5,0,0]);
  if(!r.blocked||free.blocked||r.contacts.length!==1||Math.abs(r.actual[0]-2)>1e-4||JSON.stringify(body)!==before)throw Error('Prova de contato divergente');
  return 'Motor de contato nativo · bloqueado em '+r.actual[0].toFixed(2)+' u de 5,00 u · 1 contato · controle livre percorreu 5,00 u. Só caixas AABB.';
 });}
 if(id===26){run('Provar receita regional em cópia',()=>{
  const phase={mapa:['..','##']},before=JSON.stringify(phase);
  const r=PlayerTextureRegion.change(PlayerTexture,phase,{type:'2d',x0:0,y0:1,x1:1,y1:1},4);
  if(r.count!==2||JSON.stringify(phase)!==before||Object.values(r.result.texturasCells).some(x=>x.recipe.level!==4))throw Error('Prova regional divergente');
  return 'Motor regional nativo · 2 células com receita procedural N4 em cópia · original preservado · não é render N10.';
 });}
 if(id===18){run('Rodar QA nativo',()=>{check();const o=PlayerGameplaySmoke.run(Motor,PlayerGameplayAudit,project(),0,{steps:900});return o.status+' · '+o.runs.map(x=>x.policy+': '+x.status+' ('+x.steps+')').join(' / ')+' · não prova todas as rotas.';});}
 if(id===22){
  run('Criar checkpoint local',()=>{checkpoint=record();return 'Checkpoint em memória da sessão; use baixar para conservar.';});
  run('Restaurar checkpoint',()=>{if(!checkpoint)throw Error('Crie um checkpoint nesta sessão');restore(checkpoint);visualTitle();return 'Rascunho restaurado. Nenhum projeto original alterado.';});
  run('Baixar checkpoint',()=>download('player-checkpoint.json',JSON.stringify({schema:'player.rip42.checkpoint/1',data:record()}),'application/json'));
  const fi=on('input');fi.type='file';fi.accept='.json,application/json';fi.setAttribute('aria-label','Abrir checkpoint local');bar.append(fi);
  run('Abrir checkpoint selecionado',async()=>{const f=fi.files[0];if(!f||f.size>3_000_000)throw Error('Escolha um JSON de até 3 MB.');const j=JSON.parse(await f.text());if(j?.schema!=='player.rip42.checkpoint/1')throw Error('Tipo de checkpoint incompatível');restore(j.data);visualTitle();return 'Checkpoint importado; preserve o arquivo original.';});
 }
 if(id===23){run('Exportar jogo 2D HTML',async()=>{const inspected=check();if(!inspected.ok)throw Error(inspected.errors.join('; '));const p=project(),files={};for(const name of PlayerGameExport.required(p)){if(!['texturas_core.js','hud.js','blocos_run.js','motor.js'].includes(name))throw Error('Motor não autorizado no export 2D.');const r=await fetch('../'+name,{credentials:'omit'});if(!r.ok)throw Error('Arquivo do motor indisponível');files[name]=await r.text();}const out=PlayerGameExport.build(p,files,{audit:PlayerGameplayAudit});download('meu-jogo-player.html',out.html,'text/html');return 'HTML 2D exportado com o motor nativo. Sem EXE/APK.';});}
 if([29,39].includes(id)){const link=on('a','Abrir bancada Celular 3D');link.href='../mobile-lab/index.html';link.className='btn';link.addEventListener('click',()=>{try{sessionStorage.setItem('player.mobile.draft.v1',JSON.stringify(project()));}catch(e){status.textContent='Não foi possível transferir o rascunho; a bancada abre com a fixture.';}});bar.append(link);}
 if(id===29){const host=on('div');host.className='real-game';run('Jogar neste painel',()=>launch(host,status));bar.append(host);if(pending){pending=false;try{launch(host,status);}catch(e){status.textContent=e.message;}}}
 if([19,21,30].includes(id)){const a=on('a','Abrir bancada de animação Dungeon (RIP)');a.href='../dungeon-bridge/index.html';a.className='btn';bar.append(a);}
 if(id===31){const a=on('a','Abrir ponte oficial Studio Games');a.href='../studio-bridge.html';a.className='btn';bar.append(a);}
 window.playerF6.attach(id,{bar,run,on,status,launch,download,jump});
 window.playerF5.attach(id,{bar,run,on,status,download});
 window.playerF4.attach(id,{bar,run,on,project,status,launch,download});
 window.playerF3.attach(id,{bar,run,on,project,download,jump,setHud:patch=>{hudPatch=clone(patch);}});
 window.playerDesignLab?.attach(id,{bar,run,on,project,download,jump,launch,status,applyDesign:p=>{const valid=PlayerGameplayAudit.inspect(p);if(!valid.ok)throw Error(valid.errors.join('; '));replaceGrid(p.fases[0].mapa,p.regras);}});
 bar.append(status);drawer.append(bar);work.append(drawer);
}
window.playerDraft={getProjectSnapshot:()=>clone(project()),applyCreator:p=>{if(!PlayerGameplayAudit.inspect(p).ok)throw Error("Projeto inválido");replaceGrid(p.fases[0].mapa,p.regras??null);},supported:i=>pages.has(i),requestPlay:()=>{pending=true;},render,captureCanvas:(c,k)=>{d[k]=c.toDataURL();},restoreCanvas:(c,k)=>{if(!d[k])return;const i=new Image();i.onload=()=>{if(c.isConnected)c.getContext('2d').drawImage(i,0,0);};i.src=d[k];}};
addEventListener('pagehide',stop);window.dispatchEvent(new Event('hashchange'));
})();

