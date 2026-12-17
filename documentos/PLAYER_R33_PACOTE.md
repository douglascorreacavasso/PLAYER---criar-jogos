# PLAYER R33 — Pacote portátil de materiais

Exportação ZIP offline com todos os mapas PNG disponíveis para o nível, `manifest.json` e `recipe.json`. Manifesto documenta espaço de cor, origem, licença, CRC32 e tamanho de cada PNG. Importação de receita JSON na oficina, com Desfazer. Extraia o ZIP antes de importar. Limite do pacote: 1024 px por mapa e 128 MiB; exportação individual de até 2048 px permanece. Sem bibliotecas externas. Sem suporte a importação de ZIP inteiro ou certificação PBR N10.

Teste: `node PROGRAMA_V1/tests/texture_package_r33.test.js`. Testado em V8 com adaptador de assert; 77 mapas anteriores idênticos byte a byte. Interface validada sintaticamente, não executada no navegador. Instalador não atualizado nesta rodada.
