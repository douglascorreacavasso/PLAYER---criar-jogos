'use strict';
const categories=[['Criar',1,6,'◇'],['Física e arte 3D',7,12,'◫'],['Mimetismo',13,18,'◈'],['Mundo e exportação',19,24,'◉'],['Qualidade e teste',25,30,'▣'],['Integrações e aulas',31,36,'▤'],['Motores IA',37,42,'✦']];
categories.push(['Sistemas de jogo',43,48,'◇'],['Produção e testes',49,54,'✦']);titles.push(...PlayerExpansion.names);
let viewMode='pc',current=35;
const shell=document.querySelector('#shell');
function route(){const m=/^#([1-9]\d*)$/.exec(location.hash),i=m?Number(m[1]):35;return Number.isInteger(i)&&i>=1&&i<=titles.length?i:35}
function go(i){if(Number.isInteger(i)&&i>=1&&i<=titles.length){closePopup();location.hash='#'+i;if(current===i)render();}}
function closePopup(){document.querySelector('dialog[open]')?.close()}
function rail(){
 return '<aside class="rail" aria-label="Categorias">'+categories.map(([name,a,b,icon],j)=>'<button type="button" data-ui="group-'+j+'" aria-label="Mesas '+a+' a '+b+': '+name+'"><span class="ico" aria-hidden="true">'+icon+'</span>'+['Criar','Arte/3D','Mimetismo','Mundo','Qualidade','Aulas','IA','Sistemas','Produção'][j]+'</button>').join('')+'<button type="button" class="bottom" data-ui="all"><span class="ico">☰</span>'+titles.length+' mesas</button></aside>';
}
function modeButtons(){return '<div class="mode" aria-label="Prévia de dispositivos"><button type="button" class="btn" data-ui="pc" aria-pressed="'+(viewMode==='pc')+'">PC</button><button type="button" class="btn" data-ui="cell" aria-pressed="'+(viewMode==='cell')+'">Celular</button></div>'}
function header(){return '<header class="top"><a href="#35" class="mark"><img src="logo.svg" alt="">PLAYER</a><span class="project">Meu jogo novo</span><div class="header-tools"><a class="btn c" href="#35">⌂ Início</a><button type="button" class="btn manual" data-ui="manual">▤ Manual</button><a class="btn aulas" href="#35" data-ui="aulas">⚡ Aulas</a><a class="btn" href="#35" data-ui="tutorial">◉ Tutorial</a><button type="button" class="btn" data-ui="save">▣ Salvar rascunho</button><button type="button" class="btn v" data-ui="test">▶ Testar</button>'+modeButtons()+'</div></header>'}
function htmlStage(i){
 const plan=page(i);
 return '<section class="stage screen-'+i+'" aria-label="Conteúdo da mesa" style="grid-template-columns:'+plan.cols+';grid-template-rows:'+plan.rows+'">'+plan.children.map(p=>p.place?p.html.replace('<section class="panel','<section style="grid-area:'+p.place+'" class="panel'):p.html).join('')+'</section>';
}
function render(){
 current=route();
 shell.innerHTML='<div class="app '+(viewMode==='cell'?'phase-mobile':'')+'">'+header()+rail()+
 '<main class="work"><div class="screen-label"><strong>'+String(current).padStart(2,'0')+'. '+titles[current-1]+'</strong><span class="workspace-section">'+categories.find(([name,a,b])=>current>=a&&current<=b)[0]+'</span>'+((current>=36)?tag('LAB','news'):'')+
 '<span class="status">'+tag(current>42?'Rascunho local · prévia':'Prévia visual · sem motor ou telemetria','wait')+'</span></div>'+htmlStage(current)+'</main></div>';
 if(current>42)PlayerExpansion.attach(current,document.querySelector('.exp-host'));
 for(const [j,c] of categories.entries())document.querySelector('[data-ui="group-'+j+'"]')?.classList.toggle('exp-active',current>=c[1]&&current<=c[2]);
 if(current===2)installSketch();
 if(current===4)installPaint();
 updateMode();window.playerDraft?.render(current);
}
function node(tag,t=''){const e=document.createElement(tag);e.textContent=t;return e}
function popup(title,help=false){
 closePopup();
 const d=node('dialog');d.className=help?'help':'drawer';
 d.append(node('h2',title));
 const shut=node('button','Fechar');shut.type='button';shut.className='btn';shut.onclick=()=>d.close();d.append(shut);
 d.onclose=()=>d.remove();document.body.append(d);d.showModal();return d;
}
function drawer(group=undefined){
 const a=group===undefined?1:categories[group][1],b=group===undefined?titles.length:categories[group][2];
 const label=group===undefined?'Índice das '+titles.length+' mesas':categories[group][0];const d=popup(label);
 const srch=node('input');srch.type='search';srch.placeholder='Filtrar pelo título ou número';srch.setAttribute('aria-label','Pesquisar mesas');
 const items=node('div');items.className='gallery';items.setAttribute('role','list');
 for(let i=a;i<=b;i++){const j=node('a',String(i).padStart(2,'0')+'. '+titles[i-1]);j.href='#'+i;j.className='card';j.setAttribute('role','listitem');if(i===current)j.classList.add('sel');j.onclick=()=>{d.close();if(i===current)render()};items.append(j);}
 srch.oninput=()=>{for(const a of items.children)a.classList.toggle('hide',!a.textContent.toLocaleLowerCase('pt-BR').includes(srch.value.toLocaleLowerCase('pt-BR').trim()));};
 d.append(srch,items);srch.focus();
}
function manual(){
 const d=popup('Manual do candidato PLAYER',true);
 d.append(node('p','Explore as 54 mesas. As mesas 43–54 são rascunhos de interface locais; não alteram o jogo nem motores. Início, Aulas e Tutorial vão para a Central (35). O seletor PC / Celular muda o foco do quadro #29. F5 inicia o teste 2D nativo quando a cópia está instalada ao lado do núcleo oficial.'));
 d.append(node('p','Os controles de demonstração podem ser manipulados sem iniciar motores. O motor 2D e as funções listadas na faixa Projeto 2D estão ligados; 3D/IA/telemetria/mercado do candidato não estão conectados.'));
 const link=node('a','Abrir PLAYER oficial separado');link.href='../index.html';link.className='btn';d.append(link,node('p','Quando esta pasta está no checkout oficial conforme o manual, o link abre a entrada original. Não substitui seus modos e projetos legados.'));
}
function save(){
 if(current>42){PlayerExpansion.download(current);return;}
 const d=popup('Salvar rascunho desta prévia',true);
 const out={schema:'player.visual-board/1',mesa:current,modo:viewMode,preview:true,sem_jogo:true,
 controles:[...document.querySelectorAll('input.knob')].map(x=>({rotulo:x.getAttribute('aria-label'),valor:x.valueAsNumber}))};
 const obj=URL.createObjectURL(new Blob([JSON.stringify(out,null,2)],{type:'application/json'}));
 const a=node('a','Baixar rascunho visual JSON');a.href=obj;a.download='player-rascunho-visual.json';a.className='btn c';
 d.append(node('p','Inclui apenas mesa, modo e controles de demonstração. Não salva um jogo ou altera o projeto original.'),a);
 d.addEventListener('close',()=>URL.revokeObjectURL(obj),{once:true});
}
function updateMode(){
 for(const b of document.querySelectorAll('.mode .btn'))b.setAttribute('aria-pressed',String(b.dataset.ui===viewMode));
 document.querySelector('.app')?.classList.toggle('phase-mobile',viewMode==='cell');
 for(const d of document.querySelectorAll('[data-device]'))d.classList.toggle('device-active',d.dataset.device===viewMode);
}
function installSketch(){
 const host=document.querySelector('.screen-2 .canvas .inner');if(!host)return;
 host.style.position='relative';const c=document.createElement('canvas');c.width=900;c.height=300;c.className='sketch';c.setAttribute('aria-label','Rascunho local de traços');host.append(c);
 const ctx=c.getContext('2d');let active=false,last=null;window.playerDraft?.restoreCanvas(c,"sketch");
 const pos=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.x)/r.width*c.width,(e.clientY-r.y)/r.height*c.height]};
 c.onpointerdown=e=>{active=true;last=pos(e);c.setPointerCapture(e.pointerId)};
 c.onpointermove=e=>{if(!active)return;const p=pos(e);ctx.lineWidth=11;ctx.lineCap='round';const selected=document.querySelector('.screen-2 .panel [aria-pressed=true]')?.textContent;
 const color={'Chão':'#9ba5b3','Perigo':'#f5789e','Moeda':'#f8c867','Chegada':'#64dca1','Início':'#37dcf3','Inimigo':'#bb8cff'};
 ctx.globalCompositeOperation=selected==='Borracha'?'destination-out':'source-over';ctx.strokeStyle=color[selected]||'#44ddeb';ctx.beginPath();ctx.moveTo(...last);ctx.lineTo(...p);ctx.stroke();last=p;};
 c.onpointerup=c.onpointercancel=()=>{active=false;window.playerDraft?.captureCanvas(c,"sketch")};
}
function installPaint(){
 const host=document.querySelector('.pixel-surface');if(!host)return;const c=document.createElement('canvas');
 c.width=24;c.height=24;c.className='pixel-paint';c.setAttribute('aria-label','Sobreposição de pintura raster de demonstração');host.append(c);const ctx=c.getContext('2d');let active=false;window.playerDraft?.restoreCanvas(c,'pixel');
 const paint=e=>{const r=c.getBoundingClientRect(),selected=document.querySelector('.swatch[aria-pressed=true]');
  ctx.fillStyle=selected?.style.backgroundColor||'#44ddeb';ctx.fillRect(Math.max(0,Math.min(23,Math.floor((e.clientX-r.x)*24/r.width))),Math.max(0,Math.min(23,Math.floor((e.clientY-r.y)*24/r.height))),1,1)};
 c.onpointerdown=e=>{active=true;c.setPointerCapture(e.pointerId);paint(e)};c.onpointerup=c.onpointercancel=()=>{active=false;window.playerDraft?.captureCanvas(c,'pixel')};c.onpointermove=e=>{if(active)paint(e)};
}
document.addEventListener('click',e=>{
 const x=e.target.closest('[data-ui]');if(!x||x.disabled)return;const v=x.dataset.ui;
 if(v==='all')drawer();
 else if(/^group-[0-8]$/.test(v))drawer(Number(v.slice(-1)));
 else if(/^go-\d+$/.test(v))go(Number(v.slice(3)));
 else if(v==='test'){e.preventDefault();window.playerDraft?.requestPlay();go(29);}
 else if(v==='pc'||v==='cell'){viewMode=v;updateMode();}
 else if(v==='manual')manual();
 else if(v==='save')save();
 else if(v==='swatch'){for(const b of document.querySelectorAll('.swatch'))b.setAttribute('aria-pressed',String(b===x));}
 else if(v==='select'){
  const parent=x.closest('.panel');
  for(const b of parent?.querySelectorAll('[data-ui="select"]')||[])b.setAttribute('aria-pressed',String(b===x));
  x.classList.add('active-badge');
 }
});
document.addEventListener('input',e=>{
 if(e.target.matches('.knob')){const l=e.target.previousElementSibling?.querySelector('output');if(l)l.value=e.target.value;}
});
document.addEventListener('keydown',e=>{
 if(e.key==='F5'){e.preventDefault();window.playerDraft?.requestPlay();go(29);}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();drawer();}
});
window.addEventListener('hashchange',()=>{closePopup();render()});
render();
