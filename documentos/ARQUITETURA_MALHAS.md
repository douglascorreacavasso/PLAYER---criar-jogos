# PLAYER — arquitetura de malhas N1–N10 (14/12/2026)

Base: especificação de 30 módulos e dez perfis recebida nesta conversa, originalmente nomeada Studio Games; aplicada ao PLAYER, sem alterar outro repositório.

## Entregue nesta rodada
- M01: malhas triangulares editáveis (plano, cubo, esfera); seleção de vértice/face, movimento XYZ, extrusão de face, subdivisão por ponto médio com compartilhamento de arestas e suavização Laplaciana preservando fronteiras.
- M02: UV projetado por face, exportação OBJ com UV e normais; não é atlas sem sobreposição nem UV1.
- M06: normais ponderadas por área; M17 deslocamento real ao longo das normais por campo procedural; M18 subdivisão real de triângulos.
- M29: exportação OBJ/JSON e adaptador Blender externo para .blend, GLB e LOD por decimação.
- M30: checagem de índices, vértices finitos, faces degeneradas/duplicadas, arestas não manifold, orientação inconsistente, fronteiras e vértices isolados. Não prova ausência de interseções nem validade de colisão.

## Regras de nível
N1 geometria e movimento; N2 extrusão; N4 suavização; N8 displacement; todos preservam a malha ao mudar de nível. N3 UV1/lightmap, N5 mapas PBR reais, N6 microgeometria, N7 Geometry Nodes, N9 fotogrametria/retopologia e N10 high-low bake ainda pendentes. A subdivisão nativa é por ponto médio (não Catmull-Clark). Limite de 60 mil vértices e 120 mil triângulos; histórico limitado a 12 operações. A prévia usa projeção ortográfica e pintura de faces; não substitui um render PBR.

## Blender
Instale Blender separadamente. Exporte JSON da mesa Editor de malhas 3D e execute:
```
blender --background --python PROGRAMA_V1/engines/blender/blender_malhas.py -- player-malha.json saida
```
O script usa a API bpy para importar geometria, gerar Smart UV, criar material Principled, salvar .blend, exportar GLB e gerar LODs. Não instala Blender, não executa Cycles, não gera mapas nem bake; não há ligação com a execução de jogos. Blender não disponível no ambiente de desenvolvimento desta rodada: execução externa pendente. A exportação nativa OBJ não depende de Blender.

## Próximas prioridades
M03–M05 mapas reais de imagem/altura e seamless; M07–M08 BRDF; M09–M16 materiais e microgeometria; M19–M20 scan e baking; M21–M27 física/iluminação/reflexos; M28 orçamento de VRAM e streaming; expansão M29/M30 com comparações reais e testes de GPU. Não confundir perfis registrados com capacidades certificadas.

## Rodada 2 — edição de arestas e atlas
Seleção de arestas, movimento XYZ dos extremos, corte compartilhado pelas faces incidentes, soldagem com teste de link e proteção de fronteiras/leques. N2 libera corte; N3 soldagem e atlas UV. Atlas usa uma célula por triângulo, com margem; não é unwrap otimizado nem lightmap baked. Diagnóstico de leques desconectados detecta pinças. Não garante ausência de auto-interseção ou inversão geométrica. Testes: node PROGRAMA_V1/tests/malhas_arestas.test.js e malhas.test.js. Prévia e operação de mouse ainda não testadas no desktop.
