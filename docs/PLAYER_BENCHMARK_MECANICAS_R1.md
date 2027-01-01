# PLAYER — benchmark de mecânicas e evidência de aprendizagem

Base PR45 `0d09f0687146c054760dda872900fb1ffd584654`: `scripts/memoria_cumulativa.py` indexa arquivos JSON versionados em experiencias e grafo; o grafo tem 98 nós / 202 arestas e declara pesos neurais não alterados. Ilha, Maré e Ramal possuem compiladores que derivam parâmetros de registros, não treino de pesos. Recibos CI PR41/45 provam candidato, não comparação com a execução do jogo original.

Esta bancada CLI é parte de scripts nativos do repositório; não usa rede, não executa jogo, não grava arquivos, não altera grafo ou pesos e não envia receita ao MOTRIZ. Ela **seleciona** uma variante por medições do conjunto de calibração e testa se a variante melhora no conjunto reservado, sem reescolha após ver resultado. O erro é absoluto normalizado pela tolerância previamente definida (não semelhança estética). Qualquer regressão impede ganho qualificado. Nenhuma observação original foi produzida por esta bancada. Só aceite medições realmente coletadas e revisadas.

| ID | Referência (identificação, não reprodução de expressão) | Cobertura mínima de partida |
|---|---|---|
| WEB050 | 0 A.D. | economia, produção, deslocamento, objetivo, salvar/replay |
| WEB022 | SuperTux | deslocamento, salto, colisão, coleta, checkpoint |
| WEB049 | SuperTuxKart | direção, aderência, impulso, volta, resultado |
| WEB032 | NetHack | turno, inventário, exploração, recursos, salvar/replay |
| WEB047 | Wesnoth | deslocamento, terreno, turno, economia, objetivo |
| WEB048 | OpenTTD | rota, capacidade, economia, transferência, salvar/replay |

Cada grupo precisa no mínimo dois casos de treino e dois reservados, distintos por contexto; esta lista é explícita, não universo completo. Definir métricas escalares comparáveis, unidades, contexto/seed, tolerância e critérios de avaliação antes de rodar. Ex.: tempo em ticks até chegar, inventário depois de ação, estado codificado como 0/1 mediante definição. Evitar hashes de memória de jogo, assets, música, mapas, dumps e dados pessoais. Se não há observação comparável, não preencher. Incluir versão original, commit/hash verificado, versão/commit candidato e SHA256 de captura/replay legítimo; mídias proprietárias e traços brutos privados ficam fora do Git público. SHA referenciado não é validado automaticamente: um revisor precisa confirmar a origem, método, identidade e captura. Não usar modo comparison para fixtures sintéticas. Somente a suíte interna testa o formato comparison com dados artificiais e não publica os resultados como observações.

## Contrato e uso

- `plan.json`: schema `player.mechanics.plan/1`, game, mode (synthetic/comparison), epsilon (ganho mínimo normalizado), cases [{id,mechanic,split(train/heldout),unit,tolerance,context}]. Congelar antes da calibração, preservar hash.
- `train.json`: {original,baseline,variants:{nome:run}}; run={source:{kind,version,revision,evidence_sha256,method},rows:[{id,value}]}. kind synthetic para todos no laboratório; observed_original/measured_player em comparação real. revision SHA Git40 ou hash64; captura distinta por fase. Mensuração independente, mesma unidade/condição em todos os programas.
- Executar `python -B scripts/benchmark_mecanicas.py plan.json train.json`. Receber seleção JSON no stdout; congelar hash e arquivo antes de obter holdout.
- `heldout.json`: {original,baseline,selected}, mesmas revisões sem dados de treino. Se a seleção é baseline, selected deve repetir exatamente baseline. Executar `python -B scripts/benchmark_mecanicas.py plan.json train.json --selection selection.json --heldout heldout.json`. Receber recibo `player.mechanics.review/1`; verificar manualmente os hashes e publicar só recibo sanitizado aprovado em experiencias/, como histórico consultável pela memória cumulativa. Não altera grafo automaticamente.
- `python -B scripts/benchmark_mecanicas.py --progress rodada1.json rodada2.json rodada3.json` recebe bundles {plan,training,selection,heldout}; reexecuta avaliação e mostra 6 status, coberturas e pendências. Não usar recibos adulterados ou reordenar historicamente as rodadas. Congelar cada seleção prospectivamente e registrar cronologia externamente. A ferramenta não autentica a origem nem o instante de coleta.

## Critério de parada

Nenhum `100%` global ou aprovação por CI. Ganho de treino sem ganho reservado é inconclusivo. Cobertura mínima de 5 famílias por jogo requer >=10 pares reservados, além de >=10 ações de treino; casos não observados impedem conclusão. Se três rodadas prospectivas distintas da mesma versão original, sem novos ganhos qualificados ou regressões, com cobertura e tolerâncias atendidas, a saída é apenas `plateau_candidate_review_only`. A evidência precisa de revisão humana da origem e da suficiência do plano; platô não prova máximo teórico. Antes de qualquer remoção de instalação temporária: confirmar aprendizado reaplicado em replay real do candidato, revisão humana das lacunas, preservar recibos e publicação do código próprio. Nunca desinstalar ou modificar programas por este script.
