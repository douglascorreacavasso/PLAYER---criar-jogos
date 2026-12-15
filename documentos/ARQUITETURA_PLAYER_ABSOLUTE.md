# PLAYER ABSOLUTE — Arquitetura de referência e plano de convergência
**15/12/2026 | Proposta de engenharia, não declaração de paridade já atingida.**  
Baseline PLAYER: 88ec6358f58f03d46d453425d4f29a3a9bbbb920. Studio Games: 0771467ae66462a76f3c0275908558b4f194f89d.

## 1. Missão e limites
Studio Games continua oficina independente e ambiente de experimentação. PLAYER deve ser produto final de autoria profissional, capaz de conduzir o ciclo completo ideia → edição → execução → teste → distribuição. Não fundir repositórios cegamente; preservar projetos, exemplos e histórico. A meta de mimetismo 100% é equivalência funcional verificável de tarefas e controles nas versões de referência, com interface própria, e não cópia de código proprietário, marca, assets ou promessa de equivalência universal. Unity/Unreal/Godot mudam continuamente; fixar versões por benchmark. "Studio Showdown" não foi identificado inequivocamente como editor nas fontes consultadas; não atribuir capacidades a ele. A comparação foi feita entre os dois repositórios reais e documentação oficial de referência.

## 2. Diagnóstico cruzado
| Área | Studio Games | PLAYER | Decisão | Pacote |
|---|---|---|---|---|
| Projeto/campanha | workspace.js: até 64 cenas, portais/tempo, undo/redo | project_store.py: ID/revisão/backup; fases e mundo separados | unificar níveis e assets, sem perder storage PLAYER | P02/P05 |
| Viewport/picking | renderer.js: WebGL, ray-triangle, profundidade e foco | mundo3d.js: Canvas isométrico, ordenação de faces; malhas em outra mesa | adotar padrão de viewport Studio como ponte; backend GPU profissional | P03/P04 |
| Gizmos/edição | transform.js, editor.js, manipulação XYZ e rotação/escala | mesas 2D/3D e malha, campos e edição separada | seleção e comandos canônicos compartilhados | P03/P06 |
| Geometria | mesh.js/solidity.js: malhas, sólidos, sweeps | malhas_core + solid_guard + swept_surface + volume_guard | comparar corpus, compartilhar representação e relatório de indeterminação | P06 |
| Física | runtime 120 Hz, terreno, bounds, sweeps; não solver geral | world3d_core 60 Hz/AABB, 2D varredura; física de rig separada | solver profissional com unidade e invariantes | P07 |
| Rig | rig.js: 17 ossos, bind OBJ, peso, IK, clipes | rig, IK, dual quaternion, capsule_collision, pose_library e timeline | aproveitar rig/contato de ambos; integrar no mundo e GLB | P08 |
| NPC | runtime: tarefa e movimento/pose ligados, A* horizontal | npc_navigation, objectives, arena; runtime de blocos não consome rig | contrato objetivo→locomoção→ação→evento, NavMesh | P09 |
| Materiais | texture-engine e renderer: mapas ativos, import sessão, auditoria; Blender | texturas_core, camadas, erosão, pincéis, conversão regional, referência | material canônico, GPU, persistência de mapas e auditoria efetiva | P11/P12 |
| Ambiente | WebGL, profundidade, point lights e partículas, sombra; bridge Blender | scene_light/optics/HDR RGBE: prévias CPU, sonda 32×16 | usar GPU/profundidade; HDRI/IBL real, reflexos e volumetria | P12 |
| Biblioteca | 10 modelos independentes + 30 cenários 3D documentados | 12 bases + 12 variantes, 32 famílias planejadas | adaptar corrida/isométrico e complementar caixas/mistério; manter bases | P14 |
| Regras | regras declarativas/FSM, clipes | blocos_run, parâmetros, mecânicas dedicadas | IR tipada, grafos, código, debugger e comportamento reutilizável | P10 |
| Mimetismo | sem pipeline equivalente evidenciado nas fontes lidas | captura, rastreio, recorte, física aparente, aprendizagem por descritor | preservar diferencial; integração real e avaliação supervisionada | P15 |
| Arquivos | workspace JSON, .blend via ponte; export XODÓ parcial | JSON, OBJ, GLB via adaptador Blender parcial, HTML jogável | manifesto neutro, assets, arquivos de projeto nativos e builds verificados | P16 |
| QA/distribuição | CI atual sucesso; provas browser anteriores; Electron candidato | CI Linux sucesso, Windows checkout falhou; Python/WebView candidato | corrigir acervo/caminhos, E2E, profiler, installer real | P01/P17 |

