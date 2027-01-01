'use strict';
(() => {
 const $=id=>document.getElementById(id),R=PlayerGenreRules, catalog=R.catalog;
 let id='WEB-014',mode=0,game,tool='road',started=false,zero=0,raf=0,board,metrics,lastStatus='';
 const SOURCES={
  'WEB-014':[['Paradox — Economia e produção','https://www.paradoxinteractive.com/games/cities-skylines-ii/features/economy-production'],['Paradox — Zonas e edifícios','https://www.paradoxinteractive.com/games/cities-skylines-ii/features/zones-signature-buildings'],['Paradox — Serviços urbanos','https://www.paradoxinteractive.com/games/cities-skylines-ii/features/city-services-districts-policies']],
  'WEB-016':[['Wube — Cadeia de produção e logística','https://factorio.com/blog/post/fff-284'],['Wube — Capacidade e bloqueio de saída','https://www.factorio.com/blog/post/fff-148'],['Wube — Gargalos e taxas de transporte','https://www.factorio.com/blog/post/fff-309']],
  'WEB-028':[['StepMania — regras de julgamento por tempo (upstream)','https://github.com/stepmania/stepmania/blob/5_1-new/src/Player.cpp'],['StepMania — representação de notas (upstream)','https://github.com/stepmania/stepmania/blob/5_1-new/src/NoteData.h'],['Godot — sincronização e relógios','https://docs.godotengine.org/en/4.5/tutorials/audio/sync_with_audio.html']]
 };
 const SETTINGS={
  'WEB-014':{description:'Planeje uma vila costeira com serviços, empregos e orçamento sustentável.',help:'Escolha o tipo de lote e clique na grade ao lado de uma rua ligada à entrada. Use Avançar dia para simular população, serviços e caixa. Remover é permitido somente em lotes vazios de moradores.',limits:'Modelo discreto de economia local: não simula tráfego individual, redes hidráulicas ou agentes urbanos em 3D.'},
  'WEB-016':{description:'Construa uma cadeia pequena de produção, distribua o fluxo e encontre gargalos.',help:'Use Ligar nas passagens compatíveis e melhore as capacidades. Avance turnos e leia os estoques, o fluxo e os bloqueios: duas unidades brutas produzem uma peça. O destino deve receber a meta antes do prazo.',limits:'Modelo de estoques e transferências discretas; não é simulação física de fábrica ou equipamento.'},
  'WEB-028':{description:'Treine sincronismo visual: pulse as teclas no momento em que a nota cruza a linha.',help:'Clique Iniciar. Use A, S, K e L ou os quatro botões. Notas alongadas devem ser mantidas até sua cauda; teclas simultâneas em vias distintas são permitidas. O relógio é independente da taxa de frames.',limits:'Exercício de ritmo visual e relógio monotônico. Não contém música, clipes, chart de terceiros nem sincronização de áudio real.'}
 };
 function elem(tag,text,parent,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;if(parent)parent.append(e);return e}
 function button(text,fn,parent,attrs={}){const b=elem('button',text,parent,attrs.primary?'primary':'');b.type='button';if(attrs.test)b.dataset.test=attrs.test;if(attrs.pressed!==undefined)b.setAttribute('aria-pressed',String(attrs.pressed));if(attrs.disabled)b.disabled=true;b.onclick=fn;return b}
 function metric(label,value){const m=elem('div',undefined,metrics,'metric');elem('span',label,m);elem('b',value,m)}
 function feedback(message,tone=''){lastStatus=message;$('feedback').className='status'+(tone?' '+tone:'');$('feedback').textContent=message}
 function refreshMetrics(s){
   metrics.replaceChildren();
   if(id==='WEB-014'){metric('Caixa',s.cash);metric('Dia',s.day+'/'+s.rule.days);metric('Moradores',s.report.activeResidents+'/'+s.rule.people);metric('Empregos preenchidos',s.report.employed+'/'+s.rule.jobs);metric('Serviços',s.report.serviceCapacity);metric('Dias estáveis',s.stable+'/2')}
   else if(id==='WEB-016'){metric('Orçamento',s.budget);metric('Turno',s.tick+'/'+s.goals.limit);metric('Entregas',s.delivered+'/'+s.goals.target);metric('Produzidas',s.converted);metric('Últimas entregas',s.last.delivered)}
   else {metric('Precisão',s.accuracy+'%');metric('Combo',s.combo);metric('Melhor',s.best);metric('Acertos',s.hits+'/'+s.notes.length);metric('Falhas',s.misses)}
   $('board').dataset.status=s.status;
 }
 function done(s){if(s.status==='won')feedback('Meta atingida! Recomece ou experimente outra variante.','good');else if(s.status==='lost')feedback('Meta não atingida: analise o estado e tente uma estratégia diferente.','bad')}
 function run(a){const r=game.act(a);if(id==='WEB-028')return r;render();feedback(r.ok?'Ação executada.':r.reason,r.ok?'':'bad');done(r.state);return r;}
 function city(s){
  const tools=elem('div',undefined,board,'tools');
  const names={road:'Rua',home:'Moradia',work:'Oficina',service:'Estação',remove:'Remover'};
  for(const [key,name] of Object.entries(names))button(key==='remove'?name:name+' '+s.cost[key],()=>{tool=key;render()},tools,{pressed:tool===key,test:'tool-'+key,disabled:s.status!=='running'});
  const grid=elem('div',undefined,board,'grid');grid.setAttribute('aria-label','Grade de planejamento');
  s.cells.forEach((c,i)=>{const b=button('',()=>run(tool==='remove'?{type:'remove',index:i}:{type:'build',index:i,building:tool}),grid,{test:'cell-'+i,disabled:s.status!=='running'});
   b.className='tile '+c.type+(c.type!=='empty'&&!s.report.connected[i]?' unlinked':'');b.title='Lote '+i+' • '+(names[c.type]||'vazio');
   b.setAttribute('aria-label',b.title);elem('b',i===12?'Entrada':(names[c.type]||'·'),b);if(c.type==='home')elem('span',c.people+'/6',b);if(c.type!=='empty')elem('small',s.report.connected[i]?'Ligado':'Isolado',b)
  });
  button('Avançar dia',()=>run({type:'turn'}),board,{primary:true,test:'turn',disabled:s.status!=='running'});
  elem('p','Capacidade: '+s.report.homeCapacity+' moradias • '+s.report.jobCapacity+' empregos • '+s.report.serviceCapacity+' serviços. Último dia: receitas '+s.last.tax+', manutenção '+s.last.upkeep+'.',board,'hint');
 }
 function automation(s){
  const nodes=elem('div',undefined,board,'nodegrid'),labels={source:'Coletor',p1:'Oficina norte',p2:'Oficina sul',target:'Destino'};
  for(const [key,n] of Object.entries(s.nodes)){const card=elem('div',undefined,nodes,'node');elem('b',labels[key],card);
   if(key==='p2'&&!s.goals.processorRate[1])elem('span','Desativada nesta variante.',card);
   else if(n.type==='source')elem('span','Material bruto: '+n.raw+'/'+n.cap,card);
   else if(n.type==='process'){elem('span','Bruto '+n.raw+'/'+n.cap,card);elem('span','Peças '+n.out+'/'+n.cap,card);}
   else elem('span','Peças a receber '+n.out+'/'+n.cap,card);
  }
  const controls=elem('div',undefined,board);
  s.edges.forEach(([from,to])=>{if((from==='p2'||to==='p2')&&!s.goals.processorRate[1])return;
    const edge=elem('div',undefined,controls,'edge'),e=s.links.find(x=>x.from===from&&x.to===to),f=s.last.flows.find(x=>x.from===from&&x.to===to);
    elem('b',labels[from]+' → '+labels[to]+(e?' • '+(f?.flow??0)+'/'+e.capacity:' • sem ligação'),edge);
    const bar=elem('div',undefined,edge);
    if(!e)button('Ligar (2)',()=>run({type:'link',from,to}),bar,{test:'link-'+from+'-'+to,disabled:s.status!=='running'});
    else{button('Melhorar (2)',()=>run({type:'upgrade',from,to}),bar,{test:'upgrade-'+from+'-'+to,disabled:e.capacity>=6||s.status!=='running'});button('Retirar',()=>run({type:'unlink',from,to}),bar,{disabled:s.status!=='running'});}
  });
  button('Avançar turno',()=>run({type:'turn'}),board,{primary:true,test:'turn',disabled:s.status!=='running'});
  elem('p',s.last.blocked.length?s.last.blocked.map(b=>labels[b.from]+' → '+labels[b.to]+': '+b.cause).join(' | '):'Nenhum gargalo detectado neste turno.',board,'hint');
  elem('p','Material conservado: '+s.generated+' bruto gerado; '+s.converted+' peças transformadas; '+s.delivered+' entregues.',board,'hint');
 }
 function rhythm(s){
  const c=elem('canvas',undefined,board,'rhythmcanvas');c.width=640;c.height=340;c.id='rhythm-canvas';c.setAttribute('aria-label','Quatro vias visuais de sincronismo');
  const keys=elem('div',undefined,board,'keys');['A','S','K','L'].forEach((k,i)=>{const b=button(k,()=>{},keys,{test:'lane-'+i});b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);rhythmInput('down',i)};b.onpointerup=e=>{e.preventDefault();rhythmInput('up',i)};b.onpointercancel=()=>rhythmInput('up',i);});
  button('Iniciar pulso',()=>{if(started)return;started=true;zero=performance.now();feedback('Use A, S, K e L quando a nota chegar à linha.');frame(zero);},board,{primary:true,test:'start'});
  elem('p','Sem áudio · Notas de 100/65 pontos conforme precisão · Meta '+s.rule.target+'%',board,'hint');
  draw(s);
 }
 function draw(s){const c=$('rhythm-canvas');if(!c)return;const ctx=c.getContext('2d'),colors=['#90def1','#f4ba81','#8de9b4','#e1a5dd'];
  ctx.fillStyle='#0b2229';ctx.fillRect(0,0,c.width,c.height);
  for(let i=0;i<4;i++){ctx.fillStyle='#1e3d44';ctx.fillRect(i*160+2,0,156,340);ctx.fillStyle=s.keys[i]?colors[i]:'#58787b';ctx.fillRect(i*160+8,280,144,30);ctx.font='bold 18px system-ui';ctx.fillStyle='#0b2229';ctx.textAlign='center';ctx.fillText('ASKL'[i],80+i*160,302)}
  ctx.strokeStyle='#ffe5a8';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,280);ctx.lineTo(640,280);ctx.stroke();
  for(const n of s.notes){if(['hit','miss'].includes(n.status))continue;const y=280+(s.time-n.at)*.22,x=n.lane*160+40;
   if(n.end!==null){const y2=280+(s.time-n.end)*.22;ctx.globalAlpha=.6;ctx.fillStyle=colors[n.lane];ctx.fillRect(x+19,Math.max(-90,Math.min(y,y2)),42,Math.min(500,Math.abs(y-y2)));ctx.globalAlpha=1}
   if(y>=-20&&y<=330){ctx.fillStyle=colors[n.lane];ctx.fillRect(x,y-9,80,18)}
  }
  ctx.textAlign='left';ctx.fillStyle='#b7cdcd';ctx.font='15px system-ui';ctx.fillText(Math.round(s.time/1000)+'s',8,20);
  document.querySelectorAll('.keys button').forEach((b,i)=>b.classList.toggle('active',s.keys[i]));
 }
 function frame(t){if(!started||id!=='WEB-028')return;const v=game.view(),r=game.act({type:'time',t:Math.max(v.time,t-zero)});refreshMetrics(r.state);draw(r.state);if(r.state.status==='running')raf=requestAnimationFrame(frame);else{started=false;done(r.state)}}
 function rhythmInput(type,lane){if(!started||id!=='WEB-028')return;const v=game.view(),r=game.act({type,lane,t:Math.max(v.time,performance.now()-zero)});refreshMetrics(r.state);draw(r.state);if(!r.ok&&r.reason!=='Tecla já pressionada')feedback(r.reason,'bad');done(r.state)}
 document.addEventListener('keydown',e=>{const i='askl'.indexOf(e.key.toLowerCase());if(i>=0&&id==='WEB-028'&&started){e.preventDefault();if(!e.repeat)rhythmInput('down',i)}});
 document.addEventListener('keyup',e=>{const i='askl'.indexOf(e.key.toLowerCase());if(i>=0&&id==='WEB-028'&&started){e.preventDefault();rhythmInput('up',i)}});
 window.addEventListener('blur',()=>{if(id==='WEB-028'&&started){const v=game.view();game.act({type:'blur',t:Math.max(v.time,performance.now()-zero)});}});
 function render(){board=$('board');metrics=$('metrics');const s=game.view();board.replaceChildren();refreshMetrics(s);if(id==='WEB-014')city(s);else if(id==='WEB-016')automation(s);else rhythm(s);done(s)}
 function load(){
   const m=location.hash.match(/^#(WEB-014|WEB-016|WEB-028)\/([012])$/);
   id=m?.[1]||'WEB-014';mode=Number(m?.[2]||0);if(raf)cancelAnimationFrame(raf);started=false;game=R.create(id,mode);tool='road';
   const c=catalog[id],cfg=SETTINGS[id];
   $('kicker').textContent=id+' / '+c.genre;$('title').textContent=c.names[mode];$('description').textContent=cfg.description;$('help').textContent=cfg.help;$('requirements').textContent=c.requirements.join(' • ');$('limits').textContent=cfg.limits;
   $('rules').replaceChildren();c.rules.forEach(x=>elem('li',x,$('rules')));
   $('sources').replaceChildren();for(const [label,url] of SOURCES[id]){const li=elem('li',undefined,$('sources'));const link=elem('a',label,li);link.href=url;link.target='_blank';link.rel='noopener noreferrer'}
   $('modes').replaceChildren();c.names.forEach((name,i)=>button(name,()=>{location.hash=id+'/'+i},$('modes'),{pressed:i===mode,test:'variant-'+i}));
   feedback('Pronto.');render();
 }
 $('reset').onclick=load;window.addEventListener('hashchange',load);load();
})();
