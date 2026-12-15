# Matriz de gêneros, dimensões, complexidade e testes — PLAYER
## Princípio
Classificar por interação, objetivo, estado e regras, não por marca comercial. Um jogo de plataforma, RPG ou corrida pode existir em 2D ou 3D. Pixel art, low-poly e fotorealismo são estilos de renderização, não dimensões. Isometria é uma projeção; voxel é uma representação geométrica. O catálogo original tem autoria própria e não incorpora assets de terceiros.
 
## Níveis de complexidade mecânica (independentes de N1–N10 gráficos)
C1: ação única ou posição escalar, estado mínimo, feedback imediato.
C2: movimento em plano, colisão e objetivo simples.
C3: múltiplas regras, estados, inventário ou puzzle encadeado.
C4: interações emergentes, planejamento, várias entidades, persistência de mundo.
C5: sistemas extensos, campanhas, simulação, grande escala e integração profissional.
 
| Família | Dimensão típica | Complexidade | Componentes necessários | Prova específica de aceitação | Estado |
|---|---|---|---|---|---|
| Timing / trilha | 1D | C1 | posição escalar, pulsos, portão | esperar/atravessar no pulso correto | base |
| Reflexo / ritmo | 1D/2D | C1–2 | relógio, janelas, sequência | acerto/erro e latência | planejado |
| Plataforma | 2D/3D | C2–3 | gravidade, chão, pulo, plataformas | saltar vão e alcançar fim | base 2D/3D |
| Runner | 1D/2D/3D | C2 | avanço automático, perigo, score | sobreviver com e sem pulo | base 2D finita |
| Voo por impulso | 2D | C2 | gravidade, impulso, obstáculos | atravessar aberturas / colisão | base |
| Lançamento | 2D/3D | C2–4 | trajetória, alvos, tentativas | acertar alvo com entrada normal | base 2D estática |
| Destruição física | 2D/3D | C4 | rígidos, juntas, fratura, contato | estrutura reage a impacto sem penetrar | planejado |
| Nave arcade | 2D | C2–3 | rolagem, disparo, inimigos | derrota de inimigo e chegada | base |
| Arena de ação | 2D/3D | C3–4 | estados de NPC, objetivos, sensores | sobreviver e completar objetivo fictício | planejado |
| Aventura / chaves | 2D/3D | C2–3 | coleta, inventário, portas | porta só após chave | base 2D |
| Labirinto | 2D/3D | C2–3 | conectividade, rota, bloqueios | caminho até saída | base 2D |
| Investigação | 2D/3D | C2–4 | evidências, hipóteses, diálogo | pistas suficientes e conclusão correta | base textual 2D |
| Engrenagens | 2D/3D | C2–4 | razão, sentido, eixo, encaixe | transmissão correta, incompatível bloqueada | base esquemática |
| Caixas / Sokoban | 2D/3D | C2–3 | grid, empurrar, metas | todas caixas nos alvos, bloqueio duplo | base 2D |
| Pong | 2D | C1–2 | raquete, reflexão, placar | rebater e pontuar | planejado |
| Quebra-blocos | 2D | C2 | bola, colisão, blocos, vidas | quebrar bloco sem atravessar | planejado |
| Puzzle de conexão | 2D/3D | C2–3 | grafo, rotação, conectividade | caminho contínuo correto | planejado |
| Match-3 | 2D | C2–3 | troca, grupos, cascata | movimento inválido não consome turno | planejado |
| Puzzle de cordas | 2D/3D | C3–4 | restrições, tensão, contato | cortar/alterar apoio e alcançar objetivo | planejado |
| Plataforma puzzle | 2D/3D | C3 | interruptores, caixas, gravidade | resolver sequência física | planejado |
| Cartas | 2D | C2–4 | baralho, mão, turno, regras | distribuição e ações válidas | planejado |
| Tabuleiro | 2D/3D | C2–4 | grade/grafo, turnos, regras | impedir jogada ilegal | planejado |
| Estratégia por turnos | 2D/3D | C4 | entidades, recursos, ações | objetivos, custo, turno consistente | planejado |
| Defesa de torres | 2D/3D | C4 | ondas, rotas, economia | defender sem bloquear rota indevidamente | planejado |
| Corrida / kart | 2D/3D | C3–4 | pista, controle, checkpoint | volta completa sem atalhos inválidos | planejado |
| RPG | 2D/3D | C4–5 | missão, inventário, diálogo, progressão | missão e persistência | planejado |
| Metroidvania | 2D/3D | C4 | mapa conectado, habilidades, portões | progresso condicionado a habilidades | planejado |
| Sobrevivência | 2D/3D | C4–5 | recursos, tempo, risco | recursos e estado persistentes | planejado |
| Construção / sandbox | 2D/3D/voxel | C4–5 | inventário, edição, solidez | construir sem interpenetração | planejado |
| Gestão / tycoon | 2D/3D | C4–5 | economia, agentes, produção | balanço consistente, progresso | planejado |
| Estratégia em tempo real | 2D/3D | C5 | navegação, seleção, grupos, economia | objetivos com múltiplas entidades | planejado |
| Mundo aberto | 3D | C5 | streaming, NPCs, missões, persistência | explorar, salvar e reabrir regiões | planejado |
 
## Processo obrigatório para cada novo jogo-base
1. Identidade do gênero e núcleo de ações; separar regras indispensáveis de elementos decorativos.
2. Definir dimensões, coordenadas, tempo, colisores, estados, eventos e condições finais.
3. Projetar tutorial curto, desafio normal e variação difícil. Demonstrar que o desafio é alcançável com entradas do jogador.
4. Persistir dados editáveis, nome, regras, parâmetros, cena, recursos e referência ao modelo; não copiar assets proprietários.
5. Validar casos negativos: entradas inválidas, colisões, derrota, pausa, reinício e integridade da cópia.
6. Exportar e testar fora do editor. Comparar screenshots reais, HUD e legibilidade. Não declarar aprovação visual por teste de sintaxe.
7. Integrar ao editor de história e ao catálogo; alterações por texto devem mostrar exatamente o que mudou e rejeitar ambiguidades.
 
A ordem sugerida é completar arcade e puzzles C1/C2, depois plataformas com mecanismos, corrida e cartas C3, antes de simulações C4/C5. Pesquisas de referência: Cornell Challenge Design, Phaser Game Mechanics, CMU Gears; links no documento BIBLIOTECA_JOGOS.md. Esta lista de 32 famílias não é taxonomia universal nem declaração de 32 engines entregues.
