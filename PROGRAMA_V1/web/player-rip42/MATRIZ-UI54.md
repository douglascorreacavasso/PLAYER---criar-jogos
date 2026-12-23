# PLAYER 54 — rodada UI-first (candidata)

Base cumulativa: `500cd850da5f78f50e89ee5b7a92148c2d7f072c`. A alteração conserva as 42 mesas e controles anteriores, reorganiza o shell visual comum (navegação, categoria, cabeçalho e estado), e acrescenta 12 bancadas navegáveis (43–54). Não é uma reconstrução individual concluída das 42 telas nem afirma fidelidade 100% às imagens conceituais. Cada linha identifica o próximo trabalho visual individual e motor; o escopo operacional legado vem da matriz anterior, não de uma re-homologação nativa integral nesta rodada.

## Inventário dos 42 módulos

| # | Mesa | Cobertura anterior | Próxima revisão visual individual + motor |
|---|---|---|---|
|1|História/regras|História/título/objetivo local|Eventos de missão e regras #44/54|
|2|Desenhar|Traço→grade, sem inferência de foto|Editor de tiles/camadas #47 e revisão visual|
|3|Exemplos|Exemplo 2D e variantes|Componentes reutilizáveis #48|
|4|Pixel|Grade 24 e PNG|Timeline #49, atlas e animação|
|5|Mesa 2D|Grade 24×6 e auditoria|Tileset/camada #47, hierarquia #43|
|6|Pontuação/HUD|Estilo HUD de amostra|Menu #53, localização #52|
|7|Movimento|Diferença entre quadros|Curvas #49 e testes físicos|
|8|Malhas N1–N10|N1–7 procedural, N8–10 metadados|Validar resolução, materiais e GPU|
|9|Malha 3D|Topologia de primitivas local|Edição topológica/inspector #43|
|10|Mimetismo jogos|Assinaturas/fixture e fase manual; Design/MOTRIZ opt-in|Evidência visual por cena e importação autorizada|
|11|Texturas|Procedural 64–256|Acervo #46 e resolução PBR real|
|12|Superfícies|CPU mapas/erosão|Mapas PBR combinados, custo GPU|
|13|Rastreio vídeo|Dois quadros sintéticos|Vídeo autorizado completo e erro|
|14|Comparação visual|Comparador RGBA/Design|Captura pareada e abstenção|
|15|Sprites/animação|Sequência e delegação do jogo|Timeline #49 e atlas|
|16|Física/mecânicas|Ajuste trajetória autoral|Parâmetros e validação independente|
|17|Memória/fusão|Cópia de componentes|Instâncias #48 e dependências #46|
|18|Validação|3 corridas QA determinísticas|Profiler #51 e cenários inéditos|
|19|Rig/NPC|Rota em grade, sem rig 3D|Estados #45, animação #49 e rig real|
|20|Contato sólido|AABB estática|Contato contínuo e integração 3D|
|21|Mesa 3D|Cubos Canvas CPU|Hierarquia #43, viewport/inspector 3D|
|22|Integridade|Checkpoints JSON locais|Migração e rejeição de estado inválido|
|23|Exportar|HTML nativo|Build por plataforma real e verificação|
|24|Biblioteca|12 exemplos/3 modelos|Catálogo #46 e cobertura 1D/2D/3D|
|25|Editor base|Editor em grade|Tiles #47, eventos #44|
|26|Qualidade regional|Receita N4, não N10|Orçamento memória e LOD|
|27|Totens|N2 CPU|Mesh/LOD e materiais testados|
|28|Iluminação|CPU 64|Sombras/reflexos medidos GPU|
|29|Testar|Motor 2D e celular virtual|Menus #53, entradas #50, teste físico|
|30|Absolute|Bancada canônica separada|Hierarquia #43 e integração editor|
|31|Studio Games|Ponte fixture 2D|Importação/reexport dados autorizados|
|32|Grafo experiência|Grafo leitura|Proveniência de eventos e propostas|
|33|Sombras|R42 WebGL diagnóstico software|Captura pareada GPU e FPS|
|34|Óptica|LUT CPU|Material de referência PBR e erro|
|35|Aulas|Central tutorial|Lições de 12 novas bancadas, evidência|
|36|Áudio|WAV offline, sem IA|Timeline #49 e pipeline som|
|37|Motores/IA|Recibo MOTRIZ, sem treino|A/B e seleção auditada|
|38|Narrativa|Diálogo Studio declarativo, sem IA|Missões #54 e eventos #44|
|39|Mobile|Virtual validado em rodada anterior, sem APK|Entrada #50 e teste dispositivo|
|40|Multiplayer|Duas abas, sem servidor real|Sincronização, latência e autoridade|
|41|Cinematográfico|Prévia CPU de câmera|Curvas #49 e render real|
|42|Loja/publicação|ZIP de ativos autorais, sem comércio|Acervo #46 e export reproduzível|

## 12 mesas novas: controles reais de rascunho, próximos contratos

