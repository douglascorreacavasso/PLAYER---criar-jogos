# PLAYER — Atlas Regras R3: Match-3, incremental e investigação
Candidato cumulativo sobre Atlas R1 + R2, mantendo PR18 e a rota WEB-010. Três novas fichas vazias confirmadas na base ef60c50: WEB-021, WEB-035, WEB-040. Apenas motor/página/controlador, testes, guia e pequena sobreposição reversível da Oficina. Índice, renderer, C26, aprovações anteriores, assets e demais rotas não são alterados. Nenhum personagem, narrativa, tabuleiro comercial, código, áudio, marca visual ou nível protegido foi copiado.

## Pesquisa primária e aplicação original
| Fonte oficial | Princípio | Decisão verificável |
|---|---|---|
| [King — controles e combinações](https://candycrush.zendesk.com/hc/en-us/articles/360000750278-Controls-how-to-switch-and-match-candies) | Trocas de vizinhos, linhas e queda de peças | Grade original 6×6 gerada por semente, detecção de linhas/colunas, troca inválida revertida. |
| [King — modos de jogo](https://candycrush.zendesk.com/hc/en-us/articles/360000754897-Which-game-modes-will-I-find) | Objetivos distintos e contador claramente visível | Metas próprias: pontuação, quantidade de cores ou marcas fixas do piso; sem itens pagos. |
| [King — remoção de camadas](https://candycrush.zendesk.com/hc/en-us/articles/360001381585-Game-Modes-Clear-the-jelly) | Objetivo associado à posição | Marca simples removida por combinação na célula; sem reproduzir o tipo de obstáculo ou desenho original. |
| [King — apresentação oficial do match-three](https://www.king.com/corporate-and-media/posts/press-releases/match-bake-enjoy-candy-crush-launches-tasty-the-official-candy-crush-desserts-book/) | Combinar, obter pontos, superar obstáculos | Mosaicos abstratos e pontuação definida neste protótipo, sem doces ou ativos do título. |
| [DashNet — Idle Game Maker documentation](https://orteil.dashnet.org/experiments/idlegamemaker/help) | Geradores compráveis, produção passiva, custo crescente, melhorias únicas | Dispositivos de energia fictícios e economia contável, preços por regra própria. |
| [DashNet — Cookie Clicker](https://orteil.dashnet.org/cookieclicker/) | Reinvestimento e taxa de produção | Pulsos finitos e autonomia por segundos; nenhum cookie, nome ou código do jogo. |
| [Lucas Pope — página de imprensa Obra Dinn](https://obradinn.com/media/prerelease.html) | Investigação por exploração e dedução lógica | Documentos originais, hipóteses cruzadas e confirmação sem copiar cenas ou histórias. |
| [Evil Trout — Roottrees](https://roottrees.com/) | Relacionar evidência dispersa e reconstruir associações | Matriz all-different de pessoas, locais, itens e horários; pistas são liberadas individualmente. |
| [Color Gray Games / Playstack — apresentação oficial de The Case of the Golden Idol](https://store.steampowered.com/app/1677770/The_Case_of_the_Golden_Idol/) | Investigar livremente e formular hipótese | Três casos fictícios não violentos, validação contra todas as evidências, relatórios limitados. |

## WEB-021 Match-3
- Oficina de mosaicos: grade 6×6, 10 movimentos, meta 42 pontos.
- Coleção de prismas: 14 movimentos; pelo menos oito peças azuis e dez âmbar.
- Azulejos do farol: 14 movimentos, 80 pontos e 10 marcas fixas nas células.
- Sequências horizontais/verticais de 3+ são unificadas por conjunto; interseções não duplicam contagem. A troca deve ser ortogonal e formar combinação. Remoção em paralelo, gravidade por coluna e reposição gerada por PRNG com semente própria; as cascatas multiplicam pontuação pelo índice da cascata. Limite 40 cascatas, se não houver jogada possível ou exceder o limite, regenera tabuleiro estável sem alterar marcações nem fabricar novos pontos. Conservação de contagem: removidas = soma das cinco cores. Vitória exige simultaneamente todas as metas, perda ocorre ao esgotar movimentos. Nenhum microtransação ou efeito aleatório manipulado.

## WEB-035 Idle/incremental
Estação de luz, Rede de acumuladores e Reserva autônoma. Recurso energia de uma economia fictícia. Geradores de 2/s e 6/s, reserva +20, preço inicial e crescimento próprio de 40% por unidade; cada tipo limitado a 12. Melhoria única de eficiência +2/s após dois geradores e 25 unidades. Pulsos manuais +2 e número finito. Tempo simulado em passos de 1–20 s; relógio opcional da interface utiliza performance.now enquanto a página está ativa, sem persistência/ganho offline. Excesso contabilizado separado; compras não criam energia. Balanço: inicial + gerada = estoque + gasto + excesso; gerada = manual + passiva. Objetivos por geração acumulada, taxa por segundo, capacidade, reserva e melhoria quando exigida. Prazos de 40/65/90 s, sem dependência de relógio do sistema ou dinheiro real.

## WEB-040 Investigação
O catálogo trocado (três pessoas), O registro da cúpula (quatro pessoas), A trilha das etiquetas (quatro pessoas, ordens relativas). Casos benignos ficcionais. Documentos apresentam equivalência, desigualdade, associação ou precedência. Cada categoria local/objeto/horário deve ser bijetiva entre pessoas. Abrir todos os documentos antes de enviar. Hipótese duplicada recusada; incompleta não consome tentativas. Relatório incoerente perde uma das três tentativas e informa quantidade de contradições, sem identificar solução. A vitória exige todas as pistas satisfeitas. Verificação exaustiva em teste prova solução única para cada caso (permutação finita, no máximo 24³ hipóteses). A API de navegador não exporta o resolvedor.

## Execução, QA e limites
Na Oficina, escolher WEB-021, WEB-035 ou WEB-040 e uma das três variantes. Testar com `node --test PROGRAMA_V1/tests/atlas_genre_rules_r3.test.js`. Teste browser real com `python PROGRAMA_V1/tests/atlas_genre_browser_r3.py` (Playwright e variável PLAYER_CHROMIUM para executável Chromium/Edge; PLAYER_ATLAS_LEGACY_WEB opcional apenas para imagens de fichas antigas). As provas são cliques/seleções pelo caminho nativo e browser isolado, não utilização de serviço de jogo remoto.
Não é recriação comercial, certificação visual, treinamento ou instalação. Antes de futura publicação, verificar que as fichas ainda estão vazias, rebasear apenas a composição mínima sobre a Oficina mais nova, rodar regressão e não mudar renderer, índices ou provas anteriores.