**Evidência de inventário:** Studio Games: 120 arquivos na árvore auditada. PLAYER: 26.012 arquivos, dos quais 25.770 em MATERIAL_BASE; 51 arquivos JS em engines/ (não 51 engines profissionais certificadas), 37 JS na raiz web, 50 arquivos na pasta tests incluindo runners. A discrepância do volume é acervo de terceiros, não indicador de qualidade. A origem e licença de cada item precisam ser auditadas. MATERIAL_BASE/INDICE.md restringe modelos externos baixados; respeitar essa regra na integração de IA.

**CI:** Studio Games run 49594809681 no commit auditado: sucesso do núcleo; run 49594610930, em 1f094ae, sucesso de prova multidimensional/atmosfera. PLAYER run 49594031922: Ubuntu executou quality_gate.py com PASS; Windows falhou no checkout antes dos testes, logs exibem Filename too long em MATERIAL_BASE/github/godotengine__godot/... . A conclusão geral foi failure. Não significa que o código Windows falhou em execução; não foi executado. A correção de checkout não substitui homologação de instalação. Fontes: https://github.com/douglascorreacavasso/Studio-Games/actions/runs/49594809681 ; https://github.com/douglascorreacavasso/Studio-Games/actions/runs/49594610930 ; https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/49594031922 .

## 3. Referenciais profissionais e paridade funcional
| Referência | Padrão a reproduzir funcionalmente | Limite e diferencial PLAYER |
|---|---|---|
| Unity | Scene/Game, Hierarchy, Inspector, Project, prefabs, editor de animação, materiais, URP/HDRP, scripting, profiling, builds | Editor próprio com espaços equivalentes; pacote de integração instalado no Unity; sem reimplementar formato proprietário ou assumir compatibilidade de scripts |
| Unreal | Level Editor, Outliner/Details, Blueprints, Material Editor, Sequencer, Niagara, world partition, GI/reflexos e empacotamento | Grafos tipados e editor cinematic/VFX próprios; plugin em engine instalada; tecnologias específicas só declaradas no backend comprovado |
| Godot | cenas/nós/recursos, 2D/3D, física, navegação, import, export e extensões | candidato prioritário a runtime profissional pela licença MIT e ferramentas de automação; escolher após prova |
| GameMaker | rooms, instâncias, sprites, tiles, paths, sequências, lógica por eventos/código | ambiente 2D dedicado com editor visual e templates; não confundir 2D com versão reduzida de 3D |
| Construct/GDevelop | layout, eventos, condições, ações, comportamentos, no-code | incorporar fluxo equivalente sobre IR própria; permitir promover a lógica para código sem perder autoria |
| Blender | malhas, UV, rig, materiais, bake, Eevee/Cycles e produção offline | ponte de arte, não runtime de jogo; reaproveitar Studio, validar saída .blend/GLB |

