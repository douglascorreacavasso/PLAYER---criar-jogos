# PLAYER R43 — interoperabilidade com Studio Games (18/12/2026)

Autor: Douglas Corrêa Cavasso. Integração incremental; sem substituição de motores antigos ou reescrita de histórico. Os dois programas permanecem independentes.

## Contratos e procedimentos

- **Projetos 2D/2.5D**: o exportador do Studio já abre no PLAYER através de runtime isolado. Teste de vitória por teclado, captura real e ausência de requisições externas na prova existente. A sincronização concorrente da R3 do Studio foi preservada no PLAYER.
- **Projetos 3D**: exporte `workspace.studio-games.json` na Oficina Studio. No PLAYER, abra o link “Abrir projeto Studio Games”; selecione o JSON. São aceitos `studio.games.workspace/1` (até 64 níveis) e `studio.games/1` (cena única). O runtime Studio fixa a revisão b11df655; o PLAYER não converte esse mundo ao seu editor de blocos. A simulação começa no nível entry, suporta timer/portal existentes, pausa/reinício, WASD/setas e órbita. O botão “Exportar cópia original” devolve o arquivo, incluindo campos desconhecidos, sem modificar bytes. Até 10 MiB em 3D; 600 kB em 2D. A execução sandbox não compartilha a biblioteca externa do Studio; declara mapas ausentes.
- **Malha**: Studio > Malhas e qualidade > Intercâmbio PLAYER. Importe o JSON exportado pelo editor de malhas PLAYER. Limite Studio: 4096 vértices/8192 triângulos, 64 receitas; apenas sólidos fechados; posição local normalizada preservando escala e origem para retorno. Receitas, atribuição por face e campos extras são guardados no objeto Studio. O retorno sem edição é byte-equivalente após mesma serialização; edição de vértices conserva faces; topologia alterada é rejeitada para não atribuir materiais ambiguamente. O exportador da seleção cria malha nativa PLAYER, com metadados Studio de origem. Posição/rotação do objeto de cena permanecem metadados, não transformação aplicada no retorno. No PLAYER esses metadados persistem no JSON; após editar geometria são marcados como alterados. Normais e UV são regenerados pelos respectivos motores; UV autoral, rig, skin, materiais Studio sem receita PLAYER e conversão de física não homologados. A cor da receita aparece como cor aproximada da peça Studio, não como textura aplicada por face.
- **Material**: PLAYER > Oficina de texturas > nível N5–N10, resolução 128/256/512/1024 > “Exportar material para Studio”. O JSON usa `studio.games.texture-pack/1` com seis mapas albedo/normal/roughness/metallic/AO/height. A extensão `player.studio.material/1` conserva manifesto e receita originais e mapas suplementares máscara/transmissão/emissão/scatter quando presentes. Studio > Malhas e qualidade > Biblioteca de texturas > Importar pacote. Exporte esse único material para recuperar a receita no PLAYER por “Retornar material PLAYER do Studio”. Mapas são validados por CRC no retorno; PLAYER regenera-os a partir da receita. Pacotes Studio sem receita PLAYER original são explicitamente rejeitados: não se inventa uma receita a partir dos mapas.
- **4K/8K**: exportação individual PNG nativa por worker R41 permanece. ZIP limitado a 1024 px por segurança de memória e importação estrita, conforme `PLAYER_R42_COMPATIBILIDADE.md`. Um RGBA8 8192² tem 256 MiB brutos; sete mapas 1,75 GiB antes de mipmaps. Nenhum pacote é anunciado como 8K. UI e Studio distinguem receitas procedurais de digitalizações.

## Validação

