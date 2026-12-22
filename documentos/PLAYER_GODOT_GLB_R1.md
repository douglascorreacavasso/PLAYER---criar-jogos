# PLAYER: inspeção local de cenas GLB do Godot (R1 candidata)

Abra o PLAYER pelo servidor local normal e vá a **Inspecionar GLB do Godot**.
Exporte uma cena no Godot como glTF binário (.glb), escolha-a e clique em
**Inspecionar cena**. A árvore é inspecionável por nó; o controle de tempo
é manual. A prévia pode ser limpa sem alterar o arquivo nem o projeto. A
ponte Studio Games continua separada e não recebe os dados do GLB.

## Interoperabilidade, não conversão de jogos

Perfil implementado: GLB 2.0 autocontido (até 16 MiB), uma cena, malhas
trianguladas, hierarquia, TRS/matriz afim coluna-maior, fatores metálico/
rugosidade/albedo em linear sRGB, quadros de transformação LINEAR/STEP
e inspeção de posição global por tempo. Preserva normal, tangente e UV
no resultado quando presentes; a prévia desenha arame, não usa renderizador
PBR e não certifica iluminação, sombreamento nem fidelidade visual.

Não abre .gltf solto, .tscn, .tres ou project.godot. Não importa texturas,
scripts, física, colisores, câmera, luz, morfologia, rig, pesos, transparência,
interpolações cúbicas ou extensões desconhecidas. Recursos externos não
são requisitados; o marcador de raiz do Godot é o único aceito; extras
são ignorados com aviso. Sem instalação nova, gravação automática, atualização
do motor ou inclusão de cena no runtime jogável. A visualização necessita HTTP
local para módulos; abrir via file:// deixa a ponte Studio Games anterior
disponível sem ativar Godot.

## Provas

A cena original de teste é inteiramente procedimental e usa o Godot
4.8-stable oficial, revisão 6b1d9928daae3867beddb1110a99468b4b09cf34. O
programa Godot não está incluído. Exportação por GLTFDocument e retorno
por append_from_buffer/generate_scene validam o mesmo GLB em 0, 0,5 e
1 segundo: o cubo âmbar fica em (3,125; 3; −5), (3,125; 3,6; −5) e
(3,125; 3; −5); bloco azul permanece imóvel. No PLAYER, 5 nós, 2 malhas,
24 triângulos, 2 materiais e 1 animação. O oráculo separado verifica
hierarquia/TRS, limites em mundo, PBR e quadros. Oito controles negativos
são recusados; o teste local não resolve URIs.

O importador OBJ nativo em 00dee5c leu os mesmos 24 triângulos e limites
de mundo após planificação da cena; retém posições/faces, mas não retém
hierarquia, os fatores PBR ou animação. Isso é uma comparação de formatos
sobre uma cena, não benchmark de velocidade nem de imagens.

```sh
P=PROGRAMA_V1/tests/fixtures/godot48-r1
TMP="$(mktemp -d)"
cp "$P/"* "$TMP/"
python "$TMP/oraculo.py" --input "$TMP/diorama-godot48.glb" --report "$TMP/replay.json" --negative-dir "$TMP/negativos" --oversize-mb 16
node "$TMP/verificar-adapter.mjs" PROGRAMA_V1/web/godot-glb-import.mjs "$TMP"
```

Veja também os recibos de exportação/retorno do Godot e a prova Chromium
em `evidencias/PLAYER-GODOT-R1`. As provas não homologam Windows nem o instalador.
Reversão: manter a versão principal ou descartar a branch experimental;
a prova não migra dados.

## Origem

- [Especificação Khronos glTF 2.0](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html).
- [Godot GLTFDocument](https://docs.godotengine.org/en/stable/classes/class_gltfdocument.html).
- [Godot Engine e colaboradores, licença MIT](https://godotengine.org/license/).
  Usa exportação oficial para a fixture, sem copiar código do motor.
- [Mapa técnico de referência no DOCUMENTA-O-BASE](https://github.com/douglascorreacavasso/DOCUMENTA-O-BASE/commit/ffd9bd0dead2981cb471e18ad8e42c5bb5950025):
  catálogo de 82 operações e 62 recibos de runtime. O mapa não descreve
  82 operações incorporadas em PLAYER. Esta integração invoca somente as
  operações necessárias para gerar e conferir a referência.