Documentação consultada: https://docs.unity3d.com/es/current/Manual/UnityOverview.html ; https://docs.unity.cn/6000.2/Documentation/Manual/UsingTheInspector.html ; https://docs.unity3d.com/6000.1/Documentation/Manual/srp-setting-render-pipeline-asset.html ; https://dev.epicgames.com/documentation/unreal-engine/tools-and-editors-in-unreal-engine ; https://dev.epicgames.com/documentation/unreal-engine/unreal-engines-systems-and-workflows-overview-for-unity-developers ; https://dev.epicgames.com/documentation/unreal-engine/lumen-global-illumination-and-reflections-in-unreal-engine ; https://dev.epicgames.com/documentation/unreal-engine/packaging-your-project ; https://docs.godotengine.org/en/stable/about/list_of_features.html ; https://docs.godotengine.org/en/stable/tutorials/assets_pipeline/import_process.html ; https://manual.gamemaker.io/lts/en/The_Asset_Editors/Rooms.htm ; https://www.construct.net/en/make-games/manuals/construct-3/project-primitives/events/event-sheets ; https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html . Comparação de famílias de ferramentas, não auditoria exaustiva de todas as versões/plugins. GDevelop e Blender também são referências do acervo próprio; validar documentação/versionamento específico no spike de integração.

## 4. Arquitetura-alvo: um estúdio, um documento, múltiplos motores
```mermaid
flowchart TD
 U[Shell desktop e workspaces por gênero] --> C[Comandos transacionais e undo/redo]
 A[Assistente e mimetismo autorizado] --> Q[Proposta tipada, evidências e diff]
 Q --> C
 C --> P[Projeto canônico PLAYER]
 P <--> B[Asset store, IDs, hashes, prefabs e dependências]
 P --> V[Validação estrutural, física, visual e de direitos]
 V --> IR[Compilador IR e negociação de capacidades]
 IR --> L[Runtime leve legado 1D/2D/3D]
 IR --> G[Backend Godot candidato]
 IR --> E[Adaptadores Unity e Unreal instalados]
 IR --> BL[Blender offline, bake e GLB]
 L --> T[Testes, replay e profiler]
 G --> T
 E --> T
 BL --> T
 T --> R[Build e relatório de evidência]
 T --> Q
```
A escolha é **híbrida**, não engine monolítica escrita do zero nem wrapper que abandona autoria própria. Godot é primeiro candidato profissional; Studio WebGL pode ser viewport de transição; PLAYER atual fica como prévia leve, ensino, fixtures e legado. Unity e Unreal são destinos mediante SDK/editor/licença disponíveis, não dependências obrigatórias nem código a redistribuir. Blender para fabricação de assets e render offline. Backends podem falhar ou divergir; cada adaptador deve declarar entrada/saída, versão, licença, capacidades, limite, perdas, diagnóstico e teste. Proibido trocar engine silenciosamente ou declarar shaders, física ou scripts equivalentes sem prova.

## 5. Contrato canônico proposto
`player.project/2` (nome provisório): manifest com id, schema, revisão, entryScene, profile, dependências e versões; scenes com IDs e hierarquia; entidades com transform, componentes, referências a recursos; assets por hash e ID estável; prefabs com revisão, overrides e instâncias vinculadas; materiais por canais, recipe, mapa original, UV, color space; animação com skeleton, bind, weights, clips, eventos; regras tipadas, inputs, objetivos, estados e navegação; saves e snapshots separados da autoria; build profiles e relatório. Valores desconhecidos e extensões são preservados em migração, não executados. Unidade 3D metro, Y-up e rotação quaternion no contrato; 2D pixel/unidade declarada e 1D eixo escalar. Studio usa Y na base; PLAYER usa centro para caixas: converter explicitamente `cy=baseY+height/2` para caixas sem rotação, respeitar pivot/transform em outros casos. Não fazer conversão só por nomes. Preservar original e relatório de campos sem mapeamento. Tempo em segundos e tick fixo configurado (60/120 Hz atuais são divergentes). Não converter por simples reamostragem sem medir eventos e contatos.

