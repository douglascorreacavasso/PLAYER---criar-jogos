# PLAYER R28–R31 · checkpoint de homologação nativa

25/12/2026. Candidatas experimentais isoladas; nenhuma instalada ou promovida. O objetivo é provar as funções com microtestes e uma sessão nativa por rodada, preservando resultados negativos.

| Rodada | Microtestes novos | Gates nativos | Evidência |
|---|---:|---:|---|
| R28 | 18/18 | 34/42 | Pesquisa nativa de visitantes e dois deslocamentos interiores reais; filtragem do próprio colisor não alcançada na validação do ponto. |
| R29 | 30/30 | 45/53 | Cinco pontos iniciais interiores realmente alcançados, callbacks válidos e piso filtrado; quatro destinos bloqueados por paredes nativas, um apenas alcançou módulo intermediário. Chefes bloqueados no acesso inicial da pesquisa normal. |
| R30 | 19/19 | 16/18 | Modo Criativo selecionado pelo menu real, lido na nova partida; gerador de chefe e perfis disponíveis. Candidato parou antes da batalha por seletor de gerador comum divergente do fixture anterior. |
| R31 | 8/8 | 53/60 | Seletores dos cartões nativos exatos, construção/preview, atribuição e nascimento dos dois chefes, velocidade nativa 4×, visitantes e combate reais. |

## Chefes: resultados reais em modo Criativo

- Dragon: HP 8.000, 65 partes de renderização, deslocamento máximo 0,054, 1.893 golpes reais de guerreiros, HP mínimo 6.107. A proteção de encaixe reprovou a dimensão solicitada (fator 0,028) e desabilitou o visual customizado e disparo em espaço inadequado. Nenhuma morte natural ou recompensa 10× observada. A geometria local aproximada do modelo na escala inicial indica necessidade de estudar uma arena dedicada muito maior e mais alta; não reduzir a escala automaticamente nem alterar o mapa do jogador.
- Arquiteto do Espelho: modelo visível, 540 partes, HP 800, 366 golpes próprios e 3.855 HP efetivamente aplicados, 550 golpes reais dos guerreiros, HP mínimo 613, 19 mortes de guerreiros. Nenhuma morte natural do chefe, portanto nenhuma prova nativa de divisão 1→2→4, nem de recompensas crescentes. Perfil inicial e atribuição aprovados; linhagem não homologada.
- A disponibilidade pelo modo Criativo não valida a progressão normal nem o saldo do jogador. Foram identificadas quatro pesquisas normais de chefes, de custo nativo 40, em reinos diferentes. Nenhum desbloqueio normal foi forçado.

## Navegação de módulos

O ponto de partida interior real agora tem validação de fronteira e piso com exclusão exata do próprio colisor. Apesar disso, o caminho de grafo sem restrição ainda aponta para paredes físicas nativas; reprovado. O próximo candidato deve usar portas compartilhadas reais, orientação, aproximação, abertura e cruzamento efetivos, com validade a cada trecho. Não remover colisões ou alterar a geometria para fabricar o sucesso.

## Integridade

Todas as rodadas concluíram sem exceções, em mundos distintos e isolados; os hashes de executáveis, instalações e saves originais foram preservados; preferências restauradas exatamente. R31: uma instância, dois mundos, 377,87 s, RAM mínima 14,94 GiB. Nenhuma promoção. Resultados anteriores aprovados, como Titan, Cat, Scrap e os testes centrais de Hay/Train, não foram recalculados. Os recibos e arquivos de jogo permanecem locais e privados; este documento contém apenas metodologia e resultados agregados autorais.
