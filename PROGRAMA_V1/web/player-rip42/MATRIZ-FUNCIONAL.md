# PLAYER · Rodada funcional F6

A cópia R2 visual fica preservada. A integração F6 é aditiva: coloque esta pasta em `PROGRAMA_V1/web/player-rip42/` de um checkout isolado no commit [00dee5c](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/tree/00dee5cca0625766e4658fe4b5bb42b51ece3bba), sirva somente no loopback e abra `/player-rip42/`. O navegador precisa usar HTTP local para que a exportação leia os módulos oficiais estáticos no mesmo host. A aplicação instalada, os projetos originais e o banco não participam. Para voltar ao original acesse `/index.html` ou remova a pasta candidata. Use Manual para acesso explícito ao programa original; nenhum link abre caminhos externos. Os recortes da arte de referência continuam privados; autorização para usar privadamente não equivale a licença de distribuição.

## Escopo e contratos
- O núcleo executado vem do checkout oficial: `Motor.criar` com canvas/teclado/toque, `PlayerGameplayAudit.inspect`, `PlayerGameplaySmoke.run`, `PlayerMotionEngine.compare` e `PlayerGameExport.build` com núcleo original. O menu visual permanece auditado; o botão Operar abre uma gaveta não modal, fechada por padrão, sem empurrar palco ou inspetores. Nenhum cliente envia dados para a rede externa.
- O rascunho desta rodada é deliberadamente estreito: uma fase 2D de 24 × 6, dados em memória, no máximo oito quadros PNG autorais de 24 px. O desenho mapeia cores declaradas a códigos de grade; não reconstrói imagens, nem infere objetos por IA. O teste de QA usa políticas determinísticas e não prova ausência de falhas. A exportação é HTML 2D local, não EXE, APK ou publicação.
- Checkpoint próprio vem em JSON com esquema e limites próprios; capacidade de reabrir uma cópia ou restaurar em memória, não backend original e não atualização do perfil. Integridade original permanece em `integridade_projeto_mesa.js`.
- Studio Games entra por `studio-bridge.html` nativo e seu iframe sandbox; a prova usa projeto sintético 2D no contrato `studio.games.template/1`, não converte para editor PLAYER nem prova outros tipos de projeto.
- O ramo [Godot 9b9e834](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/tree/9b9e834849ab414bb6d4391bdb3738fc94eeeb6c) contém `godot-glb-import.mjs`, `godot-bridge.js`, teste Chromium e fixture Godot 4.8; não é fonte da F6 e nenhuma integração Godot, skin, texturas ou projeto jogável foi reexecutada.
- A M6 visual anterior e os desvios RIP da R2 não são uma aprovação de 100% de fidelidade. F1 não utiliza diffs de imagens para medir correção funcional.

## Cobertura por tela

