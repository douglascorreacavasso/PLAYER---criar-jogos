# NEW-041 · Produção incremental e dois jogos próprios
Fonte primária Hyper Hippo https://hyperhippo.com/games/adventure-capitalist/ e https://hyperhippo.com/celebrating-10-years/ . Implementação independente das mecânicas gerais: iniciar ciclos, aumentar unidades, gerir automação, melhorar rendimentos e progresso sem perda.
- Distrito de Cobre: três negócios fictícios, custos progressivos, duração e rendimento, compra de unidades, gestores que reiniciam ciclos, melhorias ×2. O rendimento é fixado ao começar cada ciclo para evitar alteração retroativa. Modo livre sem derrota; desafio opcional de 40 segundos simulados, meta 180 receita e dois gestores. Relógio automático em página aberta ou avanço explícito, replay salvo. Sem renda offline real, investidores de prestígio, mundos, monetização, metas comerciais, paridade ou investimentos reais.
- Estaleiro das Horas: agendar três encomendas não interrompíveis em estação única, cumprir seus prazos.
- Bairro em Equilíbrio: seis permissões, nove lotes; construir três casas atendidas por água e energia ortogonalmente adjacentes.
SGCore, SGWorkspace, SGGame e SGRenderer, geometria procedural e materiais existentes; botão/Enter, relógio de simulação, desfazer e replay. Sem mídia original ou música, sem benchmark comercial ou instalação.

CI inicial 53310236238: 7 grupos Node e três jogos Chromium, gestor/relógio e pausa, 184 receitas em 40s/2 gestores, derrota desafio; três entregas em 7s e bairro de três casas. Recibo experiencias/estudo_distrito_r37.json. Sucessor integra Atlas/memória.
