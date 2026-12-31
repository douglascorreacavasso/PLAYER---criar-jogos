# PLAYER — N10 detalhe C16 (candidato visual)
A reprovação do render C13–C15 foi registrada: objeto ficcional em primeiro plano blocado e superfícies com baixa definição percebida/replicação de manchas. Esta rodada corrige apenas a representação visual. Não altera regras, controles, efeitos, colisões, física, mira, disparos, inventário, ou parâmetros de qualquer mecanismo. O adereço é um casco abstrato ficcional de arte de jogo, não modelo funcional/especificação.

## Preparar e usar
Na cópia gravável do PLAYER, preparar primeiro os sete materiais do N10 original e depois os mapas extras:
```sh
python PROGRAMA_V1/web/n10/n10_prepare.py
python PROGRAMA_V1/web/n10/detail/prepare.py --profile all
python PROGRAMA_V1/web/n10/detail/prepare.py --verify-only
python PROGRAMA_V1/servidor.py
```
Perfil `2k` baixa somente os mapas adicionais para a vista compacta. `4k` baixa a seleção desktop (incluindo borracha 2K). Os 11 arquivos CC0 ocupam 49.939.404 bytes e não entram no Git/instalador. O pacote local é verificado e não substitui arquivos divergentes; sem downloads externos em jogo. O instalador inclui código e manifestos; os mapas são uma entrega separada.

Galpão 06.14 → Qualidade visual → **N10 detalhe 4K/2K**. N10 fotográfico (A/B) conserva a prova anterior, sem decalque visual. Em tela larga ≥700px e GPU com textura 4096, usar 4K; em tela compacta, 2K. Se o pacote extra estiver ausente/incompatível, manter N10 base; se base também faltar, Cinema. As dez etapas de material existentes permanecem, sem criar N11. 

## Auditoria da densidade de textura
| Superfície | Fonte/escala | Desktop 4K | Compacto 2K |
| --- | --- | --- | --- |
| Piso/concreto, albedo e normal | Hangar Concrete Floor 2×2m | 2048 texels/m | 1024 |
| Piso ARM | mesma fonte, 2K | 1024 | 1024 |
| Placas, colunas e vigas | Blue Metal Plate 2,5×2,5m | 1638,4 | 819,2 |
| Cilindros/metal oxidado | Metal Plate 02 2×2m, 2K | 1024 | 1024 |
| Adereço ficcional, casco pintado | Blue Metal Plate | 1638,4 texels/unidade visual | 819,2 |
| Adereço, superfície sintética | Rubber Tiles 2×2m, 2K | 1024 texels/unidade visual | 1024 |

A unidade de exibição do adereço é ficcional e não é especificação física de arma. A superfície sintética é borracha fotografada; o visor decorativo tem material de cobertura óptica aproximada, não vidro fotografado nem medição física. Texturas usam mipmaps, anisotropia até 16, albedo sRGB, dados normal/ARM não-coloridos, UV métrica. Placas em desktop ganham chanfro geométrico limitado; o adereço tem geometria suavizada e chanfros decorativos, inlays, visor gráfico e reflexo ambiental. Sem filtros ou imagens prontas de fundo.

Fontes: [Blue Metal Plate](https://polyhaven.com/a/blue_metal_plate), Rob Tuytel, 2,5m; [Rubber Tiles](https://polyhaven.com/a/rubber_tiles), Amal Kumar, 2m; [Hangar Concrete Floor](https://polyhaven.com/a/hangar_concrete_floor), Dimitrios Savva, 2m. [CC0](https://polyhaven.com/license). [Manifesto](manifest.json) com URL, tamanho, MD5 oficial, SHA256 aferido dos bytes e resolução real.

## Prova
Comparação A/B pela entrada real do PLAYER, mesma câmera e DPR, captura do adereço, piso e placa de parede, giro e movimento nativo, mobile e falta de pacote; 57 rotas de regressão independentes. Não é homologação artística nem benchmark físico de RTX; WebGL em tempo real e cobertura óptica são aproximações. A prova curta do render não depende do tempo da rota completa C15.
