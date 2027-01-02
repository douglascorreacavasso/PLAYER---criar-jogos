# NEW-025 · Corredor e dois jogos próprios
Fonte primária SYBO https://sybogames.com/ e https://subwaysurfers.com/ : regras gerais do endless runner, evitar obstáculos, coletar fichas. Implementação independente, sem cenas, personagens, código, arte, marca ou música do fornecedor.
- Pista dos Faróis: três faixas, avanço por segmentos de quatro metros, salto, deslize, mudança lateral, obstáculos distintos, fichas. Treino de 12 segmentos e pelo menos 10 fichas; corrida contínua repete percurso espelhado alternadamente até colisão. Timer opcional de 1,5 s/segmento, controles/teclado. Sem reprodução da física contínua, animações, poderes, economia, ranking, cenário ou serviço comercial.
- Central dos Desvios: três desvios que permutam faixas; preparar caminho para três veículos até portais da cor correta, dois mapas, três tentativas erradas.
- Saltos da Maré: cinco saltos com três alcances discretos e arco indicativo; cair se errar área da próxima ilha.
SGCore, SGWorkspace, SGGame, SGRenderer; geometria própria, materiais existentes, replay persistente, desfazer e reiniciar. Sem benchmark comercial, pesos ou instalação.

CI inicial 53311506094: 6 grupos Node, Chromium real, 12/12 fichas e 48 m, corrida automática colidiu, dois mapas corretos e cinco saltos. Recibo experiencias/estudo_pista_r38.json. Sucessor melhora contraste da pista e água, integra Atlas/memória.
