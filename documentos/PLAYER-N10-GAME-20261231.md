# PLAYER — aplicação do laboratório N10 à Linha de Retorno
C13–C15, candidato cumulativo sobre PR9, sem modificar o laboratório N1–N10.

## Como usar
No PLAYER em modo fonte, preparar os mesmos sete arquivos fixados em `PROGRAMA_V1/web/n10/assets/manifest.json` via:
```sh
python PROGRAMA_V1/web/n10/n10_prepare.py
python PROGRAMA_V1/web/n10/n10_prepare.py --verify-only
python PROGRAMA_V1/servidor.py
```
Alternativa: copiar somente os sete mapas do pacote offline do laboratório N10 para a pasta `web/n10/assets` de uma cópia gravável. Nenhum mapa é descarregado automaticamente da internet enquanto joga. O modo lê e valida SHA-256 dos arquivos locais; se faltar mapa, houver divergência, WebGL2/2K estiver indisponível ou a fase for outra, conserva Cinema e indica motivo. O instalador inclui código/manifesto, mapas são separados; não substitua pasta de instalação fisicamente sem validação.

Abrir Oficina → Linha de Retorno → Galpão do norte (06.14, Coleta), escolher **N10 fotográfico · Galpão**. Os modos Original, Equilibrada, Cinema, Cinema anterior e Econômica permanecem. A escala da Oficina N1–N10 permanece independente. O novo modo é prova nativa 3D jogável somente nesta fase.

## O que mudou
1. Mesmos materiais fotográficos CC0 do laboratório: Hangar Concrete Floor, Metal Plate 02, Blocky Photo Studio HDRI. Seis mapas 2048², canais sRGB/normal OpenGL/ARM linear independentes, ambiente HDRI 1024×512 convertido em PMREM, procedência fixada e manifesto verificado. 
2. UVs em metros ÷ 2 m (dimensão dos scans) para cubos e cilindros instanciados com escala não uniforme; normal map material real e AO/roughness/metalness separados. O shader atua somente na arquitetura, sem alterar HUD, lógica, ferramenta em primeira pessoa, colisão ou níveis antigos. Cópias de materiais são independentes; voltar a Cinema remove os mapas fotográficos e devolve luz/sombras anteriores.
3. Vidros de inspeção decorativos fixados dentro da margem de colisão de paredes existentes; sem obstáculos adicionais. WebGL com transmissão por tela aproximada, sombra PCF e reflexão HDR; não é Cycles em tempo real ou GI física. 
4. Teste automatizado pelo servidor PLAYER, comparação Cinema/N10 na mesma câmera e DPR, giro próximo das placas, controles e rota de coleta completa via teclado sem disparos, regressões existentes 57, mobile simulado, restauração e falta de pacote, medição de tempo CPU/intervalo RAF e drawcalls no Chromium SwiftShader. Não é benchmark de RTX ou homologação artística.

Fonte dos mapas: [Poly Haven, CC0](https://polyhaven.com/license). Detalhes completos em [N10 assets](../PROGRAMA_V1/web/n10/assets/manifest.json). A experiência e os resultados de teste estão registrados neste candidato, não há novos pesos neurais.
