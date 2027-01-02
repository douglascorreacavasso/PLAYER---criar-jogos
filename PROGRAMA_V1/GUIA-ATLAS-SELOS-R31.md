# NEW-037 · Shanghai Mahjong — núcleo independente e duas obras próprias

Fontes de regras genéricas: [GNOME Mahjongg](https://apps.gnome.org/Mahjongg/) e [manual KDE KMahjongg](https://docs.kde.org/stable5/en/kmahjongg/kmahjongg/kmahjongg.pdf). O título original da ficha é Shanghai Mahjong; não foi executado nem copiado o produto comercial. Nenhum código, mídia, imagem de peças, mapa, som, marca ou música de terceiros incorporado.

## Três jogos
- **Salão dos 144 Selos**: 144 peças em quatro camadas de disposição própria (96,32,12,4). 34 classes regulares × 4 e 8 peças especiais de duas famílias (flores, estações); pares de uma classe regular ou da família especial, apenas sem peça acima e com lado esquerdo ou direito livre. Geração com semente e prova de uma rota de remoção integral. Pode ficar sem pares por escolhas reais. Sem layout comercial, animações/símbolos originais, layouts deslocados, relógio, placar ou competição.
- **Caminho de Âmbar**: desafio solo de conectividade. Remover agrupamentos ortogonais de uma cor (mínimo 2) abre corredor entre os portais, rochas permanecem, três ações. Não usa pares nem empilhamento.
- **Memória do Observatório**: dezesseis placas ocultas, oito pares, doze tentativas. Descasamento permanece visível até próxima seleção, sem expor conteúdo oculto pelo estado de jogo exibido. Mecânica memória/pressão de tentativas, não liberdades laterais.

## Prova esperada
Rotas próprias em `atlas_selos_r31.html#salao/#ambar/#memoria`. SGCore, SGWorkspace, SGGame, SGRenderer, materiais existentes, câmera superior e perspectiva. Rótulos de símbolos próprios projetados sobre as peças nativas; nenhuma textura protegida. Clique no tabuleiro usando seleção por triângulos reais, seletor acessível, Enter; replay, desfazer auxiliar, nova semente, derrota e vitória; A/B de superfície e luz com mesma geometria/câmera, tempo de desenho/leitura em software WebGL (não GPU física).

CI de execução própria concluído: [53191716962](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/53191716962), commit `742ccf5f`, seis grupos de regras Node e três percursos de vitória/derrota Chromium. Artefato 18421539616, SHA256 `61df4e3a091ddddc0904c147288357fd8dd14fc63e8d008014963d2ea5357c61` e recibo `experiencias/estudo_selos_r31.json`. A integração aditiva registra NEW-037 no catálogo e memória cumulativa como núcleo parcial (não altera pesos). A versão permanece candidata. Não afirmar paridade comercial, aprendizado neural, aprovação humana ou instalação.
