# PLAYER R4.2/R4.3 — seis módulos cognitivos candidatos, com APRNDIZ

Candidato learning-only lado a lado. O executável instalado 5.45.4, save, jogo R50, NERAEL e bases originais permaneceram inalterados. O foco é execução de microtestes pure-rule R17 e rotas R3 com provas, não gameplay Unity nem cognição geral.

## Matriz de implementação e evidência

|Módulo|Implementação e prova|
|---|---|
|Pulsos cognitivos|Scheduler SQLite persistente: fila, estados, logs, dependências; 1–8 pulsos por ciclo, 20–1000ms, limite 1–4 jobs/pulso; máx. 256 jobs, bloqueio de instância. Rejeição de ações externas e ciclos. Agenda real executada após restart, não animação.|
|Rede neural|MLP 16→3→8, 83 parâmetros realmente treinados no servidor. Fonte: 47 recibos verificados, **10 vetores distintos** deduplicados; 142 iterações, loss 0,11965. Inferência executada no perfil físico; pesos novos e antigos R2 separados. Ranking consultivo, autoridade de execução desabilitada por não demonstrar vantagem temporal.|
|Grafo operacional|Importou 47 recibos, 8 receitas, 13 evidências de desenvolvimento R39–R50, conexão com recibos e versão. Novo grafo chegou a 76 nós, 58 relações, 51 memórias de experiência; 4 novos microtestes e 2 composições aprendidas. R17 anterior 47/8/3 e 7 arquivos de grafo originais idênticos.|
|Memória semântica 3D|Coordenadas x/y/z são ativações tanh aprendidas; peso do recibo influencia distância ponderada. Índice KD branch-and-bound exato, 240 contraprovas e 4200 comparações incrementais com scan exaustivo. Novas coordenadas só para novas provas; 47 anteriores não recalculadas ao reiniciar.|
|Atalho persistente|R3 rota completa com contexto fonte, cena, revisão, fingerprint, ator, origem, requisito e objetivo; storage somente após execução verificada e restauração revalidada. Cache importado cloud e recuperado fisicamente com zero expansão. Revisão incompatível falha e bloqueia dependente. Não cria porta física ou aresta de jogo.|
|Generativa tipada|Compositor DAG de microtestes/rotas executados de fato. Dois planos de 3 passos aprendidos; planos holdout (outros slots/objetivos) executados sem aprender. APRNDIZ local integrado proposal-only: aprende modelo de ações abstrato e propõe plano por fatos, valida cobertura/contraexemplos, converte apenas operações explícitas para a fila. Não gera código executável arbitrário.|

## Resultado neural e índice

Teste de 24 paráfrases inéditas (3/família, escopo descrições tipadas), não usado para ajuste. Classificador 15/24. Ranking KD sem peso 15/24; com peso 17/24, duas escolhas mudaram. Mediana do índice ponderado visitou 16 de 47; scan ponderado e KD retornaram exatamente as mesmas top-3 listas. Em 120 cenários sintéticos de contraprova, 240/240 igualdades de ranking, pesos alteraram 41 escolhas.
|A/B/C (inclui inferência)|p50 ms|p95 ms|corretos|
|---|---:|---:|---:|
|A scan ponderado|0,176697|0,201344|17/24|
|B KD não ponderado|0,2018945|0,247604|15/24|
|C KD ponderado|0,2053605|0,253664|17/24|
**Gate neural não passou**: ganho modesto de ranking, custo maior. Peso aplicado apenas à consulta consultiva; seleção efetiva de microteste exige assinatura tipada e execução real. Não confundir exatidão geométrica do índice com qualidade semântica geral. R3 havia provado ganho de preparação e cache no kernel, não atribuído à rede. Reabertura de cache no R4 ainda paga registro e prova exata; não afirmar rapidez geral nem reutilização sem verificação.

## Prova física

