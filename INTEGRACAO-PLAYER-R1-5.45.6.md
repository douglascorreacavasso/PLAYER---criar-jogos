# PLAYER 5.45.6 — Perfis de jogos R1 | Integrado e candidato Windows

## Estado
- Fonte de base: HEAD 00dee5cca0625766e4658fe4b5bb42b51ece3bba, PLAYER 5.45.4. A base exata do servidor, ProjectStore, versão, CanonicalStore e serviço de atualização foi comparada aos code objects do executável instalado. A fonte da moldura nativa R2 foi confirmada bytecode a bytecode.
- O delta de perfis foi integrado seletivamente ao servidor exato instalado, sem trazer o endpoint experimental de contorno da cópia anterior.
- Versão candidata 5.45.6 para não reutilizar 5.45.4 nem a versão 5.45.5 experimental já existente em outra frente.
- O congelamento foi feito pela atualização verificada dos módulos próprios no runtime PyInstaller 3.12 original. Preservados 534 módulos PYZ não alterados, 10 registros CArchive não alterados, bootloader/PE prefix inteiro (inclusive recursos e ícone), 131 arquivos de dependências idênticos, código da janela e controles idêntico. O novo módulo de perfis foi incluído e confirmado no PYZ. Não foi uma reconstrução integral do PyInstaller com versão de dependência divergente; uma recompilação integral em CI permanece uma etapa distinta.
- A graph data privada do usuário não entra no payload de instalação; o arquivo público rastreado no Git é incluído para instalação nova. O instalador exclui a graph data do wildcard e a copia apenas se ausente. O teste confirmou preservação do arquivo sintético anterior no reparo e update.

## Testes realizados
- 78 verificações do motor, criação de projeto nas 12 bases, 14 perfis e composição. 98 scripts, 13 verificações de sessão, 203 de variantes, 18 vitórias, testes de ProjectStore e HTTP, novo HTTP de catálogo. As 7 suítes de regressão direcionadas foram repetidas contra fonte integrada.
- 17/17 no Edge headless real na rodada de implementação do recurso; zero erros da UI. Reexecução integrada da interface física nativa não feita nesta rodada; preservação do código real e dos arquivos de UI confirmada, sem alegar pixel/gate de instalação real.
- 4 inicializações congeladas: versão anterior, nova leitura de projeto anterior sem escrita, criação dos perfis na nova API embutida de 5.45.6 e reabertura. Hashes persistidos de catálogo/projeto idênticos.
- Inno Setup: dois instaladores compilados com payload igual; QA possui AppId independente e roda exclusivamente no E: em pasta isolada. Instalador de produção possui AppId original confirmado, mas **não foi executado**.
- QA: instalação limpa, reparo, desinstalação, atualização de cópia byte-idêntica do runtime 5.45.4, preservação de catálogo, projetos e grafo sintético, desinstalação QA e abertura do 5.45.4 após rollback de runtime, com os dados novos preservados. 277/277 arquivos do payload verificados. Registro, executável e grafo da produção permaneceram idênticos; registro QA removido.
- O teste do update QA usou runtime original copiado, não a execução do instalador histórico com a identidade de produção. A execução da identidade de produção e a confirmação física da janela permanecem após autorização do responsável.

## Artefatos
- Candidato de instalação Windows 5.45.6 SHA-256 0c242e774f16176ef283eed6d5d4e14bde17a49c39f58caab48cabd949a86dac (14.452.571 bytes).
- Executável congelado SHA-256 f2e38af81865912a6924b9440caa6532ea05663e5f3834e211936f4fd8cb26f3.
- QA installer SHA-256 a593a7dc1bd52ea78e83497f4501609a7ecfcacdf2586ab557229cc5235be142.
- Payload manifest SHA-256 54bd36908a5fb95fef0c5324b555085adc2d532521a6bc1aa237003a3c530148.
- PROOF-FROZEN-BUILD-R1.json, PROOF-FROZEN-RUNTIME-R1.json, PROOF-INSTALLER-QA-R1.json, PROOF-INTEGRATED-REGRESSIONS.json são provas locais efetivas. O delta integrado de fonte permite revisão, sem incluir runtime, arquivos privados, ou dados de QA.

## Próximo passo (não feito)
1. Obter autorização para implantação após os gates, verificar versão 5.45.4 ainda instalada e ausência de PLAYER em execução normal. Não matar processo.
2. Backup integral verificável do aplicativo existente e dos dados, inclusive grafo local que mora em recursos do programa; preservar instalador anterior e registrar manifesto por SHA. A versão anterior deve continuar recuperável.
3. Executar instalador candidato 5.45.6 com /CURRENTUSER /NORESTART, sem fechamento forçado ou lançamento automático, na pasta correta; verificação dos dados anteriores por hash.
4. Abrir janela real normalmente e validar a nova banca, criação e gravação de jogo, reabertura, moldura e ícone. Se falhar, voltar ao executável/recursos de 5.45.4 a partir de backup, preservar cópia pós-update dos dados e não apagar catálogo nem projetos novos.
5. Publicação somente por decisão do responsável: revisar source delta contra HEAD real, executar checkout/build integral em CI usando as dependências fixadas já existentes, confirmar pacote; não enviar o runtime local, graph data privada ou logs brutos. Não há publicação efetuada nesta rodada.

