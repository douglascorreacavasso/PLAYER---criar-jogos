# PLAYER 5.45.10 — candidato de convergência (não promover)

- Base canônica recente: `3d461c371655726f2ec27193516fe82a21ddcd54` (Farol de Âmbar WEB-012, Vale, Estuário e grafo atualizado).
- Linha instalada identificada pela constante interna como 5.45.9, cujo código corresponde à revisão R9 `ce712e0809bbc5979b444bf840a15b321147d176`; um marcador de texto antigo não determina o conteúdo do executável.
- Correção CI anterior: `b10b6f6bba7969713ecbd9bedd96a179b910c0a1`, 12 hashes históricos do worker C# restaurados exclusivamente por finais de linha.
- Integração: 307 arquivos web da base recente intactos por hash, 16 motores CAIN exclusivos R9 acrescentados, 14 pins CAIN preservados. A lógica da moldura nativa e das rotas HTTP R9 permanece; somente o worker isolado de receitas e seu teste são adicionados.
- Mantém o catálogo de 225 registros / 266 protótipos, incluindo as três missões WEB-012. Paridade do jogo virtual com o MOTRIZ `c61647d8bf997e3514e8cea5b601758f7da21d55` no teste cruzado.
- Empacotamento usa fonte única de versão monotônica, mantém pré-requisito .NET 10, não inclui `atlas_local` e não sobrescreve o grafo de aprendizado existente. Não publica dados locais nem altera jogos originais.

A validação do CI deve usar a revisão R9 reconstruída (não é o binário original do usuário), testar atualização e rollback, verificar arquivos web, motores, projeto, Atlas e grafo sintéticos, e verificar ambos os backends reais no executável candidato. Não instalar ou lançar antes da revisão e reconciliação com o main mais recente. Não é certificação de gameplay nativo, dos níveis de realismo ou de GPU física.
