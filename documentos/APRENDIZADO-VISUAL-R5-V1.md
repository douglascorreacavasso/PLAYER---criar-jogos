# PLAYER: aconselhamento de refinamento visual baseado no histórico R5

Abra **Grafo de desenvolvimento → Conselheiro de passes R5**. Informe a
família e os cinco MAEs medidos em sequência no mesmo fluxo R5 de ajustes
de luz, sombra e relevo (valores na mesma escala de cor). A saída nunca
aplica configurações automaticamente. R42, qualidade de hardware, FPS e
outros pipelines ficam fora do contrato. O modo normal e instaladores
foram preservados.

A razão entre o ganho no sexto passo e o ganho no quinto é calculada nas
famílias históricas, excluindo a família consultada. O conselheiro usa
o **maior fator observado** como estimativa conservadora do que o sexto
passo ainda pode recuperar. Recomenda terminar antes apenas se a estimativa
for menor ou igual à tolerância escolhida. Sem seis famílias de apoio,
cinco medidas descendentes, ou se a melhora recente estiver fora do
intervalo observado, completa o refinamento em vez de extrapolar. Não é
rede neural, garantia de limite ou classificação da beleza da cena.

## Evidência e comparação

Teste: node --test PROGRAMA_V1/tests/visual_learning.test.js.
O subconjunto embarcado reproduz por SHA-256 o arquivo original de evidências
R1–R5.1 e é ligado ao nó R5 do grafo nativo. Os MAEs são medições arquivadas;
o benchmark reaplica decisões determinísticas sem novo render PBR.
Em oito avaliações, cada uma com uma família inteira reservada e
tolerância 0,5 MAE frente ao sexto passe:

- Seis passes fixos: 48 passes totais, zero materiais acima da tolerância.
- Cinco passes fixos: 40 passes totais, **quatro** acima da tolerância.
- Conselheiro: **46** passes totais, nenhum acima da tolerância, paradas em
  tijolo e madeira. O concreto foi rejeitada por ficar fora da faixa de
  ganho observada nas outras famílias.

A amostra tem só uma cena por família. Não há validação de novas cenas,
comparação humana de qualidade, duração por passe ou calibração em GPUs.
A economia potencial de dois passes no replay não comprova redução de
tempo de render ou custo no uso real.
