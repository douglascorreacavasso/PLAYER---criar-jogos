// PLAYER · tela inicial, tutorial e aulas (usa padrao.js e tour.js). Sem este arquivo, Início, Aulas e Tutorial não respondem.
'use strict';
(function (G) {
  const { $, App } = { $: G.App.$, App: G.App };
  const ICONE = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M18 18h28c9 0 15 9 15 19 0 8-3 13-8 13-6 0-8-8-13-8H24c-5 0-7 8-13 8-5 0-8-5-8-13 0-10 6-19 15-19z" fill="#4cc3ff"/><path d="M20 25v12M14 31h12" stroke="#071222" stroke-width="4" stroke-linecap="round"/><circle cx="43" cy="28" r="3" fill="#071222"/><circle cx="49" cy="34" r="3" fill="#071222"/></svg>';
  const em = id => App.mesaAtual === id;

  G.Tour.registrar({ nome: 'principal', titulo: 'Conheça o PLAYER', passos: [
    { alvo: '#areas', titulo: 'As áreas', texto: 'O programa segue a ordem de criar um jogo: começar, montar a cena, fazer a arte, definir a lógica, testar e publicar.', antes: () => App.ir('historia') },
    { alvo: '#trilho', titulo: 'As mesas da área', texto: 'Aqui ficam as mesas da área aberta. Troque de área em cima e de mesa aqui.' },
    { alvo: '#hist-texto', titulo: 'Escreva o seu jogo', texto: 'Conte a história e as regras do seu jeito. O PLAYER identifica o tipo de jogo.' },
    { alvo: '#hist-identificar', titulo: 'Identificar', texto: 'Este botão lê o texto e mostra o tipo de jogo, as regras e o botão de criar.' },
    { alvo: '#nome-projeto', titulo: 'Nome do projeto', texto: 'O nome do jogo aberto aparece aqui, com o aviso de salvo ao lado.' },
    { alvo: '#bt-testar', titulo: 'Testar', texto: 'Joga o seu jogo na hora. A tecla F5 faz o mesmo.' },
  ] });

  const aulas = [
    { id: 'historia', titulo: 'Da história ao jogo', resumo: 'Escreva uma ideia e crie o jogo.', pontos: 10, passos: [
      { alvo: '#hist-texto', texto: 'Escreva uma frase sobre o seu jogo, com pelo menos 20 letras. Exemplo: “Um gato pula de telhado em telhado e pega 10 moedas”.', antes: () => { App.ir('historia'); $('#hist-texto').value = ''; $('#hist-resultado').replaceChildren(); }, feito: () => $('#hist-texto').value.trim().length >= 20 },
      { alvo: '#hist-identificar', texto: 'Clique em <b>Identificar o tipo de jogo</b>.', feito: () => !!$('#hist-criar') },
      { alvo: '#hist-criar', texto: 'Clique em <b>Criar o jogo</b>. A fase aparece pronta para mexer.', feito: () => !em('historia') }] },
    { id: 'fase', titulo: 'Montar uma fase', resumo: 'Pinte peças e teste.', pontos: 10, passos: [
      { alvo: '#m2d-p-111', texto: 'Escolha a peça <b>Moeda</b>.', antes: () => App.ir('m2d'), feito: () => { const b = $('#m2d-p-111'); return !!b && b.classList.contains('on'); } },
      { alvo: '#m2d-canvas', texto: 'Clique na grade para colocar uma moeda.', antes: () => { aulas.moedas = contar('o'); }, feito: () => contar('o') > aulas.moedas },
      { alvo: '#bt-testar', texto: 'Aperte <b>Testar</b> ou F5 para jogar.', feito: () => !$('#teste').hidden },
      { alvo: '#teste-fechar', texto: 'Feche o teste para voltar à fase.', feito: () => $('#teste').hidden }] },
    { id: 'pixel', titulo: 'Desenhar em pixel', resumo: 'Faça um quadro na Mesa Pixel.', pontos: 10, passos: [
      { alvo: '#area-desenho', texto: 'Abra a área <b>Desenho</b>.', antes: () => App.ir('m2d'), feito: () => G.PlayerAreas.de(App.mesaAtual) === 'desenho' },
      { alvo: '#px-canvas', texto: 'Desenhe na grade com o lápis. Quando terminar, clique em Entendi.', antes: () => App.ir('pixel') }] },
    { id: 'publicar', titulo: 'Conferir e exportar', resumo: 'Veja se dá para terminar e gere o jogo.', pontos: 10, passos: [
      { alvo: '#area-publicar', texto: 'Abra a área <b>Publicar</b>.', antes: () => App.ir('m2d'), feito: () => G.PlayerAreas.de(App.mesaAtual) === 'publicar' },
      { alvo: '#bt-exportar_jogo', texto: 'Abra <b>Exportar o jogo</b>. No modo aula nada é gravado de verdade.', feito: () => em('exportar_jogo') }] },
  ];
  function contar(ch) { const p = App.p, f = p && p.fases && p.fases[p.faseAtual || 0]; return f ? f.mapa.join('').split(ch).length - 1 : 0; }

  async function ligar() {
    await G.Padrao.iniciar({
      id: 'player', nome: 'PLAYER', subtitulo: 'Crie jogos a partir de uma ideia, um desenho ou um modelo', icone: ICONE, semSplash: true,
      novo: { rotulo: 'Novo jogo pela história', descricao: 'Escreva a ideia; o PLAYER monta a primeira fase.', acao: () => App.ir('historia') },
      modos: [
        { nome: 'Desenhar uma fase', descricao: 'Um rabisco ou uma foto do papel vira fase.', icone: '✏️', acao: () => App.ir('desenhar') },
        { nome: 'Partir de um modelo', descricao: 'Escolha um jogo-base e mude as regras.', icone: '▦', acao: () => App.ir('biblioteca_modelos') },
        { nome: 'Copiar um jogo que existe', descricao: 'Use uma tela ou um vídeo como ponto de partida.', icone: '◉', acao: () => App.ir('mimetismo') },
      ],
      recentes: async () => (await App.listarProjetos()).map(p => ({ nome: p.nome, detalhe: p.erro ? 'não abriu: ' + p.erro : 'revisão ' + p.rev, quando: (p.salvo_em || '').replace('T', ' ').slice(0, 16), abrir: () => App.abrirPorId(p.id) })),
      tour: 'principal', aulas,
      aoEntrarAula: () => { App._guardarReal(); App.Bau.itensAula = []; App.p = null; App.abrirProjeto(G.Generos.projetoDe('plataforma', {}, { nome: 'Jogo da aula', semente: 3 }), 'm2d'); },
      aoSairAula: () => { App.fecharTeste(); App.Bau.itensAula = []; App._voltarReal(); App.ir(App.p ? App.mesaAtual : 'historia'); },
    });
  }
  G.PlayerPadrao = { ligar, aulas };
})(window);
