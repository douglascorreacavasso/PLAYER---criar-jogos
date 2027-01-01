# Lote original R6

| Referência (ID) | Jogo próprio | Mecânica |
|---|---|---|
| WEB-052 | Relé de Cristal | empurrar peça e atravessar relé espacial |
| NEW-038 | Travessia das Cinco Vigas | construir vãos, capacidades abstratas e orçamento |
| CARD-018 | Faróis de Sinal | coop local de informação parcial, alternância de papéis |
| CARD-021 | Galeria de Ecos | memória/composição visual |

Rota: `atlas_lote_r6.html#ID`. Jogos silenciosos, sem recursos de terceiros. Não são recriações dos títulos referidos, nem simulação física certificada. Coop hot-seat requer dois participantes (testes automatizados simulam os dois papéis); nenhum multiplayer online. Estado salvo localmente por ID, restauração por replay validado. Controle por botões ou teclas para o relé e seleção 1–6 nos desafios de cartas/galeria. Vitória, derrota, desfazer, recomeçar e nova partida.

Validação: `node --test PROGRAMA_V1/tests/atlas_lote_r6.test.js`; `python PROGRAMA_V1/tests/atlas_lote_r6_browser.py` com Playwright Chromium real. A integração de índice/Oficina fica para o responsável pelo Atlas reconciliado. Sem aprovação humana de gameplay ou certificação de realismo.
