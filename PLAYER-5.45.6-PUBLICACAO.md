# PLAYER 5.45.6 — Perfis de jogos R1

Fonte derivada de main 00dee5cca0625766e4658fe4b5bb42b51ece3bba. Publicação candidata de código e documentação.

- 14 perfis de fábrica, composição multi-perfil, persistência, revisões e aplicação comprovada no motor existente.
- 78 verificações do motor, 17 verificações browser, sete suítes integradas e quatro inicializações congeladas aprovadas. A documentação de QA anterior preserva seu estado histórico.
- Testes locais do instalador: 277 arquivos de payload verificados; instalação, reparo, upgrade, desinstalação e rollback no perfil QA. Instalação local posterior 5.45.6 e abertura da aplicação confirmadas, sem migração destrutiva: dados existentes e grafo local preservados. Nenhum dado desse perfil consta neste commit.
- O pacote Windows local foi produzido por atualização controlada dos módulos do runtime original; compilação integral a partir da fonte e CI do repositório são gates separados. Este commit não publica instalador nem altera canal de atualização.
- Não confundir a frente 5.45.5 experimental de receitas/grafo com esta frente de perfis 5.45.6. Não se realizou integração dessa frente ainda. Revisar incompatibilidades em colaboração antes de consolidar.

Provas: PERFIS-JOGO-R1.md, PROOF-R1-PUBLIC.json, PROOF-INTEGRATED-PUBLIC-R1.json, INTEGRACAO-PLAYER-R1-5.45.6.md.
