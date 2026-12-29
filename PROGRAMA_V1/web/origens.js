// PLAYER · Origem: marca na própria tela de onde veio cada item. Só entra aqui como vindo de outro programa o que foi trazido de verdade.
// Mesa com lista em ITENS mostra só a lista: toda mesa nova ou mudada precisa ter tudo listado.
// Mesa sem lista não mudou, e seus blocos aparecem como "já era do PLAYER".
'use strict';
(function (G) {
  const { h, $, $$ } = App;
  const FONTES = {
    P: { nome: 'Já era do PLAYER', cor: '#93a3bd' }, N: { nome: 'Ideia nova', cor: '#ff7ab8' }, C: { nome: 'Criatividade do PLAYER', cor: '#ffcf4a' },
    G: { nome: 'GDevelop', cor: '#a78bfa' }, O: { nome: 'Godot', cor: '#4cc3ff' }, B: { nome: 'Buildbox', cor: '#ff9a4d' }, S: { nome: 'Studio Games', cor: '#6fd68a' }, K: { nome: 'Blockbench', cor: '#5fe0d0' }, V: { nome: 'VoxEdit', cor: '#ffe14d' }, M: { nome: 'MagicaVoxel', cor: '#ff8f6b' },
  };
  // [seletor, fonte, o que é, de onde exatamente, marcar todos os iguais]
  const ITENS = {
    historia: [
      ['.cab', 'P', 'Tela “Era uma vez”', 'Mantida como você pediu.'], ['#hist-texto', 'P', 'Caixa da história', 'Mantida.'],
      ['#hist-cain', 'C', 'PLAYER cria o resto', 'Leva a história para o modo criativo.'], ['#hist-identificar', 'P', 'Identificar o tipo de jogo'],
      ['#hist-perfis', 'P', 'Criar por perfis'], ['#hist-exemplo', 'P', 'Ver um exemplo'], ['#hist-resultado', 'P', 'Regras que o PLAYER entendeu'],
    ],
    cain_historia: [
      ['#cria-texto', 'P', 'Caixa “Era uma vez”', 'A mesma ideia da sua tela preferida.'], ['.cria-campos', 'N', 'Parâmetros, todos opcionais', 'Seu pedido: dimensão, mundo, tipo, lugar, estilo, dificuldade, fases e de onde tirar as ideias.'], ['#cria-criar', 'C', 'Criar três jogos', 'A parte criativa do PLAYER junta tudo o que ele tem.'], ['#cria-surpresa', 'N', 'Criar sem dizer nada', 'Seu pedido: ele inventa até a história.'],
      ['#cria-outros', 'N', 'Pedir outros três'], ['#cria-leitura', 'N', 'Você disse / o PLAYER inventou', 'Separa o que é seu do que foi inventado.'],
      ['.cain-jogo .selo', 'C', 'Fiel, surpresa e extremo', 'Três graus de criatividade.', 1], ['.cain-jogo > canvas', 'B', 'Escolher um jogo pela capa', 'Buildbox: começar escolhendo um modelo pronto.', 1],
      ['.cain-minis', 'N', 'Fases testadas por robô', 'Só aparece jogo que dá para terminar.', 1], ['.cain-jogo > details', 'N', 'Lista do que foi inventado', '', 1],
      ['.cain-jogo > .linha', 'N', 'Jogar antes de escolher', 'Depois abre como projeto comum, para mudar tudo.', 1],
    ],
    desenhar: [
      ['#es-modo-1d', 'N', 'Desenho em 1D', 'Seu pedido: uma faixa de cores no tempo, com ferramentas próprias.'], ['#es-modo-2d', 'N', 'Desenho em 2D', 'Seu pedido: nível CorelDRAW. As funções de curvas, nós, camadas e recortes seguem as dele, refeitas do zero.'],
      ['#es-modo-3d', 'K', 'Desenho em 3D', 'Blockbench: editar, pintar e escolher face no próprio modelo. As funções de esculpir, extrudar e furar seguem ideias do Blender, refeitas do zero.'],
      ['#es-alvo', 'N', 'O que estou desenhando', 'Seu pedido: personagem, item, cenário ou fase.'], ['#es-cria', 'C', 'PLAYER cria', 'A parte criativa inventa um desenho aqui.'],
      ['#es-importa', 'N', 'Importar bonecos e imagens', 'Seu pedido: trazer de outro jogo.'], ['#es-converte', 'N', 'Converter entre 1D, 2D e 3D', 'Seu pedido: conversão automática.'], ['#es-exporta', 'K', 'Exportar', 'Blockbench: sair para jogo e para impressão 3D.'], ['#es-usar', 'P', 'Usar no jogo', 'O PLAYER já fazia isso na Mesa Pixel.'],
    ],
    m2d: [
      ['.m2d-zoom', 'G', 'Área grande e chegar perto', 'GDevelop: a fase ocupa quase a tela toda.'],
      ['.bc-cab h2', 'N', 'Moldura igual em todas as mesas', 'Ferramentas em grupos à esquerda, trabalho no centro, ajustes à direita.'], ['.bc-grupo:has(#m2d-p-35), .bc-grupo:has(#m2d-p-94), .bc-grupo:has(#m2d-p-111), .bc-grupo:has(#m2d-p-80)', 'P', 'Peças para pintar a fase', 'Agora separadas por chão, perigos, prêmios e começo e fim.', 1], ['#cena-arvore', 'O', 'Lista de objetos em árvore', 'Godot: painel Cena, à esquerda.'],
      ['#cena-inspetor h4', 'O', 'Ajustes do que está selecionado', 'Godot: painel Inspetor, à direita.'], ['#insp-quem', 'N', 'Quem é', 'O bicho ou a pessoa da história já aparece desenhado.'], ['#insp-comp', 'G', 'Comportamento pronto do inimigo', 'GDevelop: aba Comportamentos do objeto.'],
      ['#cena-inspetor .campo:not(:has(#insp-quem))', 'B', 'Velocidade e golpes que aguenta', 'Buildbox: ajustes de movimento e de vida.', 1], ['#insp-todos', 'G', 'Usar em todos os iguais', 'GDevelop: o ajuste vale para o objeto, não só para um.'],
      ['[data-aba="camadas"]', 'G', 'Camadas de fundo', 'GDevelop: painel Camadas. A distância entre elas vem do Godot.'], ['[data-aba="camera"]', 'O', 'Câmera com zoom e suavidade', 'Godot: Camera2D.'],
      ['#m2d-selecionar', 'O', 'Ferramenta Selecionar', 'Godot: barra do editor 2D.'], ['#m2d-testar', 'O', 'Testar só esta fase', 'Godot: rodar a cena atual, separado de rodar o projeto.'],
      ['#m2d-raiox', 'N', 'Raio-X da fase', 'O robô joga e mostra por onde passou e onde errou.'], ['#m2d-info', 'N', 'Resultado do Raio-X', 'Tempo, lugares difíceis e trecho sem nada.'],
      ['#m2d-robo', 'P', 'Robô de teste'], ['#m2d-fase', 'P', 'Escolher a fase'], ['#m2d-nova-fase', 'P', 'Criar fase'], ['#m2d-gerar', 'P', 'Gerar fase sozinho'],
      ['#m2d-ferr-ret', 'P', 'Pintar retângulo'], ['#m2d-desfazer, #m2d-refazer', 'P', 'Desfazer e refazer', '', 1], ['#m2d-larg, #m2d-alt', 'P', 'Tamanho da fase', '', 1],
      ['#m2d-genero', 'P', 'Tipo de jogo'], ['#m2d-ceu, #m2d-ceu2', 'P', 'Cor do céu', '', 1], ['#m2d-rolagem', 'P', 'Quadro da fase'],
      ['.bc-grupo:has(#m2d-carimbos-lista)', 'O', 'Carimbos de pedaços da fase', 'Godot: aba Padrões do mapa de blocos.'],
    ],
    m3d: [
      ['.bc-grupo:has(#m3d-add)', 'P', 'Colocar peças'], ['.bc-cab h2', 'N', 'Moldura igual em todas as mesas', 'Ferramentas em grupos à esquerda, trabalho no centro, ajustes à direita.'], ['#m3d-arvore', 'O', 'Lista de peças em árvore', 'Godot: painel Cena, à esquerda.'], ['#m3d-busca', 'G', 'Procurar uma peça', 'GDevelop: Pesquisar instâncias.'],
      ['.obj3d .mini', 'G', 'Esconder e travar peça', 'GDevelop: lista de instâncias, olho e cadeado.'], ['#palco #mesa-m3d canvas', 'K', 'Clicar na peça para escolher', 'Blockbench: seleção direto no modelo. A vista 3D já era do PLAYER.'],
      ['#m3d-inspetor', 'O', 'Ajustes da peça ao lado', 'Godot: Inspetor, à direita.'], ['#m3d-setas', 'S', 'Mover por setas', 'Studio Games: Mover XYZ.'], ['#m3d-encaixe', 'S', 'Encaixe', 'Studio Games: opção Encaixe.'],
      ['#m3d-vistas button:nth-child(-n+3)', 'O', 'Vistas prontas', 'Godot: menu Perspectiva, com frente, lado e cima.', 1], ['#m3d-focar', 'S', 'Focar peça', 'Studio Games: Focar seleção. O PLAYER já tinha um parecido.'],
      ['#m3d-duplicar', 'O', 'Duplicar', 'Godot: duplicar nó.'], ['#m3d-escada', 'N', 'Fazer escada', 'Cinco degraus que dão para subir, a partir da peça escolhida.'], ['#m3d-jogar', 'S', 'Testar sem mudar o jogo', 'Studio Games: Modo teste.'],
      ['#m3d-add, #m3d-tirar, #m3d-desfazer, #m3d-aplicar', 'P', 'Criar, tirar, desfazer e aplicar', '', 1], ['.bc-grupo:has(#m3d-studio)', 'P', 'Troca com o Studio Games'], ['pre', 'P', 'Conferência do mundo'],
    ],
    banco_ideias: [
      ['.cab', 'N', 'Banco de ideias', 'Você pediu: mais jogos na base, para o PLAYER criar com variedade.'], ['#bi-lista', 'N', 'Tipos de jogo que o PLAYER faz', 'Regras escritas do zero. Parte veio das imagens que você mandou, parte dos seus dois documentos (Atlas e Dossiê).'], ['#bi-atlas', 'N', 'Atlas de jogos', 'Os 165 jogos dos seus documentos como base de dados, com o que o PLAYER já faz de cada um.'], ['#bi-receitas', 'C', 'Histórias em capítulos', 'Trinta e quatro misturas de tipos.'],
      ['#bi-refs', 'N', 'Suas referências do Pinterest', 'Só as cores e medidas entram. As imagens ficam na sua pasta.'], ['#bi-pasta', 'N', 'Ligar a pasta das imagens'], ['#bi-base', 'N', 'Consulta a uma base aberta', 'Wikidata, livre e sem senha.'],
    ],
    biblioteca_modelos: [
      ['#mesa-biblioteca_modelos > h2', 'P', 'Biblioteca de jogos-base'], ['[data-example-filter]', 'P', 'Filtro por dimensão'], ['[data-example-grupo]', 'N', 'Filtro por grupo'], ['[data-example-list]', 'N', 'De 12 para 70 jogos-base', 'Os 12 primeiros já existiam. Os 58 novos têm regras escritas do zero.'],
    ],
    voxel_foto: [
      ['.cab', 'M', 'Foto com luz', 'MagicaVoxel: tela de foto, com raios de luz. O motor é nosso e não usa a placa de vídeo.'], ['#vf-topo', 'C', 'PLAYER monta a cena', 'Escolhe luz, câmera e um momento do movimento.'], ['#vf-climas', 'N', 'Climas prontos'], ['#vf-luz', 'M', 'Sol, céu e névoa', 'MagicaVoxel: painel de luz.'], ['#vf-piso', 'M', 'Chão, fundo e quinas', 'MagicaVoxel: painel de exibição.'], ['#vf-quadro', 'M', 'Foto que melhora aos poucos', 'MagicaVoxel: amostras.'], ['#vf-pose', 'N', 'Fotografar no meio do movimento', 'Junta a foto com a mesa Animar blocos.'], ['#vf-camera', 'M', 'Lente, desfoque e maquete', 'MagicaVoxel: painel de câmera.'], ['#vf-revela', 'M', 'Exposição, clarão e borda', 'MagicaVoxel: revelação da foto.'], ['#vf-material', 'M', 'Metal, vidro e luz por cor', 'MagicaVoxel: materiais.'], ['#vf-grupo', 'M', 'Vários bonecos na cena', 'MagicaVoxel: mundo com vários objetos.'], ['#vf-gira', 'M', 'GIF girando', 'MagicaVoxel: foto giratória.'], ['#vf-acao', 'M', 'GIF em ação', 'MagicaVoxel: animação.'], ['#vf-fundo', 'N', 'Virar fundo das fases'],
    ],
    voxel_anima: [
      ['.cab', 'N', 'Animar blocos', 'Você pediu: a mesa do segundo programa, onde o boneco 3D entrava para ser animado.'], ['#va-topo', 'C', 'PLAYER cria o movimento', 'Muda força, ritmo e atraso até ficar outro.'], ['#va-movs', 'V', 'Lista de movimentos', 'VoxEdit: lista de animações do Animator.'], ['#va-prontos', 'N', 'Movimentos prontos', 'Montados para as partes do seu boneco.'], ['#va-uso', 'N', 'Usar no jogo'],
      ['#va-modos', 'V', 'Girar e mover na cena', 'VoxEdit: manipuladores do Animator.'], ['#va-corpo', 'N', 'Regras do corpo', 'Você pediu: regras tiradas das suas Fábricas de Fórmulas, Regras, Receitas e da Metacognição, com pesquisa sobre corpos de verdade.'], ['#ca-prova', 'N', 'Prova do movimento', 'Confere pé, chão, vez de cada perna, asas e olhos.'], ['#va-teste', 'O', 'Testar no teclado, com passagem suave', 'Godot: árvore de animação com estados parado, andar e correr. O código é nosso.'], ['#va-m-puxar', 'K', 'Puxar a mão ou o pé', 'Blockbench: cinemática inversa. O cálculo é nosso.'], ['#va-canvas', 'V', 'Boneco com esqueleto', 'VoxEdit: rig por nós. O osso é a própria parte.'], ['#va-barra', 'V', 'Tocar, marcar e curva', 'VoxEdit: controles da linha do tempo.'], ['#va-colesp', 'N', 'Colar a pose virada'], ['#va-tempo', 'V', 'Linha do tempo por parte', 'VoxEdit: linha do tempo de 24 quadros por segundo.'],
      ['#va-psec', 'V', 'Árvore de partes', 'VoxEdit: hierarquia de nós.'], ['#va-insp', 'V', 'Giro, lugar e eixo em números', 'VoxEdit: inspetor de nós.'], ['#va-levar', 'N', 'GIF, folha de quadros e mundo 3D'],
    ],
    chao_paredes: [
      ['#cp-lugar', 'N', 'Lugar com um toque', 'Troca céu, chão, blocos, cobertura e itens juntos, no jogo em 2D e em 3D.'], ['#cp-tela', 'N', 'A fase de verdade na tela', 'Mostra a sua fase com o material escolhido.'], ['#cp-parte', 'N', 'Parte da fase'],
      ['#cp-mat', 'N', 'Doze materiais feitos por cálculo', 'Relevo, luz e desgaste calculados no PLAYER. Nenhuma foto é usada.'], ['#cp-topo', 'N', 'O que cresce em cima'], ['#cp-volume', 'N', 'Dar volume e pelo', 'Transforma o personagem liso em personagem com volume.'],
    ],
    efeitos_elementos: [
      ['#el-lista', 'N', 'Um lugar para cada elemento', 'Fogo, água, ar, terra, gelo, raio e luz separados.'], ['#el-tipos', 'N', 'Tipos do elemento'], ['#el-estilo', 'N', 'Três jeitos de desenhar'], ['#el-tela', 'N', 'Efeito grande, ao vivo'],
      ['#el-fita', 'N', 'Fita de quadros', 'O último quadro emenda no primeiro.'], ['#el-usar', 'N', 'Usar num momento do jogo'], ['#el-por', 'N', 'Pôr num lugar da fase'], ['#el-so-fogo', 'P', 'Luz e fumaça do fogo', 'Vieram do estúdio de fogo que ficava dentro de Texturas.'],
    ],
    pixel: [
      ['.cab', 'P', 'Mesa Pixel'], ['#px-f-circulo', 'K', 'Formas: círculo', 'Blockbench: ferramenta de formas, no modo Pintar.'], ['#px-f-degrade', 'K', 'Degradê', 'Blockbench: ferramenta de degradê. Em faixas de pixel, do nosso jeito.'],
      ['#px-f-trocar', 'N', 'Trocar uma cor em todos os quadros'], ['#px-usadas', 'K', 'Cores do desenho', 'Blockbench: aba Palette.'], ['#px-na-fase', 'N', 'O desenho dentro do seu jogo', 'No tamanho e no cenário da fase aberta.'],
      ['#px-abas', 'N', 'O mesmo desenho em 1D, 2D e 3D', 'Você pediu. Um modo leva para o outro.'],
      ['#l1-ferr', 'P', 'Ferramentas de pintar', 'As da Mesa Pixel, agora em uma linha.'], ['#l1-mexer', 'N', 'Empurrar, virar e espelhar a linha'], ['#l1-prontos', 'C', 'PLAYER cria o movimento da linha'], ['#l1-canvas', 'N', 'Quadros no tempo', 'A linha em cima e o tempo descendo.'], ['#l1-levar', 'N', 'Levar a linha para 2D e 3D', 'Em 3D a linha gira e vira peça redonda.'],
      ['#vx-topo', 'C', 'PLAYER cria um boneco de blocos', 'Já cortado em partes e com movimentos.'], ['#vx-modos', 'V', 'Modos criar, pintar, apagar e selecionar', 'VoxEdit: barra de modos do Modeler.'], ['#vx-ferr', 'V', 'Formas, face, balde, conta-gotas e eixo', 'VoxEdit: ferramentas do Modeler. Cone e pedaço solto são nossos.'], ['#vx-altura', 'N', 'Altura da forma'], ['#vx-espelho', 'V', 'Espelho nos três eixos', 'VoxEdit: Mirror.'],
      ['#vx-corpo', 'N', 'Montar corpo por membros', 'Você pediu: pernas, braços, asas, olhos, orelhas, nadadeiras e guelras em qualquer número, já andando do jeito certo.'], ['#vx-f-carimbo', 'M', 'Carimbo', 'MagicaVoxel: pincel de padrão.'], ['#vx-formas', 'M', 'Formas prontas', 'MagicaVoxel: formas e sombreadores (rosca, engrenagem, escada, labirinto, relevo, fractal).'], ['#fo-tubo', 'K', 'Tubo pelos pontos', 'Blockbench: curva com tubo.'], ['#fo-formula', 'M', 'Fazer por conta', 'MagicaVoxel: sombreadores por fórmula. O leitor de contas é nosso.'], ['#vx-mudar', 'M', 'Crescer, encolher, casca, repetir, inclinar', 'MagicaVoxel: painel de edição e de modificação.'], ['#mu-graus', 'M', 'Girar em qualquer grau e torcer', 'MagicaVoxel: girar em graus e inclinar. Torcer é nosso.'], ['#vx-juntas', 'O', 'Conta entre partes', 'Godot: peças que se somam e se cortam. O MagicaVoxel tem o mesmo no mundo.'], ['#fo-alinha', 'M', 'Encostar a parte', 'MagicaVoxel: alinhar no centro e no chão.'], ['#vx-estampa', 'M', 'Estampa do desenho 2D', 'MagicaVoxel: textura. Ligar com a aba 2D é nosso.'], ['#vx-ply', 'M', 'Baixar .ply', 'MagicaVoxel: exportar ply.'], ['#vx-fatias', 'M', 'Baixar em fatias', 'MagicaVoxel: exportar fatias.'], ['#vx-sel', 'V', 'Copiar, cortar, colar e inverter', 'VoxEdit: seleção de voxels.'], ['#vx-parte-sel', 'N', 'Virar parte', 'Você pediu: recortar blocos inteiros e animar o pedaço.'], ['#vx-vistas', 'V', 'Vistas e janelas ao mesmo tempo', 'VoxEdit: uma, duas ou quatro vistas.'], ['#vx-so', 'N', 'Só esta parte'],
      ['#vx-cores', 'V', 'Paleta e troca de cor', 'VoxEdit: Color Palette.'], ['#vx-luz', 'V', 'Cor que brilha', 'VoxEdit: Emissive.'], ['#vx-psec', 'V', 'Lista de partes', 'VoxEdit: lista de modelos, com olho e cadeado.'], ['#vx-separar', 'N', 'Separar sozinho', 'Acha cabeça, braços e pernas pela forma.'], ['#vx-forma', 'V', 'Tamanho, girar, virar e aparar', 'VoxEdit: Resize, Rotate, Flip e Trim.'],
      ['#vx-uso', 'N', 'Usar no jogo 2D ou 3D'], ['#vx-trocas', 'V', 'Trazer e levar .vox', 'VoxEdit: importar e exportar .vox. A conversa com o desenho 2D é nossa.'],
      ['#px-f-lapis, #px-f-borracha, #px-f-balde, #px-f-conta, #px-f-linha, #px-f-ret, #px-f-espelho', 'P', 'Ferramentas de pintar', '', 1], ['#px-canvas', 'P', 'Prancheta'], ['#px-quadros', 'P', 'Quadros'], ['#px-previa', 'P', 'Prévia animada'], ['#px-usar', 'P', 'Usar no jogo'],
    ],
    mapa_jogo: [
      ['.cab', 'B', 'Jogo como mapa de telas', 'Buildbox: telas e fases ligadas por nós.'], ['.mj-no', 'B', 'Quadros de tela e fase', 'Buildbox: nós de cena e de tela.', 1],
      ['.mj-leg', 'B', 'Setas de vencer, perder e continuar', 'Buildbox: conexões entre telas.', 1], ['#mj-barra button:nth-child(1)', 'N', 'Tela de história no meio do jogo', 'Leva o seu “Era uma vez” para dentro do jogo.'],
      ['#mj-barra button:nth-child(2)', 'B', 'Colocar fase no mapa'], ['#mj-barra button:nth-child(3), #mj-barra button:nth-child(4)', 'B', 'Telas de fim e de derrota', 'Buildbox: telas de interface do jogo.', 1],
      ['#mj-barra button:nth-child(5)', 'N', 'Montar o mapa sozinho', 'O PLAYER liga suas fases em um clique.'], ['#mj-testar', 'O', 'Jogar do começo ao fim', 'Godot: rodar o projeto inteiro.'], ['#mj-aviso', 'N', 'Aviso de mapa quebrado', 'Diz se alguma tela ficou sem caminho.'],
    ],
    eventos: [
      ['.ev-topo', 'G', 'Regras em duas colunas', 'GDevelop: folha de eventos, condição à esquerda e ação à direita.'], ['.ev-linha:not(.ev-topo) > div > .ev-frase', 'G', 'Frases prontas com valores', 'GDevelop: instruções em frases.', 1],
      ['.ev-linha .linha', 'G', 'Duplicar e apagar regra', 'GDevelop: menu da linha do evento.', 1], ['.ev-linha > div > .ev-mais', 'G', 'Pôr mais uma ação', 'GDevelop: “Adicionar ação” na linha.', 1], ['#ev-nova', 'G', 'Criar regra', 'GDevelop: adicionar evento.'],
      ['#ev-busca', 'G', 'Procurar uma ação pelo nome', 'GDevelop: busca na lista de instruções.'], ['#ev-escolha h5', 'P', 'Os blocos e quem executa', 'Já existiam no PLAYER, mas sem tela para usar.', 1], ['#ev-exemplo', 'N', 'Colocar um exemplo'], ['#ev-texto', 'N', 'Ler as regras como texto'],
    ],
    animacao: [
      ['#an-linha', 'O', 'Linha do tempo com pontos-chave', 'Godot: painel Animação.'], ['#an-chave', 'O', 'Marcar ponto', 'Godot: inserir quadro-chave.'], ['#an-toca', 'O', 'Tocar e parar', 'Godot: botões do painel Animação.'], ['#an-barra .campo', 'O', 'Duração', 'Godot: tamanho da animação.'],
      ['#an-painel', 'O', 'Valores do ponto', 'Godot: valores do quadro-chave no Inspetor.'], ['#an-poses', 'G', 'Uma animação por pose', 'GDevelop: lista de animações do objeto.'], ['[data-pronta]', 'N', 'Animações prontas em um clique', '', 1], ['#an-previa', 'P', 'Herói do PLAYER'],
    ],
    particulas: [
      ['#pa-painel', 'G', 'Ajustes do emissor', 'GDevelop: objeto Emissor de partículas.'], ['#pa-previa', 'G', 'Efeito tocando ao vivo', 'GDevelop: prévia do emissor.'],
      ['#pa-mom', 'N', 'Efeito ligado a um momento do jogo', 'Sem precisar criar regra.'], ['.bc-grupo:has([data-rec])', 'N', 'Receitas prontas', 'Separadas por fogo, água, terra e ar, faíscas e luz.', 1], ['.bc-cab h2', 'N', 'Moldura igual em todas as mesas', 'Ferramentas em grupos à esquerda, trabalho no centro, ajustes à direita.'],
    ],
    sons: [
      ['.so-fader', 'O', 'Volume de cada som em colunas', 'Godot: painel Áudio.', 1], ['.so-canal label', 'G', 'Trocar por arquivo seu', 'GDevelop: recursos de áudio do projeto.', 1],
      ['.so-canal small', 'P', 'Sons feitos na hora', '', 1], ['#so-geral', 'P', 'Música inventada', 'Já existia escondida, sem tela.'],
    ],
    controles: [
      ['#co-teclas', 'O', 'Uma ação, várias teclas', 'Godot: Mapa de entrada do projeto.'], ['#co-pad', 'G', 'Controle de videogame', 'GDevelop: extensão de gamepad.'], ['#co-estado', 'N', 'Mostra o botão apertado na hora'],
    ],
    exportar_jogo: [
      ['h2', 'P', 'Exportar o jogo'], ['p', 'B', 'Agora leva o jogo inteiro', 'Buildbox: exporta todas as telas ligadas. Antes ia só a fase aberta.'], ['button', 'P', 'Gravar e baixar', '', 1],
    ],
  };
  const TIPO = { SELECT: 'Lista de escolha', TEXTAREA: 'Caixa de texto', INPUT: 'Campo', CANVAS: 'Prévia', VIDEO: 'Vídeo', PRE: 'Resultado', TABLE: 'Tabela' };
  let ligado = false, pend = 0;
  const visivel = e => { const d = e.closest('details:not([open])'); if (d && d !== e && !(e.closest('summary') && e.closest('summary').parentElement === d)) return false; const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4; };
  const textoDe = e => [...e.childNodes].map(n => n.nodeType === 3 ? n.data : /^(SELECT|INPUT|CANVAS|STYLE)$/.test(n.nodeName) ? '' : textoDe(n)).join(' ');
  function nomeDe(e) {
    if (TIPO[e.tagName]) return TIPO[e.tagName];
    const a = e.matches('button,h2,h3,label') ? e : e.querySelector('h2,h3,h4,strong,button,label') || e;
    return textoDe(a).trim().replace(/\s+/g, ' ').replace(/[:|]\s*$/, '').slice(0, 44) || 'Área de resultado';
  }
  // mesa que não mudou: marca cartões, linhas de botões, prévias e campos
  function restantes(mesa) {
    const r = [];
    const ver = e => {
      for (const f of e.children) {
        if (f.matches('style,p,span,small,h3,.og-marca,#og-painel') || !visivel(f)) continue;
        const caixa = f.matches('.duas,.tres,.gp-layout,.grade-cartoes') || (!f.className && f.querySelector('.cartao'));
        if (caixa && f.children.length) ver(f); else r.push(f);
      }
    };
    ver(mesa); return r;
  }
  function calcular(mesa, id) {
    const barra = $('#cria-em-' + id, mesa), itens = calcularBase(mesa, id);
    return barra && visivel(barra) ? [{ es: [barra], fonte: 'C', nome: 'PLAYER cria', onde: 'A parte criativa do PLAYER trabalha dentro desta ferramenta.' }, ...itens.filter(i => !i.es.some(e => barra.contains(e))).map(i => ({ ...i, es: i.es.map(e => e.contains(barra) ? $('h2', e) || e : e) }))] : itens;
  }
  function calcularBase(mesa, id) {
    if (ITENS[id]) return ITENS[id].map(([sel, fonte, nome, onde, todos]) => { const es = $$(sel, mesa).filter(visivel); return { es: todos ? es : es.slice(0, 1), fonte, nome, onde }; }).filter(i => i.es.length);
    if ($('.bc', mesa)) return [{ es: $$('.bc-cab h2', mesa).filter(visivel).slice(0, 1), fonte: 'N', nome: 'Moldura igual em todas as mesas', onde: 'Ferramentas em grupos à esquerda, trabalho no centro, ajustes à direita.' }, ...$$('.bc-topo,.bc-centro,.bc-baixo,.bc-grupo', mesa).filter(visivel).slice(0, 20).map(e => ({ es: [e], fonte: 'P', nome: e.matches('.bc-grupo') ? $('summary', e).textContent.trim() : e.matches('.bc-topo') ? 'Ações da mesa' : e.matches('.bc-centro') ? 'Área de trabalho' : 'Quadros e tempo' }))].filter(i => i.es.length);
    const resto = restantes(mesa), soltos = resto.length > 14 ? resto.filter(e => e.matches('button,label,input,select')) : [], blocos = resto.filter(e => !soltos.includes(e));
    const itens = blocos.slice(0, 18).map(e => ({ es: [e], fonte: 'P', nome: nomeDe(e) }));
    if (soltos.length) itens.push({ es: soltos, fonte: 'P', nome: 'Demais botões e campos' });
    return itens;
  }
  // parte do item que aparece dentro das áreas com rolagem
  function recorte(e, limite) {
    const r = e.getBoundingClientRect(), q = { l: r.left, t: r.top, r: r.right, b: r.bottom };
    for (let p = e.parentElement; p && p !== limite; p = p.parentElement) if (getComputedStyle(p).overflow !== 'visible') { const c = p.getBoundingClientRect(); q.l = Math.max(q.l, c.left); q.t = Math.max(q.t, c.top); q.r = Math.min(q.r, c.right); q.b = Math.min(q.b, c.bottom); }
    return q.r - q.l > 6 && q.b - q.t > 6 ? q : null;
  }
  function desenhar() {
    for (const e of $$('.og-marca')) e.remove();
    const antigo = $('#og-painel'), id = App.mesaAtual, mesa = $('#mesa-' + id), palco = $('#palco'); document.body.classList.toggle('com-origem', ligado && !!mesa);
    if (!ligado || !mesa) { if (antigo) antigo.remove(); return; }
    const painel = antigo || h('aside', { id: 'og-painel' }); if (!antigo) $('main').append(painel);
    const itens = calcular(mesa, id), base = palco.getBoundingClientRect(), novos = itens.filter(i => i.fonte !== 'P').length;
    itens.forEach((it, i) => it.es.forEach(e => {
      const q = recorte(e, palco); if (!q) return; const c = FONTES[it.fonte].cor, x = q.l - base.left + palco.scrollLeft, y = q.t - base.top + palco.scrollTop, w = q.r - q.l;
      palco.append(h('div', { class: 'og-marca og-caixa', style: { left: x - 2 + 'px', top: y - 2 + 'px', width: w + 4 + 'px', height: q.b - q.t + 4 + 'px', borderColor: c, borderStyle: it.fonte === 'P' ? 'dashed' : 'solid' } }),
        h('div', { class: 'og-marca og-num', style: { left: x + w - 13 + 'px', top: Math.max(2, y - 13) + 'px', background: c } }, i + 1));
    }));
    const resumo = novos ? (novos === 1 ? '1 item novo' : novos + ' itens novos') + ' nesta tela' + (itens.length > novos ? ' e ' + (itens.length - novos) + ' que já eram do PLAYER.' : '.') : 'Nada foi trazido de outro programa para esta tela ainda. Ela só ganhou o visual e o menu por áreas.';
    painel.replaceChildren(h('h2', {}, 'De onde veio'), h('p', { class: 'fraco' }, resumo),
      h('ol', { class: 'og-lista' }, ...itens.map((it, i) => h('li', {}, h('b', { class: 'og-n', style: { background: FONTES[it.fonte].cor } }, i + 1), h('div', {}, h('strong', {}, it.nome), h('span', { style: { color: FONTES[it.fonte].cor } }, FONTES[it.fonte].nome), it.onde ? h('small', {}, it.onde) : '')))),
      h('p', { class: 'fraco og-geral' }, h('strong', {}, 'Em todas as telas: '), 'o botão Procurar vem do GDevelop (busca de comandos). No teste, “Ver por dentro” junta o depurador do GDevelop com os monitores e as formas de colisão do Godot.'));
  }
  const agendar = () => { if (!ligado) return; clearTimeout(pend); pend = setTimeout(desenhar, 120); };
  function alternar(v) { ligado = v === undefined ? !ligado : v; const b = $('#bt-origens'); b.classList.toggle('on', ligado); b.setAttribute('aria-pressed', ligado); if (ligado && G.Padrao) G.Padrao.esconderInicio(); desenhar(); agendar(); }
  addEventListener('load', () => { $('#bt-origens').onclick = () => alternar(); addEventListener('resize', agendar); for (const s of ['main', '#areas']) for (const ev of ['click', 'change']) $(s).addEventListener(ev, agendar); });
  G.PlayerOrigens = { FONTES, ITENS, alternar, calcular, atualizar: desenhar };
})(window);