- PLAYER local Node: 84/84 scripts, 0 falhas (inclui 7 verificações de workspace R43 e prova de material com 7 PNGs reais). SHA-256 do ZIP original e reconstruído: f3cc34487f5590b1ef78545b3cf5999b56d4b5478dffa623a6179f4524478f6c.
- Studio local na revisão de integração: 330/330 casos Node, 0 falhas (5 da ponte de malha, 2 da extensão da biblioteca). O teste de malha usa os contratos nativos, hash após roundtrip e rejeição de topologia incompatível. Testes de parser da biblioteca usam cabeçalhos, não imagens completas; a prova real de PNG/IndexedDB é separada.
- PLAYER quality gate anterior ao material R43.4: Linux/Windows 83/83 scripts, testes HTTP e persistência, WebGL2 e R42 PASS. [Run 50287434698](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/50287434698).
- R42 reexecutada nesse run: 144,86 → 45,17 renders/s (6,90 → 22,14 ms) em SwiftShader, 960×600, 30 renders sincronizados, 1038 triângulos, 2 cascatas 1024, 512 triângulos transparentes, 174 colisões de raios da sonda. CRC 2247760433 → 2765131307. Não é FPS de monitor nem GPU física.
- Prova 2D real: [run 50287374815](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/50287374815), [ZIP capturas](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/50287374815/artifacts/17222458605).
- Prova 3D real aprovada: [run 50287374751](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/50287374751), [ZIP capturas e relatório](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/50287374751/artifacts/17222593065), SHA-256 do artefato 44021325d53a2955213456428170d614f13dbbc15aacd03d6ca46185e7e5357c. Exportação pela UI, execução WebGL/Canvas real do runtime, transição de nível, download igual ao original e erro para arquivo inválido. Capturas do navegador em execução, não mockups.
- Prova real R43.4: [run 50288127926](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/50288127926) PASS; [ZIP com capturas e relatório](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/50288127926/artifacts/17223066629), 636829 bytes, SHA-256 514936852c655bf64616e1ba3f65baffcca7b402ae775659944fbfa75802effa. Studio importou os PNGs reais, persistiu IndexedDB, recarregou e exportou; ZIP reconstruído igual byte a byte (SHA-256 acima). Projeto real Studio exportado e devolvido sem alteração (SHA-256 ece397ef485446169dc74edcd09ea9eb71abc951b1960115d4d54e3051c23ae7), fixture multi-nível igual (b2985026889824a49db027eb55a131111c8071ad04abc718a5388db481eb9213), nenhum page error. A UI mediu 10,6 renders/s na transição ao segundo nível sob Chromium/SwiftShader; valor pontual, não benchmark controlado.
- Gate R43.4 [run 50288127918](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/50288127918): Linux 84/84, quality PASS, R42 153,61 → 59,19 renders/s (6,51 → 16,89 ms); CRC e contagem de triângulos idênticos ao run anterior. Windows 84/84 e quality PASS.

## Matriz R38–R45
| Rodada | Estado | Observação |
|---|---|---|
| R38 | Verde | texturização UV por face e Canvas |
| R39 | Verde | PBR WebGL2 de prévia |
| R40 | Verde | catálogo/materiais procedurais |
| R41 | Verde | PNG 4K/8K por faixa; ZIP mantém limite |
| R42 | Amarelo | sombras PCF, cascatas, IBL e sonda aproximados; falta GPU física e certificação de acne/peter-panning |
| R43 | Amarelo | execução real 2D/3D, malhas e materiais interoperáveis; sem conversão total dos editores, UV/normais autorais, mapas externos sem receita, rig/física |
| R44 | Vermelho | proposta: consolidar conversão nativa, world/blocos e rigs; verificar solidez em escala, materiais e desempenho |
| R45 | Vermelho | proposta: fechamento de distribuição Windows EXE/atualização/rollback, homologação instalação limpa, captura em máquina física e documentação final |

R44/R45 são proposta de escopo de finalização, não trabalho concluído. Nenhum instalador novo foi publicado nesta R43.

## Commits
PLAYER: 92ce71234e2d292f357fd42d61a214217ba3ece2 (runtime Studio), 82c3b0608a71426623fcaa2fe0cefc39366121c4 (ponte 3D e testes), e186223b08076919f376fc5b6b7bf1353691a274 (malhas), d0dccccd56f88eac7ead66ada52b73a2db42117c (material).
Studio: 0b52b35aa9ec04b2a7091ee4c63c6de84c501627 (ponte malha), abe248c4d21a0424e075b550d875189e99ed16ea (biblioteca).

Studio: 00be66e90a26edb1298be23a35efce404968ef7c (limite agregado de metadados; 7 testes focados aprovados).
