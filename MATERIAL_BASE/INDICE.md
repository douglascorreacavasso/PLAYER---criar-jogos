# PLAYER — criar jogos — material de base

Pasta do programa: `E:\PROJETOS NERAEL\17 - PLAYER`

Regras: só licença livre; copyleft (GPL, AGPL, LGPL, MPL) só como referência ou mantendo a mesma licença; antes de baixar, conferir vírus;
nenhum modelo de IA baixado entra no programa; o que for baixado fica nesta pasta, no E:.

## 1. Já pesquisado antes (links das pesquisas no E:)

| Link | Do que se trata | Arquivo |
|---|---|---|
| https://github.com/4ian/GDevelop | [GDevelop]( – motor de jogos 2D/3D/multijogador sem código, MIT; exporta para web, celular e PC. Melhor base para o "bas | DESENHO.md |
| https://github.com/godotengine/godot | [Godot]( – motor aberto (MIT) para jogos 2D e 3D profissionais.
 | DESENHO.md |
| https://gamefromscratch.com/flowkit-visual-programming-language-for-godot/ | [FlowKit para Godot]( – programação visual por eventos dentro do Godot (novo, ainda incompleto).
 | DESENHO.md |
| https://github.com/htdt/godogen | [htdt/godogen]( – gera jogos de forma autônoma para Godot, Bevy, Babylon.js e three.js a partir de pedidos.
 | DESENHO.md |
