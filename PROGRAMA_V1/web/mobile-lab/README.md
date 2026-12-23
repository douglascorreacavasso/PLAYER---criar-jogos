# PLAYER · Laboratório Celular 3D — candidato R1

Bancada complementar às mesas **29 (Testar PC/Celular)** e **39 (Controles Mobile)**. A cópia F6, fixada no commit `604935117692465becb8edf7b75707fa676630be`, continua com as 42 mesas. Em 29 ou 39, clique em **Operar → Abrir bancada Celular 3D**. Também pode abrir `PROGRAMA_V1/web/mobile-lab/index.html` por servidor HTTP local na mesma raiz `web`. Não é uma 43ª rota que duplica o menu; a bancada especial é ligada pelos dois fluxos existentes. Voltar não grava alterações no projeto principal.

## O que funciona nesta candidata

- Aparelho tridimensional por geometria CSS 3D: corpo, espessura, quatro laterais, frente e traseira, arraste/ângulo X/Y e botões de vista.
- Cinco perfis **ilustrativos e editáveis**, não especificações OEM: compacto Android (estilo Galaxy), amplo (estilo Pixel), econômico (estilo Moto), referência visual iPhone e tablet. Largura/altura/espessura em mm, resolução em px, DPI, moldura, raio, recorte visual e quatro áreas seguras em dp.
- Retrato/paisagem recalcula eixos e safe area; canvas real limitado a 960 × 540 para não forçar os pixels virtuais do perfil. Não representa GPU, autonomia, rádio, câmera, ROM, compatibilidade por marca ou dispositivo físico.
- Motor `Motor.criar` oficial, rascunho transferido por sessionStorage de mesma origem e consumido uma vez. Também importa JSON **2D/pixel** local em subconjunto validado (mapa, fase atual, nome, tile, HUD simples e sprites PNG locais). Não executa código de projetos importados nem abre HTML arbitrário.
- Teclado, botões de toque que liberam entradas ao perder foco, pausar/parar, tela ligada/desligada, ângulos X/Y e luz virtuais como dados observáveis. Sensores não acionam regras do jogo automaticamente. RAF medido do navegador, não FPS do celular físico. Desempenho estimado não é relatado como medição.
- Exportação HTML standalone real com motores oficiais permitidos; o pacote abre offline e pode ser jogado com teclado. APK, iOS, jogo 3D/nativo e conversão automática HTML→APK estão fora deste primeiro núcleo.

## APK não é HTML

O painel lê **localmente** apenas estrutura ZIP indicativa do APK, contagem de entradas/DEX, SHA-256 e gera plano JSON. Não extrai arquivos, não valida assinatura ou executa manifesto nem envia o APK. A fixture de teste tem manifesto e DEX sintéticos que não são aplicativos reais.

O adaptador opcional `android_adapter.py` usa somente ferramentas Android oficiais já instaladas. Ele não instala SDK, cria emulador, configura AVD, acessa USB/dispositivo físico, remove APK nem altera antivírus. `doctor` apenas procura ferramentas em PATH. Para uma prova Android real, configure no Android Studio um AVD de laboratório descartável, obtenha APK próprio/autorizado e mantenha ADB, emulator e apkanalyzer acessíveis no PATH. Confirme a lista de emuladores antes do teste. Não exponha dados sensíveis em relatórios.

```text
python -B android_adapter.py doctor
python -B android_adapter.py inspect "MEU_JOGO_PROPRIO.apk"
python -B android_adapter.py verify-installed --serial emulator-5554 --package com.exemplo.jogo
# Operação com escrita: apenas conscientemente em AVD próprio e APK autorizado:
python -B android_adapter.py run --serial emulator-5554 --package com.exemplo.jogo --apk "MEU_JOGO_PROPRIO.apk" --confirm-apk-sha256 <SHA256-EXATO> --approve-emulator-install
```

O modo run exige SHA-256 exato, ID confirmado por apkanalyzer, serial emulator-* e ro.kernel.qemu=1. Recusa pacote existente (não usa -r), instala apenas após confirmação explícita e tenta abrir a atividade launcher via ADB. O recibo diferencia instalado, inicializado e bloqueado; importar JSON no painel **não autentica** a prova. Inicialização não é vitória do jogo nem homologação de todos os aparelhos. Use logs e ambiente próprio para avaliar comportamento. Nenhuma execução APK foi autorizada ou realizada nesta rodada.

