// PLAYER · ferramentas que atravessam as telas: busca de tudo (Ctrl+K), painel do teste, carimbos de fase e o jogo por baixo do desenho pixel.
'use strict';
(function () {
  const { h, $, toast } = App;
  const limpo = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  // ------------------------------------------------------------------ busca de tudo
  // palavras que a pessoa usaria sem saber o nome da tela
  const APELIDOS = { eventos: 'regra logica condicao acao se quando programar', mapa_jogo: 'telas menu fim ligar fases ordem', animacao: 'mexer quadro linha do tempo', particulas: 'faisca poeira brilho explosao efeito', sons: 'som audio volume musica barulho', controles: 'tecla teclado controle videogame botao joystick', m2d: 'fase cenario pintar inimigo moeda camera camada', m3d: 'fase 3d bloco mundo', pixel: 'desenhar boneco sprite personagem', texturestudio: 'textura material parede', malhasprof: 'modelo 3d malha obj', rig_npc: 'esqueleto osso npc', iluminacao_cena: 'luz sombra neblina', pontuacao: 'pontos vida placar tempo barra', movimento: 'pulo velocidade gravidade', exportar_jogo: 'publicar baixar html enviar', cain_historia: 'criar sozinho inventar ia criatividade historia', historia: 'era uma vez comecar', validacao_jogabilidade: 'robo terminar', integridade_projeto: 'backup recuperar salvar copia', biblioteca_modelos: 'modelo pronto', exemplos: 'jogo pronto' };
  function lista() {
    const areas = Object.fromEntries(PlayerAreas.lista.map(a => [a.id, a.nome])), ir = (id, depois) => () => { App.ir(id); if (depois) setTimeout(depois, 60); }, tocar = s => () => { const e = $(s); if (e) { e.scrollIntoView({ block: 'center' }); e.click(); } };
    const telas = Object.keys(App.mesas).filter(id => !App.mesas[id].oculta).map(id => ({ nome: PlayerAreas.rotulo(id, App.mesas[id].nome), onde: areas[PlayerAreas.de(id)] || 'Tela', texto: (App.mesas[id].dica || '') + ' ' + App.mesas[id].nome + ' ' + (APELIDOS[id] || ''), faz: ir(id) }));
    const acoes = [
      ['Testar o jogo', 'jogar rodar play f5', () => App.testar()], ['Testar só esta fase', 'jogar fase', () => App.testar(null, { soFase: true })], ['Salvar', 'gravar ctrl s', () => $('#bt-salvar').click()],
      ['Raio-X da fase', 'robo caminho onde perde vida', ir('m2d', tocar('#m2d-raiox'))], ['Criar fase nova', 'adicionar fase', ir('m2d', tocar('#m2d-nova-fase'))], ['Camadas de fundo', 'parallax nuvem montanha', ir('m2d', tocar('[data-aba="camadas"]'))], ['Câmera do jogo', 'zoom seguir', ir('m2d', tocar('[data-aba="camera"]'))],
      ['Nova regra', 'evento acao', ir('eventos', tocar('#ev-nova'))], ['De onde veio cada item', 'origem marca', () => $('#bt-origens').click()], ['Tela inicial', 'inicio projetos recentes abrir', () => $('#bt-inicio').click()], ['Aulas', 'aprender ajuda', () => $('#bt-aulas').click()], ['Tutorial', 'aprender ajuda f1', () => $('#bt-tutorial').click()],
    ].map(([nome, texto, faz]) => ({ nome, onde: 'Ação', texto, faz }));
    return [...acoes, ...telas];
  }
  let itens = [], achados = [], pos = 0;
  function filtrar(q) {
    const ps = limpo(q).split(/\s+/).filter(Boolean), nota = i => { const n = limpo(i.nome), t = limpo(i.texto + ' ' + i.onde); let s = 0; for (const p of ps) { if (n.startsWith(p)) s += 6; else if (n.includes(p)) s += 4; else if (t.split(/\s+/).some(w => w.startsWith(p))) s += 2; else return 0; } return s || 1; };
    achados = itens.map(i => [nota(i), i]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).slice(0, 12).map(x => x[1]); pos = 0; pintarBusca();
  }
  function pintarBusca() {
    const l = $('#busca-lista'); l.replaceChildren(...achados.map((i, n) => h('button', { class: 'busca-item' + (n === pos ? ' on' : ''), role: 'option', id: 'busca-' + n, 'aria-selected': String(n === pos), onclick: () => usar(n) }, h('span', {}, i.nome), h('small', {}, i.onde))));
    if (!achados.length) l.append(h('p', { class: 'fraco' }, 'Nada com esse nome. Tente outra palavra, como “inimigo”, “som” ou “pulo”.'));
    $('#busca-texto').setAttribute('aria-activedescendant', achados.length ? 'busca-' + pos : '');
  }
  function usar(n) { const i = achados[n]; if (!i) return; fecharBusca(); i.faz(); }
  function abrirBusca() {
    if (!$('#teste').hidden) return; itens = lista(); let c = $('#busca');
    if (!c) {
      c = h('div', { id: 'busca', onclick: e => { if (e.target === c) fecharBusca(); } }, h('div', { class: 'busca-caixa', role: 'dialog', 'aria-label': 'Procurar no PLAYER' }, h('input', { id: 'busca-texto', type: 'search', placeholder: 'O que você quer fazer?', 'aria-controls': 'busca-lista', role: 'combobox', 'aria-expanded': 'true', oninput: e => filtrar(e.target.value) }), h('div', { id: 'busca-lista', role: 'listbox' })));
      document.body.append(c); $('#busca-texto').addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (achados.length) pos = (pos + (e.key === 'ArrowDown' ? 1 : achados.length - 1)) % achados.length; pintarBusca(); } else if (e.key === 'Enter') { e.preventDefault(); usar(pos); } else if (e.key === 'Escape') fecharBusca(); });
    }
    c.hidden = false; $('#busca-texto').value = ''; filtrar(''); $('#busca-texto').focus();
  }
  function fecharBusca() { const c = $('#busca'); if (c) c.hidden = true; }
  $('#bt-busca').onclick = abrirBusca;
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); abrirBusca(); } });

  // ------------------------------------------------------------------ painel do teste: ver e mexer no jogo enquanto ele roda
  const EVENTOS = { inicio: 'O jogo começou', moeda: 'Pegou item', inimigo: 'Derrotou inimigo', dano: 'Levou dano', pulo: 'Pulou', vida: 'Ganhou vida', chave: 'Pegou a chave', porta: 'Abriu a porta', chegada: 'Chegou ao fim' };
  let ligado = false, relogio = 0, ligadoEm = null, eventos = [], fps = [], ritmo = 1, caixas = false, imortal = false;
  const motor = () => { const j = App.jogo; return j && (j.jogo || (j.depura ? j : null)); };
  function painel() {
    let p = $('#teste-painel'); if (p) return p;
    const n = (id, r) => h('label', { class: 'campo' }, h('span', {}, r), h('input', { type: 'number', id: 'tp-' + id, min: 0, max: 9999, onchange: e => { const m = motor(); if (m) m.estado[id] = Math.max(id === 'vidas' ? 1 : 0, +e.target.value || 0); } }));
    p = h('aside', { id: 'teste-painel', hidden: true }, h('h4', {}, 'O jogo por dentro'),
      h('div', { class: 'linha' }, h('button', { id: 'tp-passo', onclick: () => { const m = motor(); if (!m) return; m.estado.pausa = false; m.passo(); m.estado.pausa = true; } }, 'Um passo'), h('button', { id: 'tp-lento', 'aria-pressed': 'false', onclick: e => { ritmo = ritmo === 1 ? 0.25 : 1; e.currentTarget.setAttribute('aria-pressed', String(ritmo !== 1)); } }, 'Câmera lenta')),
      h('label', { class: 'chk' }, h('input', { type: 'checkbox', id: 'tp-caixas', onchange: e => { caixas = e.target.checked; } }), ' Mostrar onde encosta'), h('label', { class: 'chk' }, h('input', { type: 'checkbox', id: 'tp-imortal', onchange: e => { imortal = e.target.checked; } }), ' Não perder vida'),
      h('h5', {}, 'Mudar agora'), n('vidas', 'Vidas'), n('pontos', 'Pontos'), n('moedas', 'Itens'), h('h5', {}, 'Herói'), h('p', { id: 'tp-heroi', class: 'fraco' }), h('h5', {}, 'Fluidez'), h('canvas', { id: 'tp-fps', width: 200, height: 46 }), h('p', { id: 'tp-fps-n', class: 'fraco' }), h('h5', {}, 'O que aconteceu'), h('ol', { id: 'tp-eventos' }));
    $('#teste').append(p); return p;
  }
  function quadro(agora) {
    if ($('#teste').hidden || !ligado) { relogio = 0; return; } relogio = requestAnimationFrame(quadro);
    fps.push(agora); while (fps.length > 90) fps.shift(); const m = motor(), p = painel(); $('#teste-painel').classList.toggle('sem', !m);
    if (!m) { if (ligadoEm) { ligadoEm = null; } $('#tp-heroi').textContent = 'O painel funciona durante as fases 2D.'; return; }
    if (ligadoEm !== m) { ligadoEm = m; eventos = []; m.depura.aoEvento = ev => { const k = String(ev).split(':')[0]; if (EVENTOS[k]) { eventos.unshift([m.estado.t, EVENTOS[k]]); eventos.length = Math.min(eventos.length, 8); } }; }
    m.depura.ritmo = ritmo; m.depura.caixas = caixas; m.depura.imortal = imortal; if (Math.floor(agora / 120) === quadro.ult) return; quadro.ult = Math.floor(agora / 120);
    const s = m.estado; for (const k of ['vidas', 'pontos', 'moedas']) { const e = $('#tp-' + k); if (document.activeElement !== e) e.value = s[k]; }
    $('#tp-heroi').textContent = 'Coluna ' + Math.floor(s.j.x / m.tile) + ', linha ' + Math.floor(s.j.y / m.tile) + (s.j.chao ? ', no chão' : ', no ar') + '. Inimigos vivos: ' + s.inimigos.filter(e => e.vivo).length + '. Tempo: ' + s.t.toFixed(1) + ' s.';
    const cx = $('#tp-fps').getContext('2d'); cx.clearRect(0, 0, 200, 46); let soma = 0; cx.fillStyle = '#4cc3ff'; for (let i = 1; i < fps.length; i++) { const d = fps[i] - fps[i - 1]; soma += d; const a = Math.min(44, d); cx.fillStyle = d > 34 ? '#ff7a6b' : '#4cc3ff'; cx.fillRect((i - 1) * 2.2, 46 - a, 1.8, a); } const q = Math.round(1000 / (soma / Math.max(1, fps.length - 1)));
    $('#tp-fps-n').textContent = q + ' quadros por segundo' + (q < 40 ? ' (pesado para este computador)' : '');
    $('#tp-eventos').replaceChildren(...eventos.map(([t, e]) => h('li', {}, h('small', {}, t.toFixed(1) + ' s '), e)));
  }
  function mostrarPainel(v) { ligado = v; painel().hidden = !v; $('#teste').classList.toggle('com-painel', v); $('#teste-ver').setAttribute('aria-pressed', String(v)); if (!v) { const m = motor(); if (m) Object.assign(m.depura, { ritmo: 1, caixas: false, imortal: false, aoEvento: null }); ligadoEm = null; } fps = []; if (v && !relogio) relogio = requestAnimationFrame(quadro); dispatchEvent(new Event('resize')); }
  $('#teste-ver').onclick = () => mostrarPainel(!ligado);
  new MutationObserver(() => { if (!$('#teste').hidden && ligado && !relogio) relogio = requestAnimationFrame(quadro); }).observe($('#teste'), { attributes: true, attributeFilter: ['hidden'] });

  // ------------------------------------------------------------------ carimbos: pedaços de fase para repetir
  const PRONTOS = [
    ['Ponte com moedas', ['.ooo.', '.....', '=====']], ['Escada', ['....#', '...##', '..###', '.####']], ['Buraco com espinho', ['#...#', '#^^^#', '#####']], ['Torre com prêmio', ['..H..', '.BBB.', '.B.B.', '.B.B.']],
  ];
  let carimbo = null, copiando = false;
  const doProjeto = () => (App.p.carimbos = Array.isArray(App.p.carimbos) ? App.p.carimbos : []);
  function carimbos() {
    const c = $('#m2d-carimbos-lista'); if (!c || !App.p) return; const meus = Array.isArray(App.p.carimbos) ? App.p.carimbos : [];
    const bt = (nome, m, i) => { const cv = h('canvas', { width: 64, height: 40 }), cx = cv.getContext('2d'), T = Math.min(64 / m[0].length, 40 / m.length); m.forEach((l, y) => [...l].forEach((ch, x) => { if (ch === '.') return; if ('EVP'.includes(ch)) { cx.fillStyle = Motor.CORES_PADRAO[ch]; cx.beginPath(); cx.arc((x + .5) * T, (y + .5) * T, T * .4, 0, 7); cx.fill(); } else Motor.desenharLadrilho(cx, ch, x * T, y * T, T, Object.assign({}, Motor.CORES_PADRAO, App.p.cores), 0); }));
      return h('span', { class: 'carimbo' + (carimbo === m ? ' on' : '') }, h('button', { onclick: () => { carimbo = carimbo === m ? null : m; copiando = false; App.cena.selecionar = false; $('#m2d-selecionar').classList.remove('on'); carimbos(); info(carimbo ? 'Clique na fase para colar “' + nome + '”.' : ''); } }, cv, h('small', {}, nome)), i == null ? null : h('button', { class: 'mini', 'aria-label': 'Apagar ' + nome, onclick: () => { meus.splice(i, 1); carimbo = null; App.mudou(); carimbos(); } }, '×')); };
    c.replaceChildren(h('button', { id: 'm2d-copiar', class: copiando ? 'on' : '', 'aria-pressed': String(copiando), onclick: () => { copiando = !copiando; carimbo = null; App.cena.selecionar = false; $('#m2d-selecionar').classList.remove('on'); carimbos(); info(copiando ? 'Arraste na fase em volta do pedaço que quer guardar.' : ''); } }, '✂ Guardar um pedaço'), ...PRONTOS.map(([n, m]) => bt(n, m)), ...meus.map((k, i) => bt(k.nome, k.mapa, i)));
  }
  const info = t => { $('#m2d-info').textContent = t; };
  App.carimbos = {
    montar: () => h('details', { id: 'm2d-carimbos', ontoggle: e => { if (e.target.open) carimbos(); else { carimbo = null; copiando = false; } } }, h('summary', {}, 'Carimbos: repetir pedaços da fase'), h('div', { class: 'linha', id: 'm2d-carimbos-lista' })),
    get ativo() { return !!carimbo || copiando; }, abrir() { carimbo = null; copiando = false; const d = $('#m2d-carimbos'); if (d && d.open) carimbos(); },
    // devolve true quando já cuidou do clique
    soltar(a, b) {
      const m = App.cena.fase().mapa;
      if (copiando) {
        const x0 = Math.max(0, Math.min(a[0], b[0])), x1 = Math.min(m[0].length - 1, Math.max(a[0], b[0])), y0 = Math.max(0, Math.min(a[1], b[1])), y1 = Math.min(m.length - 1, Math.max(a[1], b[1])); if (x1 < x0 || y1 < y0) return;
        const pedaco = m.slice(y0, y1 + 1).map(l => l.slice(x0, x1 + 1).replace(/[PF]/g, '.')); if (!/[^.]/.test(pedaco.join(''))) { info('Esse pedaço está vazio.'); return; }
        const l = doProjeto(); if (l.length >= 24) { toast('Já há 24 carimbos. Apague um para guardar outro.', 'aviso'); return; } l.push({ nome: 'Meu pedaço ' + (l.length + 1), mapa: pedaco }); copiando = false; carimbo = pedaco; App.mudou(); carimbos(); info('Guardado. Clique na fase para colar.');
      } else if (carimbo) {
        App.cena.guardar(); const obj = App.cena.fase().objetos; carimbo.forEach((l, y) => [...l].forEach((ch, x) => { const X = b[0] + x, Y = b[1] + y - carimbo.length + 1; if (ch === '.' || Y < 0 || Y >= m.length || X < 0 || X >= m[0].length || 'PF'.includes(m[Y][X])) return; m[Y] = m[Y].slice(0, X) + ch + m[Y].slice(X + 1); if (obj) delete obj[X + ',' + Y]; })); App.mudou(); App.cena.desenhar();
      }
    },
  };
})();
