// PLAYER · mesa "PLAYER cria": com uma história, com alguns parâmetros ou sem nada. Entrega três jogos completos para escolher.
'use strict';
(function () {
  const { h, $, $$, toast } = App, O = PlayerCria.OPCOES; let semente = Math.floor(Math.random() * 1e6) + 1, ultimo = null, guardado = null;
  const CAMPOS = [['dim', 'Dimensão'], ['espaco', 'Como é o mundo'], ['genero', 'Tipo de jogo'], ['cenario', 'Lugar'], ['traco', 'Estilo do desenho'], ['dif', 'Dificuldade'], ['origem', 'De onde tirar as ideias']];
  App.mesa('cain_historia', {
    nome: 'PLAYER cria', icone: '✨', dica: 'O PLAYER usa a criatividade dele: com uma história, com alguns parâmetros ou sem nada.',
    montar(box) {
      box.append(h('div', { class: 'cab' }, h('h2', {}, 'PLAYER cria o jogo inteiro'), h('p', { class: 'fraco' }, 'Escreva uma história, escolha alguns parâmetros ou não diga nada. O que você disser é respeitado e o que faltar o PLAYER inventa. São sempre três jogos para escolher.')),
        h('div', { class: 'cartao cria-pedido' }, h('textarea', { id: 'cria-texto', rows: 3, placeholder: 'Era uma vez… (pode ficar vazio)' }),
          h('div', { class: 'cria-campos' }, ...CAMPOS.map(([k, n]) => h('label', {}, n, h('select', { id: 'cria-' + k, onchange: combina }, ...O[k].map(([v, t]) => h('option', { value: v }, t))))), h('label', {}, 'Quantas fases', h('select', { id: 'cria-fases' }, h('option', { value: '' }, 'PLAYER escolhe'), ...[1, 2, 3, 4, 5, 6, 8].map(n => h('option', { value: n }, n + (n > 1 ? ' fases' : ' fase')))))),
          h('div', { class: 'linha' }, h('button', { class: 'bt forte', id: 'cria-criar', onclick: () => criar() }, '✨ Criar três jogos'), h('button', { class: 'bt', id: 'cria-surpresa', onclick: () => { for (const [k] of CAMPOS) $('#cria-' + k).selectedIndex = 0; $('#cria-fases').selectedIndex = 0; $('#cria-texto').value = ''; semente += 32452843; combina(); criar(); } }, '🎲 Me surpreenda, sem dizer nada'), h('button', { class: 'bt', id: 'cria-outros', hidden: true, onclick: () => { semente += 15485863; criar(); } }, 'Quero outros três'), h('span', { id: 'cria-estado', role: 'status' })), h('div', { id: 'cria-leitura' })),
        h('div', { id: 'cria-saida', class: 'cain-saida' }));
    },
    abrir() { const t = $('#hist-texto'), c = $('#cria-texto'); if (t && t.value.trim() && !c.value.trim()) c.value = t.value; },
  });
  // escolhas que não combinam ficam apagadas, em vez de serem trocadas em silêncio
  function combina() { const d = $('#cria-dim').value, e = $('#cria-espaco').value, g = $('#cria-genero'), t = $('#cria-traco'); g.disabled = false; const dimG = v => v === 'capitulos' ? ['1d', '2d'] : [PlayerArcade.TIPOS[v] ? PlayerArcade.TIPOS[v].dim : '2d']; $('#cria-espaco').disabled = d === '1d'; if (d === '1d') $('#cria-espaco').value = ''; for (const o of g.options) { o.disabled = (o.value && d && !dimG(o.value).includes(d)) || (e === 'aberto' && !['', 'aventura'].includes(o.value)) || (e === 'salas' && !['', 'aventura', 'labirinto'].includes(o.value)); if (o.disabled && o.selected) g.value = ''; } t.disabled = d === '1d'; if (t.disabled) t.value = ''; $('#cria-origem').disabled = d === '1d' || d === '3d'; if ($('#cria-origem').disabled) $('#cria-origem').value = 'novo'; }
  async function criar() {
    const bt = $$('#cria-criar,#cria-surpresa'), es = $('#cria-estado'), o = {}; for (const [k] of CAMPOS) o[k] = $('#cria-' + k).value; o.fases = +$('#cria-fases').value || 0; for (const b of bt) b.disabled = true; $('#cria-outros').hidden = true; $('#cria-saida').replaceChildren(); $('#cria-leitura').replaceChildren();
    try {
      es.textContent = 'Pensando…'; guardado = await PlayerCria.acervo();
      const r = await PlayerCria.criar($('#cria-texto').value, { ...o, semente, provar: App.provarFase, acervo: guardado, aoAndar: k => { es.textContent = 'Criando e testando o jogo ' + (k + 1) + ' de 3…'; } }); ultimo = r;
      es.textContent = r.propostas.length === 3 ? 'Três jogos prontos. Todas as fases foram testadas até o fim.' : r.propostas.length ? r.propostas.length + ' prontos. Descartei o que não dava para terminar.' : 'Não consegui um jogo que desse para terminar. Aperte “Quero outros três”.';
      const L = $('#cria-leitura'); if (r.inventada) L.append(h('p', {}, h('b', {}, 'Você não disse nada: '), 'o PLAYER inventou uma história para cada jogo.')); else L.append(h('p', {}, h('b', {}, 'Você disse: '), r.ideia.pedido.join(', ') || 'só a história', '. ', h('b', {}, 'O PLAYER inventou: '), r.ideia.falta.join(', '), '.')); if (r.desejo.lido.length) L.append(h('p', { class: 'fraco' }, 'Entendi do seu texto: ' + r.desejo.lido.join('; ') + '.'));
      $('#cria-saida').append(...r.propostas.map(cartao));
    } catch (e) { es.textContent = e.message; } finally { for (const b of bt) b.disabled = false; $('#cria-outros').hidden = false; }
  }
  function pintar(cv, j, i) { // capa (i = -1) ou miniatura de uma fase
    if (j.mechanics) { const f = [j.mechanics, ...(j.mechanics.proximas || [])][Math.max(0, i)], tp = f.type || j.mechanics.type, g = Object.assign(PlayerMechanics.create(tp, f.config), { tema: f.tema, arte: PlayerMechanicsView.figuras(j.mechanics.arte), nome: i < 0 && tp === 'linha' ? j.nome : '' }), pinta = () => PlayerMechanicsView.draw(cv, g); if (tp !== 'linha') { const a = PlayerArcade.TIPOS[tp]; for (let n = 1; n < (i < 0 ? 200 : 90) && !g.state.fim; n++) g.step(a.robo(g.state, g.config, g.memo || (g.memo = {}), n)); if (g.state.fim) { g.state.fim = null; } } pinta(); if (g.arte) Promise.all(Object.values(g.arte).flatMap(o => Object.values(o).flat()).map(m => m.decode().catch(() => 0))).then(pinta); return; }
    if (j.dimensao === '3d') { const w = [j.mundo3d, ...(j.mundo3d.proximos || [])][Math.max(0, i)], s = w.objetos.find(o => o.t === 'inicio'); Mundo3D.draw(cv, w, i < 0 ? { follow: true, body: PlayerWorld3D.box(s) } : {}); return; }
    const cx = cv.getContext('2d'); if (i < 0) { cx.scale(cv.width / 960, cv.height / 540); PlayerFluxo.pintarTela(cx, 960, 540, j.mapaJogo.telas[0], j.fases[0], 0); if (j.sprites && j.sprites.jogador) { const m = new Image(); m.onload = () => { cx.imageSmoothingEnabled = false; cx.drawImage(m, 60, 330, 190, 190); }; m.src = j.sprites.jogador.quadros.parado[0]; const n = new Image(); n.onload = () => { cx.save(); cx.translate(900, 0); cx.scale(-1, 1); cx.drawImage(n, 0, 350, 170, 170); cx.restore(); }; n.src = j.sprites.inimigo.quadros.parado[0]; } } else App.miniFase(cx, j.fases[i], cv.width, cv.height, j.cores);
  }
  function cartao(p) {
    const j = p.projeto, tela = h('canvas', { width: 480, height: 270 }); pintar(tela, j, -1);
    const minis = h('div', { class: 'cain-minis' }, ...p.provas.map((f, i) => { const c = h('canvas', { width: 150, height: 62, title: f.fase }); pintar(c, j, i); return h('figure', {}, c, h('figcaption', {}, f.fase + ' · ' + (f.pulsos ? f.pulsos + ' passos' : f.segundos.toFixed(0) + ' s'))); }));
    return h('article', { class: 'cartao cain-jogo' }, h('small', { class: 'selo' }, p.ousadia + ' · ' + p.dim.toUpperCase()), tela, h('h3', {}, j.nome), h('p', { class: 'cria-hist' }, p.historia), h('p', {}, h('b', {}, p.icone + ' ' + p.tipo + '. '), p.virada.frase + ' Vence quem ' + p.objetivo.replace(/^chegar/, 'chega').replace(/^pegar/, 'pega') + '.'), minis,
      p.pedacos.length ? h('p', { class: 'cria-pedacos' }, h('b', {}, 'Pedaços usados de: '), p.pedacos.join(', ')) : p.dim === '2d' && guardado && !j.mechanics ? h('p', { class: 'fraco' }, 'Mapa novo: ' + (p.repete < .005 ? 'nenhum trecho igual' : Math.round(p.repete * 100) + '% parecido') + ' aos ' + guardado.length + ' mapas guardados.') : '',
      h('details', {}, h('summary', {}, 'O que o PLAYER inventou'), h('ul', {}, ...p.inventado.map(t => h('li', {}, t))), p.descartadas ? h('p', { class: 'fraco' }, p.descartadas + ' fases foram jogadas fora porque não deu para terminar.') : ''),
      h('div', { class: 'linha' }, h('button', { class: 'bt', 'data-jogar': '', onclick: () => App.testar(j) }, '▶ Jogar'), h('button', { class: 'bt forte', 'data-usar': '', onclick: () => { const c = App.clonar(j); c.id = Generos.novoId(); if (App.abrirProjeto(c, p.dim === '2d' ? 'mapa_jogo' : p.dim === '3d' ? 'm3d' : 'modelo_config')) { App.mudou(); toast('Jogo aberto. Mude o que quiser em qualquer mesa.'); } } }, 'Ficar com este')));
  }
})();
