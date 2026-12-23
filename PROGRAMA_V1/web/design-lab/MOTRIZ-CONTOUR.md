# PLAYER × MOTRIZ — candidato consumidor L2-04
Autor: Douglas Corrêa Cavasso. Base cumulativa 135d195efaab9be640489028021cc6a5e4e5a2b3. Motor próprio, sem alterações: MOTRIZ-Fabrica-de-Motores@1229a5ec4a95b69a8ffb94b7316ec6fd14697c8e, experiências/desbloqueios/l2-04-numpy-011/motor.py. SHA-256 fixado em a838290e17a1849036103c92a9987c466520a3ebb1b345a1fd11793ddeec807c.

Objeto: medir a parte marcada de uma grade autoral do projeto de jogo usando raster binário de Canvas, tamanho 104×32. Na bancada Design/Mimetismo (#10, #13–16) abra o painel recolhido MOTRIZ, escolha o componente e clique Medir silhueta A/B. A caixa delimitadora manual continua disponível. B mede o maior objeto, não todos; reporta cobertura, área, contorno e furos. Contorno em unidade pixel-corner, sem interpretação semântica. Diagonal ambígua abstém. Não infere recorte de vídeo, foto, malha, escala física ou geometria oculta. Não altera projeto, história, receita ou qualquer arquivo.

## Uso candidato
Servidor nativo do PLAYER, rota POST /api/player/motriz/contour. Desativado por padrão. Para testar em cópia e perfil isolado com NumPy previamente disponível, configurar PLAYER_DATA_DIR para um diretório temporário e PLAYER_MOTRIZ_CONTOUR=1; executar servidor.py e abrir /player-rip42/index.html#10 no endereço local. Sem instalação automática. API somente loopback 127.0.0.1 + Origin idêntico, JSON limitado a 100k e raster 16–128, sem leitura de caminho/arquivo enviado ou chamada externa. Fonte íntegra obrigatória; sem NumPy/servidor, B abstém e A é preservado. Desativar variável ou voltar ao commit base para rollback, sem migração.

## Evidência
- 33 verificações de API/consumidor passaram, incluindo 6 cenários inéditos da grade de jogo, topologia, casos desconexos/ambíguos e integridade de perfil.
- Canvas nativo Node + mock DOM acionou a interface por evento e a API real, testou negativo e fallback. Não é navegador completo.
- Regressão: Design Lab 20/20; HTTP store 6/6; armazenamento 7/7.
- A/B em quatro formas conectadas: erro absoluto médio da caixa 160 px², contorno 0 px². Retângulo empate; componente desconexo reporta cobertura, não se compara como objeto único. Diagonal abstém.
- Chromium não executou: wrapper existe, binário ausente em /usr/lib/chromium/chromium. A bateria completa está disponível em tests/motriz_contour_consumer.py. Executar sem --api-only quando Chromium estiver disponível; com --api-only usa Canvas NAPI (já disponível no ambiente de teste) e DOM simulado. Não foram instaladas dependências ou modificadas as configurações do PC.
- Status: **candidato externo, gate visual pendente, não promover**. Sem teste Windows físico, Unity ou novo instalador.
