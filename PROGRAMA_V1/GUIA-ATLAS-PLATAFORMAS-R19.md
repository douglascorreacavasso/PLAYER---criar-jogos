# WEB-022 — Plataforma lateral: núcleo parcial e duas variantes independentes

Referência primária: SuperTux README (https://github.com/SuperTux/supertux/blob/master/README.md), manual oficial (https://github.com/SuperTux/supertux/wiki/User-Manual). Código do projeto original GPL-3.0, mídia e outros componentes conforme AUTHORS. Esta implementação independente não copia níveis, personagens, arte, música, código, marca nem ativos.

- Núcleo mecânico parcial Vale do Carvalho: corrida, aceleração/frenagem, salto variável, colisão física lateral, salto inimigo e perda de vida/escudo, moedas, checkpoint, saída. Fonte documenta movimento e power-up, porém física e curva numérica do original não medidas. Há lacunas: agachar, ações, bolso, caixas/inimigos variados, mundos, níveis e efeitos. Não é equivalente ao produto original.
- A Jardineiro Lunar: gravidade reduzida espacialmente, três sementes em rotas diferentes e estufa.
- B Oficina das Molas: mola impulsionadora, plataforma móvel carregando ator e três engrenagens.

Cada mundo próprio de 2520 px, tick fixo 60 Hz, colisão em passos até oito pixels, input teclado/toque, replay determinístico, save local isolado por variante. O modo de teste \?test=step é explícito, usa as mesmas teclas/step nativos; não modifica estado para vitória. Abrir sem parâmetro para fluxo em tempo real.

QA Node: trajetórias seed1, perda real, colisão, velocidade, salto variável, gravidade local. Chromium: teclado e resultados reais, save/replay, mobile; provas do CI. Original executado separadamente somente se verificado por ferramenta nativa; sem recibo factual, aprendizado de equivalência permanece HOLD. Referência e receita de aprendizagem são separadas de prova original e do grafo ativo.
