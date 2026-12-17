# PLAYER R35 — Materiais na Mesa 3D

A receita da Oficina de texturas pode ser copiada para o objeto inteiro ou para frente, direita e topo na Mesa 3D, com precedência da face, remoção e Desfazer. O mundo usa a iluminação padrão quando contém material mas não possui ambiente explícito. A renderização isométrica por Canvas recebe transparência alfa aproximada de gelo/água, dispersão e emissão, e tempo quantizado a 4 Hz para água/lava. Sem refração física, sombras de transparência, malhas livres ou PBR GPU. O armazenamento admite seis chaves de face; a câmera atual mostra e edita três. Os limites anteriores de cache e geração por quadro continuam.

Teste `node PROGRAMA_V1/tests/world_material_r35.test.js`, executado em V8 com adaptador de assert; 28 renderizações não ópticas idênticas. Sintaxe das mesas verificada. Não executados navegador/Windows, instalador nem homologação N10. CI pendente. Não houve alteração de pesos neurais.
