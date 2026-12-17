# PLAYER R39 — Prévia PBR WebGL2 experimental

Novo modo explícito na Mesa de Malhas: rasterização WebGL2, z-buffer, culling, shader por fragmento Cook-Torrance aproximado, albedo, normal, rugosidade, metalicidade, AO e emissão. UV dominante, tangentes por triângulo e normais suavizadas para esfera; lotes por receita, texturas 64/128 px com mipmaps e cache. A câmera segue a projeção anterior. Canvas permanece como modo padrão e fallback. A prévia GPU é opaca, sem transmissão, reflexos de cena, sombras ou aramado com teste de profundidade. Não integra malhas livres ao jogo. Corrigida seleção de scripts para exportar mundos de blocos com materiais mas sem ambiente explícito.

Teste `node PROGRAMA_V1/tests/mesh_gpu_r39.test.js`: 512 triângulos, 24 câmeras, mapas, fallback e exportação. Executado em V8 com adaptador de assert e sintaxe UI. `PROGRAMA_V1/tests/mesh_gpu_smoke.html` é teste de navegador para compilação e pixels, ainda não executado nesta rodada. Sem certificação GPU física, Windows, desempenho ou N10. Sem treinamento neural.

Complemento R39: encerramento explícito dos recursos GPU ao trocar de modo ou fechar a mesa, recuperação por reativação e fallback sem repetição de criação de contextos. Adicionado teste Chromium headless ao quality gate Linux, usando ANGLE/SwiftShader por software. O resultado ainda não foi confirmado; não representa GPU física.
