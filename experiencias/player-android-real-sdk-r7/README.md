# PLAYER R7 — assinaturas reais e propostas de splits ARM
Base: PLAYER R6, d6a2f05c7d22f4f959ed632fb2cffd66cfdbc708. Candidata isolada, sem promoção. Um novo gate por ferramentas Android oficiais, **não** simulação do verificador.

## O que passou
- 20/20 verificações nativas: AAPT2 compilou manifesto binário real de aplicativo próprio (`org.player.fixture.r7`); sete APKs próprios assinados via apksigner com chaves descartáveis, uma alternativa de assinatura divergente e uma alteração de ZIP demonstraram rejeição. LLD fornecido pelo SDK produziu ELF ET_DYN ARM64 (e_machine=183) e ARM32/v7 (40). Cada lib contém apenas função autoral de retorno; não há atividade Android executável no fixture.
- HTTP loopback real da bancada via ManagedController e SDK real recebeu APK assinado e bundle de quatro partes, reconheceu certificado, versão, minSdk28, dependência explícita e duas alternativas de arquitetura. Rejeitou discrepância de pacote, versão, assinatura, certificado esperado, feature ausente e corrupção do APK.
- R7 acrescenta metadados de manifesto (feature, configForSplit, hasCode) e propostas **não executáveis** de seleção: grupo explicitamente associado a feature com nome de split ABI conhecido, sem código, uma ABI, preservação do fechamento de dependências. Não adivinha splits de base/densidade/idioma/assets nem módulos dinâmicos; não chama `install-multiple`.
- 51/51 unittest e 35/35 regressões JS. Nenhuma chamada ADB, nenhuma imagem iniciada, nenhum jogo comercial e nenhum cache permanente de fixture. O certificado SHA-256 da prova é público e descartável; sem chave privada no GitHub. Imagem SDK e PC do usuário não foram alterados.

## Ferramentas baixadas no cloud, de fonte oficial e verificadas
Índice: https://dl.google.com/android/repository/repository2-1.xml ; validação SHA-1 publicada no índice + SHA-256 local:

| pacote | arquivo oficial | SHA-1 oficial | SHA-256 local |
|---|---|---|---|
| cmdline-tools 19.0 | commandlinetools-linux-13114758_latest.zip | 5fdcc763663eefb86a5b8879697aa6088b041e70 | 7ec965280a073311c339e571cd5de778b9975026cfcbe79f2b1cdcb1e15317ee |
| build-tools 36.0.0 | build-tools_r36_linux.zip | b0b6376977657e8ad9b969bacf4093601da2c6fb | 5d9ac77fb6ff43d9da518a337b4fcf8f9097113df531d99ccefe80ef7ce8250b |
| platforms android-35 r02 | platform-35_r02.zip | 0bb560a90a7a2cbd0dd8348224d518b638fe7949 | 0988cacad01b38a18a47bac14a0695f246bc76c1b06c0eeb8eb0dc825ab0c8e0 |

Diretório isolado de SDK no cloud, ~292 MB comprimido. License SDK autorizado anteriormente; não redistribuímos as ferramentas/SDK, apenas nosso código de prova. AAPT2 versão 2.20-13193326, apksigner 0.9, LLD 9.0.7.

Com SDK oficial explícito:
```
cd PROGRAMA_V1/web/mobile-lab
python -m unittest discover -s tests -p 'test_*.py'
node tests/test_core.js
python tests/prove_real_sdk_r7.py --sdk /caminho/para/sdk --report ./r7-receipt.json
```

## Gate de boot ARM (ainda não efetuado)
Consulta 25/12 ao índice AOSP oficial https://dl.google.com/android/repository/sys-img/android/sys-img2-1.xml: Android 35 default ARM64 está disponível (arm64-v8a-35_r02.zip, 769099654 bytes, SHA-1 2026a06409db630b56711afdbffb457c1dbaed49); Android 28 ARM64 r02 também (426760297 bytes, SHA-1 e209114dd0dfc2f4e0d328f5fd7367fec39ee1bd). A lista oficial default **armeabi-v7a** retorna APIs 10,14–19,21–24; não aparece ARMv7 API28 ou 35. Para APK que exige API28+, aquela imagem de 32 bits não satisfaz minSdk. ARM64 não implica suporte 32-bit: é indispensável medir `ro.product.cpu.abilist` e executar fixtures separadas.
Host cloud x86_64 sem /dev/kvm. Android Emulator com WHPX/KVM não acelera ARM em host x86. QEMU TCG suporta emulação arm/aarch64, mas uma imagem precisa corresponder ao board virtual/kernel/arquitetura e a disponibilidade da imagem não comprova boot. Usar preferencialmente o Android Emulator oficial compatível com a imagem em modo software, ou host ARM; se usado QEMU independente, adotar imagem AOSP construída para board correspondente, com GPLv2/licenças dos componentes respeitadas. Não copiar BlueStacks ou bridge proprietário, não redistribuir imagens SDK.
Para homologar: boot + ADB + lista ABI/API verdadeira, confirmar recursos e ciclo de vida, APK próprio com Activity que carrega a biblioteca pelo JNI e mostra uma saída verificável, instalação split múltipla transacional, lançamento, captura, desinstalação e rollback. Só depois, aplicação comercial de fonte legítima e assinatura verificada. Nenhuma execução ARM, instalação múltipla, compatibilidade de jogo, UI real ou desempenho declarados nesta revisão.

Fontes: [Android SDK](https://developer.android.com/tools), [ABI](https://developer.android.com/ndk/guides/abis), [assinatura](https://developer.android.com/tools/apksigner), [aceleração](https://developer.android.com/studio/run/emulator-acceleration), [QEMU ARM board](https://www.qemu.org/docs/master/system/target-arm), [QEMU TCG](https://www.qemu.org/docs/master/about/emulation.html), [licença QEMU](https://www.qemu.org/docs/master/about/license.html).