Cloud R4.2: 73 nós/53 relações, 49 memórias, 30 eventos, seis tarefas verificadas, uma falha intencional, um bloqueio; seis guardas inválidas. Banco próprio transferido, SHA inicial 9fc304e8fc4bce95b46511fa31b9c18f736fad8b3cca99174b5c574937579b6, carregamento físico 38,58ms, nenhuma memória antiga recalculada. Atalho cloud restaurado localmente, zero expansão, pulso wall 332,09ms. Nova sessão completou duas tarefas e relação de composição; 558,04ms pelo log de agenda. O verificador inicialmente tratou a adição esperada dos dois arquivos de recibo como erro de conjunto; terceira leitura comprovou os sete originais iguais, os dois novos recibos aprovados e persistência das tarefas, sem repeti-las. Readback 25,46ms; 76/58/51. R2 modelo SHA f40ce7387c09c8b35212fdcd13e3e6b72c922aaed4ef149591eb93f08190a372 e R4 model SHA 7e8e342be3cdee6cbcb7ae6b0e543931387ae0734efa828d7f57f40226a07197 preservados.

## MOTRIZ e dificuldades reais R39–R50

- APRNDIZ 0.1.0: motor.py/p_ver.py/p_plano.py/p_base.py com SHA fixos; valida 9 exemplos abstratos derivados da ordem observada do scheduler e três estados disjuntos. Cobertura 1, zero contraexemplo. Propôs caminho→Ender→Cat; para objetivo parcial novo caminho→Ender; ausência de fato typed retornou sem plano. Não altera fila ao propor. O plano parcial foi executado pelo dispatcher real, 2/2 microtestes, um hit de atalho zero expansão, sem aprendizado do holdout; 702,57ms wall. A transcrição inicialmente incorreta de um SHA foi rejeitada pela guarda e corrigida sem alterar fonte MOTRIZ. Modelo de fatos abstratos não comprova regras causais do mundo. Status físico final 11 VERIFIED, dois FAILED, dois BLOCKED, 62 eventos; grafo 76/58 permanece.
- ARIADNE 0.1.0 rastreia fontes/licenças/URLs de uma peça. Não duplicado: hash/proveniência de recibos já tem verificação no R17/R4; o contrato não acrescenta verificação causal.
- PRÁXIS physics3d 0.1.1 é cinemática de braço e translação de esfera, sem colisão rígida rotacional. Não adequado à falha de passagem física; versão planar também domínio distinto. Não integrado.
- CINÉTICA/ATLAS aparecem como catálogo de física/otimização, mas contratos de entrada/saída observados vazios, sem prova de uso nativo. GÊNESIS alternativas e MIMESIS reconstrução têm candidatos, sem validação do objetivo atual; MORFOGÊNESE/ÂNIMA são outros domínios. Não importar por nome.
- RIP mod Unity candidato recebe map/spec, função útil para QA nativo somente após verificar contrato e execução; contour MOTRIZ L2-04 mede segmentação, não passagem física. A falha R29→R50 exige door cells/shared portal reais, sweep/colisão e validação de layout/terreno in situ, não AABB aproximado. R4 não substitui gate Unity. R4 reduz reexecução de experiência validada, permite microtestes dependentes e plano de batch, sem reponderar negativos/holdouts. Evidência causal de origem + slots + resultado + revisão mantida.

## Proposta de integração estável

O 5.45.4 não empacota recipe worker/R2/R3/cognição. Não copiar módulos soltos para a instalação; exige novo pacote learning-only compatível, com UI/entrypoint registrado, schema de perfil migrado e cópia restaurável, isolamento da versão do jogo, verificação de distribuição e avaliação antes de substituir. Candidato atual é fonte/serviço QA chamado pelo dispatcher real (não é instalador completo nem promoção R50). Preservar grafo UI 68/167 e bancos/weights ativos; registro data-only de resultados é ação distinta da instalação do motor. Não publicar arquivos de dados, pesos, recibos privados, executáveis de jogo ou código MOTRIZ de terceiros. Código novo candidato próprio e relatório podem ser versionados em branches sem alterar main.
