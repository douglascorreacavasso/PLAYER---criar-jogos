// PLAYER · mesas de começo: História e regras, Desenhar o jogo, Exemplos jogáveis (Claude, 02/12/2026).
'use strict';
(function () {
  const { h, $, toast } = App;

  // ================================================================== HISTÓRIA E REGRAS
  let ultimaIdent = null;
  App.mesa('historia', {
    nome: 'História e regras', icone: '📜', grupo: 'Começar', dica: 'Escreva a história, o objetivo e as regras; o Player identifica o tipo de jogo e sugere como fazer.',
    montar(box) {
      box.append(
        h('div', { class: 'cab' }, h('h2', {}, 'Escreva como você quer o jogo'), h('p', { class: 'fraco' }, 'Conte a história, o objetivo e as regras do jeito que vier. Ex.: “Um gato laranja pula de telhado em telhado à noite para pegar 10 moedas. Tem 3 vidas e pulo duplo.”')),
        h('div', { class: 'duas' },
          h('div', { class: 'cartao' },
            h('textarea', { id: 'hist-texto', rows: 10, placeholder: 'Era uma vez…', dica: 'História e regras|Escreva livre. Números como “3 vidas”, “pegar 20 moedas”, “60 segundos” viram regras.' }),
            h('div', { class: 'linha' },
              h('button', { class: 'bt', id: 'hist-perfis', onclick: () => App.perfisDeHistoria($('#hist-texto').value) }, 'Criar por perfis de jogo'),
              h('button', { class: 'bt forte', id: 'hist-identificar', dica: 'Identificar o tipo de jogo|Lê o texto, acha o tipo de jogo mais provável, as regras e dá sugestões.', onclick: identificar }, '🔎 Identificar o tipo de jogo'),
              h('button', { class: 'bt', id: 'hist-cain', dica: 'CAIN cria tudo|Com só duas linhas, o CAIN inventa o que falta e entrega três jogos completos.', onclick: () => { App.ir('cain_historia'); $('#cain-texto').value = $('#hist-texto').value; } }, '🧠 CAIN cria o resto'),
              h('button', { class: 'bt', id: 'hist-exemplo', dica: 'Exemplo de texto|Coloca um texto de exemplo para você ver como funciona.', onclick: () => { $('#hist-texto').value = App.Generos().EXEMPLOS[Math.floor(Math.random() * 7)].historia; identificar(); } }, 'Ver um exemplo'))),
          h('div', { class: 'cartao', id: 'hist-resultado' }, h('p', { class: 'fraco' }, 'O resultado aparece aqui: o tipo de jogo, as regras que entendi e as sugestões.'))));
    },
    abrir(p) { if (p && p.historia && !$('#hist-texto').value) $('#hist-texto').value = p.historia; },
  });
  App.Generos = () => window.Generos;

  async function pesosAprendidos() { try { const r = await App.api('/api/player/pesos_genero', {}); return r.pesos || {}; } catch (e) { return {}; } }
  async function identificar() {
    const texto = $('#hist-texto').value.trim();
    if (!texto) { toast('Escreva alguma coisa sobre o jogo primeiro.', 'aviso'); return; }
    const pesos = await pesosAprendidos();
    const lista = Generos.identificar(texto, pesos), regras = Generos.lerRegras(texto);
    ultimaIdent = { texto, lista, regras };
    const top = lista[0], g = Generos.GENEROS[top.id];
    const caixa = $('#hist-resultado'); caixa.innerHTML = '';
    caixa.append(
      h('h3', {}, g.icone + ' ' + g.nome + ' ', h('small', { class: 'fraco' }, Math.round(top.confianca * 100) + '% de certeza')),
      h('p', {}, g.desc),
      h('p', { class: 'fraco' }, 'Palavras que levaram a isso: ' + top.palavras.join(', ')),
      h('div', { class: 'barras' }, ...lista.slice(0, 4).map(r => h('div', { class: 'barra-gen', dica: r.nome + '|' + Math.round(r.confianca * 100) + '% · clique para escolher este tipo', onclick: () => criarCom(r.id) },
        h('span', {}, r.icone + ' ' + r.nome), h('i', { style: { width: Math.max(3, r.confianca * 100) + '%' } })))),
      h('h4', {}, 'Regras que entendi'),
      regras.notas.length ? h('ul', {}, ...regras.notas.map(n => h('li', {}, n))) : h('p', { class: 'fraco' }, 'Nenhuma regra com número ou palavra-chave. Vou usar o padrão do tipo de jogo.'),
      h('h4', {}, 'Sugestões'), h('ul', {}, ...Generos.sugestoes(top.id, regras).map(s => h('li', {}, s))),
      h('div', { class: 'linha' },
        h('button', { class: 'bt forte', id: 'hist-criar', dica: 'Criar o jogo|Monta o projeto com o tipo, as regras e uma fase pronta para você mexer.', onclick: () => criarCom(top.id) }, '✨ Criar o jogo com isto'),
        h('button', { class: 'bt', id: 'hist-certo', dica: 'Acertou|Ensina o Player que este texto é deste tipo de jogo (vai para o grafo).', onclick: () => apontar(top.id, true) }, '👍 Acertou o tipo'),
        h('button', { class: 'bt', id: 'hist-errado', dica: 'Errou|Ensina o Player que errou; depois clique na barra do tipo certo.', onclick: () => apontar(top.id, false) }, '👎 Errou o tipo')));
  }
  async function apontar(id, certo) {
    if (!ultimaIdent) return;
    try { await App.api('/api/player/apontar_genero', { genero: id, certo, palavras: ultimaIdent.lista.find(r => r.id === id).palavras, texto: ultimaIdent.texto.slice(0, 500) }); toast(certo ? 'Anotado: acertou.' : 'Anotado: errou. Clique na barra do tipo certo para criar com ele.'); }
    catch (e) { toast('Não anotei: ' + e.message, 'erro'); }
  }
  function criarCom(genero) {
    if (!ultimaIdent) return;
    if (ultimaIdent.lista[0].id !== genero) App.api('/api/player/apontar_genero', { genero, certo: true, palavras: ultimaIdent.lista.find(r => r.id === genero).palavras, texto: ultimaIdent.texto.slice(0, 500) }).catch(() => {});
    const p = Generos.projetoDe(genero, ultimaIdent.regras, { historia: ultimaIdent.texto });
    if (ultimaIdent.regras.dimensao === 'pixel') p.dimensao = 'pixel';
    if(!App.abrirProjeto(p))return; App.mudou();
    toast('Projeto criado: ' + p.nome + '. Aperte F5 para testar.');
  }
  App.criarDeHistoria = (texto) => { $('#hist-texto') || App.ir('historia'); App.ir('historia'); $('#hist-texto').value = texto; return identificar(); };

  // ================================================================== DESENHAR O JOGO (rabisco vira fase ou personagem)
  const CORES_RABISCO = [
    { cor: '#2b2b2b', ch: '#', nome: 'Chão (preto)' }, { cor: '#d9534f', ch: '^', nome: 'Perigo (vermelho)' }, { cor: '#f0c419', ch: 'o', nome: 'Moeda (amarelo)' },
    { cor: '#3fa34d', ch: 'F', nome: 'Chegada (verde)' }, { cor: '#3a7bd5', ch: 'P', nome: 'Início (azul)' }, { cor: '#8e44ad', ch: 'E', nome: 'Inimigo (roxo)' }, { cor: '#ffffff', ch: '.', nome: 'Borracha (branco)' },
  ];
  let rab = null;
  App.mesa('desenhar', {
    nome: 'Desenhar o jogo', icone: '✏️', grupo: 'Começar', dica: 'Rabisque a fase com cores (preto = chão, amarelo = moeda…) ou abra a foto de um desenho; vira fase jogável.',
    montar(box) {
      box.append(h('div', { class: 'cab' }, h('h2', {}, 'Desenhe a fase'), h('p', { class: 'fraco' }, 'Cada cor é uma peça: preto = chão, vermelho = perigo, amarelo = moeda, verde = chegada, azul = início, roxo = inimigo. Pode também abrir a foto de um desenho no papel.')),
        h('div', { class: 'linha', id: 'rab-cores' }, ...CORES_RABISCO.map((c, i) => h('button', { class: 'bt cor' + (i === 0 ? ' on' : ''), style: { borderLeft: '14px solid ' + c.cor }, dica: c.nome + '|Desenhar com esta cor.', onclick: e => { rab.cor = i; document.querySelectorAll('#rab-cores .cor').forEach(b => b.classList.remove('on')); e.currentTarget.classList.add('on'); } }, c.nome)),
          h('label', { class: 'bt', dica: 'Grossura|Tamanho do pincel.' }, 'Pincel ', h('input', { type: 'range', min: 4, max: 60, value: 18, id: 'rab-grossura' })),
          h('button', { class: 'bt', id: 'rab-limpar', dica: 'Limpar|Apaga o desenho todo.', onclick: () => limparRab() }, 'Limpar'),
          h('button', { class: 'bt', id: 'rab-desfazer', dica: 'Desfazer|Volta o último traço.', onclick: () => { if (rab.hist.length) rab.cx.putImageData(rab.hist.pop(), 0, 0); } }, 'Desfazer'),
          h('label', { class: 'bt', dica: 'Abrir foto|Abre a foto de um desenho feito no papel com canetinhas coloridas.' }, '📷 Abrir foto do papel', h('input', { type: 'file', accept: 'image/*', hidden: true, id: 'rab-arquivo', onchange: abrirFotoRab }))),
        h('div', { class: 'duas larga' },
          h('canvas', { id: 'rab-canvas', width: 1200, height: 360, class: 'quadro', dica: 'Prancheta|Desenhe com o mouse, caneta ou dedo.' }),
          h('div', { class: 'cartao' },
            h('label', {}, 'Tipo de jogo ', h('select', { id: 'rab-genero', dica: 'Tipo|Plataforma usa gravidade; aventura e labirinto são vistos de cima.' }, ...['plataforma', 'corredor', 'aventura', 'labirinto', 'nave'].map(g => h('option', { value: g }, Generos.GENEROS[g].nome)))),
            h('label', {}, 'Altura em blocos ', h('input', { type: 'number', id: 'rab-linhas', min: 6, max: 40, value: 12, dica: 'Blocos|Em quantas linhas de blocos o desenho é dividido.' })),
            h('button', { class: 'bt forte', id: 'rab-converter', dica: 'Virar fase|Transforma o desenho em fase jogável e confere se dá para chegar ao fim.', onclick: converterRab }, '🎮 Virar fase jogável'),
            h('button', { class: 'bt', id: 'rab-personagem', dica: 'Virar personagem|Leva o desenho para a mesa Personagem (pixel, poses, GIF).', onclick: () => { App.paraPersonagem && App.paraPersonagem(rab.cv.toDataURL()); } }, '🐱 Usar como personagem'),
            h('div', { id: 'rab-saida', class: 'fraco' }, 'A prévia da fase aparece aqui.'))));
      const cv = $('#rab-canvas'); rab = { cv, cx: cv.getContext('2d', { willReadFrequently: true }), cor: 0, hist: [] }; limparRab();
      let des = false, ult = null;
      const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
      cv.addEventListener('pointerdown', e => { des = true; rab.hist.push(rab.cx.getImageData(0, 0, cv.width, cv.height)); if (rab.hist.length > 30) rab.hist.shift(); ult = pos(e); traco(ult, ult); cv.setPointerCapture(e.pointerId); });
      cv.addEventListener('pointermove', e => { if (!des) return; const p = pos(e); traco(ult, p); ult = p; });
      cv.addEventListener('pointerup', () => { des = false; });
    },
  });
  function limparRab() { rab.cx.fillStyle = '#ffffff'; rab.cx.fillRect(0, 0, rab.cv.width, rab.cv.height); }
  function traco(a, b) { const c = rab.cx; c.strokeStyle = CORES_RABISCO[rab.cor].cor; c.lineWidth = +$('#rab-grossura').value; c.lineCap = 'round'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  async function abrirFotoRab(e) {
    const f = e.target.files[0]; if (!f) return;
    try { const c = await Img.carregar(f); const e2 = Math.min(rab.cv.width / c.width, rab.cv.height / c.height); limparRab(); rab.cx.drawImage(c, (rab.cv.width - c.width * e2) / 2, (rab.cv.height - c.height * e2) / 2, c.width * e2, c.height * e2); toast('Foto aberta. Agora clique em “Virar fase jogável”.'); }
    catch (er) { toast(er.message, 'erro'); }
    e.target.value = '';
  }
  // cada célula vira a peça cuja cor domina (com tolerância, para foto de papel)
  function corPara(r, g, b) {
    let melhor = '.', md = 1e9;
    for (const c of CORES_RABISCO) { const v = parseInt(c.cor.slice(1), 16), cr = v >> 16, cg = (v >> 8) & 255, cb = v & 255; const d = (r - cr) ** 2 + (g - cg) ** 2 + (b - cb) ** 2; if (d < md) { md = d; melhor = c.ch; } }
    return melhor;
  }
  function rabiscoParaMapa(cv, linhas) {
    const H = linhas, celula = cv.height / H, W = Math.max(8, Math.round(cv.width / celula));
    const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; const mapa = [];
    for (let y = 0; y < H; y++) {
      let s = '';
      for (let x = 0; x < W; x++) {
        const cont = {};
        for (let yy = 0; yy < 6; yy++) for (let xx = 0; xx < 6; xx++) {
          const px = Math.min(cv.width - 1, Math.floor((x + (xx + 0.5) / 6) * celula)), py = Math.min(cv.height - 1, Math.floor((y + (yy + 0.5) / 6) * celula)), i = (py * cv.width + px) * 4;
          const ch = corPara(d[i], d[i + 1], d[i + 2]); cont[ch] = (cont[ch] || 0) + 1;
        }
        const tinta = Object.entries(cont).filter(([k]) => k !== '.').sort((a, b) => b[1] - a[1])[0];
        s += tinta && tinta[1] >= 7 ? tinta[0] : '.';
      }
      mapa.push(s);
    }
    // só um início e uma chegada
    let achouP = false; const out = mapa.map(l => l.split('').map(c => { if (c === 'P') { if (achouP) return '.'; achouP = true; } return c; }).join(''));
    return out;
  }
  function converterRab() {
    const linhas = Math.max(6, Math.min(40, +$('#rab-linhas').value || 12)), genero = $('#rab-genero').value;
    const mapa = rabiscoParaMapa(rab.cv, linhas);
    const faltas = [];
    if (!mapa.some(l => l.includes('P'))) { faltas.push('não achei o início (azul): pus no canto esquerdo'); const y = mapa.findIndex((l, i) => mapa[i + 1] && mapa[i + 1][1] === '#'); const yy = y >= 0 ? y : 0; mapa[yy] = mapa[yy].slice(0, 1) + 'P' + mapa[yy].slice(2); }
    if (!mapa.some(l => l.includes('F'))) { faltas.push('não achei a chegada (verde): pus no fim'); const x = mapa[0].length - 2; let y = mapa.findIndex((l, i) => mapa[i + 1] && mapa[i + 1][x] === '#'); if (y < 0) y = 0; mapa[y] = mapa[y].slice(0, x) + 'F' + mapa[y].slice(x + 1); }
    if (genero === 'plataforma' || genero === 'corredor') { const ult = mapa.length - 1; if (!mapa[ult].includes('#')) { faltas.push('sem chão embaixo: pus um chão'); mapa[ult] = '#'.repeat(mapa[ult].length); } }
    const p = Generos.projetoDe(genero, {}, { nome: 'Fase desenhada', origem: 'desenho' });
    p.fases = [{ nome: 'Fase desenhada', mapa, fundo: '#26283b', fundo2: '#3b3550' }];
    const prova = App.provarFase ? App.provarFase(p) : null;
    const s = $('#rab-saida'); s.innerHTML = '';
    s.append(h('pre', { class: 'mapa-mini' }, mapa.join('\n')),
      faltas.length ? h('p', { class: 'aviso' }, 'Ajustei: ' + faltas.join('; ') + '.') : '',
      prova ? h('p', { class: prova.ok ? 'ok' : 'aviso' }, prova.ok ? '✓ O robô de teste conseguiu chegar ao fim.' : '⚠ O robô de teste não chegou ao fim (' + prova.motivo + '). Dá para corrigir na Mesa 2D.') : '',
      h('button', { class: 'bt forte', id: 'rab-abrir', dica: 'Abrir na Mesa 2D|Abre a fase desenhada para editar e testar.', onclick: () => { if(App.abrirProjeto(p, 'm2d')) App.mudou(); } }, 'Abrir na Mesa 2D'));
  }

  // ================================================================== EXEMPLOS JOGÁVEIS
  App.mesa('exemplos', {
    nome: 'Exemplos jogáveis', icone: '🕹', grupo: 'Começar', dica: 'Jogos prontos de vários tipos para jogar, copiar e fazer variações.',
    montar(box) {
      box.append(h('div', { class: 'cab' }, h('h2', {}, 'Exemplos jogáveis'), h('p', { class: 'fraco' }, 'Jogue, faça uma variação (fase nova com as mesmas regras) ou abra como projeto seu para mexer. O que você gostar vai para o baú.')),
        h('button',{class:'bt forte',onclick:()=>App.ir('biblioteca_modelos')},'Abrir biblioteca ampliada: 1D, 2D e 3D'),
        h('div', { class: 'grade-cartoes', id: 'ex-lista' }, ...Generos.EXEMPLOS.map(ex => {
          const g = Generos.GENEROS[ex.genero]; const mini = h('canvas', { width: 280, height: 120, class: 'mini' });
          setTimeout(() => miniatura(mini, Generos.projetoExemplo(ex)), 30);
          return h('div', { class: 'cartao ex', id: 'ex-' + ex.id }, mini, h('h3', {}, g.icone + ' ' + ex.nome), h('p', { class: 'fraco' }, ex.historia),
            h('div', { class: 'linha' },
              h('button', { class: 'bt forte', dica: 'Jogar|Abre o exemplo para jogar agora (F5 fecha).', onclick: () => App.testar(Generos.projetoExemplo(ex)) }, '▶ Jogar'),
              h('button', { class: 'bt', dica: 'Variação|Gera outra fase do mesmo jeito e abre para jogar.', onclick: () => App.testar(Generos.projetoExemplo(ex, 1 + Math.floor(Math.random() * 50))) }, '🎲 Variação'),
              h('button', { class: 'bt', dica: 'Abrir como meu|Copia o exemplo para um projeto seu, que você pode mudar.', onclick: () => { const p = Generos.projetoExemplo(ex); p.id = Generos.novoId(); if(App.abrirProjeto(p)) App.mudou(); } }, 'Abrir como meu'),
              h('button', { class: 'bt', dica: 'Guardar no baú|Guarda o jeito deste jogo (tipo, regras, física) como itens no baú.', onclick: () => App.guardarJogoNoBau(Generos.projetoExemplo(ex), 'exemplo') }, '🧰')));
        })));
    },
  });
  function miniatura(cv, p) {
    if(p.mechanics&&window.PlayerMechanicsView){PlayerMechanicsView.draw(cv,PlayerMechanics.create(p.mechanics.type,p.mechanics.config));return;}
    const cx = cv.getContext('2d'); cx.fillStyle = (p.fases[0] && p.fases[0].fundo) || '#26283b'; cx.fillRect(0, 0, cv.width, cv.height);
    if (p.genero === '3d') { cx.fillStyle = '#9fc5e8'; cx.font = '600 22px Segoe UI'; cx.fillText('3D', 120, 66); return; }
    const m = p.fases[0].mapa, T = Math.min(cv.width / Math.min(60, m[0].length), cv.height / m.length);
    for (let y = 0; y < m.length; y++) for (let x = 0; x < Math.min(60, m[y].length); x++) { const ch = m[y][x]; if (ch === '.') continue; cx.fillStyle = Object.assign({}, Motor.CORES_PADRAO, p.cores)[ch] || '#888'; cx.fillRect(x * T, y * T, T, T); }
  }
  App.miniatura = miniatura;
})();
