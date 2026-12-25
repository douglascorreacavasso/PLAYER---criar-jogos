# PLAYER R3 — índice contextual preparado, experiência e rota pronta (25/12/2026)

## Diagnóstico e método

R2 recalculava características e adjacência, serializava/hash integral do grafo e executava verificador dentro do tempo medido. O R3 separou preparação por versão, seleção e execução; usa adjacência pronta, busca exata no componente alcançável, cache de resposta/caminho pronto e validação de contexto. Contexto: fonte, cena, revisão, digest estrutural, ator, origem, requisito e objetivo. O destino continua sendo o mais distante alcançável pelo custo mínimo, com desempate estável. Não descarta nós alcançáveis arbitrariamente. Reabertura de cache valida a resposta pela execução exata; não confia em dados externos. Limite de 64 contextos no serviço isolado.

## Provas independentes

- 24 grafos de calibração +36 grafos inéditos holdout, disjuntos por SHA; duas origens por grafo, 120/120 rotas/custos/caminhos coincidem com Bellman–Ford. 840 guardas de contexto, revisão e readback.
- A regra forte preparada (BFS uniforme, heap ou denso, conforme contrato) vs executor original e modelo R2 pré-computado foram medidos em ordem alternada, sem verificador dentro da cronometragem. P50 por caso em ms:

|Método|Cal|Hold|
|---|---:|---:|
|Executor native EnderRoute com adjacência pronta|0,15836|0,14757|
|Determinístico otimizado|0,03647|0,02582|
|Modelo pré-computado|0,04462|0,03196|
|Cache pronto|0,00018845|0,00015175|
|Cache controle equivalente|0,00013455|0,00018268|
|Construção fria + regra forte|2,10625|1,1012|

P95 por caso native 0,783618/0,835932 ms; forte 0,242653/0,157755; neural 0,435037/0,127246; cache 0,00049881/0,00052282. Preparada forte 4,34x/5,72x; cache 193x/170x contra recomputação preparada, mas não supera consistentemente cache controle equivalente. Em topologias desconectadas, mediana das arestas acessadas 37,37%/25,07% do total; zero expansão em hit. Não generalizar para grafo totalmente conectado, revisão nova ou IPC.
- Rede neural R2 com 43 parâmetros reais preservada, inferência pré-computada durante preparação: nova mediana 22,3%/23,8% pior, não ativada. R4 aprendizado offline de prioridades depende de distribuição real de objetivos/contextos ou novo contrato de ranking com limites admissíveis; não inventar rótulos nem testar novamente holdout.
- O serviço .NET original do R3 foi carregado por dispatcher Python de uma cópia física QA do PLAYER 5.45.5, em dois processos de aplicação e dois workers distintos; rota exata 0→1→2→4→5, custo 9, seis alcançáveis, cache reaberto zero expansão. Rejeitou contexto/revisão adulterados e isolou outro ator. Startup IPC 98,64/100,16ms; primeiro 19,22ms, quente 0,288ms; restauração 11,94ms, hit após reinício 2,66ms. Um fixture sintético, não prova de rota/colisão do jogo. 47/47 recibos anteriores, 8 arestas, 3 segmentos, 7 arquivos de grafo e pesos SHA f40ce7387c09c8b35212fdcd13e3e6b72c922aaed4ef149591eb93f08190a372 preservados.

## Instalação física e reversão

Grafo de desenvolvimento do PLAYER estável 5.45.4 atualizado **somente dados UI**, de 66 nós/163 relações para 68/167, oito nós cloud e dois novos registros distintos (avanço preparado, reprovação neural). Carregador instalado foi usado no Edge headless; ambos os nós novos renderizados, os anteriores preservados. Clone restaurado exatamente 66/163, backup do grafo anterior verificado. Cinco hashes código/executável/versão e dois dados do usuário preservados, app ocioso. Nenhum serviço novo, binário, peso ativo, save, jogo ou banco externo alterado.

SHA anterior `91c8adec7d32850e3881fef3e9451362ffa914d2da0217a194dbaa645ac0e26f`  
SHA posterior `638599ddc2beedd8a2c27b76b772210fb4db56a4328bf94175277f646a66be18`  
ZIP privado de código próprio/experimentos `0a4147024b3bd973d669bd75c066a038eff504acec9601b7d29053a63574ac42`.

Reversão: fechar PLAYER, comparar SHA atual com o posterior e backup com anterior, restaurar atomicamente apenas o grafo, confirmar SHA original e leitura 66/163. Não sobrescrever uma alteração posterior. Cópia QA 5.45.5 é perfil learning-only lado a lado, testado por dispatcher; não é instalador nem UI completa distribuível. A promoção do novo serviço requer pacote compatível e aprovação separada. Não se afirma ganho de rede neural, ganho de jogo nativo ou clonagem NERAEL.

## Reutilização metodológica

Outros programas devem preparar seus próprios índices locais a partir de dados autorizados, versionar por digest/objetivo/algoritmo, consultar subconjunto candidato com prova exata e fallback, persistir somente recibos válidos e separar treinamento, negativos e holdouts. Para ORFEU, avaliar recuperação exata de protótipos/descritores autorizados, recall vs busca exaustiva, custos de índice, warm/cold e invalidação. Não transferir pesos PLAYER para tarefas de áudio.