Estrutura de projeto proposta:
```
MyGame/
  project.player.json
  scenes/*.scene.json
  prefabs/*.prefab.json
  assets/index.json
  assets/sha256/<hash>
  graphs/*.graph.json
  animation/*.clip.json
  profiles/*.build.json
  evidence/manifest.json
  builds/   # gerados, não fonte
  cache/    # descartável
```
Documentos autorais pequenos; blobs binários em assets, originais e derivados com vínculo. Nenhum novo PNG gigante duplicado por cada célula. Cache GPU/estado de execução separados. API de comando `{id,kind,expectedRevision,target,params}` → `{ok,newRevision,diff,diagnostics}`. Job de engine `{backend,version,capabilities,inputHashes,seed,budget}` → relatório e arquivos com hash. Nunca aceitar programa arbitrário de projeto importado como tarefa executável. IA produz plano/diff, executa somente comandos registrados, mostra preview e rollback.

## 6. Ambientes de autoria (layouts, não cópias de aplicações)
Shell profissional: topo projeto/build/play/pause/step; esquerda hierarquia e cenas; centro viewport multi-view e Game; direita inspector contextual; inferior assets, timeline, console, profiler, problemas. Docking livre, workspace persistente, seleção compartilhada, edição em lotes, atalhos configuráveis, acessibilidade. Modo Aula opera em cópia isolada. Modo iniciante usa assistente, templates e no-code; profissional expõe parâmetros; modo especialista oferece código, shaders e profiler. Todos editam o mesmo documento.
| Ambiente | Ferramentas específicas |
|---|---|
| Linha/ritmo | timeline de pulsos, triggers escalares, tempo, replay |
| 2D pixel/plataforma | sprite editor, tilesets, layers, autotile, atlas, física 2D, câmera e parallax |
| 2.5D/isométrico | grid/alturas, ordenação, projeção, rampas e navegação |
| 3D | perspectiva/ortográfica, gizmos, terreno, mesh, materiais, câmeras, navmesh |
| Voxel/sandbox | chunks, edição volumétrica, instâncias, occlusion e streaming |
| Puzzle/mecânico | engrenagens/juntas, cordas, circuitos, grafo de dependência, prova de solução |
| RPG/narrativa | diálogo, quests, inventário, estados e mapa |
| Corrida/arcade | pistas, checkpoints, controles, ondas, balanceamento |
| Estratégia/simulação | grid/navmesh, recursos, economia, unidades e simulação temporal |
| Cinematográfico | storyboard, tracks de câmera/luz/áudio, keyframes, render offline |
| XR/multiplayer (fase futura) | inputs, sessões, replicação e métricas próprias |
A biblioteca deve abrir a base real, permitir jogar, duplicar independentemente ou instanciar prefab, editar por ferramentas e comandos textuais e exportar. As 32 famílias anteriores seguem backlog; não equivalem a 32 engines concluídas.

## 7. Níveis gráficos e física
Separar estilo, dimensão, complexidade mecânica C1–C5, material N1–N10 e nível do ambiente/backend. Manter intenção e efetivo separados, por objeto/região. N1 cor plana; N2 diffuse; N3 tiling/mips/lightmaps; N4 normal/height/sombra; N5 PBR e iluminação localizada; N6 microdetalhes/VFX; N7 camadas e reflexos locais; N8 displacement/IBL; N9 referência real, GI e streaming; N10 produção cinematográfica/path tracing (offline quando necessário). N8/9/10 não podem ser aprovados pela escolha do número, pelo upscale ou por prévia 32×32. PBR deve separar albedo sRGB, mapas de dados lineares, tangentes, roughness, metal e emissão. Mapas de altura 16 bits, compressão GPU e mipmaps apropriados; manter originais. Textura observada sob iluminação não é albedo confirmado. Reconstrução multiimagem com confiança, correção, referência, licença, validação. Comparação em mesma câmera/mesh/luz com referência profissional, mapas efetivamente ativos, orçamento CPU/GPU/VRAM, silhueta e invariantes físicas. Não alterar collider por efeito visual; displacement físico é uma edição geométrica distinta que exige validação.

