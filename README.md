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

## Biblioteca experimental do Atlas R7

Abra [os seis protótipos locais](PROGRAMA_V1/web/atlas_r7.html) com o navegador ou entre em **Exemplos jogáveis → Abrir biblioteca ampliada → Atlas R7**. Os jogos funcionam em uma janela dentro do editor. O editor de projetos ainda não importa suas fases.

| Ficha | Base autoral | Variações jogáveis |
| --- | --- | --- |
| CARD-012 | Estuário | Maré móvel e Duelo de bordo |
| NEW-001 | Porto Circular | Reserva verde e Corrida das docas |

Use setas e Enter ou toque nas cartas. Na cidade, arraste ou use as setas. O jogo salva recordes no navegador quando há armazenamento disponível.

O [inventário](experiencias/atlas_r7.json) acompanha as 225 fichas do R7. Apenas duas têm protótipos vinculados neste lote. As listas de aprovação estão vazias. Arte 2D própria, mapas fixos e rivais com seleção automática de alvos. Faltam a comparação visual, a validação em aparelho físico e os demais jogos. Nenhuma imagem do documento foi distribuída.

Para reconstruir o inventário, execute `python scripts/inventario_atlas_r7.py caminho-do-atlas.docx` na raiz. Para validar a biblioteca, execute os testes abaixo.

```sh
node PROGRAMA_V1/tests/atlas_r7.test.js
node PROGRAMA_V1/tests/catalogo_jogos.test.js
node PROGRAMA_V1/tests/development_graph.test.js
```

O grafo incorpora 25 registros técnicos da instalação 5.45.8, sem URLs privadas, além do registro experimental R7. Esses registros descrevem experiências de desenvolvimento e não alteram os pesos neurais.
