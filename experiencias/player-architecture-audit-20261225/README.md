# PLAYER — Auditoria de seis motores de aprendizagem (25/12/2026)

Revisão read-only do instalado 5.45.4, fonte canônica/candidato compilado 5.45.5 (R17), perfil QA separado R2/R3 e registros MOTRIZ relacionados ao PLAYER. Não foram acessados nem modificados os componentes ou dados do projeto NERAEL. Não houve alteração em código instalado, pesos, jogo ou perfil cumulativo.

## Matriz de disponibilidade

|Requisito|Instalado 5.45.4|Candidatos/fonte e provas|Lacuna|
|---|---|---|---|
|1. Pulsos cognitivos|Não comprovados. As ocorrências de pulsos em `mechanics_examples.js` são turnos de um minijogo.|Nenhum scheduler de eventos cognitivos no R17/R2/R3 auditados; MOTRIZ PULSO 0.1.0 é processamento de texto em etapas (entrada, tokenização, contagem e sentimento), sem integração PLAYER comprovada.|Motor de ciclos cognitivos/eventos objetivos+memória, persistência e telemetria verificáveis.|
|2. Motor e rede neural|Não localizado no binário instalado; pesos de skin/rig são geométricos, não rede de cognição.|R2 MLP realmente treinada, 43 parâmetros; R3 carga física e inferência de diagnóstico reproduzidas. Está no perfil QA separado, não no executável instalado nem no compilado R17. Seleção neural não passou os critérios de desempenho; regra determinística continua ativa.|Loader e treinamento no produto compatível, ativação somente após ganho real em avaliação independente.|
|3. Grafos|Grafo UI de experiência: 68 nós/167 relações lidos pelo carregador instalado; não é motor de jogadas.|Fonte R17 `Graph.Resolve/Insert/Observe/Load`: grafo operacional de receitas e pesos escalares. Cópia QA cumulativa: 47 recibos, 8 arestas, 3 segmentos persistidos, 7 arquivos íntegros após restart; R3 índice de adjacência e cache contextual.|Expor motor operacional numa versão compatível; preservar o grafo de desenvolvimento, manter os dois tipos separados.|
|4. Espaço tridimensional e peso semântico nativos|Engenharia 3D presente para cenas, física, modelos e rig, não memória de conceitos 3D. Grafo de desenvolvimento visual SVG 2D.|R17 usa tabelas de contratos/tipos e pesos escalares de sucesso; R3 usa adjacências e contexto versionado. MOTRIZ tem módulo exportado PLAYER world3d, não prova de espaço de memória 3D.|Coordenadas de memória, pesos semânticos calibrados, cálculo de proximidade e recuperação espacial com oráculo e avaliação de generalização.|
|5. Análise de caminhos e criação persistente de atalhos|Navegação local encurta segmento se estiver livre; não é aprendizagem global de atalhos.|R17 persiste conexão contrato→receita validada e segmentos GridMemory com recibos; R3 guarda rota exata pronta por contexto e revalida ao restaurar. Teste novo provou inserção de conexão e peso 0,60→0,65, exact/similar após restart.|Integração do motor operacional; nenhuma evidência de criação de conexões semânticas numa malha cognitiva 3D.|
|6. Generativa para tarefa semelhante|Não comprovada.|R17 reaproveita receita única por assinatura tipada, executa slots novos e valida resultado. Não cria novas operações livres; R3 cache exato, não gerador. Teste inédito de similar abaixo não demonstrou ganho de tempo.|Composição de operações por objetivos, aprendizado em casos novos, validação causal e benefício vs regra forte em holdouts independentes.|

## Provas do empacotamento e MOTRIZ

