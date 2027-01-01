(function(){
'use strict';
const R=PlayerGenreRulesR2,$=q=>document.querySelector(q);
let game,id,v;
const E=(tag,txt,klass)=>{let e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(klass)e.className=klass;return e};
const add=(p,...items)=>{p.append(...items);return p};
const btn=(title,action,disabled=false,primary=false)=>{const b=E('button',title,primary?'primary':'');b.disabled=disabled;b.type='button';if(action){b.dataset.action=action.type;for(const[k,val]of Object.entries(action))if(k!=='type')b.dataset[k]=String(val);b.addEventListener('click',()=>{const r=game.act(action);render(r.reason)})}return b};
const metric=(title,val)=>add(E('div'),E('small',title),E('strong',String(val)));
function metrics(rows){$('#metrics').replaceChildren(...rows.map(x=>metric(...x)))}
function target(s,text,help){$('#target').textContent=text;$('#help').textContent=help}
function farm(s,board){
 const goal=s.goal,sold=Object.values(s.sold).reduce((a,b)=>a+b,0);
 metrics([['Dia',s.day+'/'+goal.days],['Estação',s.season===0?'Clara':'Úmida'],['Caixa',s.money],['Energia',s.energy],['Vendidas',sold+'/'+goal.units],['Culturas',Object.values(s.sold).filter(x=>x).length+'/'+goal.distinct]]);
 target(s,'Vender '+goal.units+' unidades de '+goal.distinct+' cultura(s) e manter '+goal.cash+' moedas.','Plante, regue, avance o dia e colha no estágio final. Nos dias de chuva indicados, a água é automática. Venda no estoque.');
 const rain=s.rainDays.includes(s.day),running=s.status==='running';
 add(board,E('h2','Canteiros'),E('p',rain?'Chuva prevista: cultivo recebe água ao virar o dia.':'Tempo aberto: regue os lotes em crescimento.','muted'));
 const grid=E('div',undefined,'cards');
 s.plots.forEach((p,i)=>{const card=E('article',undefined,'card'), c=p.crop?s.crops[p.crop]:null;
 add(card,E('h3','Lote '+(i+1)),E('div',c?({folha:'● Folha',raiz:'◆ Raiz',fruto:'● Fruto'}[p.crop]):'Solo livre','crop'+(c?'':' empty')));
 if(c){const bar=E('div',undefined,'bar'),fill=E('span');fill.style.width=100*p.stage/c.grow+'%';bar.append(fill);add(card,E('small',p.stage+'/'+c.grow+' etapas · '+(p.wet||rain?'úmido':'seco')),bar);
 add(card,add(E('div',undefined,'tools'),btn('Regar',{type:'water',plot:i},!running||!s.energy||p.wet||rain||p.stage>=c.grow),btn('Colher',{type:'harvest',plot:i},!running||!s.energy||p.stage<c.grow)));
 }else{const row=E('div',undefined,'tools');for(const [k,c] of Object.entries(s.crops))row.append(btn(c.name+' · '+c.cost,{type:'plant',plot:i,crop:k},!running||!s.energy||s.money<c.cost||!c.seasons.includes(s.season)));card.append(row)}
 grid.append(card)});board.append(grid);
 add(board,E('h2','Estoque e venda'));const sales=E('div',undefined,'tools');
 for(const [k,c]of Object.entries(s.crops))sales.append(btn('Vender '+s.stock[k]+' '+c.name,{type:'sell',crop:k,qty:s.stock[k]},!running||!s.stock[k]));
 add(board,sales,btn('Próximo dia',{type:'day'},!running,true));
}
function transport(s,board){const goal=s.goal,names={A:'Horta A',B:'Oficina B',H:'Entreposto H',C:'Vila C',D:'Armazém D'};
 metrics([['Turno',s.turn+'/'+goal.turns],['Caixa',s.money],['Alimentos',s.delivered.food+'/'+goal.food],['Peças',s.delivered.parts+'/'+goal.parts],['Perdidas',s.expired],['Frota',s.fleet.length+'/'+s.fleetLimit],['Geradas',s.generated]]);
 target(s,'Entregar '+goal.food+' alimentos, '+goal.parts+' peças e reter '+goal.cash+' moedas.','Adquira veículos para as rotas adequadas. Aguarde ida e retorno por turnos. H é apenas transbordo; C aceita alimentos e D aceita peças.');
 add(board,E('h2','Terminais e carga em espera'),E('p','Alimento: A → C. Peça: B → D. Entreposto recebe e redistribui, não paga. Depósito máximo: '+s.bufferCap+' unidades por terminal.','muted'));
 const cards=E('div',undefined,'cards');for(const [k,queue]of Object.entries(s.nodes)){const c=E('article',undefined,'card');add(c,E('h3',names[k]),E('p','Alimentos: '+queue.filter(x=>x.kind==='food').length),E('p','Peças: '+queue.filter(x=>x.kind==='parts').length),E('small','Maior idade: '+Math.max(0,...queue.map(x=>x.age))));cards.append(c)}board.append(cards);
 add(board,E('h2','Rotas disponíveis'));for(const r of s.routes){const active=s.fleet.find(x=>x.route===r.id),row=E('div',undefined,'route');add(row,add(E('div'),E('h3',r.a+' → '+r.b),E('small',(r.kind==='food'?'Alimentos':'Peças')+' · capacidade '+r.cap+' · '+r.time+' turno(s) por trecho · '+r.buy+' moedas')),active?E('strong',({idle:'Em espera',out:'Ida',return:'Retorno'})[active.phase]+' · '+active.left+' · carga '+active.cargo.length):btn('Comprar veículo',{type:'buy',route:r.id},s.status!=='running'||s.money<r.buy||s.fleet.length>=s.fleetLimit));board.append(row)}
 board.append(btn('Avançar turno',{type:'turn'},s.status!=='running',true));
}
const opLabel={STEP:'Avançar',LEFT:'Virar E',RIGHT:'Virar D',PICK:'Coletar',DROP:'Entregar',REP2:'Repetir 2×',REP3:'Repetir 3×',END:'Fim repetição',IF_WALL:'Se parede',ELSE:'Senão',FI:'Fim condição'};
function program(s,board){const m=s.layouts[s.map],p=s.robot,arrows=['↑','→','↓','←'];metrics([['Mapa',(s.map+1)+'/'+s.layouts.length],['Comandos',s.tokens.length+'/'+s.limit],['Passos',s.steps+'/100'],['Testes aprovados',s.passed+'/'+s.layouts.length],['Amostra',p.hold?'Em mãos':p.delivered?'Entregue':p.remaining?'No mapa':'Coletada']]);
 target(s,'Entregar a amostra em todos os mapas com o mesmo programa.','Monte comandos na ordem. Repetir precisa de Fim repetição; Se parede aceita Senão opcional e Fim condição. Use Passo para diagnosticar, Executar para testar todos. Mapa: ● amostra, ◇ estação, ▧ parede, seta robô.');
 add(board,E('h2','Pátio de testes'),E('p','Mapa '+(s.map+1)+' de '+s.layouts.length+' · direções relativas ao robô','muted'));const grid=E('div',undefined,'grid');grid.style.gridTemplateColumns='repeat('+m.w+',minmax(0,1fr))';
 for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){const wall=m.walls.some(q=>q[0]===x&&q[1]===y),dock=m.dock[0]===x&&m.dock[1]===y, sample=p.remaining&&m.sample[0]===x&&m.sample[1]===y,robot=p.x===x&&p.y===y;const c=E('div',robot?arrows[p.dir]:wall?'▧':sample?'●':dock?'◇':'', 'cell'+(wall?' wall':'')+(dock?' dock':'')+(sample?' sample':'')+(robot?' robot':''));c.setAttribute('aria-label','x '+x+', y '+y+(robot?', robô '+arrows[p.dir]:'')+(wall?', parede':'')+(sample?', amostra':'')+(dock?', estação':''));grid.append(c)}board.append(grid);
 add(board,E('h2','Programação de comandos'));const list=E('div',undefined,'tokens');if(!s.tokens.length)list.append(E('small','Nenhum comando'));else s.tokens.forEach((k,i)=>list.append(E('span',(i+1)+'. '+opLabel[k],'token')));board.append(list);
 const ops=E('div',undefined,'tools');for(const k of R.ops)ops.append(btn(opLabel[k],{type:'append',op:k},s.tokens.length>=s.limit));board.append(ops);
 const controls=E('div',undefined,'tools');controls.append(btn('Remover último',{type:'pop'},!s.tokens.length),btn('Limpar',{type:'clear'},!s.tokens.length),btn('Zerar execução',{type:'rewind'}),btn('Passo',{type:'step'},!s.tokens.length),btn('Executar',{type:'run'},!s.tokens.length,true));board.append(controls);
 add(board,E('h3','Rastro da execução'),E('pre',s.trace.slice(-12).join('\n')||'Ainda não executado.','trace'));
}
function render(reason){const s=game.view(),board=$('#board'),status=$('#status');board.replaceChildren();board.dataset.status=s.status;status.dataset.state=s.status;status.textContent=reason?'Ação recusada: '+reason:s.last;
 if(id==='WEB-015')farm(s,board);else if(id==='WEB-048')transport(s,board);else program(s,board);
}
function start(){const parsed=(location.hash||'#WEB-015/0').slice(1).split('/');id=parsed[0];v=Number(parsed[1]);if(!R.catalog[id]||!Number.isInteger(v)||v<0||v>2){id='WEB-015';v=0}
 game=R.create(id,v);const c=R.catalog[id];document.title='PLAYER · '+c.names[v];$('#genre').textContent=id+' / '+c.genre;$('#title').textContent=c.names[v];$('#purpose').textContent=c.purpose;
 $('#rules').replaceChildren(...c.rules.map(x=>E('li',x)));$('#variants').replaceChildren(...c.names.map((x,i)=>{let b=E('button',x,i===v?'selected':'');b.setAttribute('aria-pressed',String(i===v));b.addEventListener('click',()=>{location.hash=id+'/'+i});return b}));render();
}
$('#reset').addEventListener('click',start);window.addEventListener('hashchange',start);start();
})();