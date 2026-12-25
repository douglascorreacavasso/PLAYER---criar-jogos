# PLAYER — R4.5 learning-only, executável completo e comparação final

O candidato é um **executável completo** 5.45.5-cognitive-qa.3-fast-audit, ao lado do instalado 5.45.4. Source canônico 5.45.5 foi copiado; perfil independente obrigatório, atualizador desativado, UI ligada ao index por 'Cognição QA R4.5'. R42/R43 experiências preservadas. R50, save, instalação, NERAEL e pesos ativos originais não foram promovidos nem alterados. Binário candidatado SHA-256 `b7eed5b96f162fa18b48a78bfd96a3367215adc749b5db67faf2db0d51432105`.

## Seis componentes no executável

1. Pulsos: SQLite, agenda temporizada e orçamentos, fila de tarefas tipadas, dependências e estados recuperáveis; prova física de execução em dois processos e ações HTTP no binário congelado. Não é pulsação visual.
2. Rede neural: MLP 16→3→8 real, 83 parâmetros, 47 recibos de origem/10 vetores únicos. R2 e R4 pesos preservados, inferência consultiva. 24 paráfrases inéditas: KD ponderado 17/24 vs não ponderado 15/24; tempo incluindo inferência maior, logo **não autorizada como decisor ativo**.
3. Grafo: 76 nós, 58 relações, 51 memórias indexadas (47 anteriores + quatro novas provas), duas composições verificadas, um atalho persistido; 13 provas de desenvolvimento separadas. R17 47 recibos/8 arestas/3 segmentos e 7 arquivos originais preservados.
4. Memória 3D: x/y/z da camada treinada; peso influencia distância. KD exato 240/240 e incremental 4200/4200 vs scan; sem recalcular embeddings antigos ao reabrir. Não contém memória humana geral nem garante semântica universal.
5. Atalho: guarda rota R3 verificada por origem, ator, requisito, objetivo, SHA do grafo, fonte e revisão; live exact cache e restauração revalidada. Mesmo revision com mapa alterado dá miss e custo correto; ator novo miss; destino inacessível rejeitado. Não modifica mapa do jogo.
6. Composição: DAG de microtestes/rotas, execução fresh em worker real; APRNDIZ MOTRIZ 0.1.0 pinado aprende fatos abstratos, valida cobertura 1/contraexemplo 0, propõe sequência plena e parcial, sem fato obrigatório abstém. Ações parcial inédita 2/2 em EXE frozen; nenhuma execução externa ou síntese arbitrária. O scheduler permanece para tarefas novas e workflow; fast path é somente par explícito de rota+microtest conhecido.

## Comparação pós-integração (end-to-end HTTP no executável frozen)

Três baterias disjuntas, 12 entradas inéditas por braço, mesmo mapa/objetivo/slot entre braços, ordem alternada; 12/12 corretos em cada braço, sem treino. A direto frio, B direto preparado/warm forte, C scheduler, D fast par verificado uma chamada HTTP. Inclui chamada, validação, recibo e overhead observados. P50/p95 ms:

|Bateria|A frio|B warm|C scheduler|D fast|
|---|---:|---:|---:|---:|
|R4.3|114,9898 / 156,0497|80,0864 / 96,0266|350,1481 / 411,8118|—|
|R4.4|103,4547 / 116,7959|61,467 / 93,5536|343,9934 / 411,2555|88,81765 / 100,0982|
|R4.5|106,9245 / 133,7979|62,2369 / 93,0684|—|58,36685 / 67,4085|

R4.3 scheduler maior overhead. R4.4 evitou re-registro no contexto já verificado, fast melhor que frio, pior que B warm. R4.5 evita uma segunda gravação síncrona quando a rota tem prova persistida e o novo microteste nativo já grava recibo durável com SHA completo do contexto. **Ganho final vs B forte: 6,22% mediana e 27,57% p95; vs A frio: 45,41% mediana.** Preload B mediana 34,1806ms. Primeiro restore após reinício 221,8638ms; live seguinte 55,358ms. Ganho limitado a essa tarefa par repetida, amostra pequena e synthetic microtest. Não significa que scheduler, rede neural ou jogo inteiro ficou mais rápido.

### Recuperação e integridade

R4.5 teste controlado terminou apenas seu processo EXE isolado depois de 12 recibos nativos já duráveis, antes do checkpoint da auditoria. Reinício recuperou exatamente 12, depois dois novos + fechamento produziram 14; novo reinício recuperou zero duplicatas. Dono anterior deve estar morto (PID/criação/máquina verificados); não assumir perfil em uso. Contexto persistido validado por SHA de receita/rota e prova, sem repetir a operação. Mudança de mapa/revisão/ator, negativos e testes permanecem separados. Nenhum aprendizado de holdouts.

O grafo UI estável 5.45.4 foi atualizado separadamente só em dados de experiência, de 68/167 para 70 nós/171 relações/10 cloud; backup SHA 638599ddc2beedd8a2c27b76b772210fb4db56a4328bf94175277f646a66be18; novo SHA efd1d29fd6fb6fa4f4f5309ee1d2ddadd4c6e2cf749e20d389569b01ece459a5. Clone restaurado exatamente 68/167. Carregador instalado renderizou ambos nós R4 positivos/negativos; 5 arquivos código/exe/versão e 2 dados usuário preservados. Nenhum serviço novo no estável.

## Motores adicionais, escopo e uso

APRNDIZ integrado proposal-only com pin de 4 fontes, dados abstratos de antes/depois, não licença para operar aplicativos ou descobrir regras de jogo sem prova. ARIADNE proveniência/licença não duplicado porque recibos já têm hash/constraints. PULSO MOTRIZ é texto, não scheduler cognitivo. PRÁXIS esfera/braço e contour 2D não resolvem colisão/porta Unity; CINÉTICA/ATLAS/GÊNESIS/MIMESIS e RIP mod Unity precisam contrato efetivo e gate native. Não inserir por nome de catálogo.

Candidato roda do seu próprio diretório, sem instalador e sem gerar atualizações. Para avaliação, abrir EXE learning-only, clicar Cognição QA R4.5 no index, consultar estado/peso/XYZ e testar plano tipado. Tarefas novas: propor/enfileirar/pulso. Repetição verificada: par direto sem aprender. Antes de substituir aplicação instalada, confirmar distribuição, plano rollback e aprovação do usuário. O teste foi feito no binário frozen HTTP + UI headless; não homologou save/jogo nativo nem configuração geral de todos os sistemas.

Resultados completos R4.3/R4.4/R4.5, fontes próprias e verificadores sanitizados versionados candidatos; dados, modelos, recibos brutos, bases, arquivos de jogo e NERAEL não publicados.