| https://gdevelop.io/features | [GDevelop — página de recursos]( / Eventos “se/então” com condições e ações, mais de cem comportamentos prontos para pôr | TELAS_V2\PESQUISA.md |
| https://en.wikipedia.org/wiki/GDevelop | [GDevelop — Wikipédia]( / Motor aberto, sem código, 2D/3D, exporta para web, celular e PC. / Exportador GDevelop como de | TELAS_V2\PESQUISA.md |
| https://app.cinevva.com/guides/construct-vs-gdevelop | [Construct vs GDevelop (Cinevva, 2026)]( / Diz que o GDevelop 5.6 (dez/2025) ganhou editor 3D em tempo real. *Fonte de t | TELAS_V2\PESQUISA.md |
| https://construct.net/en/construct-2/manuals/construct-2/behavior-reference/platform | [Construct — comportamento Plataforma (manual)]( / O comportamento pronto de plataforma já cobre rampas, plataformas móv | TELAS_V2\PESQUISA.md |
| https://construct.net/en/forum/construct-2/general-discussion-17/different-jump-strengths-114862 | [Construct — fórum: força de pulo única]( / O comportamento tem uma força de pulo só, usada também no pulo duplo; usuári | TELAS_V2\PESQUISA.md |
| https://www.construct.net/en/forum/construct-3/general-discussion-7/psa-platform-behavior-change-176446 | [Construct — aviso: mudança na plataforma r338+]( / Mudança de versão fez o pulo duplo ficar mais alto em taxas comuns d | TELAS_V2\PESQUISA.md |
| https://unity.com/products/unity-visual-scripting | [Unity Visual Scripting (antigo Bolt)]( / Grafo de nós que mostra valores e destaca o nó que está rodando durante o Joga | TELAS_V2\PESQUISA.md |
| https://devforum.roblox.com/t/creator-ama-2024-recap-with-nick-and-greg-january-30-2025/3429243/199 | [Roblox — AMA de criadores, jan/2025]( / O Roblox disse que não prioriza programação visual oficial; aposta em deixar o  | TELAS_V2\PESQUISA.md |
| https://alternativeto.net/software/bitsy | [Bitsy — alternativas (AlternativeTo)]( / Ferramentas pequenas e restritas por gênero (andar e conversar). / Ideia de ki | TELAS_V2\PESQUISA.md |
| https://www.summerengine.com/summer-vs-rpg-maker | [Summer Engine vs RPG Maker MZ]( / RPG Maker MZ é a referência de ferramenta de um gênero só (RPG/aventura, por turnos). | TELAS_V2\PESQUISA.md |
| https://gamefromscratch.com/a-quick-look-at-tiled-an-open-source-2d-level-editor/ | [Tiled — visão geral (GameFromScratch)]( / Editor de mapas aberto; formato TMX/JSON com várias camadas, vários conjuntos | TELAS_V2\PESQUISA.md |
| https://medium.com/mit-media-lab/5f377ec9ff0 | [Scratch + Google = nova geração de blocos (MIT Media Lab)]( / Scratch Blocks nasceu do Blockly do Google com a equipe d | TELAS_V2\PESQUISA.md |
| https://github.com/LLK/scratch-blocks/wiki | [scratch-blocks — wiki no GitHub]( / Diferente do Blockly, não gera código: os blocos rodam numa máquina virtual própria | TELAS_V2\PESQUISA.md |
| https://gafferongames.com/post/fix_your_timestep/ | [Glenn Fiedler — Fix Your Timestep!]( / Simular com passo constante (ex.: 1/60 s), acumulando o tempo da tela e interpol | TELAS_V2\PESQUISA.md |
| https://bevy.org/examples-webgpu/movement/physics-in-fixed-timestep/ | [Bevy — física em passo fixo]( / Exemplo moderno do mesmo método, com interpolação entre os dois últimos estados. / Idem | TELAS_V2\PESQUISA.md |
| https://www.gamespot.com/articles/celeste-dev-explains-how-they-made-their-game-feel/1100-6474775/ | [GameSpot — desenvolvedora do Celeste explica a sensação]( / Tempo de coiote é o primeiro dos truques de perdão do Celes | TELAS_V2\PESQUISA.md |
| https://maddymakesgames.com/articles/celeste_and_forgiveness/ | [Celeste & Forgiveness (Maddy Thorson)]( / Pulo guardado antes de pousar e outros perdões. / Bloco “guardar pulo por 0,1 | TELAS_V2\PESQUISA.md |
| https://uhiyama-lab.com/en/notes/godot/jump-feel-coyote-time-buffer/ | [Godot: tempo de coiote e pulo guardado]( / Dois cronômetros simples; exemplo com 0,1 s. / Valores padrão do kit (0,1 s) | TELAS_V2\PESQUISA.md |
| https://arxiv.org/pdf/2302.05981 | [MarioGPT (arXiv 2302.05981)]( / Jogabilidade de fase gerada medida com o agente A* de Baumgarten; alerta que caminho A* | TELAS_V2\PESQUISA.md |
| https://arxiv.org/pdf/1911.09219 | [Morai Maker — jogo automático na cocriação (arXiv 1911.09219)]( / Verificação de alcance A* ajuda o desenhista, mas não | TELAS_V2\PESQUISA.md |
| https://arxiv.org/abs/2201.10334v2 | [Beukman, James e Cleghorn (arXiv 2201.10334)]( / Comportamento do agente A* mede dificuldade (quanto da árvore explora) | TELAS_V2\PESQUISA.md |
| https://www.cs.hmc.edu/~pmawhorter/research/papers/procedural_level_generation_using_occupancy_regulated_extension-Mawhorter_Mateas-2010.pdf | [Mawhorter e Mateas 2010 — geração por extensão regulada]( / Rastrear o alcance durante a construção garante fase jogáve | TELAS_V2\PESQUISA.md |
| https://arxiv.org/html/2508.14295v1 | [Pixels2Play (arXiv 2508.14295)]( / Modelos que jogam a partir dos pixels são treinados por clonagem de comportamento co | TELAS_V2\PESQUISA.md |
| https://ar5iv.labs.arxiv.org/html/2312.02312 | [Codificadores visuais para imitação em jogos (arXiv 2312.02312)]( / Aprender de tela custa caro e depende de muitos dad | TELAS_V2\PESQUISA.md |
| https://ar5iv.labs.arxiv.org/html/2401.03993 | [Clonagem de comportamento no VizDoom (arXiv 2401.03993)]( / Agentes que copiam ações a partir da tela não chegam ao hum | TELAS_V2\PESQUISA.md |
| https://seanking11.github.io/gamebootcamp/genres | [Enciclopédia de gêneros (Game Bootcamp)]( / 37 gêneros, cada um com traço definidor, mecânica central e jogos marco. /  | TELAS_V2\PESQUISA.md |
| https://www.cp.eng.chula.ac.th/~vishnu/gameResearch/design/game-design-patterns.pdf | [Game Design Patterns (Björk, Lundgren, Holopainen)]( / Mais de 200 padrões de desenho de jogo; mecânicas são o ponto de | TELAS_V2\PESQUISA.md |
| https://gamerefinery.com/new-genre-taxonomy-and-why-we-need-it | [GameRefinery — nova taxonomia de gêneros]( / Hierarquia categoria → gênero → subgênero separando núcleo do jogo, metajo | TELAS_V2\PESQUISA.md |
| https://opengameart.org/content/pixel-shmup | [OpenGameArt — pacote Kenney (CC0)]( / Pacotes do Kenney são CC0; o resto do site mistura CC0, CC-BY, CC-BY-SA, GPL. / B | TELAS_V2\PESQUISA.md |
| https://licenseorg.com/guide/3d-assets/kenney-assets | [Guia de licença dos assets Kenney]( / Crédito ao Kenney é opcional. / Modelo kart_basico.glb CC0 no exemplo 3D. /
 | TELAS_V2\PESQUISA.md |
