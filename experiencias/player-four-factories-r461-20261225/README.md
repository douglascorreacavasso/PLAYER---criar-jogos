# PLAYER R4.6.1 — quatro fábricas canônicas antes do grafo

**Candidato funcional completo, não promoção estável.** A auditoria mostrou que o R4.5 tinha scheduler, grafo de receitas, APRNDIZ e índice neural consultivo, mas não invocava as quatro fábricas canônicas como pipeline antes de persistir experiência. Não são sinônimos nem substitutos.

## Fontes e funções efetivamente executadas

|Fábrica canônica|Versão fixada|Operações usadas no PLAYER|
|---|---|---|
|[Receitas](https://github.com/douglascorreacavasso/F-brica-de-Receitas/tree/d25484713caf4b005b4d3e4d54b9ff20ecefd679)|d25484713caf4b005b4d3e4d54b9ff20ecefd679|V32 `grafo_receita` deriva DAG/camadas/arestas; V31 `conformidade` compara trace real mapeado das famílias Ender/Cat. `fabrica.py` e `mrc.py` são dependências reais.|
|[Fórmulas](https://github.com/douglascorreacavasso/FABRICA_DE_FORMULAS/tree/7d87b83fe8417f2082770b63c8e1db1666167169)|7d87b83fe8417f2082770b63c8e1db1666167169|engine `compile_expr`, `metrics` avaliam slots e resultados esperados fixados por contrato: Ender HP=5×baseHP; Cat XP=2×reward e gold=reward. Fórmulas inaplicáveis são **skip justificado**, nunca inventadas.|
|[Regras](https://github.com/douglascorreacavasso/F-brica-de-Regras/tree/b9b7306b2802f5c8760441afac84e99c59fd7222)|b9b7306b2802f5c8760441afac84e99c59fd7222|MRE `MotorRegras.decidir`, `autorizar`, `valor_fato`; autorização local de conteúdo da regra, fatos derivados de contrato/source/escopo, sem autorizar hipótese encontrada.|
|[Metacognição](https://github.com/douglascorreacavasso/Fabrica_Metacognicao/tree/48261bcbd8f00ad4f500304e235e4c2bb2090989)|48261bcbd8f00ad4f500304e235e4c2bb2090989|MMC30 `choose_recipe`, `validate` planejamento declarativo; `assertion` prova antes do grafo, `reflect` negativos em ledger separado. Validação estrutural não é semântica geral.|

Sete arquivos fonte de repositórios canônicos foram conferidos pelo Git blob SHA1 e SHA-256, inclusive dependências faltantes das extrações MOTRIZ. Revisão conjunta do conjunto: `cb92224c35e9826e7e1dcfdd786a24fbf6295ef5f63b4c767818cc0446bcca75`. Essa integração usa **motores selecionados**, não as UIs, mineração geral irrestrita nem treinamento integral das quatro fábricas.

## Ordem de execução e persistência

1. Objetivo/tarefa → MMC30 inicial escolhe fluxo de análise limitado e valida etapas.
2. Regras verifica fatos tipados locais (fonte, objetivo, operação autorizada, escopo); desconhecido/conflitante/negativo não vira aprendizado.
3. Fórmulas avalia relação explícita e esperada, somente quando aplicável; registra skip em outro caso.
4. Receitas V32 formula DAG e ordem de dependência; plano compare com ordem do executor. Preflight versionado por digest da fonte e contrato antes enfileirar.
5. Guarda revisão **antes** executar; tarefa tipada passa pelo worker R17 ou R3.
6. Receitas V31 verifica conformidade de trace real quando há mapeamento; outras famílias/rota têm skip explicitado e verificador próprio. MRE verifica resultado; MMC30 final registra assertion ou reflexão de falha. Somente então gravar conhecimento operacional novo.
7. Repetição rápida reaproveita preflight exato da mesma versão; novo contrato processa as fábricas e registra vínculo nativo durável. Não confundir cache operacional com novos pesos. Recovery de recibos refaz gates, sem reexecutar trabalho. Mudança de módulo/manifesto invalida preflight.

## Provas

- Source R4.6 em dois processos: três tarefas novas verificadas, 79 nós/63 relações/53 memórias; 3 negativas pré-exec (fórmula falsa, regra fonte, ciclo de receita), rota impossível e bloqueio de dependente; nenhuma adição de nós nesses negativos.
- EXE frozen R4.6 5.45.5-cognitive-qa.4-four-factories, SHA `23f5c15465335070fdad5e271f3edf297f796bd625665c6ab3eb0b4cf23ae0dd`. HTTP/Edge e restart real: 82 nós/68 arestas/55 memórias 3D, 4 composições, 19 VERIFIED, 4 negativos/4 bloqueados; factory audit 4 preflight/8 final/6 negative, 6 meta assertions/8 reflections. R17 47/8/3 preservados, 73 anteriores e novos recibos não sobrescritos. Nada autoriza jogo nativo ou rede ativa.
- R4.6 benchmark congelado 12 contratos inéditos por braço, all 12/12 exatos; formula errada rejeitada antes native, crash do próprio processo isolado recuperou 24/24 receipts com factory proof, graceful restart 25 únicos, sem aprender holdout.
|Método|p50 ms|p95 ms|
|---|---:|---:|
|A direto frio|60,59125|127,8865|
|B direto warm forte (preload mediana 5,51065)|53,9743|98,1309|
|D1 novo contrato quatro fábricas|88,02985|121,1193|
|D2 repetido mesma versão/preflight|46,00805|53,8643|
D2 nesta bateria foi 14,76% melhor mediana, 45,11% p95 versus B; D1 custou mais. Startup 592ms.
- R4.6.1 adicionou guarda de revisão pre-exec, EXE SHA `28e2c46b230932d0d4f24ad5de5cc40c9ed71ce2df0d8fec573114b88ad6b0cc`. No clone descartável, job com revisão obsoleta rejeitado **antes** worker, zero novo recibo; fonte formula adulterada rejeitada no boot, zero novo recibo; válido funciona; oito fast receipts idempotentes após restart. Quatro casos disjuntos de regressão: B warm mediana49,625ms/max57,747; D1 122,795/max163,350; D2 54,005/max86,494. Neste n=4 repetido não superou B; **não há ganho universal**. Não retunar holdout. Rede neural permanece consultiva, sem alteração de pesos.

## Portabilidade e adoção por domínio

Este adaptador contém contrato PLAYER explícito; não é um motor plug-and-play universal. Cada programa deve fornecer fonte/version, tipos/objetivos/operadores locais, evidência nativa, mapeamento trace→receita, relações de fórmula conhecidas e política de conhecimento. Fábricas são pinadas separadamente; regra/receita/fórmula/observação/negativo não se misturam; preservar grafo/experiência/weights anteriores, adicionar somente recibos verificados e deduplicados, holdout nunca treinado. Integração em candidato isolado primeiro, comparação A/B/C, cold/warm/preload e tempo total, independência entre tarefas. Manter pulsos bounded, estado recuperável, memória 3D x/y/z a partir de representação treinada de inputs autorizados, ranking consultivo versus baseline e fallback exato; não reutilizar pesos PLAYER em outro domínio. Modelos sem ganho permanecem preservados sem autoridade de execução.

Exemplo ORFEU: usar somente mídias autorizadas, objetivo de domínio (análise, separação ou exportação permitida), tipos de origem/formatos/canais, fórmulas de duração/frames/amostras ou resíduos aplicáveis, receita de processamento verificável por função nativa de áudio, metacognição de qualidade/erro e recibo; jamais transferir Ender/Cat ou fórmulas de jogo. Não duplicar processamento já validado nem usar a prova de PLAYER como aprovação de áudio.

A configuração candidata tem UI/dispatcher, atualizador desativado e perfil próprio. Não sobrescreve 5.45.4, save, R50 ou NERAEL. Fonte canônica original/pesos/dados privados ficam fora da publicação; apenas adaptador próprio, prova sanitizada e contrato portátil.
