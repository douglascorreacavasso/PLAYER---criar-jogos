# PLAYER R8 — prova ISA ARM e bloqueio do host do Android Emulator

Base R7: 280ea3b896f1cfe02acc455ca7833d67409cd145. Candidata de laboratório; R7 e main preservados. O objetivo de boot Android ARM **ainda não foi alcançado**; o gate identificou um bloqueio oficial e obteve uma prova independente de emulação CPU em modo usuário Linux.

## 1. Android Emulator oficial: bloqueio demonstrado sem contornar

Host cloud x86_64, 9,7 GiB RAM, sem /dev/kvm. O pacote Android Emulator Linux x64 37.3.10 (build 16970787) de https://dl.google.com/android/repository/emulator-linux_x64-16970787.zip foi obtido do [índice oficial SDK](https://dl.google.com/android/repository/repository2-1.xml), 350068887 bytes; SHA-1 oficial 5f7314368fc6c05c937f6991bb4106214dc389e7 validado e SHA-256 a4405349d8a9c52136ab7861e5331dc40e85574bd91cb8889a298a2ff4c52e26 registrado.

- `emulator -version` executado: 37.3.10.0 (build 16970787), GPLv2. `emulator -accel-check` executado: código 3, KVM requer vmx/svm. Nenhum AVD criado.
- Inventário real do ZIP mostra qemu-system-aarch64 e armel, inclusive headless. **Isso não declara capacidade de boot:** a inspeção do launcher dessa versão revelou a condição de imagem e arquitetura do host corresponderem. A fonte oficial em [Emulator 35.3](https://android.googlesource.com/platform/external/qemu/+/refs/heads/emu-35-3-release/android/emulator/main-emulator.cpp#1098) explicita a rejeição de AVD ARM64 API>=28 em x86_64 antes de selecionar o motor. A mesma família de mensagem foi observada no binário 37.3.10. Não foi tentado modificar/ignorar o launcher ou acionar diretamente o binário para contornar a restrição.
- A imagem [AOSP default ARM64 API35](https://dl.google.com/android/repository/sys-img/android/sys-img2-1.xml) existe (769099654 bytes, SHA-1 2026a06409db630b56711afdbffb457c1dbaed49), mas não foi baixada, pois a política de arquitetura do launcher e a falta de virtualização impedem homologação neste host. ARMv7 default mais recente listado na R7 é API24, insuficiente para o fixture API28.

## 2. Novo gate independente: execução ISA real por QEMU user

Obtido pacote Debian 13 qemu-user 1:10.0.13+ds-0+deb13u1 em https://deb.debian.org/debian/pool/main/q/qemu/qemu-user_10.0.13+ds-0+deb13u1_amd64.deb (71089852 bytes). Validação de origem: [InRelease oficial](https://deb.debian.org/debian/dists/trixie/InRelease) com 3 assinaturas GPG válidas perante o keyring Debian pré-instalado. Índice Packages.xz SHA256 be3d7d96a040eda0505c1808cccc67f183bbc05dff0842c50f88e6c396557412 coincide com índice assinado. SHA256 pacote ca6ede739327a20ae5a3498230c8a3a9a072c586e131bc6bcc1201eb1725e336. Extração em pasta cloud isolada, sem alterar o sistema; QEMU user GPLv2, não redistribuído.

- `qemu-aarch64 -cpu cortex-a53` executou 3 programas ELF Linux autorais de aritmética e saída. `qemu-arm -cpu cortex-a15` executou os equivalentes. Retornos observados 42, 10, 1 em ambas as ISAs.
- Contraprovas: ARM32 ELF no simulador aarch64 e ARM64 ELF no simulador arm resultaram em código 255 e rejeição por arquitetura. Fixtures sem biblioteca, rede, arquivo de usuário, jogos ou APKs. Removidos ao encerrar.
- **11/11** verificações no recibo: 3 inventário/identidade oficial, 6 execuções ISA, 2 contraprovas. **7/7** métodos de teste do contrato de ADB. Trata-se de execução Linux em user-mode, não Android, sem Bionic/JNI/Framework/GPU/áudio; não demonstra desempenho de jogos ou VM Android.
- Para reproduzir com ferramentas oficiais previamente verificadas: `python experiencias/player-arm-isa-r8/prove_arm_isa_r8.py --qemu-dir /raiz/qemu-user/usr/bin --emulator-zip /arquivo/emulator-linux_x64-16970787.zip --report r8-proof.json`. Contrato: da pasta mobile-lab, `python -m unittest discover -s tests -p test_arm_adb_contract.py`.

## 3. Backend alternativo PLAYER: contrato, sem conectividade

`PROGRAMA_V1/web/mobile-lab/arm_adb_contract.py` cria um plano somente de leitura, exige autoridade explícita, serial, porta ADB local, ABI e API mínima. As únicas operações planejadas são get-state e getprop para boot/ABI/API; o plano não chama ADB, não instala, não abre conexão, não consome credenciais e não é endpoint UI ainda. Observações fornecidas manualmente nunca são tratadas como prova real. Testes verificam scope loopback, serial, autorização, minSdk, ausência de boot e ausência de ABI 32-bit.

Próximo gate: host ARM64 próprio/explicitamente autorizado com ADB isolado ou dispositivo Android autorizado. Executar probe real, confirmar o serial/estado, boot, `ro.product.cpu.abilist` (ARMv7 só se divulgado), minSdk e independência do ambiente. Fixture Android assinada própria com Activity que efetivamente carrega JNI, seleção dos splits, install-multiple, execução/captura e desinstalação/rollback; autorização separada para instalar em dispositivo físico. Não usar tradução proprietária ou BlueStacks.

Alternativa futura open-source: construir AOSP para board QEMU compatível com TCG (guest kernel, ramdisk, partições, dispositivos virtuais binder/virtio, GPU/áudio), boot e ADB reais; medir custo CPU/RAM, FPS, áudio, input, desempenho e estabilidade. Um ELF Linux executado não implica compatibilidade dessa imagem. [QEMU system/user](https://www.qemu.org/docs/master/about/), [TCG e ARM](https://www.qemu.org/docs/master/about/emulation.html), [QEMU ARM board](https://www.qemu.org/docs/master/system/target-arm), [licença GPLv2](https://www.qemu.org/docs/master/about/license.html), [aceleração Android](https://developer.android.com/studio/run/emulator-acceleration).

Sem instalação no Windows original, sem Docker/Climex, nenhum APK comercial, nenhum boot ARM Android, nenhum uso de bridge proprietário.