| # | Tela | Nesta rodada | Porte preservado / ponto de integração |
|---:|---|---|---|
| 01 | História | Subconjunto: título e objetivo editados no rascunho | `mesas_criar.js:historia` |
| 02 | Desenhar | Traços explícitos → grade revisável; sem conversão de foto | `mesas_criar.js:desenhar`, ponte delimitada nova |
| 03 | Exemplos | Exemplo 2D nativo e variação em cópia, executável; não executa as artes ilustrativas | `mesas_criar.js:exemplos` |
| 04 | Pixel | Quadro 24×24 e armazenamento de sequência PNG no rascunho | `mesas_editar.js:pixel`; sequência consumida pelo Motor |
| 05 | Mesa 2D | Grade 24×6, códigos de fase, inspeção estrutural, encaminha ao jogo | `mesas_editar.js:m2d`, `gameplay_audit` |
| 06 | Pontuação | Renderiza HUD original em fixture e aplica estilo ao jogo da sessão; controle oculto 0 pixels | `hud.js`, `mesas_editar.js:pontuacao` |
| 07 | Movimento | Diferença calculada pelo motor nativo em dois quadros autorais | `engines/motion.js` |
| 08 | Malhas e materiais | Gera malha procedural em N1–N7; N8–N10 só metadados de perfil; N11 rejeitado, sem AAA | `graficos_mesa.js:graficos` |
| 09 | Malhas 3D | Primitiva local e relatório de topologia; rejeita índice ausente; sem auto-interseção | `malhas_mesa.js:malhasprof` |
| 10 | Mimetismo | Assinatura visual e regiões de fixture RGBA; fase manual válida e negativa sem chegada; não reconhece motores externos | `mimetismo_mesa.js:mimetismo` |
| 11 | Texturas | Render procedimental determinista de mapas, 64/128/256 px; motor recusa 4096 | `texturas_mesa.js:texturestudio` |
| 12 | Superfícies | Sete mapas reais em 64² e duas iterações de erosão em cópia; 1024 recusado na bancada | `superficie_mesa.js:superficie_motores` |
| 13 | Rastreamento | Associação de dois quadros sintéticos no motor nativo, corte, PTS repetido recusado; não abre vídeos reais | `observacao_mesa.js:observacao_movimento` |
| 14 | Comparação | Comparador original executado em fixture RGBA 16×16 e controle identidade; prévia é arte estática | `comparacao_mesa.js:comparacao_visual` |
| 15 | Sprites/animação | Sequência da #04 entregue ao motor 2D; sem extração automatizada | `motor.js` e legado `sprite_observado` |
| 16 | Física observada | Ajusta trajetória autoral com escala declarada; câmera não fixa recusada | `fisica_observada_mesa.js` |
| 17 | Fusão | Captura fase, fusão em cópia, rejeita plano obsoleto e desfaz | `componentes_mesa.js:componentes_reutilizaveis` |
| 18 | Jogabilidade | Auditoria + três tentativas limitadas reais | `engines/gameplay_{audit,smoke}.js` |
| 19 | Rig/NPC | Roteamento NPC em grade 2D estática com barreira negativa; não liga rig/NPC 3D ou navmesh | `rig_npc_mesa.js` |
| 20 | Contato sólido | Contato nativo AABB controlado, parede versus caminho livre, não física geral | `solid_contact_mesa.js` |
| 21 | Mundo 3D | Auditoria + mundo cúbico autoral jogável em Canvas CPU; sólido interpenetrado rejeitado | `mundo3d_mesa.js` |
| 22 | Integridade | Checkpoint com formato próprio, restore, download/abertura; sem gravar perfil do legado | `integridade_projeto_mesa.js` original intacto |
| 23 | Exportação | HTML 2D jogável com motor nativo; sem EXE/APK | `engines/game_export.js` |
| 24 | Biblioteca | 12 itens catalogados; 3 modelos selecionáveis e exportáveis em JSON; ID desconhecido recusado | `biblioteca_modelos_mesa.js:biblioteca_modelos` |
| 25 | Editor jogo-base | Atalho à grade e modo de teste; cenário de fundo ilustrativo | `biblioteca_modelos_mesa.js:modelo_config` não alterado |
| 26 | Regional | Prova procedural N4 em duas células, receita em cópia, não renderer N10 | `qualidade_regional_mesa.js` |
| 27 | Totens | Totem procedural autoral N2, imagem CPU 96×128, nível 11 recusado | `totem_lod_mesa.js` |
| 28 | Iluminação | Mapa iluminação CPU 64×64, raio obstruído/livre e tamanho recusado; não valida renderer GPU | `iluminacao_mesa.js` |
| 29 | PC/celular | Motor 2D, teclado e UI de toque, pausa/parada; browser emulado, não telefone físico | `motor.js` |
| 30 | Absolute | Projeto canônico 1D/2D/3D, hierarquia, revisão, undo/redo e export/import JSON; não converte gameplay | `canonical_workbench.html` é bancada separada, não compatibilidade universal |
| 31 | Studio Games | Abre ponte nativa; import, execução da fixture e devolução byte a byte | `studio-bridge.html` |
| 32 | Grafo experiência | Consulta grafo oficial de somente leitura, rejeita aresta inexistente, baixa recibo; sem treino ou escrita do grafo | `development_graph.html` |
| 33 | Sombras | Política de fallback do motor e acesso ao diagnóstico R42 oficial executado em WebGL software (SwiftShader); não é GPU física | `shadow-check.html` separado |
| 34 | Referência óptica | LUT GGX/BRDF CPU 16×16 + sonda analítica positiva/negativa; sem material medido | `vision-reference.html` separado |
| 35 | Central | Início/Aulas/Tutorial e links da aula prática local | `padrao.js`, `tour.js` originais intocados |
| 36 | Música IA | Exporta melodia autoral e efeito moeda Motor.Sons em WAV PCM mono local; sem voz ou IA | OfflineAudioContext e codificador local |
| 37 | Motores IA | Exibe/exporta recibo real de dois contratos candidatos provados no MOTRIZ descartável; sem treino, promoção ou escrita pela UI | Prova Python pin b7d5206 |
| 38 | Narrativa IA | Diálogo declarativo executado no runtime Studio com escolha, condição e recompensa única; sem IA | A história manual é na #01 |
| 39 | Mobile avançado | Configura ordem e altura de controles da sessão, usadas pelo jogo na #29; vitória touch emulada | Sem telefone físico, bateria ou desempenho homologados |
| 40 | Multiplayer | Contador sincronizado em duas abas da mesma origem, ordem por emissor, duplicata/lacuna rejeitadas | Sem servidor game multiplayer, rede externa, contas ou reconexão |
| 41 | Cinema | Cena 256×144 CPU com câmera orbital ortográfica e pós-filtro de cor; controle sem alteração e efeito rejeitado | Sem lente física, vídeo ou path tracing AAA |
| 42 | Loja | Catálogo autoral de dois assets, pacote ZIP com manifesto SHA-256 e CRC verificados | Sem lojas, cobrança, compra ou publicação |

