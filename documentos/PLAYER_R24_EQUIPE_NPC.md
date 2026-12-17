# PLAYER R24 — equipe de NPCs

Base R23 (7a9220f0964e7a1a16fd9c046406f46e95b6b8fa); CI R23 concluído com sucesso (run 49942519693). Coordenador determinístico de até 32 NPCs em grade: cada ator tem objetivo próprio; ocupação exclusiva, navegação com obstáculos móveis, prioridade rotativa e inventário comum. Bancada oferece modo de prévia com dois atores (coletor e patrulheiro), passo único ou execução contínua. O projeto autoral permanece isolado.

Testes R22–R24 executados em V8 com adaptador de assertions, mais verificação sintática da interface. R24 cobre 3000 passos de equipe (6000 passos de atores), replay, coleta disputada, parede e corredor sem troca de posição. CI da nova versão e teste visual ainda pendentes. Limites: grade 2D, objetivos programados pela bancada; não há reserva antecipada de itens, solução de impasses em corredores, inventário persistente de campanha nem integração com runtime exportado. Sem alterações em materiais, totens e instalador.
