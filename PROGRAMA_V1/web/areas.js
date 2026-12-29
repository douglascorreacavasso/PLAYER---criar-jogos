// PLAYER · áreas do programa: em que área cada mesa aparece. Mesa sem área definida vai para o Laboratório.
'use strict';
(function (G) {
  const lista = [
    { id: 'comecar', nome: 'Começar', desc: 'Da ideia ao primeiro jogo.', mesas: ['historia', 'cain_historia', 'banco_ideias', 'biblioteca_modelos', 'exemplos', 'perfis_jogo'] },
    { id: 'cena', nome: 'Cena', desc: 'Monte as fases e o mundo.', mesas: ['m2d', 'mapa_jogo', 'm3d', 'modelo_config'] },
    { id: 'desenho', nome: 'Desenho', desc: 'Desenhar, pintar em pixel e animar o herói.', mesas: ['desenhar', 'pixel', 'animacao'] },
    { id: 'modelos', nome: '3D e blocos', desc: 'Modelos, bonecos de blocos e personagens.', mesas: ['voxel_anima', 'malhasprof', 'rig_npc', 'voxel_foto'] },
    { id: 'materiais', nome: 'Materiais', desc: 'Pedra, madeira, metal e outras superfícies.', mesas: ['chao_paredes', 'texturestudio', 'graficos', 'superficie_motores', 'qualidade_regional'] },
    { id: 'efeitos', nome: 'Efeitos', desc: 'Fogo, água, ar, terra, luz e faíscas, cada um no seu lugar.', mesas: ['efeitos_elementos', 'particulas', 'iluminacao_cena'] },
    { id: 'logica', nome: 'Lógica', desc: 'Como o jogo funciona.', mesas: ['eventos', 'movimento', 'pontuacao', 'controles', 'sons'] },
    { id: 'mimetismo', nome: 'Mimetismo', desc: 'Aprenda com um jogo que já existe.', mesas: ['mimetismo', 'observacao_movimento', 'comparacao_visual', 'sprite_observado', 'fisica_observada', 'componentes_reutilizaveis'] },
    { id: 'publicar', nome: 'Publicar', desc: 'Confira, exporte e recupere.', mesas: ['validacao_jogabilidade', 'exportar_jogo', 'integridade_projeto'] },
    { id: 'laboratorio', nome: 'Laboratório', desc: 'Estudos técnicos e diagnósticos.', mesas: ['totem_lod', 'solid_contact'], links: [
      { nome: 'Bancada universal', href: 'canonical_workbench.html' }, { nome: 'Projeto do Studio Games', href: 'studio-bridge.html', mesmaJanela: true },
      { nome: 'Grafo de experiência', href: 'development_graph.html' }, { nome: 'Diagnóstico de sombras', href: 'shadow-check.html' }] },
  ];
  const rotulos = { voxel_anima: 'Bonecos de blocos', animacao: 'Animar o herói', particulas: 'Efeitos do momento', superficie_motores: 'Misturar e envelhecer', qualidade_regional: 'Detalhe por região', totem_lod: 'Totem de materiais', solid_contact: 'Contato entre sólidos', pontuacao: 'Pontuação e barras', desenhar: 'Estúdio de desenho', m2d: 'Fases 2D', m3d: 'Mundo 3D', modelo_config: 'Regras do jogo-base', biblioteca_modelos: 'Modelos de jogos', texturestudio: 'Texturas', malhasprof: 'Modelos 3D', graficos: 'Formas e materiais',
    rig_npc: 'Personagens 3D', iluminacao_cena: 'Luz e atmosfera', movimento: 'Movimento', mimetismo: 'Copiar uma tela', observacao_movimento: 'Movimento em vídeo', comparacao_visual: 'Comparar imagens',
    sprite_observado: 'Sprites e animações', fisica_observada: 'Física e mecânicas', componentes_reutilizaveis: 'Peças guardadas', validacao_jogabilidade: 'Dá para terminar?', exportar_jogo: 'Exportar o jogo', integridade_projeto: 'Salvar e recuperar' };
  const de = mesa => (lista.find(a => a.mesas.includes(mesa)) || { id: 'laboratorio' }).id;
  function ordenar(area, ids) { const m = lista.find(a => a.id === area).mesas, pos = id => { const i = m.indexOf(id); return i < 0 ? 999 : i; }; return ids.filter(id => de(id) === area).sort((x, y) => pos(x) - pos(y)); }
  function primeira(area, itens, p) {
    if (area === 'cena' && p) { const alvo = p.mechanics ? 'modelo_config' : p.genero === '3d' || p.dimensao === '3d' ? 'm3d' : 'm2d'; if (itens.includes(alvo)) return alvo; }
    return itens[0];
  }
  G.PlayerAreas = Object.freeze({ lista, de, ordenar, primeira, rotulo: (id, nome) => rotulos[id] || nome });
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.PlayerAreas;
