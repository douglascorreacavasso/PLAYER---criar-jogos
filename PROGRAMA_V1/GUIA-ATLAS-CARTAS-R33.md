# CARD-001 · Klondike e dois jogos próprios
Fonte de mecânica: Bicycle Cards, https://bicyclecards.com/how-to-play/klondike/. Baralho e representação gráfica independentes, sem mídia ou áudio externos.
- Acervo dos Quatro Ventos: 52 cartas, sete pilhas com ocultação, sequência alternada descendente, bases crescentes por naipe, revelação, reis nas vagas, virada de 1 ou 3 cartas, duas reciclagens. A semente 0 é uma distribuição de treino verificável; as outras são embaralhadas determinísticas. Vitória com 52 cartas nas bases, derrota quando o estoque/reuso e todas as ações permitidas acabam. Não oferece movimento da base de volta, regras de variantes ilimitadas, placar competitivo ou solver geral. O núcleo mecânico permanece parcial.
- Rotas de Esmeralda: percurso ortogonal de valores crescentes e cores alternadas com três selos e destino.
- Constelação das Cartas: escolha de quatro cartas de naipes únicos cuja soma é 22; falha quando não há complemento.
Núcleo SGCore/SGWorkspace/SGGame/SGRenderer, geometria própria e materiais existentes. Entrada por seletor de ações, botão e Enter, replay local, desfazer, reinício. Sem benchmark contra produto comercial, pesos neurais ou instalação.

CI inicial 53304595898: 7 grupos Node, três jogos em Chromium, provas com 52 cartas nas bases e derrota sem ações, evidência experiencias/estudo_cartas_r33.json. Sucessor melhora contraste dos marcadores e integra Atlas/memória. Rascunho, não instalação.
