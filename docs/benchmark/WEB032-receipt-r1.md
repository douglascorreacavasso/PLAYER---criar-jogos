# WEB032 — recibo de comparação R20/R20b, revisão pendente

NetHack 5.0.1 original executado nativamente com TTY, fonte e binário SHA registrados no manifesto. PLAYER executado via Chromium com os dois runtimes exatos. PR54 e PR56 são candidatos, nenhum instalado ou incorporado a produção.

**Calibração**: aviso de espera 0→1 e turno sem confirmar 1→0; quatro controles de repouso e deslocamento preservados. Erro normalizado médio 0,333333→0. Inventário explícito I/Esc passou a existir e não consome turno; versão anterior tinha painel visível permanentemente, portanto não gera métrica falsa de abertura/fechamento. O aviso do original na primeira sessão não registrou distância exata do NPC; interpretação de adjacência ainda precisa de observação controlada.

**Reservado**: 10/14 pares; 10 coincidem com original, mesmo erro 0→0 e nenhuma regressão. Descanso 1/3 turnos, N/SW/E/NE em 1 tile (componentes de direção corretas no traço), movimento contra parede e entrada Tab sem consumir turno. Contextos equivalentes por ação, não mapas idênticos. G/H eram observações independentes anteriores ao protocolo, controles retrospectivos do original; candidato foi medido depois da seleção congelada. Os 4 valores de aviso não disponíveis no original: 12 sessões novas predeclaradas, zero avisos, nenhum dado sintético substituído. 11 SHA256 de tentativas válidos e uma referência reportada com 62 caracteres não validada (sessão 9). Não inferir 96 turnos aceitos.

**Conclusão do motor de comparação**: incomplete_coverage. Exploração 4/4 pares, turno 6/10, inventário/recurso/save-replay não cobertos pelo plano. A melhoria observada na calibração e a ausência de regressões nos 10 controles são evidência de desenvolvimento local, não validação de ganho reservado na mecânica de aviso, fidelidade completa, treino neural, aprendizado máximo ou autorização para remover original.

- Plano c12165e026da5f8080f046e7649e7dd4a732d7e9; seleção f7be84ece5d9bf10d9323a968b6a206bbfded4c5.
- Calibração PR54 CI 53177665786, artefato 18417007456 SHA256 6524b053d08b16c121749374a59ab13482b5cf4ec4abc3443eb0a9e2f934ec47.
- Reservado PR56 CI 53178056736, artefato 18416973314 SHA256 79ee58571b29e449c08daa38a824f37db4f9ac89d6e93849af50dae9e4ba6f94; runtime baseline de298fa4631275ee791a99cd081e1395c192fe10; selecionado 7e789e613ca50bc7226e5529247a0c3f0f905652.
- Receipts verificáveis por CLI; o motor não autentica origem da observação nem coleta, apenas consistência. Recibo retido em docs, não no grafo nem no índice de experiência produtiva; revisão manual necessária.

Próximo passo: registrar contexto de risco do original com distância/estado, coletar dois avisos reservados em protocolo independente, reproduzir casos de inventário/recurso/salvar/replay e só então avaliar novo conjunto. Não promover release nem desinstalar.