| https://support.google.com/googleplay/android-developer/answer/14151465?hl=en | [Google Play — requisito de teste para contas novas]( / Conta pessoal criada após 13/11/2023: teste fechado com 12 testa | TELAS_V2\PESQUISA.md |
| https://www.androidauthority.com/google-play-app-testing-requirement-3510580 | [Android Authority — de 20 para 12 testadores]( / A exigência já mudou (20 → 12): ela muda com o tempo. / A lista é marc | TELAS_V2\PESQUISA.md |
| https://docs.godotengine.org/en/4.4/contributing/development/compiling/compiling_for_android.html | [Godot — compilar para Android (4.4)]( / Modelos de exportação precisam ser da mesma versão do editor. / Pacote de expor | TELAS_V2\PESQUISA.md |
| https://forum.godotengine.org/t/how-to-export-to-android-14-in-godot-4-2/76020 | [Fórum Godot — Android 14 e minSDK]( / Android 14 exigiu minSDK 23, e o Godot 4.2 usava 21. / Conferência do “nível míni | TELAS_V2\PESQUISA.md |
| https://brazilgames.org/wp-content/uploads/2025/03/2023-relatorio-final-v4.3.3-ENG.pdf | [Abragames — pesquisa da indústria 2023 (PDF)]( / 1.042 estúdios, 13.225 pessoas, receita estimada de US$ 251,6 milhões; | TELAS_V2\PESQUISA.md |
| https://www.pocketgamer.biz/brazilian-gaming-sector-achieves-impressive-32-growth-in-2023 | [PocketGamer.biz — setor brasileiro cresce em 2023]( / Confirma o crescimento e a concentração em SP, RJ e RS. /
 | TELAS_V2\PESQUISA.md |

## 2. Projetos no GitHub com licença livre (mais estrelas primeiro)

Triagem automática pela busca do GitHub: alguns podem não ter nada a ver com o programa; conferir antes de usar.

