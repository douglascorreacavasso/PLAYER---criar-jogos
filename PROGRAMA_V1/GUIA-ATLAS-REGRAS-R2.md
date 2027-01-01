# PLAYER — Atlas Regras R2: fazenda, transporte e programação
Candidato de pesquisa e execução original; base de integração planejada PR18 (commit 0ef766087d6b7008d89a6f22e310e1a99f2ca854), Atlas atualizado ef60c50. Nenhum visual C26, índice, motor de renderização ou regras anteriores é alterado. A Oficina recebe uma sobreposição encadeada: R1, depois R2, apenas lacunas sem protótipos ou aprovações. O código não reproduz personagens, níveis, mapas, texto, música, assets ou código de jogos comerciais. Títulos das fichas são referências do catálogo preexistente; jogos novos têm nomes e parâmetros próprios.

## Pesquisa primária, decisões e verificações
| Fonte oficial | Princípio estudado | Decisão original verificável |
|---|---|---|
| [Stardew Valley — About](https://www.stardewvalley.net/about/) | Cultivo, economia, escolhas de rotina | Canteiros discretos, insumo em caixa, estoque e venda separados. |
| [ConcernedApe — Dev Update 25](https://www.stardewvalley.net/dev-update-25/) | Diversidade, culturas sazonais e crescimento/colheita | Duas estações fictícias; cultura compatível, água diária e chuva previsível; sem transplante/colheita inexistente. |
| [OpenTTD — Cargo](https://wiki.openttd.org/en/Manual/Cargo) | Produção e consumo por destinos | Alimento e peças com destinos fixos diferentes, transbordo sem pagamento. |
| [OpenTTD — Vehicles](https://wiki.openttd.org/en/Manual/Vehicles) | Frota com capacidade e custo | Cada veículo ocupa uma rota, ida e retorno em turnos. |
| [OpenTTD — Orders](https://wiki.openttd.org/en/Manual/Orders) | Roteamento entre estações | Conectar origens e destinos com frota comprada, sem teletransporte. |
| [OpenTTD — Game Mechanics](https://wiki.openttd.org/en/Manual/Game%20Mechanics/) | Idade e serviço do transporte | Idade aumenta a cada turno; perda de carga vencida e fila cheia. |
| [OpenTTD — Cargo income](https://wiki.openttd.org/en/Manual/Game%20Mechanics/Cargo%20income) | Receita depende de entrega e tempo | Fórmula própria simples, preço máximo menos metade da idade, piso 2. |
| [Tomorrow Corporation — Human Resource Machine](https://tomorrowcorporation.com/humanresourcemachine) | Problemas resolvidos por sequências e execução | Robô de amostras em pátio próprio, limite de instruções e resultados reproduzíveis; não reproduz comandos ou níveis deste título. |
| [Blockly — block definitions](https://docs.blockly.com/guides/create-custom-blocks/define/block-definitions/) | Comandos tipados e comportamento explícito | Lista fechada de 11 tokens, validação de blocos e fechamento. |
| [Blockly — running JavaScript](https://docs.blockly.com/guides/app-integration/running-javascript/) | Custo/risco de executar código gerado; depuração | Interpretador específico sem eval; rastro por instrução, execução em passo, limite estrutural e temporal. |

## Contratos e variantes
**WEB-015 Fazenda** — Canteiros da manhã (meta 4 vendas), Horta das duas estações (8 vendas, 2 culturas), Colheita de reserva (8 vendas, 3 culturas). Lote tem cultura, estágio e estado de rega. Plantio debita energia e preço. Colheita só após maturidade. Virada do dia restaura energia; chuva prevista atua sem ação. Culturas incompatíveis murcham após virada sazonal. Inventário satisfaz colhido = vendido + estoque; nenhuma venda duplica itens. A vitória requer quantidade, diversidade e reserva financeira. Prazo e caixa são visíveis. Valores são parâmetros de protótipo, não referência agrícola real.

**WEB-048 Tycoon/transporte** — Cartas para a vila (alimentos), Entreposto costeiro (alimentos e peças), Rede de abastecimento (maior demanda e caixa). Grafo A/B/H/C/D; veículos com capacidade, duração, retorno e manutenção. Carga em terminal, em trânsito, entregue ou vencida. Invariante gerada = em estoque + em trânsito + entregue + vencida/descartada por capacidade. H transfere, não paga. Cada destino aceita um tipo correto. Metas exigem caixa e quantidade, não apenas compra de frota. Não emula fórmula de OpenTTD.

**WEB-045 Programação** — Mensageiro solar (sequência/repetição), A volta do pátio (curvas/repetição), Desvio inteligente (mesmo programa resolve dois mapas, parede presente/ausente). Comandos STEP, LEFT, RIGHT, PICK, DROP; REP2/REP3...END; IF_WALL...ELSE...FI. Token fechado, máximo 4 níveis de aninhamento, 100 instruções expandidas/por mapa; sem entrada de código livre. Compilação valida estrutura e produz lista de operações com saltos determinados, sem eval. O robô entrega exatamente uma amostra na estação. Falha explícita por colisão, amostra ausente ou entrega incorreta; editar ou reiniciar limpa execução, preservando programa conforme ação. Vitória requer todas as configurações.

## Uso e prova
Na Oficina, abrir WEB-015, WEB-048 ou WEB-045 e selecionar uma das três variantes. Cada página tem controles touch, comandos claros, metas, estados e diagnósticos. Para regressão execute `node --test PROGRAMA_V1/tests/atlas_genre_rules_r2.test.js`. QA de navegador local isolado em perfil temporário com `python PROGRAMA_V1/tests/atlas_genre_browser_r2.py` e variável PLAYER_CHROMIUM apontando para um Chromium/Edge local. O teste usa somente eventos reais de interface e servidores loopback; as provas locais são privadas separadas.

## Limites e preservação
Não certifica jogo comercial, treinamento neural, integração mecânica ou aprovação visual do usuário. A instalação/merge dependem de revisão autorizada. Em preimagem diferente, reconstruir a sobreposição sobre a Oficina mais recente e verificar que os novos alvos permanecem vagas, nunca apagar trabalho de outra rodada. R1 e WEB-010 continuam precedentes de preservação; não marcar a travessia anterior como aprovação das regras.
