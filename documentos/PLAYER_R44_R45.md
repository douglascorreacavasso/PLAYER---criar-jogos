# PLAYER v5 — R44 / R45 (candidato)

Autor: Douglas Corrêa Cavasso. Continuidade da [R43](PLAYER_R43_INTEROPERABILIDADE.md) sem reversão do histórico.

## R44 — mundos de blocos com conversão nativa
Na Mesa 3D, `Importar cena Studio de blocos` importa somente um workspace de uma cena, terreno não ondulado, caixas/slabs estáticos, um jogador cinemático, desafio de saída. O piso implícito do Studio pode virar um bloco explícito de 1 m, se não houver interpenetração (validação antes de aplicar). O rascunho não altera o projeto até “Aplicar mundo validado”. O botão `Exportar rascunho de blocos para Studio` exporta uma cena `studio.games/1` recebida pela importação nativa do Studio. Os IDs de origem, receitas e materiais PLAYER por face retornam nos metadados; não são convertidos em shaders Studio. Limites: 256 objetos, área até 200, sem malhas, NPC, rig, rotação, clipes, moedas/inimigos ou níveis múltiplos. Para esses casos mantenha execução isolada R43. Os motores não têm física/colisores ou critérios de vitória idênticos, e não se promete equivalência de jogo. Regras do projeto PLAYER atual continuam independentes da geometria importada.

5 verificações nativas: ida e volta de geometria, material/licença, vitória PLAYER (1,100 s) e Studio (0,992 s) sobre o mesmo percurso, rejeição de tipos incompatíveis e dados inválidos e interpenetração; aprovação dos limites. PLAYER local 85/85 scripts. A regressão anterior R44 no GitHub passou no Linux e Windows.

Prova visual full app real: os dois primeiros testes falharam porque o HTML original não tinha `id="teste-titulo"` esperado por `App.testar`, causando o erro de referência nula. Corrigido no commit 79fda6632b0233e204fc3b414d841bd18542634f, com teste do contrato DOM. [Run real aprovado](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/50378323591) confirmou importação pela mesa, mundo válido, download Studio e vitória pelo teclado em 1,100 s; 3 vidas, nenhum erro JS/pageerror. [Capturas reais e relatório](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/50378323591/artifacts/17262357883), 432324 bytes SHA-256 8c93ee69afc754e17fd9814f692703768d4878bba54a9aebcceedc01f621dbd6.

## R45 — distribuição Windows
Candidato 5.45.1: PyInstaller onedir e instalador gráfico Inno Setup único EXE, ícone construído a partir do logo próprio do repositório. Ambiente instalado usa `%LOCALAPPDATA%\PLAYER\dados`; fonte local preserva a pasta `PROGRAMA_V1/dados`. Servidor local usa porta dinâmica, evita anexar a servidor alheio na 8899 e termina ao fechar a janela nativa. Sem migração destrutiva, sem mesclar instaladores Studio. O modo `--self-test` exige um diretório de prova explícito. Testes em fonte: 2/2 desktop, 6/6 HTTP, 7/7 armazenamento, 85/85 scripts Node; quality PASS. Workflow Windows cria instalador, instala de forma limpa, executa binário congelado por HTTP real, reinstala no mesmo diretório, verifica SHA-256 do projeto, desinstala preservando dados. Não é teste manual em GPU física nem prova de atualização entre versões distintas. Não há atualização online automática ou assinatura de código.

[Run de instalação](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/50378323543).

## Resultado real R45 (18/12/2026)
O [run 50378323543](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/50378323543) terminou com sucesso. Instalador `PLAYER-Setup-5.45.1-x64.exe`, 13.624.047 bytes, SHA-256 `af69cb3a746584f98aab2488b2b9d444220b0289d4651b3cf2ae1f565120639f`. A instalação limpa e a reinstalação da mesma versão executaram o binário congelado com HTTP local real; o projeto de prova manteve SHA-256 `04f04b26a1b508013d8701a2962adc1124f415902474bbcc9882318b5ee21861` antes/depois da reinstalação e desinstalação. O executável foi removido, dados preservados. [Artefato com EXE, hashes, relatórios e logs](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/50378323543/artifacts/17262617133) (expiração 18/03/2027). O arquivo não tem assinatura Authenticode e não substitui uma homologação física. A publicação do mesmo binário é verificada pelo workflow dedicado; não há promessa de atualização automática.