## Repetir a prova
Em um ambiente com Chromium e Playwright, copie o candidato para o path indicado e execute `python -B proof_functional.py CHROMIUM PROGRAMA_V1/web SAIDA`. O script cria servidor HTTP temporário em loopback, prova a navegação das 42, abre e vence o HTML exportado numa segunda página, testa operação móvel com eventos CDP de toque e testa ida e volta de JSON sintético do Studio nativo. Não precisa iniciar backend nem instalar software.

**Balanço:** 42 bancadas com pelo menos uma ação funcional nesta cópia: 29 ligadas a motores ou contratos reais (#03, #05–21, #23–24, #26–30, #32–34, #38), 6 com ação local de edição/navegação/checkpoint (#01, #02, #04, #22, #25, #35), 1 encaminhamento para ponte Studio oficial (#31). As outras 6 receberam ações locais delimitadas na F6, não equivalentes à homologação de todos os controles/esforço da referência. Isso não contabiliza capacidades do legado como exclusivas da cópia.

**Prova do export**: o HTML foi aberto via file:// em página independente. O script clicou em Jogar e manteve ArrowRight até o estado Vitória. Na prova móvel uma página emulada 393×852 abriu diretamente #29, iniciou o jogo e manteve o botão de direção com evento de toque até Vitória. É teste de browser, não certificação de telefone físico. A primeira tentativa móvel expôs inicialização fixa em 35 na rota direta; corrigida e reexecutada desde o começo. Seções QA/export não usam os dados das pranchas.

**Provas oficiais selecionadas:** `node --test tests/game_export.test.js tests/game_export_runtime.test.js tests/project_session.test.js tests/canonical_project.test.js tests/studio_world_r44.test.js tests/studio_workspace_r43.test.js` (seis arquivos passaram).

**F2:** a comparação analítica em #14 não calcula a fidelidade das imagens do mockup; #20 usa caixas não rotacionadas e não suporta massa/robótica; #26 calcula somente receitas sem alterar o projeto. A gaveta Operar não modal foi aberta, fechada e capturada nas 16 bancadas; a tela padrão foi auditada separadamente. Ela não é uma equipe de motores AAA em produção.

**F3:** 8 integrações novas sobre F2. Os ensaios originais são determinísticos e não usam foto real, cadastro de usuário ou dados de projetos. A biblioteca exporta somente cópia JSON; não usa o autor para inferir direitos de distribuição. A fusão não escreve no rascunho em uso. #19/#21 e #28 tiveram integração limitada na F4. #33 F5 tem diagnóstico oficial somente software; Godot permanece sem vínculo. Selecionar N10 apresenta metadados da receita. A geração pesada N8–N10 está desativada neste painel para evitar travar o navegador; a prova de geração na bancada usa N5. O laboratório de superfície valida mapas CPU, não efeitos no jogo 3D.

**F4:** os módulos adicionais são nativos: ExampleCatalog/Motor, Motion/Tracking, NPCNavigation 2D, World3D/Mundo3D Canvas, TotemLOD e SceneLight CPU. Mantida chave Operar por demanda. Na #13 existe sequência RGBA sintética gerada em memória; não é reprodução/ingestão de arquivo de vídeo. #19 entrega apenas rota estrutural, não rig. #21 fornece um único mundo de blocos CPU autoral, não leitor Godot, editor de mundos/projetos de terceiros nem prova GPU. #28 é prova de iluminação direta, não sombras em cascatas. #10, #30 e #32–34 foram acrescentadas na F5.

**F5:** nenhuma ação usa arquivo do usuário além da seleção explícita de JSON local canônico. O grafo é fonte oficial somente leitura; a persistência comprovada é baixar o recibo de consulta, não gravar pesos ou enriquecer grafo. A cena canônica pode descrever molduras 1D/2D/3D sem provar equivalência de runtime. O diagnóstico R42 conserva medidas e falhas da própria ferramenta sem reinterpretar como FPS, capacidade GPU física ou render AAA. A aba #38 é conteúdo declarativo em runtime independente, sem geração narrativa.

**F6:** 42 bancadas navegáveis e 42 com pelo menos uma ação comprovada nesta cópia, não 42 produtos ou bancadas integrais homologados. No #37 a interface apenas consulta recibo; `python -B prove_motriz_f6.py CHECKOUT_OFICIAL_MOTRIZ motriz-f6-receipt.json` repete a gravação e prova isoladas em diretório temporário e não chama ativação. No #40 entre nas duas abas antes de enviar. Só intercâmbio local de incrementos monotônicos por origem de sessão, sem ordem total entre emissores, replay, sincronização de jogo ou retenção/reconexão. Nenhum indicador artificial de rede, VRAM, bateria ou FPS. No #36 o teste decodifica dois WAV sem reproduzir som nos alto-falantes. Nos #39 e #41 a configuração dura só na sessão. Catálogo ZIP é formado exclusivamente pelas duas fixtures próprias geradas pelo código, sem incluir as seis ilustrações das referências.

## Candidato público
Os seis recortes privados foram substituídos por ilustrações procedurais originais no código. Nenhum bitmap privado acompanha esta branch; métricas RIP de referência privada não são uma nova medição do visual publicado.