Sólidos, cascas, sensores, corpos deformáveis, proxies e cavidades têm classes explícitas. Contato permitido; interpenetração indevida bloqueada ou resolvida. Broadphase + narrowphase + CCD adequado. Resultado livre/bloqueado/indeterminado; indeterminado impede homologação. Mesmo collider/transform nos editores, animação e runtime. Rig com limites, pesos normalizados, IK e retargeting; ações de NPC somente disparam evento se pré-condição confirmada.

## 8. Formatos e provas de produção
| Destino | Saída pretendida | Gate |
|---|---|---|
| PLAYER | projeto canônico + pacote de assets + manifest | round-trip sem perda silenciosa |
| 3D intercâmbio | GLB/glTF 2.0, OBJ auxiliar, USD em etapa posterior | validador, reimportar mesh/UV/skin/animation; não contém toda lógica de jogo |
| Materiais | PNG/TIFF/EXR, height 16-bit, KTX2 quando aplicável, receitas | mapas, resolução e color space verificados |
| Arte offline | .blend + renders + bake | abrir em Blender instalado e verificar arquivos |
| Godot | project.godot, .tscn/.tres, scripts e export presets | importar/rodar/exportar no editor/CLI real |
| Unity | projeto com Assets/Packages/ProjectSettings, bridge C# via Editor API; unitypackage quando aplicável | abrir em Unity versionado, importar, jogar, build; preservar GUIDs; não fabricar binários proprietários |
| Unreal | .uproject + plugin/importador + assets criados pelo editor | editor instalado gera .uasset/.umap, cook/package executado; não prometer conversão automática de Blueprint |
| Distribuição | HTML, builds Win/Linux/macOS/mobile por perfil | executar em host limpo, dependências e assinatura quando exigida |
| Consoles | somente SDK autorizado e acordo específico | certificação externa, sem promessa antecipada |
Toda entrega tem hashes, licenças, versão de toolchain, lista de dependências, logs, compatibilidade, evidência de execução e perdas autorizadas. Não confundir arquivo de projeto, asset, build e instalador.

## 9. Plano de desenvolvimento (108 tarefas propostas em 18 pacotes)
Este plano amplia os 96 itens existentes (A–J), sem declarar concluídos nem apagar suas evidências. A matriz machine-readable contém dependências e critérios; cada tarefa será refinada em issue/commit após baseline. Prioridade P0 bloqueadores; P1 fluxo profissional; P2 expansão; P3 pesquisa. Nenhum prazo estimado sem perfil e protótipo.
### P01 — Governança e portabilidade (P0)
Dependências: nenhuma.
- P01.01: inventário de capacidades por versão.
- P01.02: separar acervo de pesquisa do produto via manifesto e checkout seletivo.
- P01.03: corrigir CI Windows e Linux.
- P01.04: auditoria de licenças/SBOM e dependências fixadas.
- P01.05: testes E2E reais e artefatos de evidência.
- P01.06: release gate, rollback e histórico.
**Gate:** CI nos dois sistemas; zero falhas bloqueadoras; acervo preservado.

### P02 — Contrato canônico do projeto (P0)
Dependências: P01.
- P02.01: schema versionado e migrations PLAYER/Studio.
- P02.02: UUIDs, cenas, entidades, componentes e referências estáveis.
- P02.03: sistema de unidades, eixos, pivôs e tempo.
- P02.04: comandos atômicos, undo/redo e revisão otimista.
- P02.05: assets externos com hash, dependências e licença.
- P02.06: recovery e round-trip com campos desconhecidos preservados.
**Gate:** abrir, migrar, editar, desfazer, salvar e reabrir sem perdas silenciosas.

