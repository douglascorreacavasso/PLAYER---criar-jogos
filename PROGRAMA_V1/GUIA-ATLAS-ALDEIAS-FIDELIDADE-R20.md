# WEB-050 · R20: triplete de estratégia 3D original

Referência: 0 A.D. (projeto livre de RTS histórico). Fontes primárias: https://play0ad.com/1-game-objectives-and-rules/ ; https://play0ad.com/3-gathering-resources/ ; https://play0ad.com/4-training-units/ ; https://play0ad.com/6-exploring-the-map/ ; https://play0ad.com/game-info/features/ . Source status: mecanismos documentados, release original informada 28; benchmark do executável original ainda não observado pela nossa frente. Não copiar código, recursos, sons ou cenários; nenhuma alegação de paridade ou treino por execução original. As regras de competição são civis e abstratas, sem simulação militar real.

| Mecânica alvo | Implementação R20 | Limite |
|---|---|---|
| RTS controle de unidades e ordens | trabalhadores independentes com ordens de coleta/exploração, BFS em grade, transporte/entrega e avanço automático em tempo real com pausa | grade discreta local, não navegação contínua de milhares de unidades |
| quatro recursos | comida, madeira, pedra, metal, estoque finito, coleta transportada e depósito | um depósito base, não catálogo completo |
| construção e população | construir dentro de influência/recursos, casas ampliam cap, fila de treino e custo | construção instantânea abstrata, não tecnologia/civilização histórica |
| pesquisa/território/competidor | pesquisa com custo, postos estendem influência, competidor avança independentemente | disputa de influência fictícia; não combate, formações, armamentos ou IA militar original |
| mercado/exploração | trocas com custo; exploração revela células e marcos, cobertura de mapa | sem comércio em rede e sem fog of war temporal complexa |

- Fiel **parcial** de núcleo RTS: **Aldeias de Âmbar**, quatro recursos, quatro trabalhadores, pesquisa, dois postos de expansão e influência maior que rival.
- A: **Mercadores do Vale**, produção, mercado, quatro trocas e estoque-alvo sem disputa.
- B: **Cartógrafos do Horizonte**, três marcos em área revelada, postos de expedição e competidor abstrato.

SGCore/SGGame/SGRenderer nativos, cenário 3D original, câmera orbital/superior, materiais procedurais, entidades de trabalhadores transportando e geometria de edifícios. Controle teclado/mouse, ciclo automático + pausa, replay, derrota por prazo. Testes Node e Chromium WebGL com A/B de materiais e luz em câmera e geometria fixas, vitórias/derrotas e persistência. Sem N10 ou aprovação humana. Rota atlas_aldeias_r20.html#aldeia | #mercado | #fronteira. Um título novo, três obras, sem promoção main. A fidelidade integral fica pendente.
