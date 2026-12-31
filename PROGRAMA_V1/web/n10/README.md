# Laboratório de realismo do PLAYER — candidato N10

Esta bancada integra o menu Oficina do Atlas e a Oficina de texturas do PLAYER. N1 e N10 compartilham a câmera, geometria e enquadramento. N10 usa **mapas fotográficos reais**, não um filtro sobre N1. A escala de dez níveis existente permanece intacta e esta demonstração não homologa automaticamente N9/N10 no catálogo ou em jogos.

## Como usar (checkout/portátil)
1. Com Python 3, na cópia do programa, execute `python PROGRAMA_V1/web/n10/n10_prepare.py`. Requer internet **apenas** nesta etapa; baixa sete arquivos públicos CC0 fixados por tamanho, MD5 da fonte e SHA-256. Nunca sobrescreve arquivo divergente. Os arquivos somam cerca de 17,9 MB e são mantidos fora do Git. Verifique offline com `--verify-only`.
2. Abra PLAYER em modo fonte (`python PROGRAMA_V1/servidor.py`), entre na Oficina de texturas ou no Atlas → Oficina → Laboratório N10. Para o pacote portátil de prova, use `python -m http.server 8899 --bind 127.0.0.1 --directory PROGRAMA_V1/web` e acesse http://127.0.0.1:8899/n10/index.html.
3. Alternar N1/N10, arrastar a câmera e voltar à câmera original. A tela N10 só é habilitada após validar todos os hashes do pacote. A falta de mapa mantém N1, sem alegação de realismo.

## Render de referência, offline (opcional)
O botão de exportação baixa o **contrato de cena fixo** que o WebGL usa. O renderizador Python do projeto lê o contrato e o mesmo pacote de mapas, executando Blender 4.3+ instalado. Não tem execução arbitrária pelo navegador. Não é render em tempo real e não substitui WebGL:
```sh
cd PROGRAMA_V1/web/n10
blender -b -P n10_cycles.py -- --contract contract.json --assets assets --out n10-cycles.png --level 10 --samples 512
blender -b -P n10_cycles.py -- --contract contract.json --assets assets --out n1-cycles.png --level 1 --samples 64
```
O arquivo JSON ao lado da captura registra versão, amostras, resolução, hash de contrato e imagem. Cycles usa AgX, luzes de área, múltiplos saltos para difusão/reflexão/transmissão e vidro espesso. WebGL usa ACESFilmic, ambiente HDRI com PMREM, sombras PCF com raio de filtro 5, câmera com FOV derivado de lente/sensor/aspecto e transmissão por tela (aproximação, não GI física). O WebGL preserva a câmera e permite girar. O vidro usa malha de parede interna/externa com faces frontais e espessura aproximada, evitando a duplicação de passagens de transmissão; não é refração física por volume.

## Materiais
- [Hangar Concrete Floor](https://polyhaven.com/a/hangar_concrete_floor), Dimitrios Savva, escala 2×2 m.
- [Metal Plate 02](https://polyhaven.com/a/metal_plate_02), Rob Tuytel, escala 2×2 m.
- [Blocky Photo Studio](https://polyhaven.com/a/blocky_photo_studio), Sergej Majboroda, HDRI 1024×512.
- [Licença CC0](https://polyhaven.com/license). Albedo fotográfico sRGB 2048×2048; normal OpenGL e ARM (AO vermelho, roughness verde, metalness azul) dados lineares; UV em metros dividido por 2. Em Cycles, AO não é multiplicado ao albedo porque a luz indireta é calculada. No WebGL, AO é aproximação de oclusão ambiente. Reflexo de aço e refração do vidro são propriedades do motor, não pixels desenhados sobre a captura.

Limitações: não é um jogo completo nem integração física com RTX 3060 testada; geometria do laboratório é experimental, física/qualidade artística precisam avaliação. O pacote fotográfico não é instalado automaticamente nem descarregado a partir de sites durante gameplay. A prova CLI não equivale a homologação nativa da escala N10.