### P03 — Editor profissional compartilhado (P0)
Dependências: P02.
- P03.01: docking, layouts persistentes e atalhos.
- P03.02: hierarquia e inspector multi-seleção.
- P03.03: viewport 2D/3D com picking, gizmos e snapping.
- P03.04: navegação, câmera, isolamento e overlays.
- P03.05: asset browser, busca, dependências e prefabs vinculados.
- P03.06: timeline, consola, play/pause/step e estado autoral isolado.
**Gate:** uma seleção e uma transação atualizam todas as bancadas; runtime não altera original.

### P04 — Backends e compilador de projetos (P0)
Dependências: P02.
- P04.01: IR tipada e catálogo de capacidades.
- P04.02: adaptador legado PLAYER.
- P04.03: adaptador Studio Games com relatório de perdas.
- P04.04: spike Godot instalado e export real.
- P04.05: API de backend com negociação de recursos e diagnósticos.
- P04.06: comparação semântica e política de downgrade explícito.
**Gate:** mesma cena de referência abre e joga em backend leve e Godot; reimport validado.

### P05 — Mundos e fases (P1)
Dependências: P03, P04.
- P05.01: 1D e tilemaps 2D com layers.
- P05.02: 2.5D/isométrico com ordenação e alturas.
- P05.03: 3D e voxel com terreno e entidades.
- P05.04: campanhas, portais e streaming de regiões.
- P05.05: prefabs, variações, instâncias e edição de grupo.
- P05.06: procedural generation e testes de solução.
**Gate:** campanha de três cenas com inventário persistente, sem duplicação de recursos.

### P06 — Geometria e sólidos (P1)
Dependências: P02, P04.
- P06.01: malha indexada comum e UV/UV1.
- P06.02: topologia/manifold, espessura e cavidades.
- P06.03: BVH e narrow phase com CCD.
- P06.04: extrusão, chanfro, booleanas e retopologia.
- P06.05: LOD, baking high-low e erro geométrico.
- P06.06: colisores compostos e validação de trajeto.
**Gate:** fixtures de contato, cavidade, cruzamento e rotação com triestado; sem falsear aprovação.

### P07 — Física profissional (P1)
Dependências: P04, P06.
- P07.01: solver 2D/3D e camadas de colisão.
- P07.02: massa, inércia, atrito e restituição.
- P07.03: juntas, engrenagens, polias e cabos.
- P07.04: controladores, veículos e plataformas móveis.
- P07.05: tecido, fluidos e destruição por módulos.
- P07.06: replay e stress de pilhas, CCD e repouso.
**Gate:** cenários analíticos e testes de estabilidade em runtime real.

### P08 — Personagens e animação (P1)
Dependências: P06, P07.
- P08.01: import GLB e esqueletos arbitrários.
- P08.02: auto-fit de rig, pesos e pintura por região.
- P08.03: IK/FK, limites, retargeting e DQ.
- P08.04: biblioteca de movimentos com proveniência e timeline.
- P08.05: blend tree, root motion e eventos.
- P08.06: face, mãos, roupas, equipamento e testes de deformação.
**Gate:** corpo importado caminha, manipula item e exporta skin/clipes reabertos.

### P09 — NPC e IA de jogo (P1)
Dependências: P07, P08.
- P09.01: sensores de percepção, memória e estado.
- P09.02: NavMesh e navegação por dimensão/altura.
- P09.03: objetivos, pré-requisitos e ações declarativas.
- P09.04: árvores de comportamento, FSM e utilidade.
- P09.05: coordenação, reserva de itens, falhas e replanejamento.
- P09.06: debug visual, replay e testes de objetivos.
**Gate:** NPC coleta item sem atravessar sólidos; alvo impossível retorna falha explícita.

### P10 — Programação e regras (P1)
Dependências: P03, P04.
- P10.01: event sheets e comportamentos reutilizáveis.
- P10.02: grafo de nós tipado e validação de ciclos.
- P10.03: editor de código e completions por backend.
- P10.04: debugger, breakpoints e watch.
- P10.05: eventos, inventário, missões, saves e diálogos.
- P10.06: plugins versionados e sandbox de código importado.
**Gate:** mesma regra em UI, IR e runtime; erros localizados; nenhuma execução automática não autorizada.

