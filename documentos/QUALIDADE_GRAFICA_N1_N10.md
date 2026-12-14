# PLAYER - criar jogos | Laboratório de qualidade gráfica

14/12/2026. Primeira implementação, sem remover mesas existentes.

## Uso
Abra INICIAR.bat; selecione Malhas e materiais N1–N10. Compare a mesma superfície em N1 e no perfil ativo. Selecione pedra, tijolo, metal ou madeira; ajuste câmera, subdivisão, relevo, rugosidade, metalicidade, mistura e luz. Aramado mostra a malha. Exportação OBJ contém geometria e UV, não materiais. Receita JSON contém parâmetros e alvo técnico; o baú guarda a receita. O salvamento usa o projeto aberto.

## Escopo dos níveis
| Nível | Alvo | Estado desta entrega |
|---|---|---|
|1|Cor base|Prévia funcional|
|2|Diffuse 256|Cor procedural amostrada; não imagem real|
|3|512, tiling, lightmap|Repetição e luz aproximada; lightmap real pendente|
|4|1K, normal|Normal calculada proceduralmente|
|5|1–2K, PBR|Modelo aproximado, sem BRDF PBR completa|
|6|2K, detalhes|Microdetalhe procedural; decals pendentes|
|7|2–4K, blend|Mistura procedural simples|
|8|4K, displacement|Deslocamento real de vértices da grade; POM pendente|
|9|4–8K, scan, GI|Receita; sem scan/GI/streaming|
|10|8K, high-poly e cinema|Receita; sem bake high-low, RT/PT|

As resoluções são metas de produção, não texturas alocadas. O laboratório não substitui o motor do jogo e ainda não aplica materiais a objetos do cenário. Não há promessa de realismo fotográfico. Próximas etapas: biblioteca de mapas PBR reais e importação/exportação glTF, bancada de modelagem com seleção de vértices/arestas/faces e modificadores, integração com Blender e motor de jogo, luzes e câmera avançada. Blender deve ser integrado respeitando licenças.

## Evidência
203 asserções executadas no núcleo: 10 níveis x 4 materiais, 5 verificações por combinação, mais 3 limites/exportação. Render WebGL e fluxo desktop ainda não testados neste ambiente. Teste manual: abrir a mesa, trocar N1/N8, habilitar aramado, girar câmera, exportar OBJ e reabrir o projeto.
