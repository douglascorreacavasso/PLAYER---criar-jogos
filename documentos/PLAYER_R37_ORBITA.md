# PLAYER R37 — Navegação livre na Mesa 3D

Órbita ortográfica contínua, elevação limitada a ±89°, deslocamento de tela, zoom 0,15–8×, foco no objeto e restauração da câmera. Arraste com o mouse ou toque; Shift/botão direito desloca; roda faz zoom. As oito vistas R36 permanecem e a câmera de jogo não foi modificada. Visibilidade e profundidade calculadas na base ortonormal, materiais/UVs permanecem em coordenadas do objeto. A câmera livre é estado de edição, não altera o mundo salvo. Renderizador Canvas com ordenação por centro de face; não é rasterização GPU com z-buffer.

Teste `node PROGRAMA_V1/tests/world_orbit_r37.test.js`: 260 orientações, 1560 seleções de face, inversão, foco, pan, zoom e compatibilidade. Executado em V8 com adaptador de assert; oito vistas R36 comparadas com o código anterior. Sintaxe das interfaces verificada. Não foi executado teste DOM, GPU, Windows ou novo instalador; sem treinamento neural. CI pendente.
