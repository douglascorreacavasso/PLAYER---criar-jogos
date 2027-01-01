# PLAYER — Atlas de Regras R1

## Objetivo e escopo

Converter pesquisa de gêneros em **regras executáveis**, não em capturas de referência ou percurso 3D genérico. Este candidato adiciona três módulos lógicos originais e nove variantes jogáveis no fluxo nativo Oficina do Atlas. Não reproduz jogos, músicas, recursos visuais, textos narrativos ou código de terceiros. O exercício rítmico é exclusivamente visual.

### Auditoria de lacunas
- Atlas base: **225 fichas**, das quais **85** continham nomes de jogos próprios.
- WEB-014 (gestão de cidades), WEB-016 (automação) e WEB-028 (ritmo) tinham `prototipos: []`, `aprovados: []`.
- A campanha genérica de percurso não comprova as mecânicas de cada um desses gêneros. Não usamos a travessia como métrica de regra.
- O módulo sobrepõe exclusivamente fichas sem protótipos **e** sem aprovação. Se uma ficha ganhar protótipo/aceite de outro trabalho, a sobreposição se abstém e a rota antiga permanece. Os demais 222 itens são preservados.
- A tela passa a indicar 88 fichas com jogos próprios no candidato. A aprovação visual continua sendo uma decisão separada. Não altera o catálogo-base em disco, saves, fotos, índice de travessias, os jogos anteriores ou renderer C26.

## Investigação documentada e transposição original

| Gênero | Fundamento observado em fonte primária | Regra criada para PLAYER | Teste |
|---|---|---|---|
| Gestão urbana | As zonas, a economia e o acesso a serviços interagem. Ruas conectam lotes a serviços. | Grade 6×5 com uma entrada e ruas interligadas; BFS determina lotes operantes. Moradias crescem até a oferta de empregos e serviços; caixa recebe taxas e paga manutenção por turno. | Lote isolado não cresce; conexão recupera atendimento; ruptura viária reduz ocupação; caixa e prazo vetam progresso; três cenários com vitória possível. |
| Automação | Receitas formam cadeias; alimentação/descarga, velocidade e capacidade das passagens criam gargalos. | Grafo dirigido em três estágios com estoques finitos. Um turno produz/consome somente no estágio disponível; transferências têm capacidade e geram diagnóstico de saturação. A transformação exige duas unidades brutas por peça. | Conservação de matéria a cada turno; não há teletransporte em dois estágios; estoque/fluxo limitados; pressão do destino cheio; três metas de produção. |
| Ritmo | Entradas são julgadas em faixas temporais; notas simultâneas e sustentadas requerem estados próprios. Uma aplicação musical precisa sincronizar relógios e áudio. | Relógio monotônico, quatro vias e chart visual original de tempos em ms; notas pendentes, sustentadas, acertadas e perdidas, janelas configuradas, combo, teclas independentes. O tempo de avaliação não depende do frame. | Janela inclusiva, tecla repetida, input fora da janela, atraso, notas sustentadas interrompidas, foco perdido, acordes e três charts resolvidos. |

