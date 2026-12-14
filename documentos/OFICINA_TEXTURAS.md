# PLAYER — Oficina de texturas

Implementação inicial da proposta de fabricação sem IA, 14/12/2026. Sete geradores, sementes reproduzíveis, parâmetros de juntas, irregularidade, desgaste, musgo e umidade. Exportação real PNG de albedo, altura, normal, rugosidade, metalicidade, AO aproximado e máscara conforme perfil. Limite nativo 2048 px por mapa; 4K/8K são metas, não executados. Normal por diferenças centrais periódicas; os outros canais são aproximações procedurais, não propriedades medidas nem bake.

A mesa guarda receitas independentes com referência de origem, undo/redo do rascunho, exportação JSON e baú. Aplicação por tipo de ladrilho na fase 2D (chão, paredes, plataformas), preservando outras fases. Editor e teste do motor consultam a receita e usam albedo com cache de 24 miniaturas de 128 px; colisão não muda. Restauração remove a receita. Exportador standalone ainda não foi verificado quanto à inclusão do módulo novo; sem ele o motor usa as cores anteriores. Não há instâncias vinculadas, pintura localizada por face, editor de nós, pintura manual, lightmap, simulação física ou PBR 3D integrado. O cálculo de VRAM é estimativa RGBA8 com mipmaps, não telemetria.

Testes reproduzíveis: node PROGRAMA_V1/tests/texturas.test.js. Teste desktop pendente: criar receita, exportar PNG, aplicar ao chão, conferir Mesa 2D e Testar, reabrir projeto e restaurar.
