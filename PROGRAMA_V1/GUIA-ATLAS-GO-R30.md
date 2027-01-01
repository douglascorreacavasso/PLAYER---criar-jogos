# Atlas NEW-030 · Tabuleiros R30 — candidato

## Fonte, escopo e fidelidade
Referência de mecânica: Go tradicional, regras lógicas descritas pelo coautor John Tromp em https://tromp.github.io/go.html . A implementação JavaScript foi escrita de forma independente, sem usar a implementação Haskell, código, arte, sons, partidas gravadas ou clientes do original.

| Obra | Núcleo | Estado a validar em CI |
| --- | --- | --- |
| Pedras do Silêncio | 19×19, alternância local, liberdades de grupos, captura do adversário e depois autocaptura, superko de posição (jogada que repetiria qualquer configuração é rejeitada), passe livre, dois passes consecutivos encerram, área e komi 6,5 | Reconstrução funcional das regras lógicas básicas, não paridade comercial |
| Jardim dos Recintos | Desafio solo 9×9, três lacunas de um recinto, três peças, nove espaços interiores livres e condição de derrota por esgotamento | Inspirado A, mecânica original |
| Pontes de Jade | Conexão ortogonal solo em 7×7, portais, terreno impeditivo e custo duplo na água, orçamento de dez unidades | Inspirado B, mecânica original |

A versão usa as regras lógicas sem a emenda opcional de remoção negociada de pedras mortas; elas precisam ser efetivamente capturadas antes dos dois passes. Não inclui torneios, servidor, IA competitiva, handicap, relógios oficiais, replay SGF, variantes japonesas/chinesas completas ou treino de uma rede neural. A opção desfazer é explicitamente um auxiliar de treino. O komi é uma convenção escolhida de 6,5 e não exigência universal.

## Ambiente e prova
Rota `atlas_go_r30.html#pedras`, `#jardim`, `#pontes` dentro do PLAYER. Tabuleiros e peças 3D originais em SGCore/SGWorkspace/SGGame/SGRenderer; materiais já existentes, luz e câmera superior/perspectiva. Sem áudio. Entrada por clique real no canvas, coordenadas acessíveis e teclado. Save por replay, isolado por título. A/B de material e iluminação usa mesma geometria/câmera de cada partida. Chromium/SwiftShader software: tempo observado de desenho/leitura de pixels, não FPS de GPU física nem N10.

A publicação inicial é candidata. O catálogo e o grafo permanecem intocados até a prova real CI e o registro de evidência. Nenhuma instalação local, promoção main, equivalência comercial ou aprendizado neural afirmado.
