# PLAYER R31 — primeiras referências de albedo incorporadas

Base R30 (25c539a8eeab475ebc1fd2ccb166c1ebefb151d1); CI R30 concluído com sucesso (49994760558). Rede direta do ambiente para api.polyhaven.com falhou por DNS; aquisição alternativa via GitHub do espelho CC0 Papyszoo/CC0-Public-Domain-Textures, revisão fcc4ff97a5a843dc2e242ec9e195389bc46ed7d2. Foram efetivamente adquiridos e incorporados seis PNG de albedo (prévias, não masters), preservando o hash Git original de cada arquivo. Fontes e licença CC0 registradas no catálogo e no manifesto. A oficina dispõe de botão para carregar o par N1 voxel + referência local sem pesquisa online. Cada material mantém um único candidato local. Os arquivos ambientCG Ice002, Lava004 e Clay001 são procedurais segundo suas fichas; os três Poly Haven são referências de superfície, não uma certificação de render N10. Nenhuma fotografia do operador foi republicada.

- ice: Ice002, 256×256, https://ambientcg.com/view?id=Ice002, blob 52e3ca362129767499aebce71fc844e580796465
- snow_block: snow_02, 256×256, https://polyhaven.com/a/snow_02, blob e94e14c12ba4f26e8fd4f2ac9936260d287e1775
- lava: Lava004, 256×256, https://ambientcg.com/view?id=Lava004, blob fb2ed038f2a73bdb48c21de3dddc0f78a64d0c1a
- clay: Clay001, 256×256, https://ambientcg.com/view?id=Clay001, blob a86f2e0aaefad7f4bd0e6259be3bebf5b458c95c
- oak_planks: oak_wood_planks, 256×256, https://polyhaven.com/a/oak_wood_planks, blob 732192826ea16012af8da09125c7ff7bb28e589f
- bricks: brick_wall_001, 256×256, https://polyhaven.com/a/brick_wall_001, blob f6f38983b747ee97f158d91cb002e0cba94c733d

Validação pré-publicação: assinatura PNG e dimensões verificadas no conteúdo base64 recuperado, blobs reproduzidos com SHA idêntico; sintaxe da interface e carregamento do catálogo em V8. Teste Node de integridade acrescentado, não executado neste ambiente; CI R31 e interação visual pendentes. Não houve calibração de fórmulas contra as imagens, comparação visual dos dez níveis, execução integral do Pesquisador, integração com Studio Games ou atualização de instalador. Os materiais anteriores e o modo de importação manual permanecem intactos.
