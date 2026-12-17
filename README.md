# PLAYER — Criar jogos

**Idealização e desenvolvimento: Douglas Corrêa Cavasso.**

Editor experimental de jogos, cenários e personagens.

## Acesso e distribuição
Programa local; instalador único e regressões ainda devem ser verificados. Manter motores existentes.

- [Página inicial](index.html)
- [Orientações existentes](LEIA-ME.md)

## English
Experimental game editor; installer and regression validation pending.

## Manutenção e qualidade
- [Protocolo universal de desenvolvimento e instalação](https://github.com/douglascorreacavasso/DOCUMENTA-O-BASE/blob/main/PROTOCOLO.md)
- [PTSA v1.0](https://github.com/douglascorreacavasso/DOCUMENTA-O-BASE/blob/main/PTSA_PROTOCOLO_V1.0.md)
- Auditor estático de estrutura: `scripts/auditar_protocolos.py` (ferramenta de desenvolvimento, não instalador).

Estado: documentação inicial de adequação, 15/12/2026. Nenhuma homologação completa presumida. Versão, licença e plataformas finais devem ser verificadas antes de distribuir.

## Referência óptica verificável
Abra `PROGRAMA_V1/web/vision-reference.html` para revisar manifest.json, reference.json e observed.png exportados por OTA/OCROTA/VOTRA. Confere SHA-256 e mostra malha aramada e textura original, sem colisão, sem rig e sem modificar o importador de sólidos. Use servidor local seguro se WebCrypto não estiver disponível via file://.
