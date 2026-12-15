# PLAYER — Validação de jogabilidade

Gameplay Audit: valida grade, início/chegada, limites físicos para teste, metas de moedas e avisos de portas/chaves. Para aventura/labirinto, busca geométrica de quatro direções com portas fechadas/abertas e perigos. Não simula aquisição de chaves, colisores reais, inimigos móveis ou saltos. A prévia da fusão inclui diagnóstico da fase e bloqueia incompatibilidade estrutural.
Gameplay Smoke: executa Motor.criar em modo headless em cópias do projeto, sem roteiros personalizados, som ou renderização. Até 1800 passos por tentativa; políticas simples de movimento, saltos ou rota geométrica. Registra vitória/derrota/inconclusivo, eventos e estado. Não prova impossibilidade se não vencer. Nova mesa exporta JSON sem modificar projeto. Teste de núcleo com motor real executado em JS; UI desktop pendente.

Teste: node PROGRAMA_V1/tests/jogabilidade.test.js (o motor é script global; carregar via vm/global conforme ambiente).