| Projeto | Licença | Estrelas | Última mudança | O que é | Achado pela busca |
|---|---|---|---|---|---|
| [godotengine/godot](https://github.com/godotengine/godot) | MIT | 120.320 | 2026-11-17 | Godot Engine – Multi-platform 2D and 3D game engine | 2d game engine |
| [gorhill/uBlock](https://github.com/gorhill/uBlock) | GPL-3.0 (copyleft) | 69.420 | 2026-11-17 | uBlock Origin - An efficient blocker for Chromium and Firefox. Fast and lean. | blockly |
| [pixijs/pixijs](https://github.com/pixijs/pixijs) | MIT | 48.791 | 2026-11-17 | The HTML5 Creation Engine: Create beautiful digital content with the fastest, most flexible 2D WebGL renderer. | 2d game engine |
| [AdguardTeam/AdGuardHome](https://github.com/AdguardTeam/AdGuardHome) | GPL-3.0 (copyleft) | 38.538 | 2026-11-17 | Network-wide ads & trackers blocking DNS server | blockly |
| [codex-team/editor.js](https://github.com/codex-team/editor.js) | Apache-2.0 | 32.003 | 2026-11-17 | A block-style editor with clean JSON output | blockly |
| [yuaotian/go-cursor-help](https://github.com/yuaotian/go-cursor-help) | MIT | 25.978 | 2026-09-23 | 解决Cursor在免费订阅期间出现以下提示的问题:  Your request has been blocked as our system has detected suspicious activity / You've reached your trial request limit.  /  Too many  | blockly |
| [bendlang/bend](https://github.com/bendlang/bend) | Apache-2.0 | 25.269 | 2026-11-17 | Bend 2: a fast language that blocks AI mistakes via proof. Install: curl -fsSL https://bend-lang.com/install.sh / sh | blockly |
| [safing/portmaster](https://github.com/safing/portmaster) | GPL-3.0 (copyleft) | 14.102 | 2026-11-17 | 🏔 Love Freedom - ❌ Block Mass Surveillance | blockly |
| [hajimehoshi/ebiten](https://github.com/hajimehoshi/ebiten) | Apache-2.0 | 13.634 | 2026-11-17 | A dead simple 2D game engine for Go | 2d game engine |
| [RaspberryPiFoundation/blockly](https://github.com/RaspberryPiFoundation/blockly) | Apache-2.0 | 13.615 | 2026-11-17 | The web-based visual programming editor. | blockly |
| [roots/sage](https://github.com/roots/sage) | MIT | 13.283 | 2026-10-07 | WordPress starter theme with Laravel Blade components and templates, Tailwind CSS, and block editor support | blockly |
| [ubicloud/ubicloud](https://github.com/ubicloud/ubicloud) | AGPL-3.0 (copyleft) | 12.419 | 2026-11-17 | Open source alternative to AWS. Elastic compute, block storage (non replicated), firewall and load balancer, managed Postgres, K8s, AI inference, and IAM servic | blockly |
| [creativetimofficial/ui](https://github.com/creativetimofficial/ui) | MIT | 12.134 | 2026-03-14 | Open-source components, blocks, and AI agents designed to speed up your workflow. Import them seamlessly into your favorite tools through Registry and MCPs. | blockly |
| [ant-design/ant-design-mobile](https://github.com/ant-design/ant-design-mobile) | MIT | 12.100 | 2026-09-14 | Essential UI blocks for building mobile web apps. | blockly |
| [panjf2000/gnet](https://github.com/panjf2000/gnet) | Apache-2.0 | 11.272 | 2026-07-09 | 🚀 gnet is a high-performance, lightweight, non-blocking, event-driven networking framework written in pure Go. | blockly |
| [pyannote/pyannote-audio](https://github.com/pyannote/pyannote-audio) | MIT | 10.807 | 2026-11-17 | Neural building blocks for speaker diarization: speech activity detection, speaker change detection, overlapped speech detection, speaker embedding  | blockly |
| [MrXujiang/h5-Dooring](https://github.com/MrXujiang/h5-Dooring) | GPL-3.0 (copyleft) | 10.016 | 2026-07-20 | H5 Page Maker, H5 Editor, LowCode. Make H5 as easy as building blocks. / 让H5制作像搭积木一样简单, 轻松搭建H5页面, H5网站, PC端网站,LowCode平台. | blockly |
| [FyroxEngine/Fyrox](https://github.com/FyroxEngine/Fyrox) | MIT | 9.684 | 2026-11-17 | 3D and 2D game engine written in Rust | 2d game engine |
| [melonjs/melonJS](https://github.com/melonjs/melonJS) | MIT | 6.510 | 2026-11-17 | A modern & fully featured HTML5 game engine (2D & 3D) for JavaScript/TypeScript, with WebGL/WebGPU rendering, built-in physics, Tiled map & glTF support and Web | 2d game engine |
| [Redot-Engine/redot-engine](https://github.com/Redot-Engine/redot-engine) | MIT | 6.199 | 2026-11-16 | Redot Engine – Multi-platform 2D and 3D game engine | 2d game engine |
| [turbulenz/turbulenz_engine](https://github.com/turbulenz/turbulenz_engine) | MIT | 5.143 | 2023-05-28 | Turbulenz is a modular 3D and 2D game framework for making HTML5 powered games for browsers, desktops and mobile devices. | 2d game engine |
| [AlmasB/FXGL](https://github.com/AlmasB/FXGL) | MIT | 4.880 | 2026-10-16 | Java / JavaFX / Kotlin Game Library (Engine) | 2d game engine |
| [KilledByAPixel/LittleJS](https://github.com/KilledByAPixel/LittleJS) | MIT | 4.391 | 2026-11-13 | Tiny fast 2D/3D HTML5 game engine with many features and no dependencies. | 2d game engine |
| [avianphysics/avian](https://github.com/avianphysics/avian) | Apache-2.0 | 3.301 | 2026-11-04 | ECS-driven 2D and 3D physics engine for the Bevy game engine. | 2d game engine |
| [EmilDimov93/Rapid-Engine](https://github.com/EmilDimov93/Rapid-Engine) | Apache-2.0 | 314 | 2025-11-08 | Rapid Engine is a game engine featuring a visual node-based scripting language called CoreGraph. Written in C with the Raylib library | visual scripting game engine |

## 3. Outros sites (buscas prontas)

- itch.io (código aberto) — "open source engine": https://itch.io/search?q=open%20source%20engine
- OpenGameArt — "open source engine": https://opengameart.org/art-search?keys=open%20source%20engine
- arXiv — "procedural level generation": https://arxiv.org/search/?searchtype=all&query=procedural%20level%20generation
- Papers with Code — "procedural level generation": https://paperswithcode.com/search?q_meta=&q=procedural%20level%20generation

## 4. Baixado de verdade (17/11, zip do GitHub, sem executar nada)

6 repositórios baixados (241.1 MB). Antivírus: **não rodou** (o Windows Defender está desligado neste PC e o comando pede administrador). Rode o seu antivírus nesta pasta antes de executar qualquer coisa.

| Repositório | Licença | Situação | Pasta |
|---|---|---|---|
| [FyroxEngine/Fyrox](https://github.com/FyroxEngine/Fyrox) | MIT | baixado (11.9 MB) | E:\PROJETOS NERAEL\17 - PLAYER\MATERIAL_BASE\github\FyroxEngine__Fyrox |
| [RaspberryPiFoundation/blockly](https://github.com/RaspberryPiFoundation/blockly) | Apache-2.0 | baixado (37.2 MB) | E:\PROJETOS NERAEL\17 - PLAYER\MATERIAL_BASE\github\RaspberryPiFoundation__blockly |
| [godotengine/godot](https://github.com/godotengine/godot) | MIT | baixado (86.7 MB) | E:\PROJETOS NERAEL\17 - PLAYER\MATERIAL_BASE\github\godotengine__godot |
| [hajimehoshi/ebiten](https://github.com/hajimehoshi/ebiten) | Apache-2.0 | baixado (12.8 MB) | E:\PROJETOS NERAEL\17 - PLAYER\MATERIAL_BASE\github\hajimehoshi__ebiten |
| [melonjs/melonJS](https://github.com/melonjs/melonJS) | MIT | baixado (57.2 MB) | E:\PROJETOS NERAEL\17 - PLAYER\MATERIAL_BASE\github\melonjs__melonJS |
| [pixijs/pixijs](https://github.com/pixijs/pixijs) | MIT | baixado (35.3 MB) | E:\PROJETOS NERAEL\17 - PLAYER\MATERIAL_BASE\github\pixijs__pixijs |
