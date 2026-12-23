# PLAYER × MOTRIZ — candidato consumidor L2-04
Autor: Douglas Corrêa Cavasso. Base cumulativa 135d195efaab9be640489028021cc6a5e4e5a2b3. Motor próprio, sem alterações: MOTRIZ-Fabrica-de-Motores@1229a5ec4a95b69a8ffb94b7316ec6fd14697c8e, experiências/desbloqueios/l2-04-numpy-011/motor.py. SHA-256 fixado em a838290e17a1849036103c92a9987c466520a3ebb1b345a1fd11793ddeec807c.

Objeto: medir a parte marcada de uma grade autoral do projeto de jogo usando raster binário de Canvas, tamanho 104×32. Na bancada Design/Mimetismo (#10, #13–16) abra o painel recolhido MOTRIZ, escolha o componente e clique Medir silhueta A/B. A caixa delimitadora manual continua disponível. B mede o maior objeto, não todos; reporta cobertura, área, contorno e furos. Contorno em unidade pixel-corner, sem interpretação semântica. Diagonal ambígua abstém. Não infere recorte de vídeo, foto, malha, escala física ou geometria oculta. Não altera projeto, história, receita ou qualquer arquivo.

## Uso candidato
Servidor nativo do PLAYER, rota POST /api/player/motriz/contour. Desativado por padrão. Para testar em cópia e perfil isolado com NumPy previamente disponível, configurar PLAYER_DATA_DIR para um diretório temporário e PLAYER_MOTRIZ_CONTOUR=1; executar servidor.py e abrir /player-rip42/index.html#10 no endereço local. Sem instalação automática. API somente loopback 127.0.0.1 + Origin idêntico, JSON limitado a 100k e raster 16–128, sem leitura de caminho/arquivo enviado ou chamada externa. Fonte íntegra obrigatória (SHA-256 dos bytes LF canônicos: somente CRLF→LF para equivalência Windows); sem NumPy/servidor, B abstém e A é preservado. Desativar variável ou voltar ao commit base para rollback, sem migração.

## Evidência
- 33 verificações de API/consumidor passaram, incluindo 6 cenários inéditos da grade de jogo, topologia, casos desconexos/ambíguos e integridade de perfil.
- Canvas nativo Node + mock DOM acionou a interface por evento e a API real, testou negativo e fallback. Não é navegador completo.
- Regressão: Design Lab 20/20; HTTP store 6/6; armazenamento 7/7.
- A/B em quatro formas conectadas: erro absoluto médio da caixa 160 px², contorno 0 px². Retângulo empate; componente desconexo reporta cobertura, não se compara como objeto único. Diagonal abstém.
- Chromium não executou: wrapper existe, binário ausente em /usr/lib/chromium/chromium. A bateria completa está disponível em tests/motriz_contour_consumer.py. Executar sem --api-only quando Chromium estiver disponível; com --api-only usa Canvas NAPI (já disponível no ambiente de teste) e DOM simulado. Não foram instaladas dependências ou modificadas as configurações do PC.
- Status histórico da primeira rodada: **candidato externo, gate visual pendente naquele ambiente Linux**, sem teste de instalação ou Unity. Consulte a rodada visual Windows abaixo.

## Rodada visual Windows – candidato cumulativo
- Edge 159 headless já instalado, perfil e dados de teste isolados no E:, sem instalação, sem tela/controle de mouse nem alteração de projeto. 36/36 verificações: cinco cenários inéditos, áreas/furos, componentes desconexos, abstenção topológica, chamada somente por clique, idempotência, rollback, hash dos dados.
- A/B em três componentes conectados: C 400→208, cruz 400→144, anel 400→272 px² (1 furo); referência da grade exata. Componente desconexo: área maior 128 de 192 px²; caixa 352; cobertura 66,7%. Cantos ambíguos: abstém, caixa 384 px² preservada.
- HTTP: 7×200 e 2×503 previstos (default desligado e rollback). Zero erro JavaScript ou HTTP/console inesperados; screenshots reais conferidos e hashes no recibo visual.
- Dois diagnósticos reais: no checkout Windows, CRLF alterava bytes mas não o conteúdo original LF; normalização canônica mantém o SHA fixo. Delimitador final explícito CSP e favicon próprio: preservam política e corrigem avisos sintáticos/404. Layout recolhível adaptado para uma coluna.
- Reproduzir em ambiente Windows isolado já existente: variáveis PLAYER_MOTRIZ_TEST_ROOT, PLAYER_DATA_DIR, TEMP e TMP apontando a pastas de teste no disco E:; executar python -B tests/motriz_contour_visual_edge.py com Edge/Playwright/NumPy já disponíveis. Não instalar por este script.
- **Gate visual limitado aprovado. Ainda candidato opt-in, desligado por padrão; não promover, não homologar instalação, Unity, fotos/vídeos ou física.**