|#|Mesa|Rascunho testável|Falta aplicar ao runtime|
|---|---|---|---|
|43|Hierarquia|Snapshot somente leitura; add/rename/remove|IDs canônicos e transações|
|44|Eventos|Editar/ativar/desativar condição e ação|Compilação, execução e segurança|
|45|Estados|Nós, transições SVG, inicial|FSM validada em NPC|
|46|Recursos|Nome/tipo/direitos/metadados opcional de arquivo|Dependências autorizadas e hashes|
|47|Tileset|Grade 24×6, três camadas e cópia da grade atual|Colisão e mapa canônico|
|48|Prefabs|Instância, posição, escala, cor|Referência/versionamento de componentes|
|49|Timeline|Keyframes e interpolação linear local|Rig/animação do runtime|
|50|Entradas|Mapa e conflitos|Teclado/controle/toque físico|
|51|Debugger|Mede 30 frames reais RAF do próprio painel|Profiler do jogo e breakpoints|
|52|Localização|PT/EN/ES, contraste e tamanho|Chaves ligadas ao runtime e leitores de tela|
|53|Menus|Âncoras, tamanho, desktop/mobile|Eventos, foco e layout no jogo|
|54|Inventário|Itens, requisitos, recompensas declarativos|Persistência e economia do jogo|

Cada mesa nova exibe **PRÉVIA** e próximo contrato; exporta JSON de rascunho (`preview=true`, `engineApplied=false`) e reinicia apenas a prévia local; não altera projeto/saves. Funcionalidade fora desse limite não está homologada.

## Referências e metodologia

Metadados locais de instalação confirmaram GDevelop 5.7.290; não foram confirmadas instalações dos outros motores pesquisados. Nenhum executável de terceiros foi rodado, nem SDK instalado. Referências oficiais de conceitos, não cópia de código, marcas ou ativos:
- GDevelop: [editor de cenas](https://wiki.gdevelop.io/gdevelop5/interface/scene-editor/), [eventos](https://wiki.gdevelop.io/gdevelop5/interface/events-editor/), [funções](https://wiki.gdevelop.io/gdevelop5/events/functions/), [recursos](https://wiki.gdevelop.io/gdevelop5/interface/project-manager/resources/), [debugger](https://wiki.gdevelop.io/gdevelop5/interface/debugger/), [preview](https://wiki.gdevelop.io/gdevelop5/interface/preview/).
- Godot: [nós/cenas](https://docs.godotengine.org/en/stable/getting_started/step_by_step/nodes_and_scenes.html), [sinais](https://docs.godotengine.org/en/stable/getting_started/step_by_step/signals.html), [tilesets](https://docs.godotengine.org/en/stable/tutorials/2d/using_tilesets.html), [animação](https://docs.godotengine.org/en/stable/tutorials/animation/introduction.html).
- Unreal: [scripting visual](https://dev.epicgames.com/documentation/unreal-engine/overview-of-blueprints-visual-scripting-in-unreal-engine).
- Blender: [Dope Sheet](https://docs.blender.org/manual/en/5.1/editors/dope_sheet/introduction.html).

## Evidência executada

`tests/player_ui54_edge.py` com servidor PLAYER real em loopback, Edge headless existente, contexto isolado. 22/22 verificações, 54/54 rotas, 42/42 controles legados, 12/12 novas bancadas interagidas, projeto e arquivos de dados preservados; viewport 390 px sem overflow; link Mobile 3D preservado. Sem erros de página, console, HTTP. Injeção de tráfego externa Kaspersky observada (121 requisições); o gate estrito zero tráfego externo permanece bloqueado pelo ambiente; nenhuma proteção alterada. Recibo JSON contém hashes de capturas reais 54 rotas, 12 editadas e mobile. Capturas ficam na área E: isolada, não distribuídas.

RIP `vision.js` fonte própria (blob 9054b7450444c3cabf99a1622714ced538e7a9a3; dependências `advanced.js` 726a99f6c3d311a5d7942a9b8fa6975a043488af e `core.js` 2bb42822f3797af53e2c70aeb119003277cd22e7) foi executado no comparativo de capturas reais, 720×450 limiar 30: #5 0,3148% de pixels alterados; #35 0,4932%; controle idêntico 0%. A/B mede alteração do shell versus PLAYER anterior, não fidelidade às imagens do usuário.

## Sequência restante

1. Revisar individualmente as 42 mesas por blocos 1–9 / 10–18 / 19–30 / 31–42, com capturas pareadas e comparação de layout e controles, sem remover capacidades.
2. Integrar 43/46/47/48 ao formato canônico com read-only preview, migração, reversão e testes de arquivos próprios.
3. Integrar 44/45/49/50/54 à execução de jogos benignos e próprios; comparar com baseline e testar persistência.
4. Aplicar 51/52/53 e validar métricas runtime, acessibilidade e toque.
5. Integrar instrumentação, auditoria e plataforma; homologação independente nativa e física quando disponível. Não promover antes dos gates.

Branch candidata apenas; nenhuma instalação, nenhuma modificação do jogo em uso ou da main.

