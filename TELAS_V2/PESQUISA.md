# PLAYER · Criador de Jogos — pesquisa para o desenho V2

*Claude, 16/11/2026. Busca na internet feita nesta conversa (WebSearch). Cada item diz o que eu tirei dali para o desenho. Onde a fonte é fraca (vendedor, blog), aviso.*

**Limite honesto:** a cota de buscas da rodada (compartilhada entre os agentes que trabalharam ao mesmo tempo) acabou depois de 12 buscas. Por isso faltaram duas buscas que eu queria fazer: (a) jurisprudência sobre clonar jogos (direito autoral da mecânica × da aparência) e (b) comparação de motores web (Phaser, three.js, Babylon.js, PlayCanvas). O desenho trata esses dois pontos de forma conservadora e eles ficam listados como buracos.

## 1. Concorrentes e ferramentas de criação de jogos

| Fonte | O que aprendi | Onde entrou no desenho |
|---|---|---|
| [GDevelop — página de recursos](https://gdevelop.io/features) | Eventos “se/então” com condições e ações, mais de cem comportamentos prontos para pôr nos objetos, extensões que acrescentam comportamentos, ações e expressões. | Kits por gênero (tela 09) acrescentam blocos e comportamentos do mesmo jeito; meta de 24 ferramentas só no kit Plataforma. |
| [GDevelop — Wikipédia](https://en.wikipedia.org/wiki/GDevelop) | Motor aberto, sem código, 2D/3D, exporta para web, celular e PC. | Exportador GDevelop como destino opcional, com versão-alvo fixa (tela 11). |
| [Construct vs GDevelop (Cinevva, 2026)](https://app.cinevva.com/guides/construct-vs-gdevelop) | Diz que o GDevelop 5.6 (dez/2025) ganhou editor 3D em tempo real. *Fonte de terceiro; não conferi nas notas oficiais.* | Confirma que um criador “basicão” hoje precisa ter área 3D (tela 08). |
| [Construct — comportamento Plataforma (manual)](https://construct.net/en/construct-2/manuals/construct-2/behavior-reference/platform) | O comportamento pronto de plataforma já cobre rampas, plataformas móveis, atravessáveis e gravidade em qualquer ângulo; tem ação “mudar força do pulo”. | Lista de ferramentas do kit Plataforma; predefinições de física em vez de números soltos. |
| [Construct — fórum: força de pulo única](https://construct.net/en/forum/construct-2/general-discussion-17/different-jump-strengths-114862) | O comportamento tem uma força de pulo só, usada também no pulo duplo; usuários pedem fórmula altura→força (força = 2H/T, gravidade = 2H/T²). | Ferramenta “Medir pulo” e o robô de teste trabalham com altura e tempo, não com força bruta. |
| [Construct — aviso: mudança na plataforma r338+](https://www.construct.net/en/forum/construct-3/general-discussion-7/psa-platform-behavior-change-176446) | Mudança de versão fez o pulo duplo ficar mais alto em taxas comuns de quadros; projetos antigos precisaram ser retestados. | Formato próprio versionado e migração explícita com teste antes/depois (tela 15). |
| [Unity Visual Scripting (antigo Bolt)](https://unity.com/products/unity-visual-scripting) | Grafo de nós que mostra valores e destaca o nó que está rodando durante o Jogar. | Registro de eventos ao vivo no Testar e destaque do objeto ao passar o mouse na frase do evento (telas 07 e 10). |
| [Roblox — AMA de criadores, jan/2025](https://devforum.roblox.com/t/creator-ama-2024-recap-with-nick-and-greg-january-30-2025/3429243/199) | O Roblox disse que não prioriza programação visual oficial; aposta em deixar o Luau mais fácil. | Mostra a lacuna: blocos estilo Scratch para jogos completos continuam raros fora do mundo infantil. |
| [Bitsy — alternativas (AlternativeTo)](https://alternativeto.net/software/bitsy) | Ferramentas pequenas e restritas por gênero (andar e conversar). | Ideia de kits pequenos e fechados por gênero, que somem quando não usados. |
| [Summer Engine vs RPG Maker MZ](https://www.summerengine.com/summer-vs-rpg-maker) | RPG Maker MZ é a referência de ferramenta de um gênero só (RPG/aventura, por turnos). *Página de concorrente; peso menor.* | Kit RPG com mapa em ladrilhos, diálogo, inventário, combate por turno. |
| [Tiled — visão geral (GameFromScratch)](https://gamefromscratch.com/a-quick-look-at-tiled-an-open-source-2d-level-editor/) | Editor de mapas aberto; formato TMX/JSON com várias camadas, vários conjuntos de ladrilhos e propriedades livres; muitos motores leem direto. | Tiled entra como formato de importação (tela 03). |

## 2. Blocos estilo Scratch

| Fonte | O que aprendi | Onde entrou |
|---|---|---|
| [Scratch + Google = nova geração de blocos (MIT Media Lab)](https://medium.com/mit-media-lab/5f377ec9ff0) | Scratch Blocks nasceu do Blockly do Google com a equipe do Scratch (2016); roda só no cliente, sem servidor. | Editor de blocos local, offline, dentro do programa (tela 07). |
| [scratch-blocks — wiki no GitHub](https://github.com/LLK/scratch-blocks/wiki) | Diferente do Blockly, não gera código: os blocos rodam numa máquina virtual própria. | Os blocos do PLAYER rodam no motor de eventos com ordem fixa; “Ver como texto” é só leitura. |

## 3. Física, sensação de pulo e jogabilidade

| Fonte | O que aprendi | Onde entrou |
|---|---|---|
| [Glenn Fiedler — Fix Your Timestep!](https://gafferongames.com/post/fix_your_timestep/) | Simular com passo constante (ex.: 1/60 s), acumulando o tempo da tela e interpolando o desenho. | Física com passo fixo de 60 Hz em 2D e 3D; pulo igual em telas de 60/90/120/144 Hz (tela 10). |
| [Bevy — física em passo fixo](https://bevy.org/examples-webgpu/movement/physics-in-fixed-timestep/) | Exemplo moderno do mesmo método, com interpolação entre os dois últimos estados. | Idem. |
| [GameSpot — desenvolvedora do Celeste explica a sensação](https://www.gamespot.com/articles/celeste-dev-explains-how-they-made-their-game-feel/1100-6474775/) | Tempo de coiote é o primeiro dos truques de perdão do Celeste. | Verbete da base (tela 12) e lição 3 do professor (tela 13). |
| [Celeste & Forgiveness (Maddy Thorson)](https://maddymakesgames.com/articles/celeste_and_forgiveness/) | Pulo guardado antes de pousar e outros perdões. | Bloco “guardar pulo por 0,1 s” no kit Plataforma. |
| [Godot: tempo de coiote e pulo guardado](https://uhiyama-lab.com/en/notes/godot/jump-feel-coyote-time-buffer/) | Dois cronômetros simples; exemplo com 0,1 s. | Valores padrão do kit (0,1 s), ajustáveis. |
| [MarioGPT (arXiv 2302.05981)](https://arxiv.org/pdf/2302.05981) | Jogabilidade de fase gerada medida com o agente A* de Baumgarten; alerta que caminho A* simples ignora gravidade. | Robô de teste que simula o pulo real, não só caminho (telas 02, 06, 10). |
| [Morai Maker — jogo automático na cocriação (arXiv 1911.09219)](https://arxiv.org/pdf/1911.09219) | Verificação de alcance A* ajuda o desenhista, mas não basta para dificuldade; juntaram com agente que joga. | Duas camadas: arcos de alcance no editor + robô que joga do início ao fim. |
| [Beukman, James e Cleghorn (arXiv 2201.10334)](https://arxiv.org/abs/2201.10334v2) | Comportamento do agente A* mede dificuldade (quanto da árvore explora) e diversidade. | “Menor folga de pulo” e tempo do robô como medida de dificuldade. |
| [Mawhorter e Mateas 2010 — geração por extensão regulada](https://www.cs.hmc.edu/~pmawhorter/research/papers/procedural_level_generation_using_occupancy_regulated_extension-Mawhorter_Mateas-2010.pdf) | Rastrear o alcance durante a construção garante fase jogável. | Rabisco → fase só libera com início, chegada e alcance conferidos. |

## 4. Aprender um jogo observando (escanear e clonar)

| Fonte | O que aprendi | Onde entrou |
|---|---|---|
| [Pixels2Play (arXiv 2508.14295)](https://arxiv.org/html/2508.14295v1) | Modelos que jogam a partir dos pixels são treinados por clonagem de comportamento com jogadas humanas instrumentadas. | Referência apenas: o PLAYER não baixa modelo; ele mede física e regras por geometria e pede apontamentos do doug. |
| [Codificadores visuais para imitação em jogos (arXiv 2312.02312)](https://ar5iv.labs.arxiv.org/html/2312.02312) | Aprender de tela custa caro e depende de muitos dados. | Justifica o caminho leve: reduzir para 640×400, separar por movimento e cor, medir trajetórias. |
| [Clonagem de comportamento no VizDoom (arXiv 2401.03993)](https://ar5iv.labs.arxiv.org/html/2401.03993) | Agentes que copiam ações a partir da tela não chegam ao humano e confundem causa (copiam a tecla anterior). | Cada regra achada é hipótese com confiança, confirmada por apontamento; nada vira “causa” sem prova. |

## 5. Conhecimento de jogos (base)

| Fonte | O que aprendi | Onde entrou |
|---|---|---|
| [Enciclopédia de gêneros (Game Bootcamp)](https://seanking11.github.io/gamebootcamp/genres) | 37 gêneros, cada um com traço definidor, mecânica central e jogos marco. | “37 catalogados” na base (tela 12). |
| [Game Design Patterns (Björk, Lundgren, Holopainen)](https://www.cp.eng.chula.ac.th/~vishnu/gameResearch/design/game-design-patterns.pdf) | Mais de 200 padrões de desenho de jogo; mecânicas são o ponto de partida para definir gênero. | Seção “Padrões de desenho de jogo” da base; nó gênero → mecânica no grafo. |
| [GameRefinery — nova taxonomia de gêneros](https://gamerefinery.com/new-genre-taxonomy-and-why-we-need-it) | Hierarquia categoria → gênero → subgênero separando núcleo do jogo, metajogo e mecânicas definidoras. | Kits combináveis (puzzle + RPG); estrutura do grafo por camadas. |

## 6. Recursos, licenças e publicação

| Fonte | O que aprendi | Onde entrou |
|---|---|---|
| [OpenGameArt — pacote Kenney (CC0)](https://opengameart.org/content/pixel-shmup) | Pacotes do Kenney são CC0; o resto do site mistura CC0, CC-BY, CC-BY-SA, GPL. | Biblioteca com licença por item e tela de créditos na exportação. |
| [Guia de licença dos assets Kenney](https://licenseorg.com/guide/3d-assets/kenney-assets) | Crédito ao Kenney é opcional. | Modelo kart_basico.glb CC0 no exemplo 3D. |
| [Google Play — requisito de teste para contas novas](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en) | Conta pessoal criada após 13/11/2023: teste fechado com 12 testadores por 14 dias seguidos antes de pedir produção. | Lista de exigências na exportação Android (tela 11). |
| [Android Authority — de 20 para 12 testadores](https://www.androidauthority.com/google-play-app-testing-requirement-3510580) | A exigência já mudou (20 → 12): ela muda com o tempo. | A lista é marcada como “confira o ano”; Android precisa de internet. |
| [Godot — compilar para Android (4.4)](https://docs.godotengine.org/en/4.4/contributing/development/compiling/compiling_for_android.html) | Modelos de exportação precisam ser da mesma versão do editor. | Pacote de exportação congelado e anotado por versão. |
| [Fórum Godot — Android 14 e minSDK](https://forum.godotengine.org/t/how-to-export-to-android-14-in-godot-4-2/76020) | Android 14 exigiu minSDK 23, e o Godot 4.2 usava 21. | Conferência do “nível mínimo de Android exigido no ano” antes de exportar. |

## 7. Dados do mercado brasileiro

| Fonte | O que aprendi |
|---|---|
| [Abragames — pesquisa da indústria 2023 (PDF)](https://brazilgames.org/wp-content/uploads/2025/03/2023-relatorio-final-v4.3.3-ENG.pdf) | 1.042 estúdios, 13.225 pessoas, receita estimada de US$ 251,6 milhões; números aproximados porque é fácil abrir e fechar estúdio. |
| [PocketGamer.biz — setor brasileiro cresce em 2023](https://www.pocketgamer.biz/brazilian-gaming-sector-achieves-impressive-32-growth-in-2023) | Confirma o crescimento e a concentração em SP, RJ e RS. |

## O que a pesquisa mudou em relação ao desenho antigo
1. O antigo dizia “formato compatível com GDevelop/Godot”. A pesquisa mostrou que esses formatos e até o comportamento do pulo mudam entre versões. O novo usa formato próprio versionado e exportadores com versão fixa.
2. O antigo não definia “jogável”. Os artigos de geração de fases usam agente que joga; o novo tem robô de teste com a física real.
3. O antigo não tinha escanear/clonar. Os estudos de aprender pela tela mostram que modelo grande é caro e confunde causa; o novo mede pela geometria e usa os apontamentos do doug como professor.
4. Google Play e Godot mostram que exportar para Android muda todo ano; o novo trata Android como etapa pesada, com fila e lista de exigências.
