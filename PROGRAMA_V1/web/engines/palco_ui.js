'use strict';
(()=>{
 const themes={
  atlas_r7:['efc58d','Biblioteca','Escolha uma experiência. Use Acervo para trocar de jogo.'],
  oficina:['9adbc6','Oficina','Pesquise uma ficha e abra um dos jogos próprios.'],
  cain_atlas:['f5c684','Oficina de mundos','Escolha uma ficha e um desafio. Use o controle de movimento para explorar.'],
  ferro:['efbd81','Ferro e Bruma','Mova com WASD. Ataque com J, defenda com K e esquive com Espaço.'],
  campanhas:['96daca','Cartas da maré','Escolha um caminho e acompanhe as provisões antes de avançar.'],
  casas:['ecc394','Nove Casas','Monte a formação nas duas fileiras azuis. Use Sugestão para experimentar uma equipe.'],
  veu:['aebff1','Véu da cidade','Toque numa casa vizinha para se deslocar. Espere para evitar uma patrulha.'],
  retorno:['9ad9ca','Linha de Retorno','Procure suprimentos e alcance a saída antes de perder a carga.'],
  enigmas:['acd9e8','Casa dos enigmas','Confira a regra do tabuleiro. Desfazer permite experimentar outra jogada.'],
  cronicas:['e8be95','Cartas de Véspera','Leia a cena e escolha uma resposta. Suas decisões mudam o desfecho.'],
  mares:['a7c9ff','Oito marés','Arraste para pilotar. Use Pulso quando os projéteis fecharem a passagem.'],
  inspirados:['eaca91','Sinos do poente','Alterne entre Rosácea das Marés e Vigília das Cinzas na barra superior.'],
  estuario:['a1e4d3','Cartas do Estuário','Selecione uma casa com ponto dourado e confirme a ação. Explore a névoa, funde portos vizinhos e produza nos portos azuis. Para retomar um porto rubro vizinho reúna três guardas. Os rubros crescem a cada três turnos ou cinco no Cerco.'],
  vale:['9adbc6','A Guarda do Vale','Escolha um losango para avançar até duas casas. O ataque é automático, inclusive através de terreno difícil. Manter posição ataca ou cura 2 se não houver alvo. Elimine todos os invasores antes de terminar a última rodada.'],
  vigilia:['91e5d1','Vigília Boreal','Use 1, 2 ou 3 para entrar no abrigo azul antes do impacto. J ataca, K cura e revive por duas energias. Ataquem juntos no último terço da onda para ganhar bônus.'],
  orla:['ebbf86','Orla de Âmbar','1 corta, 2 lança magia, 3 protege a dupla e 4 cura e revive. A magia da fraqueza interrompe o ataque. Corte e barreira geram energia.'],
  sal:['ebbf86','Sal da Lua','1 corta, 2 defende e 3 aplica golpe forte. Use P para pausar. Defenda abaixo de 0,7 segundo.'],
  margens:['f1bc83','Duas Margens','Responda com 1 ou 2. Voltar desfaz a resposta. Desative efeitos para imobilizar os retratos.'],
  ramal:['f1c080','O Último Ramal','Escolha uma resposta ou pressione 1, 2 ou 3. Voltar refaz a última escolha. Desative os efeitos para manter os retratos imóveis.'],
  mare:['f3c380','A Casa das Marés','Investigue os pontos numerados. Selecione um objeto da bolsa e depois um ponto. Clique de novo no objeto para guardá-lo. A pista fica mais explícita a cada pedido.'],
  ilha:['ffd295','Ilha do Vento','O triângulo indica sua posição. O anel azul é a zona segura. Gire a câmera para colocar o rival à frente e segure Disparar.'],
  asa:['f4c68e','Asa de Cobre','Arraste para pilotar ou use as setas. O disparo é automático. Use Pulso para limpar a tela e ativar o escudo.'],
  farol:['9adfd5','Farol de Sal','Mova com WASD ou com o disco. Arraste a mira sobre os drones e dispare.']
 };
 const id=location.pathname.split('/').pop().split('.')[0],theme=themes[id];if(!theme)return;
 const root=document.documentElement,host=document.querySelector(id==='mares'?'aside':id==='campanhas'?'nav':'header')||document.body;
 const trigger=document.createElement('button'),panel=document.createElement('dialog');
 trigger.type='button';trigger.className='pl-options';trigger.title='Ajustes de tela';trigger.setAttribute('aria-label',trigger.title);
 trigger.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 6h5m4 0h11M2 17h11m4 0h5"/><circle cx="9" cy="6" r="2.5"/><circle cx="15" cy="17" r="2.5"/></svg>';
 host.append(trigger);panel.id='pl-settings';
 panel.innerHTML='<small>PLAYER　 /　 AJUSTES</small><h2></h2><p></p><button id="pl-large">Texto maior</button><button id="pl-motion">Efeitos de interface</button><button id="pl-style">Visual renovado</button><button id="pl-done">Voltar ao jogo</button>';
 panel.querySelector('h2').textContent=theme[1];panel.querySelector('p').textContent=theme[2];document.body.append(panel);
 const opts={large:false,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,style:true};
 try{Object.assign(opts,JSON.parse(localStorage.getItem('player.palco.v1')))}catch{}
 const rgb=parseInt(theme[0],16);
 function layout(){
  const d=consoleFit({width:innerWidth,height:innerHeight,large:+opts.large,rgb});
  root.dataset.palco=opts.style?id:'classic';root.classList.toggle('pl-large',opts.large);
  root.classList.toggle('pl-still',!opts.motion);
  for(const [key,val] of Object.entries({accent:'#'+theme[0],ink:d.ink,size:d.size+'px',gap:d.gap+'px'}))root.style.setProperty('--pl-'+key,val);
  for(const k in opts)panel.querySelector('#pl-'+k)?.setAttribute('aria-pressed',String(opts[k]));
 }
 for(const key of Object.keys(opts))panel.querySelector('#pl-'+key).onclick=()=>{
  opts[key]=!opts[key];layout();try{localStorage.setItem('player.palco.v1',JSON.stringify(opts))}catch{}
 };
 trigger.onclick=()=>{if(id==='ferro'&&document.querySelector('#intro').hidden)document.querySelector('#pause').click();panel.showModal()};
 panel.querySelector('#pl-done').onclick=()=>panel.close();
 panel.addEventListener('keydown',e=>e.stopPropagation());
 layout();addEventListener('resize',layout);
 const icons={reset:'↻',restart:'↻',undo:'↶',retry:'↻',play:'▶',go:'▶',start:'▶',full:'⛶',next:'→',hint:'◇',reload:'↻',wait:'◷',inspect:'⌕',fire:'◎',hit:'✦',pulse:'◉',guard:'◈',save:'↓',jump:'↑'};
 for(const [key,glyph] of Object.entries(icons)){
  const b=document.querySelector('button#'+key);if(b)b.dataset.plIcon=glyph;
 }
 let last=0,load=0;
 function burst(x,y,radius){
  if(!opts.motion||!opts.style||panel.open||performance.now()-last<105)return;
  last=performance.now();const box=document.createElement('div');box.className='pl-fx';
  box.style.left=x+'px';box.style.top=y+'px';box.setAttribute('aria-hidden','true');
  const f=phase=>feedbackBurst({phase,radius,reduced:0,load}).points;
  const a=f(.35),b=f(1);document.body.append(box);
  b.forEach((p,i)=>{
   const dot=document.createElement('i');box.append(dot);
   const at=v=>'translate('+v.x+'px,'+v.y+'px)';
   dot.animate([{opacity:.8,transform:'scale(.5)'},{opacity:a[i].alpha,transform:at(a[i]),offset:.35},{opacity:p.alpha,transform:at(p)}],340);
  });
  requestAnimationFrame(()=>{load=Math.min(1,Math.max(0,(performance.now()-last-16)/54))});
  setTimeout(()=>box.remove(),370);
 }
 window.Palco={burst,get motion(){return opts.motion}};
 document.addEventListener('click',e=>{
  const b=e.target.closest('button:not(:disabled),#board [role=button],#map canvas,#field');
  if(!b||b.closest('dialog')||b===trigger)return;
  const r=b.getBoundingClientRect();burst(e.detail?e.clientX:r.x+r.width/2,e.detail?e.clientY:r.y+r.height/2,29);
 },true);
 const note=document.querySelector('#note,#status,#msg,#info,#progress,#score,#message,#end');
 if(note){
  let prev='',time=0;
  new MutationObserver(()=>{
   const text=note.textContent.trim();if(!text||text===prev||!opts.style||!opts.motion)return;
   prev=text;if(performance.now()-time<600)return;
   time=performance.now();note.animate([{boxShadow:'inset 3px 0 var(--pl-accent)'},{boxShadow:'inset 0 0 transparent'}],480);
   if(/vitória|venceu|conclu|sucesso|resgat/i.test(text)){const r=note.getBoundingClientRect();burst(r.x+r.width/2,r.y,65)}
  }).observe(note,{childList:true,subtree:true,characterData:true});
 }
})();
