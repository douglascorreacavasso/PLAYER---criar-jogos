(function(){
'use strict';
const R=PlayerGenreRulesR3,$=q=>document.querySelector(q);
let game,id,v,choice=null,auto=false,timer=null,lastClock=0;
const E=(tag,txt,klass)=>{let e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(klass)e.className=klass;return e};
const add=(p,...items)=>{p.append(...items);return p};
const btn=(title,action,disabled=false,primary=false)=>{const b=E('button',title,primary?'primary':'');b.disabled=disabled;b.type='button';if(action){b.dataset.action=action.type;for(const[k,val]of Object.entries(action))if(k!=='type')b.dataset[k]=String(val);b.addEventListener('click',()=>{const r=game.act(action);render(r.reason)})}return b};
const metric=(title,val)=>add(E('div'),E('small',title),E('strong',String(val)));
function metrics(rows){$('#metrics').replaceChildren(...rows.map(x=>metric(...x)))}
function target(text,help){$('#target').textContent=text;$('#help').textContent=help}
function match(s,board){
 const c=s.goal,symbol=['●','◆','▲','■','✦'],running=s.status==='running';
 metrics([['Movimentos',s.remaining+'/'+c.moves],['Pontos',s.score+'/'+c.score],['Removidas',s.removed],['Cascatas',s.cascade],['Marcas restantes',s.marks.length],['Tabuleiros renovados',s.reshuffles]]);
 const goals=Object.entries(c.colors).map(([k,n])=>s.colors[k]+' '+s.collected[k]+'/'+n);
 target('Pontos: '+c.score+' · '+(goals.length?goals.join(', ')+' · ':'')+'Marcas: '+s.marks.length+'/'+c.marks,'Clique uma peça e uma vizinha. Linhas de três ou mais somem juntas e as peças caem. A borda amarela é uma marca do piso; remova uma combinação nessa posição.');
 add(board,E('h2','Tabuleiro de mosaicos'),E('p',choice===null?'Selecione a primeira peça.':'Peça '+(choice+1)+' selecionada: escolha uma vizinha.','muted'));
 const grid=E('div',undefined,'puzzle');
 s.board.forEach((piece,i)=>{const b=E('button',symbol[piece],'gem k'+piece+(s.marks.includes(i)?' marked':'')+(choice===i?' selected':''));b.type='button';b.dataset.index=String(i);b.disabled=!running;b.setAttribute('aria-label','linha '+(Math.floor(i/s.width)+1)+', coluna '+(i%s.width+1)+', '+s.colors[piece]+(s.marks.includes(i)?', marca':''));
 b.setAttribute('aria-pressed',String(choice===i));b.addEventListener('click',()=>{if(choice===null){choice=i;render()}else if(choice===i){choice=null;render()}else{const first=choice;choice=null;const r=game.act({type:'swap',i:first,j:i});render(r.reason)}});grid.append(b)});
 board.append(grid);const legend=E('div',undefined,'legend');s.colors.forEach((c,i)=>legend.append(E('span',symbol[i]+' '+c+': '+s.collected[i])));board.append(legend);
}
function idle(s,board){
 const c=s.goal,running=s.status==='running';
 metrics([['Energia',s.stock+'/'+s.capacity],['Produção/s',s.rate+'/'+c.rate],['Gerada',s.generated+'/'+c.generated],['Tempo',s.seconds+'/'+c.seconds],['Pulsos',s.clicks],['Excesso',s.overflow],['Gasto',s.spent],['Eficiência',s.upgrade?'Ativa':'Não']]);
 target('Gerar '+c.generated+', manter '+c.rate+'/s, capacidade '+c.capacity+', reserva '+c.stored+(c.upgrade?' e instalar melhoria.':'.'),'Colete pulsos finitos, compre geradores e capacidade. Simule segundos pelos botões ou habilite relógio automático enquanto a página está aberta. O excesso não entra na reserva.');
 add(board,E('h2','Central de energia'));const bar=E('div',undefined,'bar'),fill=E('span');fill.style.width=100*s.stock/s.capacity+'%';bar.append(fill);board.append(bar);
 const controls=E('div',undefined,'tools');controls.append(btn('Pulso +2',{type:'pulse'},!running||!s.clicks,true),btn('Avançar 1 s',{type:'tick',seconds:1},!running),btn('Avançar 5 s',{type:'tick',seconds:5},!running),btn('Avançar 10 s',{type:'tick',seconds:10},!running));const label=E('label',undefined,'auto-label'),input=E('input');input.type='checkbox';input.id='auto-tick';input.checked=auto;input.disabled=!running;input.onchange=()=>{auto=input.checked;lastClock=performance.now()};add(label,input,E('span','Relógio automático'));controls.append(label);board.append(controls);
 add(board,E('h2','Investimentos'));for(const [k,d]of Object.entries(s.devices)){const row=E('div',undefined,'power-row');add(row,add(E('div'),E('h3',d.name+' × '+s.owned[k]),E('small',(d.rate?'+'+d.rate+' energia/s':'+'+d.space+' capacidade')+' · custo '+s.prices[k])),btn('Comprar '+d.name,{type:'buy',device:k},!running||s.stock<s.prices[k]||s.owned[k]>=12));board.append(row)}
 add(board,add(E('div',undefined,'power-row'),add(E('div'),E('h3','Regulador eficiente'),E('small','Melhoria única, +2/s, requer dois geradores. Custo 25.')),btn(s.upgrade?'Instalado':'Instalar',{type:'upgrade'},!running||s.upgrade||s.stock<25||s.owned.painel+s.owned.turbina<2)));
 add(board,E('p','Contabilidade: geração '+s.generated+' (manual '+s.manual+' + automática '+s.passive+'), gasto '+s.spent+', excesso '+s.overflow+'.','muted'));
}
const labels={room:'Local',item:'Objeto',time:'Hora'};
function detective(s,board){const running=s.status==='running';metrics([['Registros',s.clues.filter(x=>x.read).length+'/'+s.clues.length],['Associações',Object.values(s.hypothesis).reduce((n,r)=>n+Object.values(r).filter(x=>x!==null).length,0)+'/'+s.people.length*3],['Tentativas',s.attempts],['Contradições',s.contradictions===null?'—':s.contradictions]]);
 target('Entregar o relatório correto e consistente; cada opção usada uma única vez.','Abra os documentos, compare pistas e preencha uma associação por coluna. Escolher uma opção já usada é recusado. Revise antes de enviar; o número de contradições não revela as respostas.');
 add(board,E('p',s.intro),E('h2','Registros do caso'));const clues=E('div',undefined,'cards');s.clues.forEach((q,i)=>{const card=E('article',undefined,'clue');add(card,E('h3',q.name),q.read?E('p',q.text):btn('Abrir registro',{type:'read',index:i},!running));clues.append(card)});board.append(clues);
 add(board,E('h2','Quadro de hipóteses'));const table=E('div',undefined,'hypothesis');
 for(const person of s.people){const row=E('div',undefined,'hyp-row');row.append(E('strong',person));for(const f of ['room','item','time']){const label=E('label',labels[f]);const sel=E('select');sel.dataset.person=person;sel.dataset.field=f;sel.setAttribute('aria-label',person+' · '+labels[f]);sel.disabled=!running;const none=E('option','—');none.value='';sel.append(none);for(const cand of s.options[f]){const o=E('option',cand);o.value=cand;sel.append(o)}sel.value=s.hypothesis[person][f]||'';sel.addEventListener('change',()=>{const a={type:'assign',person,field:f,value:sel.value||null},r=game.act(a);render(r.reason)});label.append(sel);row.append(label)}table.append(row)}
 add(board,table,add(E('div',undefined,'tools'),btn('Limpar hipóteses',{type:'clear'},!running),btn('Enviar relatório',{type:'submit'},!running,true)));
}
function render(reason){const s=game.view(),board=$('#board'),status=$('#status');board.replaceChildren();board.dataset.status=s.status;status.dataset.state=s.status;status.textContent=reason?'Ação recusada: '+reason:s.last;if(s.status!=='running')auto=false;
 if(id==='WEB-021')match(s,board);else if(id==='WEB-035')idle(s,board);else detective(s,board);
}
function start(){if(timer)clearInterval(timer);auto=false;choice=null;const parsed=(location.hash||'#WEB-021/0').slice(1).split('/');id=parsed[0];v=Number(parsed[1]);if(!R.catalog[id]||!Number.isInteger(v)||v<0||v>2){id='WEB-021';v=0}game=R.create(id,v);const c=R.catalog[id];document.title='PLAYER · '+c.names[v];$('#genre').textContent=id+' / '+c.genre;$('#title').textContent=c.names[v];$('#purpose').textContent=c.purpose;$('#rules').replaceChildren(...c.rules.map(x=>E('li',x)));$('#variants').replaceChildren(...c.names.map((x,i)=>{let b=E('button',x,i===v?'selected':'');b.setAttribute('aria-pressed',String(i===v));b.addEventListener('click',()=>{location.hash=id+'/'+i});return b}));render();
 if(id==='WEB-035')timer=setInterval(()=>{if(!auto||game.view().status!=='running')return;const now=performance.now(),n=Math.min(20,Math.floor((now-lastClock)/1000));if(n>0){lastClock+=n*1000;const r=game.act({type:'tick',seconds:n});render(r.reason)}},250);
}
$('#reset').addEventListener('click',start);window.addEventListener('hashchange',start);start();
})();