# WEB-049 · R22 triplete de kart 3D original

Referência confirmada: SuperTuxKart. Fontes primárias: https://supertuxkart.net/Discover e https://www.supertuxkart.net/FAQ . Mecânicas oficiais: corrida arcade 3D com rivais, circuitos/voltas, itens e nitro, derrapagem que gera impulso, time-trial e exploração/coleta. Original: STK 1.5 documentado; outro agente verificou pacote engine-only Debian 1.4+dfsg-5+b1 SHA256 7e9b623e423d422504d29130128f499e17b1bb8f0378e8caf4b5336dd7c06b68. O pacote de dados inclui música; execução original ainda não observada. Não copiar trilhas, código, personagens, mapas, nomes, logos ou ativos do original.

| Mecânica alvo | R22 | Limitação |
|---|---|---|
| Corrida 3D, voltas e adversários | circuito elíptico original em 3D, progresso angular, três rivais determinísticos, chegada após duas voltas; posição atual atualiza geometria de cada kart | uma pista, não IA de circuito avançada ou física de veículos real/multiplayer |
| Aceleração/frenagem e trajetória/tração | aceleração inercial por passo, faixa lateral, fora da pista reduz velocidade, contato paramétrico com rivais | steering limitado a linhas, não dinâmica física de pneu/torque/suspensão |
| Drift e impulso | medir derrapagem em curva e liberar booster; coleta de item original, consumo nitro, respawn por volta | impulso simplificado, sem armas/itens específicos comerciais |
| Time-trial | solo duas voltas no prazo; sem itens/nitro | não ranking de rede ou campeonato |
| Exploração e coleta | cinco cristais em linhas distintas, volta concluída, repetição de circuito permitida até prazo | mapa único, sem exploração de mundo amplo |

- Núcleo fiel **parcial**: Circuito das Lanternas. Dois giros, três rivais, aceleração/linha, drift/impulso.
- A: Relógio de Bronze. Contra o relógio, sem itens/nitro e rivais, derrapagem válida.
- B: Rota dos Cristais. Busca de cinco coletáveis em linhas distintas com limite, sem rivais.

SGCore/SGGame/SGRenderer nativos: pista formada por segmentos 3D, karts próprios multi-componentes, vegetação, materiais procedurais, câmera terceira/orbital/superior. Movimento paramétrico arcade por passo ou ciclo automático/pause, não física nativa automotiva nem realismo de direção. QA Node e Chromium WebGL com A/B material/luz em mesmo enquadramento, vitória/derrota, replay, undo, input e screenshots. Nenhum N10, aprovação humana, publicação main ou benchmark original presumido. Rota atlas_karts_r22.html#circuito | #relogio | #cristais. Um título novo, três obras.
