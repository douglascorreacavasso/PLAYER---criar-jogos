# PLAYER R41 — Exportação PNG nativa 4K/8K

Renderização por faixas de até 64 linhas em coordenadas globais, sem upscale, com bordas periódicas de normal map equivalentes ao motor anterior. PNG RGBA8 codificado em fluxo DEFLATE e blocos CRC32, com sRGB para albedo e gamma linear para dados. Worker dedicado, progresso e cancelamento na oficina. O exportador antigo de até 2048 px e ZIP até 1024 px continuam. A alocação de pixel bruto é por faixa, mas o arquivo comprimido permanece em memória até o download. Não é aumento da resolução das referências nem garantia de realismo N10. Requer Worker e CompressionStream; 8K complexo pode ser demorado.

Teste V8: 35 mapas comparados byte a byte, faixas 4096/8192, estrutura e filtro PNG, sintaxe da interface/worker. Teste Node de codificação e descompressão de imagens completas 4K/8K N1 acrescentado ao CI, ainda não executado nesta rodada. Sem teste visual/browser do worker, GPU física, instalador ou treinamento neural.
