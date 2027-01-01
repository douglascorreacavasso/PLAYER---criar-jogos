# PLAYER R10 · Expedições 3D nativas

- GAP-006 Abismo de Safira: veículo de pesquisa sobre fundo marinho, dois módulos a escanear e retorno ao cais com oxigênio limitado. Não simula hidrodinâmica ou natação vertical.
- WEB-018 Oficina do Vale Cúbico: recolher três minérios, transportar estoque e construir três módulos sólidos adjacentes a bases. Geometria cúbica 3D, não sandbox voxel completo.

Ambos utilizam SGCore/SGWorkspace/SGGame, runtime físico nativo e SGRenderer WebGL (arquivos socket atuais), com colisão nos objetos sólidos, luz anexada ao ator, câmera primeira/terceira/orbital, materiais procedurais existentes e A/B. Sem imagens, áudios, marcas ou código de terceiros. Relógio por comando de 0,25s, teclado e mouse, vitória/derrota/replay persistente. Teste real Chromium exige WebGL, readback e diferença no mesmo enquadramento, vitória/derrota e persistência. Não é certificação N10, hardware GPU ou aprovação visual. Rota própria atlas_expedicoes_r10.html#ID, não altera Oficina; integração após CI.
