# Runtime 3D Studio Games — integração PLAYER R43

Origem imutável: [Studio Games b11df65](https://github.com/douglascorreacavasso/Studio-Games/commit/b11df65569c32017f271cf3ed5b2ea816dbd811e), mesmo autor/proprietário Douglas Corrêa Cavasso.

Os 13 arquivos `rig geometry solidity project workspace navigation runtime quality minigames game texture-engine surface-structure renderer` foram copiados sem alteração do diretório `src/`. Interface local: `workspace-player.html/js`. Não altera o motor PLAYER R42. A ponte 2D já existente permanece no arquivo ORIGEM.md.

Projetos `studio.games/1` e `studio.games.workspace/1` são validados pelo núcleo do Studio, executados em iframe sandbox sem acesso à origem pai, e não convertidos ao formato de projeto PLAYER. Nível inicial é `entry`, não `active`. O arquivo JSON original (incluindo campos extras) pode ser baixado sem serialização ou alteração. A simulação não edita o arquivo. A biblioteca IndexedDB do Studio não é compartilhada: mapas externos não viajam no JSON; receitas procedurais locais são identificadas; nenhum scan é declarado. Medição na UI é renderizações por segundo, não FPS garantido da tela. Limites: 10 MiB para projeto 3D, 600 kB para 2D.