TOC PyInstaller do executável instalado (SHA aefc35ab354e68b40a9cc9e757954a6c7bf3221ba9696f5fc21a4e7231514f54; 537 módulos PYZ) não enumera recipe_graph_service, neural_selector_service ou semantic_route_service. Executável candidato R17 (SHA 564f7384711528730ed6f09bb2a7701ff3c8a6e84917ad085d3f75d054639192; 650 módulos) inclui recipe_graph_service, mas não os adaptadores experimentais R2/R3. A inspeção de TOC é evidência de empacotamento, combinada com fontes e contratos; não prova ausência em todo o ecossistema.

Catálogo local MOTRIZ enumera PLAYER como consumidor de CINÉTICA, GÊNESIS, MORFOGÊNESE, ÂNIMA e MIMESIS; oito motores PLAYER exportados são arquivos de malhas, edição, motor, rig, textura e world3d. Isso demonstra inventário, não chamada no runtime. Candidatos MOTRIZ L2-04 contour R1/R2 têm adaptador `motriz_contour_adapter.py` e implementam segmentação/contorno (`otsu/components/polygon`), função distinta dos seis motores cognitivos. Não se encontrou vínculo operacional de PULSO cognitivo, memória semântica 3D ou geração ampla no runtime PLAYER examinado.

## Execução independente no worker real em cópia descartável

Primeiro processo iniciou grafo vazio, executou contrato Ender frio, inseriu receita e peso de aresta de 0,60→0,65. Exact repetiu o mesmo contrato com verificação fresca; similar instanciou outro contrato sem aprender. Segundo processo reabriu o grafo, recuperou exact e similar, mantendo o peso e apenas uma entrada persistida; nenhum peso neural alterado.

Contrato adicional inédito (SHA a378090b772e785ad4f6c149271fb1ba8eeeaccfee58af8eb0565fd158f1cfbe, ausente nos 47 anteriores): HP base 137, HP esperado 685, porta A→B custo 7, B→C custo 19, A→C fechada. Foram 24 execuções cold e 24 similar alternadas no mesmo worker, após warmup. Todas verificaram o contrato, HP, rota, primeira ação e destino mais distante C. Fonte obsoleta e objetivo incompatível foram rejeitados. Sem aprendizado de holdout.

|Medida|Cold p50 / p95 (ms)|Similar p50 / p95 (ms)|
|---|---:|---:|
|Despacho|0,04865 / 0,0607|0,05275 / 0,0892|
|Total interno|0,07345 / 0,0894|0,07565 / 0,12|
|IPC completo|43,3338 / 50,7566|43,4133 / 46,1362|

Similaridade tipada funciona, mas **não comprovou aceleração** nessa amostra. R3 cache/preparação separada demonstrou ganho de kernel em grafos sintéticos; não transferir esse resultado para todas as tarefas nem atribuir aos pesos neurais. Nenhuma prova destes microtestes constitui execução de teleporte ou aprovação de gameplay.

## Plano de engenharia, sem implementação nesta auditoria

1. Recuperar/identificar contratos de motores cognitivos autorizados e independentes do projeto NERAEL; documentar versão, entrada/saída e compatibilidade.
2. Integrar o grafo operacional e scheduler de eventos em cópia learning-only com testes de persistência, idempotência, recuperação, concorrência e prova de pulsos acionando trabalho.
3. Separar malha física do jogo de memória semântica 3D; formar dados de objetivos/experiências rotulados causalmente, validar embedding/ponderação, índice espacial e recuperação exata com fallback. Sem coordenadas visuais vazias.
4. Aprender e gravar conexões aprovadas com revisão, objetivo, contexto e revalidação; evitar atalhos inválidos. Medir cold, warm, mudança de versão e custo total.
5. Compositor de operações para casos semelhantes/novos, contrato tipado, prova de execução, testadores independentes, regra forte de comparação. Modelo neural não ativa apenas por existir.
6. Somente após testes e ganhos independentes, preparar distribuição lado a lado e evidência para aprovação; original, save e experiências permanecem preservados.

Esta publicação contém somente resultados sanitizados, nenhum peso/modelo bruto, save, credencial, dado privado, arquivo de jogo ou fonte NERAEL.
