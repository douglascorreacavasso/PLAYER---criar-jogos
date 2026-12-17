# PLAYER R25 — missões cooperativas de coleta

Base R24 (e7be17e08570321b67255f4d65cdfd952352b663), CI R24 concluído com sucesso (run 49943017376). Alocação determinística por distância de rota, reserva exclusiva, preferência por objetivo ativo, progresso por inventário e diagnóstico de itens sem atribuição. A bancada possui missão demonstrativa de três itens, dois atores, execução contínua e por passo. Recursos coletados persistem durante a sessão, sem alterar o projeto autoral. O motor foi exercitado com 32 atores simultâneos e 12 itens durante 200 passos coletivos em grade aberta. Regressões R22–R24 e sintaxe de interface verificadas em V8 com adaptador de assertions.

Limites: prévia em grade 2D, sem otimização global de atribuição, sem resolução geral de impasses dinâmicos, sem editor de missões ou campanha persistente, sem exportar a missão para o runtime final. CI R25 e teste visual pendentes. Materiais, totens e instalador não modificados.
