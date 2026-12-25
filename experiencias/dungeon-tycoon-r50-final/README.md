# PLAYER — Masmorra: consolidação funcional R50 (25/12/2026)

**Candidato cumulativo em ambiente isolado, aguardando homologação do proprietário. Não instalado nem promovido.**

## Resultado e delimitação

Os seis módulos foram construídos simultaneamente em R45, com os seis acessos protegidos conectados ao circuito nativo e preservação do catálogo original/modular (preço 2 desde o início). R47 comprovou fisicamente a visita a 910121 e 910124, incluindo o retorno pela porta. R50 usou quatro mundos independentes dentro de uma única execução real do jogo e comprovou as quatro visitas restantes (910120, 910122, 910123, 910125). Portanto, **6/6 módulos visitáveis por heróis reais em execução nativa** e **6/6 construíveis simultaneamente**. Não se afirma que os seis ingressos ocorreram juntos na mesma megamasmorra.

| Módulo | Construção e porta nativas | Visita física | Saída observada |
|---|---|---|---|
| 910120 | R45/R50 | R50 | Retorno dirigido não concluído; comando nativo de saída interrompeu |
| 910121 | R45/R47 | R47 | Retorno físico observado R47 |
| 910122 | R45/R50 | R50 | Retorno dirigido não concluído; comando nativo de saída interrompeu |
| 910123 | R45/R50 | R49/R50 | Retorno dirigido não concluído; abertura real, segmento sem callback concluído |
| 910124 | R45/R47 | R46/R47 | Retorno físico observado R46/R47 |
| 910125 | R45/R50 | R50 | Retorno dirigido não concluído; comando nativo de saída interrompeu |

Nos quatro retornos não concluídos, a abertura/hinge da porta foi observada. A observação não certifica saída natural nem caminho completo. Não houve supressão dos comandos nativos de saída, teleporte ou manipulação de colisão.

## Matriz cumulativa dos requisitos

| Requisito | Evidência observada |
|---|---|
| Itens normais e modulares desde o início, preço 2 | Catálogo nativo, 8 IDs (6 módulos + 2 normais), 26 registrados, 25 visíveis e duas alternativas legado ocultas; R39/R50 |
| Duas expansões de terreno | R39 25/25, expansão real para 100 e 200, persistência e recarga |
| Plataforma de ressurreição global/sala com checkboxes | R39 23/23 + 14/14, evento letal controlado e persistência; não rotulado como combate espontâneo |
| Campfire/assento | R39 11/11, fixture nativa dirigida |
| Corneta: pares mais frequentes sem modificar força | R41: dois atores distintos reais, HP20/dano5/velocidade3,75 mantidos, intervalo 20→6,6667; restauração e idempotência. Dois critérios antigos de retenção de ator destruído são inaplicáveis ao requisito; recibos negativos preservados. Famílias divisoras não duplicam raízes. |
| Estresse 200/500 | R40.1 18/18 cada; filas reais sequenciais 200 em 60,26s e 500 em148,49s, 201/501 visitas; máximo9 simultâneos, ~29,9FPS. Não é 500 simultâneos. |
| Hay | R40.1 46/46, três splits reais, sete entidades, três chegadas, sem dano de Hay |
| Train | R39 34/34, transporte e soltura reais |
| Roster | R39 61/61, onze registros e comportamento focal separado |
| Moeda/ouro | R39 15/15 |
| Gigantes | R39 18/18, Kraken/Shark 2× altura efetiva e split controlado; preservar escala dos demais estabelecida anteriormente |
| Titan | R39 42/42, combate natural, recompensa e capacidade525 alcançável |
| Cat | R39 38/38, XP2×, depósito79 real |
| Scrap | R39 35/35, ataque real básico |
| Ender | R39 27/27, primeiro golpe real, alegria/paixão, teleporte ao destino mais distante elegível, segundo suprimido |
| Mutant | R40.1 24/24, ataque18 e HP120 reais; comparador nativo exato ataque18 inexistente no catálogo verificado, referência próxima legítima ID104 ataque14/HP60. Sem inventar referência exata. |
| Mirror | R43 39/39, evento de dano controlado passando pelo método nativo e herói real, sete mortes e linhagem 1→2→4, terminal sem duplicação, XP e ouro 690/1380/2070 por geração. R41 combate espontâneo e cura nativa observados, morte natural não atingida. Não confundir prova controlada e morte espontânea. |
| Dragon | R39 29/29 para comportamento condicional em sala insuficiente, HP8000, 2076 dano real recebido, permanece estacionário e abstém fogo; escala solicitada10× somente se couber, sem arena especial por decisão do usuário. Testes puros positivos 68/68; ajuste10×, fogo e recompensa positivos no jogo não observados pois não havia espaço suficiente. |

## Processo de validação

R39: 20 mundos em único PID, 572/581 verificações, 28min04; falhas ficaram preservadas, não foram reclassificadas. Correções posteriores foram acumulativas, apenas os comportamentos afetados foram retestados. R40.1, R41 e R43 resolveram os requisitos afetados por meio de prova nativa ou controlada identificada. R45 verificou coexistência estrutural dos seis módulos. R47 obteve ingresso/retorno em dois módulos, após alinhamento axial com leitura física. R48 mapeou todos os 30 colliders ambientais ativos e recusou uma circulação geral inviável antes de construir, sem alterar nenhuma colisão. R49 confirmou terceiro ingresso e revelou que um contato parcial de três células não era válido para a porta ordinária. R50 exigiu a parede comum de cinco células e porta central, fez quatro provas independentes com um corredor nativo cada e evitou recaptura da sala quando o ator estava fisicamente na célula de abordagem exata.

R50: 151/151 microtestes, compilação 0 erros (24 avisos preexistentes/fixture), 4/4 mundos distintos no mesmo PID, 116/120 verificações (4 retornos dirigidos não observados), 135,41s. Todos quatro ingressos positivos. Nenhuma exceção. Verificação de 105 ativos de sala, 80 ativos de monstro, 83 arquivos originais fixados por hash. Os backups, saves originais/DLL/executáveis do usuário permaneceram iguais e cinco valores de preferências foram restaurados exatamente. Nenhuma instalação ou promoção.

Recibo R50 SHA256: `41698314992d3c405c69e285842f9fc5eedbc1cb26bb16684188cd5ae0d50943`. DLL candidata SHA256: `0835b292d4ad7c3109d6af09ecaab2f743111841a94a7f0e0203c5a4acf2971d`. Manifesto: `6b575ef192869449a35a109e697c32994ab90ddc4f60eca084ce6c2305f09952`.

As imagens e recibos integrais ficam na biblioteca privada do proprietário. Este documento não distribui executável, código de terceiros, modelos, texturas, saves ou credenciais. O candidato permanece em ambiente local isolado aguardando avaliação do proprietário.