Documentação primária: [Android Emulator / AVD](https://developer.android.com/studio/run/managing-avds), [ADB](https://developer.android.com/tools/adb) e [linha de comando do emulador](https://developer.android.com/studio/run/emulator-commandline).

## Evidências de desenvolvimento 23/12/2026

- 35/35 verificações JS, incluindo geometrias de perfil, rotação das áreas seguras, rejeição de entradas, importação restrita e ZIP sintético.
- 7/7 testes Python: inspeção, SHA, autorização explícita, recusa de aparelho físico, pacote existente, manifesto ausente e entrada traversal. Chamadas ADB são mocks nessas provas.
- **20/21 gates Edge headless real em Windows**, em perfil de teste isolado no disco secundário; 42/42 rotas legadas, rascunho real, touch CDP levou motor à vitória, exportação HTML abriu via file://, venceu offline, perfil e sensores operaram, zero exceções de página. Relatório web observou 16,7 ms medianos entre frames do navegador, canvas de 960 × 461 e um toque mantido. Não interpretar isso como FPS/dispositivo físico.
- Única falha: gate de zero requests externos, 75 requests observados para domínio de proteção Kaspersky; não desativei proteção e não contornei CSP. A primeira execução tinha 11/11 etapas até o harness usar eval via wait_for_function, bloqueado pelo CSP ativo. O harness foi corrigido para observar por seletores, preservando CSP; a segunda execução chegou ao gate final. Rede permanece **não homologada**.
- No computador Windows, a sondagem read-only não encontrou ADB, emulator ou apkanalyzer no PATH nem diretórios comuns SDK. Nenhum APK real foi executado; Android nativo e iOS não homologados. A tentativa inicial no computador cloud falhou por binário Chromium ausente; não se instalou navegador para contornar.
- Nenhuma instalação adicional, imagem de terceiros, projeto privado, credencial ou binário publicado. Branch principal e instalação do PLAYER preservadas. A bancada é candidata para revisão.

## Como reproduzir

No checkout da branch, sirva apenas `PROGRAMA_V1/web` por HTTP local (127.0.0.1). Use o navegador disponível, sem alterar CSP ou ferramentas de proteção.

```text
cd PROGRAMA_V1/web/mobile-lab
node tests/test_core.js
python -B tests/test_android.py
python -B android_adapter.py doctor
python -B tests/prove_browser.py .. SAIDA_LOCAL --chromium CAMINHO_BROWSER
```

A prova de navegador requer Chromium/Edge já disponível, Python Playwright, espaço temporário e servidor loopback; gera evidências locais, não publica arquivos. A prova APK é ZIP sintético, sem instalação. O relatório de rede é estrito e deve falhar se observar requests externos, inclusive ferramentas de segurança. Não altere essas ferramentas para obter verde.

## Próximas rodadas

R2: homologar rede sem reduzir proteção; testes retrato/paisagem em projetos maiores e aparelhos físicos; integrar controles de sensores no contrato de jogo. R3: executar APK próprio em AVD autorizado com SDK oficial, capturar log/estado e validar vários níveis de API/ABI; sincronizar dimensão real do AVD com a visual 3D. R4: jogos 3D e mecanismo exportador Android do projeto, se já disponível no código e devidamente testado. Nenhuma promessa de emulação universal ou iOS nativo.

## Rodada cumulativa R2 — Edge Windows real
Base 086889aa02a4f647bdc2f150a6845de14257c414 (descendente de 640fb66b91de70b6da561c95a9d715161f82d306). Em Edge já instalado, perfil, temporários, download, servidor loopback e dados de teste no E:. Nenhuma instalação, execução APK ou uso de telefone real; nenhuma alteração no antivírus.

- **28/28 verificações funcionais** em cenas próprias inéditas: nova receita de Design com moedas em 3, 7 e 13, importada pela Mesa 39, vitória por quatro moedas no motor oficial via toque CDP (não estado injetado); exportação HTML preserva mapa/meta e vence por quatro moedas localmente. Segundo projeto próprio importado vence por chegada.
- Cinco perfis, rotação 3D lateral/traseira, orientação com troca de eixos/câmera, sensores virtuais, recusa de DPI inválido, tela desligada impede iniciar, mudança de orientação interrompe jogo, telemetria distingue Android, navegação #29 e 42 rotas legadas. APK sintético apenas ZIP indicativo; plano diz executed=false.
- Capturas reais e hashes no recibo R2. Zero exceções de página/erros HTTP, nenhum arquivo de dados alterado. Favicon próprio referenciado (removeu 404). Delimitador final explícito mantém CSP existente sem redução de proteção.

### Gate bruto de rede: permanece bloqueado pelo ambiente
75 requisições externas da observação: 3 scripts e 72 XHR, **todas** para me.kis.v2.scr.kaspersky-labs.com. CDP: script main.js iniciado pelo parser; 70 XHR iniciadas por stack exclusivo do mesmo host, 2 com loopback e esse host; fonte dos documentos locais não contém domínio, corpo HTTP recebido e DOM contêm. Export HTML local sem domínio e sem requisição externa durante a prova. Não observamos requisição externa iniciada pelo código próprio, mas não declaramos zero rede do ambiente. Um aviso de sintaxe CSP frame-src permanece na resposta modificada; nenhuma configuração, licença ou proteção de Kaspersky/CSP foi desabilitada ou alterada. Não promover a homologação global pelo resultado funcional.

Reproduzir com Edge/Playwright/NumPy já disponíveis (não instalar): PLAYER_MOBILE_TEST_ROOT aponta à pasta isolada E: com checkout descendente; TEMP/TMP em subpasta E:; executar python -B -X utf8 PROGRAMA_V1/tests/mobile_design_visual_edge_r2.py. Recibo sanitizado: mobile-visual-r2.json. Não há APK físico, AVD ou Android comprovado.