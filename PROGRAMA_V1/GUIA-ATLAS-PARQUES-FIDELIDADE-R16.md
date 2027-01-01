# GAP-005 · Triplete R16 – núcleo mecânico e dois jogos inspirados

Referência confirmada: RollerCoaster Tycoon 2 (Atari). Fontes primárias: https://atari.com/products/rollercoaster-tycoon-2-triple-thrill-pack e https://atari.com/products/rollercoaster-tycoon-classic/ (Classic reúne os dois títulos). A descrição factual indica construir/administrar parques, projetar montanhas-russas por peças, atrações/serviços, felicidade dos visitantes, paisagismo, funcionários, finanças e cenários. Não foram copiados código, mapas, identidade visual, nomes de atrações, músicas, assets ou personagens do original.

| Núcleo mecânico | R16 prova | Limitação |
|---|---|---|
| Construção/ligação de caminhos, atrações, serviços, jardins | mapa 7×7 editável; ocupação e custo; BFS real da entrada aos destinos | área finita; sem terreno deformável ou editor completo |
| Projeto de montanha-russa | estação + trechos adjacentes em alturas 0–2, fechamento, rail meshes inclinadas e carro que percorre os nós | validação de jogo discreta; não simulação de dinâmica ferroviária, conforto real, segurança física ou editor de pistas completo |
| Visitantes e filas | agentes com rotas BFS, movimentação por arestas e filas, capacidade por operador, desistências após espera | agregação diária, não IA individual contínua complexa |
| Economia, alimentos e operação | ingresso definido pelo jogador, custos de construção/equipe, receitas, despesas, caixa, refeições, satisfação, limpeza | não reproduz economia extensa, empréstimos, marketing, todos os serviços, tipos de funcionários, pesquisa de atrações ou cenários originais |
| Cenário/objetivo | três objetivos separados com vitória/derrota e replay, sem aprovação comercial | núcleo parcial substantivo, não paridade total |

## Fiel parcial de mecânica: Parque Horizonte

Construção + gestão integrada: dois tipos de atração incluindo circuito fechado, serviço de alimentação, equipe, conexões, receita operacional positiva e 12 visitantes satisfeitos. Caixa inicial e prazos próprios; não replica cenário comercial.

## Inspirado A: Jardim das Marés

Jardim ecológico: três jardins conectados, alimentação, operação e limpeza; visitantes felizes com risco do lixo, ação manual de limpeza e equipe. Meta de satisfação e serviço, não o mesmo objetivo econômico.

## Inspirado B: Festival dos Trilhos

Projetar circuito de no mínimo seis nós com pico nível 2, adjacency/altura/fechamento; estação conectada, carro 3D percorre nós e meta de throughput antes do festival. Foco design de percurso, sem atração extra de brinquedo. Não é engenharia real ou recomendação de segurança.

As três cenas usam SGCore/SGWorkspace/SGGame/SGRenderer nativos, materiais procedurais e superfícies originais, recursos geométricos (inclusive rails mesh), câmera orbital/superior e movimento por simulação em turnos. QA Node: conectividade, ocupação, invalid route, preços, fila sem equipe, limpeza, caixa, replay, vitória/derrota. Chromium WebGL: construção pela interface, teclado/click, A/B materiais e luz sob mesma câmera/geometria, jogo até fim em cada modo, reload e undo, screenshots. Sem N10, paridade comercial, aprovação humana ou mudança main. Rota atlas_parques_r16.html#parque | #jardim | #trilhos. Um único novo título de referência, três obras originais.
