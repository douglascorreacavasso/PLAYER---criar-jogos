// PLAYER · mesa "CAIN cria tudo": a pessoa escreve de uma linha para cima e escolhe entre três jogos completos.
'use strict';
(function () {
  const { h, $, toast } = App; let semente = Math.floor(Math.random() * 1e6) + 1, ultimo = null;
  App.mesa('cain_historia', {
    nome: 'CAIN cria tudo', icone: '🧠', dica: 'Duas linhas de história bastam: o CAIN inventa o resto e entrega três jogos completos.',
    montar(box) {
      box.append(h('div', { class: 'cab' }, h('h2', {}, 'CAIN cria o jogo inteiro'), h('p', { class: 'fraco' }, 'Escreva só o que quiser. O que você disser é respeitado; o que faltar o CAIN inventa. São três jogos: um fiel, um com surpresa e um com criatividade extrema.')),
        h('div', { class: 'cartao' }, h('textarea', { id: 'cain-texto', rows: 3, placeholder: 'Era uma vez…' }), h('div', { class: 'linha' }, h('button', { class: 'bt forte', id: 'cain-criar', onclick: () => criar(false) }, '🧠 Criar três jogos'), h('button', { class: 'bt', id: 'cain-outros', hidden: true, onclick: () => criar(true) }, 'Quero outros três'), h('span', { id: 'cain-estado', role: 'status' })), h('div', { id: 'cain-leitura' })),
        h('div', { id: 'cain-saida', class: 'cain-saida' }));
    },
    abrir() { const t = $('#hist-texto'), c = $('#cain-texto'); if (t && t.value.trim() && !c.value.trim()) c.value = t.value; },
  });
  async function criar(outros) {
    const texto = $('#cain-texto').value; if (outros) semente += 15485863; const bt = $('#cain-criar'), es = $('#cain-estado'); bt.disabled = true; $('#cain-outros').hidden = true; $('#cain-saida').replaceChildren(); $('#cain-leitura').replaceChildren();
    try {
      const r = await PlayerCainHistoria.criar(texto, { semente, provar: App.provarFase, aoAndar: k => { es.textContent = 'Criando e testando o jogo ' + (k + 1) + ' de 3…'; } }); ultimo = r; es.textContent = r.propostas.length + ' jogos prontos. O robô terminou todas as fases de cada um.'; if (!r.propostas.length) es.textContent = 'Não consegui um jogo que desse para terminar. Tente “outros três”.';
      $('#cain-leitura').append(h('p', {}, h('b', {}, 'Você disse: '), r.ideia.pedido.join(', ') || 'só a história', '. ', h('b', {}, 'O CAIN inventou: '), r.ideia.falta.join(', '), '.')); $('#cain-saida').append(...r.propostas.map(cartao));
    } catch (e) { es.textContent = e.message; } finally { bt.disabled = false; $('#cain-outros').hidden = false; }
  }
  function cartao(p) {
    const j = p.projeto, tela = h('canvas', { width: 480, height: 270 }), cx = tela.getContext('2d'); cx.scale(0.5, 0.5);
    PlayerFluxo.pintarTela(cx, 960, 540, j.mapaJogo.telas[0], j.fases[0], 0); const minis = h('div', { class: 'cain-minis' }, ...j.fases.map((f, i) => { const c = h('canvas', { width: 150, height: 62, title: f.nome }); App.miniFase(c.getContext('2d'), f, 150, 62, j.cores); return h('figure', {}, c, h('figcaption', {}, f.nome + ' · ' + p.provas[i].segundos.toFixed(0) + ' s')); }));
    return h('article', { class: 'cartao cain-jogo' }, h('small', { class: 'selo' }, p.ousadia), tela, h('h3', {}, j.nome), h('p', {}, Generos.GENEROS[p.genero].icone + ' ' + Generos.GENEROS[p.genero].nome + '. ' + p.virada.frase + ' Vence quem ' + p.objetivo.replace(/^chegar/, 'chega').replace(/^pegar/, 'pega') + '.'), minis,
      h('details', {}, h('summary', {}, 'O que o CAIN inventou'), h('ul', {}, ...p.inventado.map(t => h('li', {}, t))), h('p', { class: 'fraco' }, p.descartadas + ' fases foram jogadas fora porque o robô não terminou.')),
      h('div', { class: 'linha' }, h('button', { class: 'bt', 'data-jogar': '', onclick: () => App.testar(j) }, '▶ Jogar'), h('button', { class: 'bt forte', 'data-usar': '', onclick: () => { const c = App.clonar(j); c.id = Generos.novoId(); if (App.abrirProjeto(c, 'mapa_jogo')) { App.mudou(); toast('Jogo aberto. Mude o que quiser em qualquer mesa.'); } } }, 'Ficar com este')));
  }
})();
