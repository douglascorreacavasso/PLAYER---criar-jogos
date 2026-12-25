# PLAYER R6 — auditor de pacotes e planejamento de backend Android

Candidata isolada de R5 (commit-base e04c35f663653b8c54696fb2979bded08f49c8e4). Não substitui instalações do usuário. A bancada principal aceita APK, APKM, XAPK e APKS **para auditoria**, independentemente de AVD conectado. Não instala bundles nesta revisão, não aceita OBB, não baixa executáveis e não contém tradutor proprietário.

## Caminho técnico

1. Usuário escolhe pacote autorizado, identificador e, opcionalmente, certificados SHA-256 confirmados de forma independente. O navegador calcula SHA-256 e envia ao endpoint local autenticado.
2. O auditor valida tamanho, estrutura ZIP, duplicatas, nomes, links, arquivos criptografados, CRC, limites de expansão aninhada, quantidade de APKs, e usa nomes temporários gerados pelo PLAYER.
3. `apkanalyzer manifest print` e `apksigner verify --print-certs` do SDK já configurado fornecem manifesto e certificados; cada parte deve corresponder ao identificador, versão e conjunto de signatários. Exige base única e dependências explícitas completas/sem ciclos. Não confunde assinatura válida com identidade de editor.
4. Examina convenção `lib/<abi>/*.so`, calcula interseção das arquiteturas, nível mínimo de API e imagens AOSP default presentes. Caso existam splits de ABI mutuamente exclusivos, devolve seleção necessária (não combina/instala automaticamente).
5. Devolve recibo JSON, elimina arquivos temporários e não inicia ADB, emulador, Docker ou aplicação.

## Provas 25/12/2026

- Python unittest: 44/44, incluindo 14 métodos novos R6 e 18 subcasos negativos parametrizados; 35/35 verificações JS core.
- HTTP loopback efetivamente executado em testes com fixture sintética própria: sucesso, ausência de autorização, origem indevida, MIME incorreto e hash errado. Os testes de manifesto/assinatura exercitam um dublê controlado; nenhum APK comercial foi executado.
- A compilação sintática do JS passou (`node --check android-runtime-ui.js`).
- A máquina cloud x86_64 não dispõe de apkanalyzer, apksigner, ADB, QEMU ARM nem imagem oficial. A verificação criptográfica real e a operação no Windows do usuário permanecem pendentes. A versão R4 anteriormente comprovou execução Android x86_64 com APK próprio, não ARM. A interface gráfica da nova auditoria ainda não foi homologada por navegador real.
- Pasta original da cópia R4 omitia a rota player-rip42, e teste managed de R4 tinha expectativa diferente de R5. Reconstituídos exatamente os dois arquivos R5 (blob 19beb7a83a0c4dfa25703c4ae94d9a40596ca1a1 e a9a2075548ff952447652e8bf78fea222700478a), eliminando duas falhas de base sem alterar testes.

## Próximo gate para a capacidade nativa solicitada

- SDK oficial já instalado: testar APK próprio real assinado e bundles split gerados via tooling Android licenciado; resolver seleção de splits por ABI/densidade/idioma e testar instalação múltipla em AVD descartável. APKM/XAPK podem trazer assets extras, que exigem adaptador distinto e validação.
- Para ARM64/ARMv7: a auditoria não emula ISA. Investigar imagem AOSP compatível e QEMU com backend software TCG ou host ARM; evitar tratar WHPX/KVM em x86 como aceleração ARM. Imagem presente não comprova boot/ABI. Exigir boot real, `ro.product.cpu.abilist`, APK próprio ARM64 e ARMv7 compilado (ELF real), instalação, execução, leitura de resultado, remoção e rollback; medir recursos; não copiar BlueStacks ou biblioteca de tradução fechada.
- Só após essa prova e validação de origem/assinatura instalar o jogo referência autorizado no AVD temporário. Desempenho, compatibilidade e presença de módulos dinâmicos não se inferem do ZIP.

Referências oficiais: [Android ABIs](https://developer.android.com/ndk/guides/abis), [apksigner](https://developer.android.com/tools/apksigner), [APK Analyzer CLI](https://developer.android.com/tools/apkanalyzer), [aceleração do emulador](https://developer.android.com/studio/run/emulator-acceleration).
