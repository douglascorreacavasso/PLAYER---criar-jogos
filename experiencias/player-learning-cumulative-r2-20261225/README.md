# PLAYER — aprendizado cumulativo R2 (25/12/2026)

## Resultado e limites
- **Instalado 5.45.4:** atualização exclusivamente do grafo de conhecimento de desenvolvimento, no arquivo `player_learning_graph.json`. Leitura confirmada pelo próprio carregador web instalado no Edge headless isolado: 66 nós, 163 conexões, seis nós de evidência de processamento cloud; antes 47/110. Os antigos nós e conexões foram preservados. Não é uma atualização de binário, save ou rede neural.
- **Perfil QA 5.45.5 separado, não promovido:** 47 recibos únicos carregados pelo serviço real de receitas (11 locais + 36 cloud), oito arestas de receitas, três segmentos de cache conservados; nenhum rejeitado; sete arquivos de grafo iguais após reinício em processo distinto. Recibos locais equivalentes não foram contabilizados duas vezes. Negativos e casos de avaliação são mantidos fora do aprendizado.
- Evidências das versões R39–R50 foram registradas como experiências de desenvolvimento, incluindo falhas; 13 recibos distintos vinculados, não convertidos em pesos de uma função incompatível. A homologação do jogo permanece separada.

## Rede neural experimental (real, não simulada)
MLP 6→4→3, 43 parâmetros, treinada no servidor (CPU) com 90 casos de treinamento, dos quais 48 tiveram classe medida inequívoca; 42 abstidos. 169 iterações, acurácia de treino 97,92%, perda 0,075009. Classificação com base em tempos medidos do executor real, não rótulos inventados. Não há ganho de qualidade comprovado: em 45 casos separados de calibração, a mediana determinística foi 0,7802 ms e a melhor política neural 0,8932 ms (14,5% mais lenta), logo nenhum limiar passou. Holdout não executado, para evitar reutilização indevida. Modelo reprovado para seleção ativa, conservado no perfil QA com diagnóstico em modo sombra. A inferência C# reproduziu as probabilidades de referência com erro máximo 6,94e-16. Duas execuções físicas independentes do serviço recarregaram os mesmos pesos e receberam a mesma saída, mantendo a regra determinística como decisão.

## Integridade, migração e reversão
A cópia QA do grafo estável foi migrada, lida e restaurada, com SHA original confirmado. O arquivo de produção foi substituído atomicamente sob condição de programa inativo, verificação de SHA anterior e cópia de segurança integral daquele arquivo. Leitura do carregador instalado confirmou 66/163/6; cinco arquivos de código/versão/executável e dois arquivos de dados permaneceram byte a byte idênticos. Nenhum banco externo ou executável de jogo foi alterado. O backup fica no diretório privado de provas da bancada local.

SHA-256 original: `d60ec061288579da5ad1d2873938e3ee3d01fd8140f5e13aae7ac4a9e3827259`  
SHA-256 migrado: `91c8adec7d32850e3881fef3e9451362ffa914d2da0217a194dbaa645ac0e26f`  
SHA-256 pesos QA: `f40ce7387c09c8b35212fdcd13e3e6b72c922aaed4ef149591eb93f08190a372`

Para reversão autorizada, fechar PLAYER, conferir que o grafo atual ainda corresponde exatamente ao SHA migrado, conferir o SHA do backup e restaurar por substituição atômica no mesmo diretório; confirmar SHA original e leitura 47/110. Se houver evolução posterior, não sobrescrever: preservar a nova versão para migração independente. Os registros QA, o modelo e o grafo de desenvolvimento têm contratos e finalidades distintas; não devem ser confundidos.

## Próxima etapa de engenharia
A versão estável 5.45.4 não expõe o worker de receitas nem o carregador de pesos experimentais. Qualquer promoção futura destes serviços requer versão compatível, ensaios independentes, perfil restaurável, evidência de ganho generalizável e aprovação separada. As experiências já validadas não precisam ser recalculadas para a próxima bateria. Esta publicação é documental; arquivos privados e modelos não foram enviados ao GitHub.
