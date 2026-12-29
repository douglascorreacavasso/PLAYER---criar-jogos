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
              h('button', { class: 'bt', id: 'hist-cain', dica: 'PLAYER cria|Com só duas linhas, o PLAYER inventa o que falta e entrega três jogos completos.', onclick: () => { App.ir('cain_historia'); $('#cria-texto').value = $('#hist-texto').value; } }, '✨ PLAYER cria o resto'),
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
