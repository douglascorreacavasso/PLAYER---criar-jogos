# PLAYER R36 — Câmera e seis faces

Mesa 3D com quatro orientações horizontais em incrementos de 90 graus e vista superior/inferior: oito vistas discretas. As seis faces têm materiais independentes, UVs fixas no objeto e seleção que orienta a câmera automaticamente. Iluminação e sondas recebem a direção da câmera, sem girar as luzes. A câmera de jogo permanece na orientação anterior, para preservar controles e física. Renderizador isométrico Canvas, não GPU/PBR completo nem câmera livre. Não há integração nova de malhas arbitrárias nesta rodada.

Teste `node PROGRAMA_V1/tests/world_camera_r36.test.js`: oito vistas, 24 faces, seis materiais, 48 seleções, geometria anterior e iluminação independente. Executado em V8 com adaptador de assert; 28 renderizações anteriores iguais byte a byte. Sintaxe da interface verificada. Sem teste visual no navegador/Windows, novo instalador ou treinamento neural.
