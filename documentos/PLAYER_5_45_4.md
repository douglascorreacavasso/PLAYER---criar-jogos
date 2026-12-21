# PLAYER 5.45.4 RC1 | 21/12/2026

[Instalador Windows x64](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/releases/download/v5.45.4-rc.1/PLAYER-Setup-5.45.4-x64.exe) · [Capturas e relatórios](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/releases/tag/v5.45.4-rc.1)

## Como verificar as sombras

Abra **Diagnóstico de sombras** no cabeçalho do PLAYER. A página desenha um cubo apoiado em um plano, com e sem sombras, para as escalas 1, 10 e 100 nas duas qualidades. **Salvar relatório JSON** grava localmente o renderizador informado pelo navegador e os resultados. O teste não envia dados.

O PCF 3×3 passou a calcular a profundidade do plano receptor no centro de cada texel vizinho. O deslocamento de polígono foi reduzido. O teste compara o canal verde do framebuffer de 512×512 com a referência sem sombras. Na região iluminada, conta como mancha uma perda superior a 3 níveis. Na faixa de contato, conta como falha uma perda inferior a 8. Também exige mais de 100 pixels escurecidos em uma região interna da sombra. Essa cena mede o contato do cubo e manchas no plano. A prova não cobre todas as superfícies curvas, ângulos rasantes ou dispositivos.

## Mesa 3D e Studio Games

Em **Importar cena Studio de blocos**, use uma cena de caixas ou pisos estáticos, um jogador e uma saída. A conversão permite giros exatos em múltiplos de 90° no eixo Y. Nos giros ímpares, largura e profundidade trocam de eixo. As faces laterais acompanham a orientação e voltam ao referencial local ao exportar. Os IDs do Studio são reutilizados quando válidos e únicos. A rotação do jogador permanece restrita a voltas completas. Não há conversão de UV autoral, rig ou física. Para outros projetos, use **Abrir projeto Studio Games**, conforme [R43](PLAYER_R43_INTEROPERABILIDADE.md).

## Distribuição e recuperação

Salve o projeto e feche o PLAYER antes de executar o instalador. A busca de versão é automática. Download e instalação exigem ação do usuário. A candidata não possui assinatura Authenticode. Mantenha cópia de %LOCALAPPDATA%\PLAYER\dados antes de atualizar. Para voltar, feche o aplicativo e execute o [instalador 5.45.3](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/releases/tag/v5.45.3-rc.1) no mesmo diretório. O teste de atualização e retorno compara um projeto de prova salvo pelo executável instalado e o hash do binário anterior.

SHA-256 do EXE de 13.634.086 bytes `63f135d31beef40ab6f2dd892192323142ec00fa27db6c032b3a32af8af32717`.

[Regressão Linux e Windows](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/50718433017) · [Atualização e retorno](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/50718432940) · [Mesa 3D](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/50718432896)

## Regressão e limites

A suíte passou em Linux e Windows com 86/86 scripts Node e 27/27 testes Python por sistema. A bateria nativa R44 inclui sete testes, com nove rotações válidas e três ângulos rejeitados. O teste de interface em Chromium importou o rascunho, exportou a cena e alcançou a saída em 1,10 s de jogo com três vidas e zero erros de página. [Capturas da Mesa 3D](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/50718432896/artifacts/17403845878).

Na cena do cubo, cada uma das seis execuções verificou 43.003 pixels iluminados e 96 pixels de contato. Foram detectadas zero manchas e zero falhas de contato pelos critérios acima. A zona de sombra projetada teve 238 pixels escurecidos em cada execução.

A cena de materiais usa Chromium com SwiftShader, 960×600, 1.038 triângulos e 30 quadros sincronizados com leitura de pixel. O resultado mede renderizações por segundo em software. A comparação parte da R39 e não mede isoladamente o efeito da mudança de PCF.

| Modo | Quadros/s | ms/quadro |
|---|---:|---:|
| R39 | 128,21 | 7,80 |
| IBL legado | 44,12 | 22,67 |
| GGX | 35,59 | 28,10 |
| Reduzido | 59,82 | 16,72 |

| Rodada | Situação | Limite |
|---|---|---|
| R38–R41 | Verde | Texturização, PBR, materiais procedurais, PNG individual 4K e 8K. ZIP limitado a 1024 px por mapa pelo consumo de memória |
| R42 | Amarelo | Seis casos de sombras aprovados em software. Falta GPU física |
| R43 | Amarelo | Projetos 2D e 3D, malhas fechadas e receitas. Sem equivalência total dos editores |
| R44 | Amarelo | Blocos ortogonais aprovados. NPCs, rigs e várias cenas exigem execução isolada |
| R45 | Amarelo | Atualização e rollback no Windows aprovados no CI. Assinatura e homologação manual pendentes |