## Regressão e referência visual R42
[Quality gate no commit 79fda663](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/50378323595): Linux e Windows passaram 85/85 scripts Node em cada plataforma, 7/7 armazenamento, 6/6 HTTP, 2/2 desktop, além de 3 testes unitários adicionais Node. R42 no Linux: Chromium/SwiftShader (renderização por CPU), 960×600, 30 renders sincronizados depois do aquecimento, 1038 triângulos, 4 chamadas de cor em cada variante (sem contar passes de sombra), 512 triângulos translúcidos, 2 cascatas 1024, 174 interseções de raios da sonda, CRC 2247760433 → 2765131307. R39: **143,40 renders/s (6,97 ms)**; R42: **45,72 renders/s (21,87 ms)**. Não são FPS de monitor nem desempenho em GPU física. Variação de carga no CI explica a diferença em relação aos runs anteriores. [Capturas reais antes/depois e métricas](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/50378323595/artifacts/17263126393). Não há imagens geradas artificialmente. O pacote R42 continua limitado a 1024 por mapa (1024 × 1024), justificado pelo consumo de memória na importação ZIP32; PNG individual nativo 4K/8K preservado. Materiais são procedurais, não digitalizações.

## Matriz atualizada R38–R45
| Rodada | Estado | Escopo comprovado ou pendente |
|---|---|---|
| R38 | Verde | texturização UV por face e Canvas; regressão aprovada |
| R39 | Verde | PBR WebGL2 de prévia; regressão aprovada |
| R40 | Verde | catálogo procedural, 14 materiais, 140 níveis; regressão aprovada |
| R41 | Verde | PNG individual nativo 4K/8K por faixa; limite ZIP documentado |
| R42 | Amarelo | PCF, duas cascatas, IBL/sonda aproximados, Fresnel/transparência e fallback; falta validação GPU física, certificação acne/peter-panning, GGX/BRDF completo |
| R43 | Amarelo | execução Studio real 2D/3D, ponte de malhas e materiais; sem equivalência completa dos editores/rig/UV autoral |
| R44 | Amarelo | cena estática de blocos nativa em ida/volta e jogo testado; sem NPC/rig, malhas gerais, física equivalente ou múltiplas cenas |
| R45 | Amarelo | EXE e ciclo instalação/reinstalação/desinstalação aprovados em CI; falta atualização automática/entre versões, assinatura e homologação manual Windows/GPU física |

Não declarar finalização total até cumprir as ressalvas. R43 tem escopo e evidências completos no documento [PLAYER_R43_INTEROPERABILIDADE.md](PLAYER_R43_INTEROPERABILIDADE.md). R44/R45 foram definidos como etapas de fechamento incremental; a conversão restrita evita perdas silenciosas.

## Commits e evidências permanentes
- R44 mundo nativo: [2781cbf](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/commit/2781cbfcbf31059632aef9cd77c3fa9e36e772b3).
- R44 diagnóstico browser: [44e998b](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/commit/44e998b4fb8bef6e0af60f93ef4afa99f5312873).
- R44 correção DOM: [79fda66](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/commit/79fda6632b0233e204fc3b414d841bd18542634f).
- R45 distribuição: [0ae6279](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/commit/0ae627985f55b27dec567301dedc0f705938688a).
- R45 publicação exata do binário: [c98f5a8](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/commit/c98f5a8a6d5ba54f609b1554fcc14d946ca49ea2).

## Publicação confirmada
[Release 5.45.1 RC1](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/releases/tag/v5.45.1-rc.1), [instalador EXE](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/releases/download/v5.45.1-rc.1/PLAYER-Setup-5.45.1-x64.exe), [SHA-256](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/releases/download/v5.45.1-rc.1/SHA256SUMS.txt), [relatório JSON](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/releases/download/v5.45.1-rc.1/windows-install-report.json). O [workflow 50378918319](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/50378918319) verificou as três execuções aprovadas, o SHA-256 do binário e o relatório. O digest registrado na API da Release corresponde ao aprovado. No portal raiz, somente download e provas; editor não é executado neste portal.
