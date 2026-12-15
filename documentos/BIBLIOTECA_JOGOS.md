# Biblioteca de jogos-base — PLAYER
Base auditada 45ec18d112d4cc2d6e93e94342172d8161de6787. A biblioteca antiga tinha sete exemplos sobre seis gêneros, sem 1D ou mecânicas de voo por impulso, lançamento, engrenagens, investigação ou caixas. A dimensão espacial não é o gênero; pixel é estilo visual 2D. Esta rodada acrescenta 12 bases originais: seis motores de regras dedicadas e seis bases sobre runtimes existentes. Não usa personagens, arte ou fases de jogos comerciais.
 
## Pesquisa e arquitetura
Referências: Cornell, Challenge Design (https://www.cs.cornell.edu/courses/cs3152/2025sp/labs/comm10/) — desafios e padrões; Phaser Game Mechanics (https://phaser.io/tutorials/game-mechanics) — famílias de mecânicas; CMU, Chapter 7 Gears (https://www.cs.cmu.edu/~rapidproto/mechanisms/chpt7.html) — engrenagens externas e razão. A classificação abaixo é decisão de engenharia própria.
 
| Base | Dimensão | Mecânica | Critério |
|---|---|---|---|
| Trilha de pulsos | 1D | posição escalar, tempo discreto, portão, coleta | chegar com itens |
| Ilhas de salto | 2D pixel | gravidade, pulo, buraco | chegada |
| Corrida do bosque | 2D | deslocamento automático | sobrevivência |
| Voo entre torres | 2D | impulso discreto, gravidade, aberturas | superar torres |
| Alvos de estilingue | 2D | ângulo, força, gravidade, interseção segmento/círculo | acertar alvos |
| Patrulha estelar | 2D | rolagem, projéteis fictícios | chegada |
| Câmara da chave | 2D | coleta, porta, exploração | chegada |
| Caminhos cruzados | 2D | labirinto | saída |
| Mistério do farol | 2D | pistas, hipóteses | dedução |
| Oficina de engrenagens | 2D | dentes, espaçamento, razão e sentido | transmissão compatível |
| Depósito de caixas | 2D | grade, bloqueio e empurrar caixas | caixas nos alvos |
| Ilha de plataformas | 3D | AABB, pulo, coleta | sete moedas e chegada |
 
Escopo: engrenagens representam relação cinemática externa e espaçamento em unidades proporcionais à soma dos dentes, não contato real de dentes; estilingue é alvo estático, sem desmoronamento de estruturas; voo usa colisão simples e passo fixo; mistério é investigação discreta, sem geração de histórias. Biblioteca com miniatura produzida pelo runtime, jogar, copiar, guardar, filtros, editor de configuração, comandos textuais restritos e exportador HTML. Projetos JSON de referência sob exemplos/modelos_v2. Não são jogos comerciais completos. Outros gêneros planejados: pong, quebra-blocos, ritmo, match-3, cartas, tabuleiro, estratégia por turno, torre de defesa, corrida, plataforma de quebra-cabeças, RPG, construção, simulação econômica, física de cordas e estruturas, corrida 3D, exploração 3D, voxel. Cada um exige regras, condições de vitória/derrota, edição, testes positivos/negativos e evidência de jogabilidade; não apenas troca de fundo.
 
Teste node PROGRAMA_V1/tests/mechanics_examples.test.js. Testes de núcleo executados; desktop e HTML em navegador ainda não validados.

## Validação do catálogo
Seis mecânicas próprias: 61 verificações, seis vitórias; teste negativo de voo sem impulso, tentativa de engrenagens incompatíveis, hipótese prematura/incorreta, configuração inválida e pausa. Cinco bases 2D do Motor e uma 3D: vitória observada por entradas normais, incluindo pulo, coleta de chave e abertura de porta, disparo e derrota do inimigo fictício, sete moedas 3D. Erro de largura da fase de nave encontrado e corrigido. Teste `catalogo_jogos.test.js`: 66 verificações de modelos, montagem de 12 HTML, sintaxe e seis vitórias nos jogos nativos. Executado em V8 com adaptador de leitura; não equivale ao Node nativo ou navegador. Reiniciar a prévia preserva a base testada. Não se afirma vitória em todos os parâmetros editados. A ferramenta de texto aceita comandos declarativos restritos, não transformação livre de jogos por IA.

## Dificuldades e estresse
Seis famílias especializadas recebem três configurações determinísticas (fácil, normal, difícil), totalizando 18 variantes especializadas + seis bases nativas. Alteram parâmetros reais (pulsos, abertura e velocidade, tentativas, quantidade de engrenagens/razão, pistas e caixas). Seletor na biblioteca cria cópia independente; dificuldade não é garantia de balanceamento humano. A base normal mantém os JSON anteriores. Testes `catalogo_dificuldade.test.js`: vitória nas 18 variantes, 49 combinações de portões, 20 derrotas de lançamento e bloqueio de caixas. Corrigido limite de chão do estilingue para respeitar raio antes de penetrar o chão desenhado. Os modelos JSON normais foram relidos do GitHub e conferidos contra o catálogo, 12/12. Nenhum teste visual desktop executado nesta rodada.
