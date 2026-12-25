# PLAYER R9 — investigação de VM Android ARM64 QEMU system/virt

Base R8: abd35e5cb3491368ad49dde9180adbb99b811b2e. Candidata de planejamento, não homologação Android. Uma nova trilha oficial independente foi identificada: AOSP Cuttlefish usa QEMU CLI e, para host incompatível com guest ARM, configura a placa `virt` e CPU `max`, em lugar de selecionar KVM/HVF nativo. Não é solução equivalente ao launcher do Android Emulator nem usa bridge BlueStacks.

## Matriz de evidência e bloqueio

| Item | Fonte ou observação concreta | Estado |
|---|---|---|
| QEMU TCG ARM64 | QEMU suporta emulação de sistema na [placa virt](https://www.qemu.org/docs/master/system/arm/virt.html). O [QEMU manager do Cuttlefish, revisão fixada](https://android.googlesource.com/device/google/cuttlefish/+/36a295639c5e8594fac41e4e683eda95896a389a/host/libs/vm_manager/qemu_manager.cpp#362) configure virt e GIC2 em host ARM-incompatível e CPU max (linhas 823–826). | rota experimental plausível, **sem boot** |
| Imagem Android | [AOSP CI Cuttlefish](https://source.android.com/docs/devices/cuttlefish/get-started) oferece alvo aosp_cf_arm64_only_phone-userdebug e exige imagem + pacote host do mesmo build. [GSI](https://source.android.com/docs/core/tests/vts/gsi) substitui system.img em dispositivo compatível; não fornece cadeia de boot, kernel, vendor ou HAL da VM. | imagem completa não obtida, não baixada |
| Hardware/boot | No código oficial Cuttlefish ARM usa bootloader via BIOS QEMU e configura memória compartilhada, VirtIO, discos, consoles e componentes host. Modelo `ranchu` do SDK não deve ser tratado como `virt` genérico sem drivers e integração compatíveis. | kernel/ramdisk/bootloader/vendor e modelo completos pendentes |
| Transporte | O caminho oficial Linux selecionado acrescenta `vhost-vsock-pci` ([código, linhas 840–844](https://android.googlesource.com/device/google/cuttlefish/+/36a295639c5e8594fac41e4e683eda95896a389a/host/libs/vm_manager/qemu_manager.cpp#840)). Guia oficial requer KVM, pacotes host, grupos de acesso e módulos/udev. | cloud sem /dev/vhost-vsock e /dev/kvm |
| Host confirmado 25/12 | x86_64, 0 flags vmx/svm, sem /dev/kvm, /dev/vhost-vsock, /dev/net/tun e /dev/dri/renderD128. UID 1000, CapEff/CapBnd=0, NoNewPrivs=1; 9,7 GiB RAM e 17 GiB disponíveis em disco antes de reinício. | bloqueio de infraestrutura neste host, sem elevação ou bypass |
| Gráficos e áudio | [Cuttlefish GPU](https://source.android.com/docs/devices/cuttlefish/gpu) oferece GfxStream/Virgl e SwiftShader para renderização guest, dependendo da configuração. É necessário comprovar HAL/gráficos, input, áudio, interface e desempenho separadamente. | não testados |
| Bare-metal virt | Pacotes Debian QEMU system arm/common/data baixados com SHA256 no índice previamente verificado por GPG na R8. LDD identificou 7 dependências ausentes; 4 foram baixadas e conferidas antes de desconexão. O executor retornou recovery timed out after 45s; a reconexão trouxe workspace vazio, sem pacotes ou ferramenta. | **não executado**; sem repetir downloads, sem alegar sucesso |

Pacotes-base conferidos antes da interrupção, versão Debian 1:10.0.13+ds-0+deb13u1: 
- qemu-system-arm SHA256 babb8ab3c9f5f045184bd8c20604237d28c1b5e6a578d7f400566b9f257b59e7
- qemu-system-common SHA256 3a99dc23c42c66bb7e96dc1f2ba12b1797d154a472fbdb1cfcd822d9fb69e85b
- qemu-system-data SHA256 a0e03c526cc09d4c2ab20aa19a8c12e916cdc49a170acb16a6563c28f70eafd3

Não foram instalados globalmente nem distribuídos. O código de prova bare-metal não executado não foi publicado como entrega. A prova ISA real R8 permanece válida e separada.

## Novo contrato de planejamento

`arm_vm_contract.py` valida autorização de VM isolada, limites de RAM/disco/vCPUs/tempo, isolamento de rede e base não persistente, evidências com SHA256/origem/board/ABI/build ID e capacidades guest. Se GSI vier sozinho, outros artefatos exigidos permanecem explicitamente faltantes. Para Cuttlefish QEMU verifica disponibilidade declarada de vsock, backend de rede e host package. Para build AOSP próprio virt, não impõe dependências específicas do Cuttlefish, mas exige evidência completa de boot/driver. As verificações são declarações de planejamento e não autenticam arquivos nem executam QEMU/ADB. A saída nunca autoriza instalação de APK. **10/10** testes unitários executados com sucesso após reconexão; nenhuma regressão R8 reexecutada nesta sessão.

## Caminho recomendado

1. Provar, em ambiente Linux controlado com as dependências, QEMU system virt ARM64 TCG com firmware autoral e DTB, RAM e UART. Isso é prova de hardware virtual mínimo, não Android.
2. Preferir o AOSP CI Cuttlefish com pacote host e imagem ARM64 do mesmo build, em host ARM64/KVM autorizado (mais eficiente), ou avaliar build próprio AOSP para QEMU virt/TCG em x86_64 com a infraestrutura guest/host compatível. Não contornar verified boot: preservar origem, manifests, versão, verificações de cadeia de boot e snapshots. Usar armazenamento descartável, rede isolada sem exposição pública, ADB local.
3. Validar boot real e API/ABI via ADB; somente depois fixture própria JNI/Activity + split install-multiple, launch, captura visual, desinstalação e rollback. Medir latência/FPS/CPU/RAM, input, áudio e renderização; obter prova ARMv7 separadamente via abi list e código real.
4. Nenhum APK comercial, BlueStacks, tradução fechada, Docker ou PC do usuário envolvidos. Licenças de origem: QEMU GPLv2 ([licença](https://www.qemu.org/docs/master/about/license.html)); AOSP/Cuttlefish possui componentes Apache 2.0 e outros licenciados ([licenças AOSP](https://source.android.com/docs/setup/about/licenses)); não redistribuir imagens/binários sem verificar avisos e condições de todos os componentes.