### P11 — Arte, texturas e materiais (P1)
Dependências: P04, P06.
- P11.01: unificar receitas PLAYER/Studio e mapas externos.
- P11.02: editor procedural por nós e pintura multicamada.
- P11.03: normal, height 16-bit, AO e baking.
- P11.04: biblioteca CC0/autorizada e geração 4K/8K em jobs.
- P11.05: UV, triplanar, UDIM, compressão e streaming.
- P11.06: conversão regional N1–N10 com preservação do original.
**Gate:** mapas persistentes com hash, canais, resolução real e comparação em mesma geometria.

### P12 — Renderização e atmosfera (P1)
Dependências: P04, P11.
- P12.01: viewport GPU com z-buffer, PBR e color space.
- P12.02: luzes e sombras reais por pixel.
- P12.03: reflexos, HDRI e IBL.
- P12.04: GI, volumetria, partículas e pós-processamento.
- P12.05: qualidade N1–N10 efetiva por região e backend.
- P12.06: render offline Blender e benchmark cena/câmera idênticas.
**Gate:** provas visuais e métricas por nível; N9/N10 só promovidos com tecnologia ativa.

### P13 — Áudio, UI e cinematografia (P2)
Dependências: P03, P10.
- P13.01: sprite/font/atlas e editor responsivo HUD.
- P13.02: acessibilidade, input remapping e localização.
- P13.03: mixagem buses, efeitos e áudio espacial.
- P13.04: integração de recursos sonoros autorizados.
- P13.05: timeline cinematográfica, câmera e sequências.
- P13.06: eventos de UI, áudio e cutscenes reproduzíveis.
**Gate:** UI em várias resoluções e dispositivos; áudio sincronizado; legendas e opções acessíveis.

### P14 — Bibliotecas de gênero (P2)
Dependências: P05, P07, P10.
- P14.01: arcade, ritmo e plataforma 1D/2D.
- P14.02: puzzles, engrenagens, cartas e tabuleiro.
- P14.03: corrida, nave, física e aventura.
- P14.04: RPG, metroidvania e sobrevivência.
- P14.05: economia, estratégia, sandbox e mundo aberto.
- P14.06: editor específico, dificuldades e modelos de referência.
**Gate:** cada uma das 32 famílias tem base editável, vitória/derrota, export e teste de gênero.

### P15 — Mimetismo e IA de criação (P2)
Dependências: P02, P10, P11, P12.
- P15.01: integração autorizada OTA/CROTA/VOTRA/GRAVA-TELA.
- P15.02: observação de ferramentas por tarefa e equivalência funcional.
- P15.03: segmentação, OCR, tracking e hipóteses de mecânica.
- P15.04: reconstrução inversa multi-imagem e referências de alta resolução.
- P15.05: comandos de IA com diff, plano, limites e confirmação.
- P15.06: memória de erros, conjunto de treino/validação e revisão humana.
**Gate:** observação autorizada vira recurso editável; incertezas e licenças ficam rastreáveis.

### P16 — Arquivos profissionais e distribuição (P2)
Dependências: P04, P08, P11, P14.
- P16.01: GLB/glTF 2.0, PNG/TIFF/EXR e áudio.
- P16.02: projeto Godot e builds nativas validados.
- P16.03: adaptador Unity Editor package + projeto editável.
- P16.04: adaptador Unreal plugin/import/cook/package.
- P16.05: HTML/Web, Windows, Linux, macOS e mobile.
- P16.06: manifesto build, hashes, licenças, símbolos e reabertura.
**Gate:** projeto e executável testados no host real; funções não mapeadas bloqueiam ou são aprovadas como perda.

