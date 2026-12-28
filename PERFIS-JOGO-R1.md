# PLAYER — Perfis de jogos R1 (candidato)

## Objetivo
Definir a identidade de um jogo independentemente da personalidade do jogador e criar projetos com um ou vários perfis, sem reduzir toda a criação a um único rótulo.

Base de compatibilidade: PLAYER 5.45.4 instalado (os arquivos da entrada, criação, gêneros e motor compararam SHA-256 idênticos à cópia de código existente). A implementação é um delta isolado: não alterou o executável, a instalação, o ambiente de produção, os pesos aprendidos ou os projetos reais.

## Taxonomia e fontes
A documentação oficial [Steamworks — Steam Tags](https://partner.steamgames.com/doc/store/tags?l=english) distingue gênero/subgênero, dimensões, perspectiva, visual, tema, clima e características mecânicas. A documentação oficial [IGDB API](https://api-docs.igdb.com/) trata gênero, modo de jogo, perspectiva e tema como campos independentes. Esses princípios fundamentam o catálogo local; as ponderações abaixo são uma arquitetura explícita do PLAYER, **não uma classificação oficial, nem uma IA treinada**.

### Eixos da composição
- Base jogável: uma implementação real de motor da biblioteca atual (12 opções).
- Eixos numéricos 0–100: ritmo, desafio, exploração, precisão, progressão, acolhimento/acessibilidade.
- Preferências de mecânicas: inimigos, armadilhas, chaves/portas e água, em três estados (sim, não, neutro).
- Categorias independentes: clima, público pretendido, visual, estilo de progressão, modo (individual no runtime atual) e tema.
- Afinidade com uma ou várias bases. Não confundir afinidade, gênero e compatibilidade mecânica.

### 14 perfis de fábrica
Ação dinâmica; exploração e descoberta; acolhedor/cozy; precisão e habilidade; quebra-cabeça lógico; narrativa e mistério; arcade de sessão curta; aventura clássica; tensão e sobrevivência; didático e acessível; estratégia e planejamento; casual familiar; coleção e jornada; desafio de tempo.

Podem coexistir; perfis personalizados podem ser criados do zero ou a partir de uma cópia. Cada versão possui identificador e revisão. A base jogável não é renomeada artificialmente: o PLAYER distingue a identidade composta da implementação disponível.

### Regras
Um ou até 12 perfis; pesos inteiros 1–100; prioridades únicas 1–100. Eixo numérico x = arredondar(sum(peso_i*x_i)/sum(peso_i)). Categorias e mecânicas são votadas por soma dos pesos de cada valor; empate é resolvido pela menor prioridade numérica explícita (1 = maior prioridade). Neutro não vota. Cada conflito mostra valores, pesos e critério de resolução. A base deve ser escolhida; sugestões são calculadas por afinidade ponderada, não por aprendizado ou hipótese sobre o usuário. Campos sem suporte da base aparecem em avisos, não são simulados nem vendidos como implementados.

## Integração real
Fluxo: História e regras → Criar por perfis de jogo (ou mesa Perfis de jogos) → selecionar perfil único/múltiplo → base, pesos/prioridades → visualizar valores, conflitos e compatibilidade → nome, história, semente → Criar jogo → editor nativo → F5/Testar → Salvar → lista de projetos por perfil → Abrir.

- Bases nativas 2D: vidas, limite de tempo, fases (progressão e exploração), velocidade real, tema/paleta, visual pixel conforme motor. Plataforma/corredor usam salto extra e janelas de tolerância temporal segundo precisão/acolhimento. A geração de inimigos/armadilhas/chaves/água ocorre nas bases que já implementam cada modificador. O corredor preserva suas restrições automáticas e as informa.
- 3D: vidas, tempo e mundo padrão de uma fase. Não simula múltiplos mundos, ritmo de física diferente, chaves, água ou efeitos de tema sem motor correspondentes.
- Especializadas 1D/2D (linha, voo, lançamento, engrenagens, mistério, caixas): usa a variante real fácil/normal/difícil e a validação PlayerMechanics. Não troca sua lógica por tags.
- Ritmo alto pode trazer tempo limite. A configuração é editável no PLAYER. Não garante vitória em todas as sementes nem declara geometria automaticamente jogável sem validações adicionais. A criação verifica estrutura ou contrato mecânico antes de abrir. Para mundos complexos, jogos online, sandbox de mundo aberto, criação narrativa por IA e mecânicas além das bases nativas é necessário motor próprio. As preferências de clima e público não equivalem a classificação etária ou gênero do jogador.

## Persistência e segurança
`perfis_jogo_v1.json` em PLAYER_DATA_DIR (ou dados do perfil local instalado quando o pacote for atualizado) guarda catálogo customizado; endpoints POST /api/player/perfis_jogo/ler e /salvar, escopo localhost e origem verificada, esquema 1, revisão otimista, gravação atômica, backup anterior .bak e bloqueio de catálogo corrompido. Catálogo de fábrica imutável; edição gera cópia. O modo aula não grava perfis reais. Nenhum perfil alimenta pesos de gêneros, grafo ou treinamento automaticamente.

O projeto contém um snapshot completo em `perfisJogo` com seleção, revisões, pesos, prioridade, eixos, conflitos, parâmetros efetivos e semente. Alterações posteriores do catálogo não modificam projetos salvos. ProjectStore já existente mantém revisão e backup do projeto. Listagem inclui resumos dos perfis para filtro; projetos sem perfil seguem intactos e são exibidos como tais. A revisão de configuração original não substitui a configuração atual caso o usuário altere o projeto depois.

## Provas e limites de entrega
- Teste direto em Node: 78 verificações, 14 perfis, criação e inicialização dos 12 motores reais, variantes distintas em todas as seis bases especializadas, 1 e múltiplos perfis, conflitos, pesos e persistência do snapshot.
- Comparação com mesma semente 77, base plataforma: cozy 6 vidas, 197 velocidade, 2 fases; precisão 3 vidas, 216 velocidade, 3 fases; composição 75% cozy + 25% precisão: 5 vidas, 202 de velocidade e 2 fases. Velocidades efetivamente verificadas no motor 2D antes da colisão, não só armazenadas.
- Teste HTTP real isolado: revisão, backup, quatro gravações concorrentes (uma aprovada, três conflitos), recusa origem externa, entrada inválida e corrupção preservada, snapshot de projeto intocado e projeto antigo sem perfil.
- Regressões direcionadas: 98 scripts verificados, 13 verificações de sessão/salvamento, 7 testes de ProjectStore e 6 testes HTTP anteriores, 203 verificações da dificuldade (18 vitórias observadas).
- Teste de navegador fonte/Edge headless isolado: 17/17 verificações, zero erros da página. Um script do antivírus foi interceptado em duas requisições externas e bloqueado pelo teste; nenhuma resposta externa foi recebida. Screenshot do catálogo, composição e jogo nativo 2D, persistência/filtragem/reabertura comprovadas. Uma tentativa anterior de teste marcou a tentativa bloqueada como falha; outra teve timeout; terceira execução final passou. Ver PROOF-R1-PUBLIC.json para resumo sem URL de antivírus e proof/ para evidências diagnósticas privadas. Não equivale à homologação manual do executável Windows instalado.
- O candidato **não foi publicado nem instalado**. Para distribuição: integrar o delta contra uma fonte atual e SHA-base correspondente, compilar instalador/launcher preservando ícone e moldura, executar regressão completa e teste nativo real com dados isolados, só então atualizar a instalação com backup e coordenação dos recursos. Não copie a pasta inteira do candidato para GitHub: somente o delta explicitamente listado; a pasta web de QA foi copiada do aplicativo atual e pode ter dados de aprendizado locais.

## Arquivos
Motor `web/engines/game_profiles.js`; mesa `web/perfis_jogo_mesa.js`; integração `web/index.html`, `web/mesas_criar.js`; armazenamento `game_profile_store.py` e as rotas em `servidor.py`; filtro em `project_store.py`; testes `tests/game_profiles.test.js`, `tests/test_game_profiles_http.py`, `tests/browser_game_profiles.py`.

## Reversão e preservação
Fonte aplicada como delta; nenhuma remoção de arquivo. No empacotamento futuro preserve os arquivos preexistentes e o perfil de dados. Catálogo enriquece o armazenamento sem migração de projetos existentes. Os projetos novos permanecem JSONs válidos, com dados de perfil adicionais; a versão anterior não usa esses dados e não deve apagá-los.  

