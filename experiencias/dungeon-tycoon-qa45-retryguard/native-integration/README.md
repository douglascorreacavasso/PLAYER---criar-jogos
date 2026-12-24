# QA45 — três provas Unity nativas da proteção de expansão

**44/44 verificações** em três arenas silenciosas de construção, 26 específicas QA45 e 18 guardas/entrada. Mesmo DLL exclusivo de teste `e6bad7e9…` (a produção candidata `45d22675…` não foi substituída). O teste usa os dois pontos de injeção mínima apresentados em [harness.patch](harness.patch) e a fonte autora [Q45NativeGateTest.cs](Q45NativeGateTest.cs), restritos a modo de teste explícito, arena vazia e opt-in. Nada disto é instalador ou aprovação de uso em jogo salvo real.

| Caso | Verificações | Resultado |
|---|---:|---|
| Incompatibilidade determinística, reload | 15/15 | Após recusar layout com filho temporário, removeu a causa, esperou 7s de host real sem reprocessamento, recusou Apply direto. Um save exclusivamente sintético foi carregado; instância nova expandiu 100→200 e IDs nativos de pesquisa ficaram únicos. |
| Falha injetada depois de Scan nativo | 15/15 | Rollback efetuou Scan real de restauração; 27.000 nós mantiveram posição, tag, penalidade, walkability, erosão e 8 conexões. Mesmas células, bounds, câmera e GUIDs das salas; host por 7s e Apply direto não repetiram. |
| Falha adicional injetada antes do Scan de rollback | 14/14 | Catch de rollback lançou hard-stop do processo e log esperado confirmado. Gate da mesma instância nativa bloqueou também identidade de objeto novo; host por 7s e Apply direto não repetiram; zero saves. Não carregamos outro mundo após a falha de rollback. |

Execução total 103,61 s (52,29 + 25,63 + 25,69), RAM mínima 12,15 GiB (guarda 10/8 GiB), nenhum erro não esperado ou bloqueio de arena, três encerramentos normais. 3/3 guardas de isolamento, hashes de saves originais e DLL original intactos, preferências do jogo restauradas exatamente e DLL QA44 do runtime isolado restaurada após cada execução. Não ficou jogo em execução. [Recibos sanitizados](proof.json) sem caminhos, conteúdo de saves ou logs privados.

O teste sobrevém à [bancada contratual](../integration-contract-fixture/README.md) 13/13 x8/13 e à prova pura C# 11/11. A primeira preflight recusou Unity com 9,14 GiB; com a liberação autorizada de RAM a guarda não mudou. Os casos nativos acima são novos e não reaproveitam os 103/103 QA44. Os seis checks padrão de boot por arena são inclusão explícita, não 44 provas inéditas independentes.

**Conclusão:** homologação técnica do escopo falha de expansão, rollback, não repetição e retomada sintética; ainda não é homologação estética, de gameplay prolongado com atores, progresso de visitantes real, todos os layouts, nem autorização para instalar. Nenhum recurso/licença de terceiros, DLL, modelo, cenário, save ou credencial publicado. Para reprodução, aplique o patch só a uma cópia candidata QA45 com assets/assemblies já autorizados; compile a bancada e execute os modos exclusivos com -batchmode -nographics -noaudio, construção isolada e protocolo de backup/restauração. Nunca execute injeção de falha no save pessoal.