### P17 — Produção em equipe e performance (P2)
Dependências: P02, P04, P12.
- P17.01: versionamento Git/LFS de assets e conflitos.
- P17.02: cache de importação e jobs canceláveis.
- P17.03: profiler CPU/GPU/VRAM e frame debugger.
- P17.04: testes replay, fuzz e carga com budgets.
- P17.05: multiplayer autoritativo e sincronização por módulo.
- P17.06: diagnóstico, logs, crash recovery e CI de build.
**Gate:** baseline em máquinas declaradas, relatórios p50/p95, memória e build reproduzível quando suportado.

### P18 — Extensões avançadas (P3)
Dependências: P14, P15, P16, P17.
- P18.01: rede de plugins e SDK público.
- P18.02: VR/AR/XR e controles específicos.
- P18.03: backend adicionais por evidência e licença.
- P18.04: render profissional adicional e integração OpenUSD.
- P18.05: consoles somente com SDK/licença autorizados.
- P18.06: produção, documentação e certificação por plataforma.
**Gate:** nenhum destino anunciado antes de prova, permissões e teste específico.

## 10. Sequência e critérios para declarar superioridade
Primeira fatia vertical: (1) migrar uma cena Studio sem perda silenciosa e uma base PLAYER sem regressão; (2) selecionar e mover sólido em viewport GPU; (3) importar personagem GLB, material real e clipe; (4) NPC busca objeto, evita obstáculos e executa ação; (5) salvar/reabrir, gerar projeto Godot, abrir e jogar fora do PLAYER; (6) exportar build nativa e capturar evidência. Em paralelo manter um jogo 2D e 1D no runtime leve, executar mesmos gates de autoria. Depois completar uma campanha e backend Unity/Unreal. Cada backend tem matriz de capacidades, não promessa de traduzir qualquer script.

Para cada função dos editores externos registrar versão, operação, input, ações, saída, restrições, cenário de erro, equivalente PLAYER, diferenças e prova. Estados: ausente, experimental, parcial, implementado, validado, homologado. Não usar nota global arbitrária. Paridade de 100% significa todos os casos **do catálogo congelado** aprovados (não todas as ferramentas presentes e futuras). Superioridade precisa de benchmark comparável: tempo e ações para mesma tarefa, taxa de sucesso, qualidade visual, estabilidade, memória, FPS p50/p95, reimportação e completude de build. Propostas de metas, não medições: 60 FPS a 1080p para cena de referência leve em máquina declarada; editor interativo com jobs assíncronos e canceláveis; nenhuma perda de alterações confirmadas; nenhum P0 aberto; zero penetrações acima da tolerância nos casos certificados; comparação visual com revisão humana. Usar hardware real do usuário para medir GPU, não inferir pelo nome do nível. Não afirmar AAA, "100%" ou superioridade antes da homologação.

## 11. Fontes próprias fixadas
Studio: https://github.com/douglascorreacavasso/Studio-Games/tree/0771467ae66462a76f3c0275908558b4f194f89d — README, docs/ARQUITETURA.md (histórico), docs/PLANO_DIRETOR.md, docs/MUNDOS_E_ATMOSFERA.md, docs/TEXTURAS_10_NIVEIS.md, src/workspace.js, src/renderer.js, src/runtime.js, src/rig.js, src/templates.js, src/texture-engine.js, scripts/blender_bridge.py, package.json. PLAYER: https://github.com/douglascorreacavasso/PLAYER---criar-jogos/tree/88ec6358f58f03d46d453425d4f29a3a9bbbb920 — documentos/PLANO_DIRETOR_PLAYER.md, PROGRAMA_V1/web/engines/world3d_core.js, game_export.js, scene_light.js, scene_optics.js, texture_reference.js, inverse_material.js, hdr_environment.js, mundo3d.js, qualidade_regional_mesa.js, tests/quality_gate.py, MATERIAL_BASE/INDICE.md e árvore. A inspeção de fontes e logs não é benchmark visual completo nem prova de todos os módulos. Studio README e arquitetura histórica têm limitações antigas; os módulos atuais e os relatórios mais recentes foram priorizados.
