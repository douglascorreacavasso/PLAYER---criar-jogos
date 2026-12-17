# PLAYER R32 — Prévia óptica

Prévia de gelo, neve, lava e água com transmissão ilustrativa sobre xadrez, dispersão aproximada e emissão de lava. Comparação de instante 0 e 2 na Oficina de texturas. Mapas exportados, receitas persistidas, sólidos e gerador procedural preservados. Não é refração física, path tracing ou homologação N10. O tempo altera a prévia; o exportador PNG continua estático.

Teste: `node PROGRAMA_V1/tests/voxel_optical_r32.test.js`. A bateria foi executada em V8 com adaptador de assert; 36 prévias não ópticas comparadas byte a byte à R31. Sintaxe da interface verificada, sem execução DOM/Windows. Evidência em `experiencias/player_r32_optical.json`.
