# PLAYER · Design e Mimetismo — candidato R1

Base candidata: `604935117692465becb8edf7b75707fa676630be` (42 mesas F6). Não substitui o PLAYER instalado, nem altera projetos existentes. Abra `PROGRAMA_V1/web/player-rip42/index.html` por servidor HTTP **somente loopback** e navegue nas mesas 10, 13, 14, 15 ou 16, botão Operar; seção Design e Mimetismo. A bancada é compartilhada na sessão e não cria uma 43ª navegação. A prévia das outras 37 telas não foi redesenhada.

## Uso
1. Declare autoria/licença que permite uso, selecione uma imagem PNG/JPEG/WebP local de até 4 MB ou um JSON `player.design.reference/1` (até 64 KB), ou carregue o exemplo autoral. A imagem fica local, não é enviada a serviço nem incluída no recibo. Marque manualmente as células usando pincel, ou edite a grade 24×6. Não é OCR/visão automática.
2. Capture uma região (X/Y, largura/altura); a peça não pode incluir início e chegada únicos. Cada componente é instanciado em posições X,Y; operação transacional rejeita conflito, não sobrescreve caracteres diferentes.
3. Escolha condição e efeito de vitória suportados pelo motor existente: chegada, quantidade de moedas ou sobrevivência por tempo; ajuste vidas/tempo. Não aceita código livre, execução de scripts importados ou processos externos.
4. Capture o projeto atual como base; teste. O comparador conta células exatas e objetos rotulados, não pixels fotográficos. O motor de jogabilidade original executa três políticas limitadas headless com orçamento fixo. A receita só é marcada comprovada se ao menos uma vitória real for observada, a correspondência melhorar e houver alteração determinística e idempotente.
5. Aplique grade + regras ao rascunho (somente se a base ainda coincide), revise na Mesa 2D, jogue, salve checkpoint ou exporte HTML 2D pela mesa 23. Pode baixar a receita e o projeto editável, bem como o recibo local. Reabrir uma receita **não** a aplica automaticamente: deve testá-la na nova base.

### Aprendizado das ferramentas — inventário e transferência

| Ferramenta | Evidência consultada | Operação e decisão no PLAYER |
|---|---|---|
| Godot | estudo MOTRIZ Windows anterior: 82 operações, 62 API headless funcionais e 20 editor sem execução; documentação oficial [nodes/scene instances](https://docs.godotengine.org/en/stable/tutorials/scripting/nodes_and_scene_instances.html), [licença MIT](https://godotengine.org/license/) | **Implementado e provado**: ideia de componente/instância reutilizável em grade, conflito, replay e idempotência. Não é importador de cenas Godot nem PackedScene. Hierarquia canônica existente permanece na mesa 30. |
| GDevelop 5.7.290 | metadado Windows confirmado; [eventos/condições e ações](https://wiki.gdevelop.io/gdevelop5/interface/events-editor/), [licença](https://github.com/4ian/GDevelop/blob/master/LICENSE.md) | **Implementado e provado**: condição de vitória parametrizável sem código, compilada para `regras` nativas PLAYER, inspecionada e executada. Não é interpretador completo GDevelop nem importação do formato. |
| Blockbench 5.2.4 | metadado Windows confirmado; [projeto oficial GPLv3](https://github.com/JannisX11/blockbench) | **Estudo**: modelagem de primitivas, textura pixel, pivôs e exportação. As mesas 4, 8, 9, 11, 19 e 21 já têm pontos de integração; manter contratos geométricos e futuramente testar formatos autorizados com métricas independentes. Não copiado código GPL, projeto, textura ou UI de terceiros; não foi executado. |
| Buildbox Classic 2.26.2 | metadado Windows confirmado; [manual público de ajustes](https://help.buildbox.com/en/articles/1893616-getting-started-3-gameplay-settings) | **Estudo**: presets editáveis e organização mundo→cena→ajustes. Mesas 3, 24, 25, 30; próxima proposta é editor de presets e comparação de fluxo. Não decompilado, executado ou copiado software fechado. |

A abordagem reaproveita o aprendizado MOTRIZ: preservar provenance, contrato e contraprovas. O nível 0 inclui BETA (mapa próprio para análise de rotas), CARDUME/ESCADA e outros motores. Não se incorporaram binários nem arquivos de fontes privadas. O contrato BETA usa S/F/* e símbolos com significado distinto da grade PLAYER; o adaptador semântico precisa demonstrar equivalência antes de qualquer promoção. Nesta R1 a validação real usa **PlayerGameplayAudit + PlayerGameplaySmoke + Motor**, não declara uso executado de BETA, OLIMPO ou aprendizado neural.

### Lacuna F6 e matriz de encaixe
- 01–09: história/grade, arte, movimento e malhas preservados. A nova bancada não duplica o editor pixel/3D.
- 10, 13–16: F6 possuía comparações e rastreamentos sintéticos; R1 acopla fluxo manual de observação → mapeamento → captura → eventos → prova → aplicação editável; não captura tela de outro software.
- 17–18: fusão e QA existentes preservados. O teste de receitas não substitui homologação completa.
- 19–24: mundo, salvamento/exportação; regras passam ao checkpoint da sessão e HTML nativo. Não altera os serviços instalados.
- 25–30: qualidade e teste existentes. 29/39 pertencem a outro candidato Mobile 3D.
- 31–42: Studio Games, aulas, motores e publicação permanecem conforme escopo F6; nada é declarado como 100% homologado.

### Integração e rollback
O ramo é isolado. Os módulos novos estão em `web/design-lab/`. O índice carrega os módulos antes de `functional.js`; integração única depois de `playerF3.attach`. Regras nativas opcionais são preservadas ao salvar/restaurar checkpoint legado e ao editar grade; incompatibilidade de meta é rejeitada, sem alterar grade. Remover essa integração e restaurar os dois arquivos ao pin reverte a R1. Na candidata cumulativa, a inserção do Mobile 3D nas mesas 29/39 permanece e a whitelist de regras declarativas móvel foi ampliada para preservar as metas desta bancada. Consulte o relatório cumulativo; não há merge automático na main.

### Validação atual
- Node: 20/20 testes, repetidos no Windows. Três instâncias novas; rótulos corretos de 141/144 a 144/144. Duas de três políticas do motor original ganharam com quatro moedas (116/118 passos), antes uma moeda e vitória por chegada (152/157); a terceira inconclusiva em 900 passos. Como as metas mudam, isto demonstra execução da nova regra, não aumento de aptidão.
- Edge real Windows em perfil isolado: rodada R3 **15/15**, incluindo importação JSON assíncrona, receita reaberta, 42/42 rotas e cinco encaixes, zero erros JS e HTTP 400/500. Primeiro e segundo ensaios preservados como contraprovas (UTF-8 e espera assíncrona); o terceiro confirmou o ajuste. O gate de saída de rede não fazia parte deste teste individual; consulte o teste cumulativo para isso.
- Chromium na nuvem indisponível: binário não encontrado; acesso de navegador ao loopback recusado. Não desativado antivírus ou proteção. Nenhuma instalação.
- Executar: `node PROGRAMA_V1/tests/design_lab.test.js`; `python PROGRAMA_V1/tests/design_lab_browser.py` com Playwright e Chromium disponível (`PLAYER_BROWSER` pode indicar Edge já instalado); opcional `--proof` para capturas privadas.

Não contém imagens, capturas de terceiros nem código proprietário. A operação é local; publicação inclui somente fonte própria, documentos e testes sintéticos.