### Fontes primárias consultadas
**Gestão de cidades**
1. [Paradox: Economy & Production](https://www.paradoxinteractive.com/games/cities-skylines-ii/features/economy-production) — relações econômicas, consumo e trabalho.
2. [Paradox: Zones & Signature Buildings](https://www.paradoxinteractive.com/games/cities-skylines-ii/features/zones-signature-buildings) — consequências do uso do solo.
3. [Paradox: City Services](https://www.paradoxinteractive.com/games/cities-skylines-ii/features/city-services-districts-policies) — infraestrutura viária, serviços, necessidades.
4. [Paradox: Economy 2.0 Part 1](https://www.paradoxinteractive.com/games/cities-skylines-ii/news/dev-diary-economy-part-one) — clareza de custos e interdependência. O candidato NÃO implementa economia real nem transporte individual; usa abstrações para prototipar regras.

**Automação**
1. [Wube: FFF #284](https://factorio.com/blog/post/fff-284) — projetar cadeias a partir de receitas e logística.
2. [Wube: FFF #148](https://www.factorio.com/blog/post/fff-148) — capacidade, paralelismo e bloqueio de saída.
3. [Wube: FFF #309](https://www.factorio.com/blog/post/fff-309) — importância de taxas de produção, estoques e transferência.
4. [Wube: FFF #393](https://factorio.com/blog/post/fff-393) — capacidade e competição entre estratégias. Os valores do candidato são fictícios próprios, não taxas do produto estudado.

**Ritmo visual**
1. [StepMania upstream — Player.cpp](https://github.com/stepmania/stepmania/blob/5_1-new/src/Player.cpp) — conceitos de julgamento temporal e sustentação. Nenhum trecho de código foi transplantado.
2. [StepMania upstream — NoteData.h](https://github.com/stepmania/stepmania/blob/5_1-new/src/NoteData.h) — distinção de notas por vias e simultaneidade.
3. [Godot: Sync gameplay with audio and music](https://docs.godotengine.org/en/4.5/tutorials/audio/sync_with_audio.html) — importância de relógio e latência. O exercício desta rodada não gerencia música nem áudio; integração a relógio de áudio permanece uma extensão futura.

## Nove variantes

| Ficha | Variantes |
|---|---|
| WEB-014 | Bairro das Águas (10 moradores, 8 empregos), Cidade de Pontes (18 e 18, serviços múltiplos), Orçamento Vivo (14 e 14, reserva maior). |
| WEB-016 | Linha de Oficina (8 peças), Fluxo sem Gargalo (12 peças), Rede de Duas Oficinas (18 peças), com capacidades e orçamentos distintos. |
| WEB-028 | Pulso de Luz (intervalos regulares), Contratempo (intervalos deslocados), Arcos Sustentados (notas mantidas e pares simultâneos). |

- Gestão: ações `build`, `remove`, `turn`, estados `running/won/lost`. Uma estação fornece capacidade conjunta simplificada de água/energia; faltas são diagnosticadas.
- Automação: `link`, `upgrade`, `unlink`, `turn`; stocks finitos, arbitragem alternada determinística, conservação `bruto em estoque + 2 × peças totais = bruto gerado`.
- Ritmo: `down`, `up`, `time`, `blur`; relógio monotônico em ms, notas de 100/65 pontos e 0 falha. A meta é precisão, não tempo de render.

## Uso do candidato
Na Oficina do Atlas, buscar a ficha WEB-014, WEB-016 ou WEB-028 e abrir um dos jogos próprios. A página possui "Como usar", parâmetros/diagnósticos, as regras e fontes, botão de reinício e controles touch/teclado. O módulo `PlayerGenreRules.catalog` expõe contratos e `create(id,variant)` constrói simulador isolado; `view()` entrega uma cópia, `act(action)` aplica transições verificáveis.

## Testes e limites da entrega
- Rodar `node --test PROGRAMA_V1/tests/atlas_genre_rules_r1.test.js`. Para validar o Atlas real, a variável `ATLAS_R1_NATIVE_INDEX=PROGRAMA_V1/web/data/atlas_index.js` permite apontar ao índice instalado. Quando o índice do checkout existe, valida automaticamente a preservação integral e sobreposição apenas das lacunas (base observada: 225 fichas).
- QA opcional: `node PROGRAMA_V1/tests/atlas_genre_browser_r1.cjs PROGRAMA_V1/web caminho-do-executavel-edge` (perfil isolado). QA navegador real em perfil temporário, servidor loopback, rede externa bloqueada. Nenhum app instalado é alterado pelo QA.
- Jogos são protótipos originais do gênero, não reprodução integral. Não há integração a serviço externo, treinamento neural, certificação visual do usuário, sons, ativos privados, merge automático ou alteração do instalador nesta entrega.

## Preservação
O candidato altera somente a rota Oficina do Atlas (diferença reversível) e acrescenta motor/página/controlador. O arquivo de índice, demais rotas e renderer não são modificados. Em caso de preimagem diferente, recalcular a sobreposição e reexecutar regressões, nunca substituir trabalho de outra rodada.

