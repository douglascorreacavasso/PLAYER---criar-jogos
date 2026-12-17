# PLAYER R23 — inventário da bancada NPC

Base: R22.1 (97e6a2b5d5d1e179bb67f84123f2bd0efb8d567e). O motor de objetivos mantém a API anterior e oferece stepRuntime: consumo único de item por identificador ou célula durante a sessão, sem duplicação ao alternar objetivos ou reiniciar o NPC. A bancada usa esse runtime e possui reinício explícito do cenário. Célula sólida não permite coleta mesmo quando coincide com a posição inicial. A memória de inventário é apenas da sessão de prévia, não grava o projeto, não é compartilhada entre vários NPCs e não substitui inventário persistente de campanha.

Validação antes do commit: testes R22 e R23 executados em V8 com adaptador de assertions (não é execução Node integral); sintaxe da bancada validada em V8. CI Windows/Linux e interação visual ainda não comprovadas. Sem alteração das texturas, totens R21, instalador ou dados autorais. Nenhuma promoção de release nesta rodada.
