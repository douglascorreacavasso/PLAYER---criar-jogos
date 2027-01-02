# PLAYER — Criar jogos

**Idealização e desenvolvimento: Douglas Corrêa Cavasso.**

Editor experimental de jogos, cenários e personagens.

## O Último Ramal · WEB-007

Abra [O Último Ramal](PROGRAMA_V1/web/ramal.html). Escolha uma das três histórias, responda por toque ou com 1, 2 e 3 e consulte o diário. Voltar restaura a situação anterior. Cada história tem duas saídas diretas e uma condicionada a dois indícios e confiança de pelo menos +2. O navegador guarda as escolhas e os finais localmente. Os três retratos vetoriais são animados por código e a fala é visual, sem dublagem. Desative os efeitos no menu de ajustes para imobilizar os retratos.

[Celina](evidencias/ramal/celina.png) · [Dário](evidencias/ramal/dario.png) · [Iara](evidencias/ramal/iara.png) · [Dados de percurso](experiencias/ramal.json).

O [estudo](experiencias/estudo_ramal.json) precedeu a implementação. Refaça o índice com `python -B scripts/estudar_ramal.py`. O histórico de Marés orienta o mínimo de rotas testadas, Palco fornece larguras e o Cais fornece o coeficiente da transição. Em PROGRAMA_V1 execute `node tests/rail.test.js --save`, `node tests/ramal_paridade.mjs` e `python tests/ramal_browser.py`. A paridade requer MOTRIZ_SRC ou o repositório vizinho MOTRIZ-R7.

## A Casa das Marés · WEB-006

Abra [A Casa das Marés](PROGRAMA_V1/web/mare.html). Investigue os pontos no cais e na oficina. Selecione um objeto na bolsa e toque no local de uso. Selecione novamente para guardar. O botão Pista oferece ajuda em três níveis. Cada caso guarda progresso local e possui dois desfechos. [Cais](evidencias/mare/cais.png) · [Oficina](evidencias/mare/pista1120.png).

O [estudo anterior à criação](experiencias/estudo_mare.json) reuniu 14 fontes. O [índice](PROGRAMA_V1/web/data/memoria_mare.js) registra o histórico público consultado, com quatro pistas por caso inspiradas na profundidade observada em Crônicas e resoluções de teste recuperadas de Palco. Recompile com `python -B scripts/estudar_mare.py`. Em PROGRAMA_V1 execute `node tests/house.test.js --save`, `node tests/mare_paridade.mjs` e `python tests/mare_browser.py`. [Resultados por caso](experiencias/mare.json).

## Ilha do Vento · WEB-005

Abra [Ilha do Vento](PROGRAMA_V1/web/ilha.html) localmente com WebGL. A partida solo tem nove adversários simulados, descida com asa, zona segura móvel em raio, coberturas e mira assistida. WASD move, as setas giram, Espaço dispara e R recarrega. Em tela de toque arraste o disco, gire pela cena e segure Disparar. [Voo](evidencias/ilha/voo1100.png) · [Solo](evidencias/ilha/solo.png).

O [estudo](experiencias/estudo_ilha.json) reúne nove fontes e orienta a [receita usada pelo jogo](PROGRAMA_V1/web/data/memoria_ilha.js). A receita preserva um retrato dos registros públicos disponíveis antes do desenvolvimento. O índice classifica por termos e guarda identificadores e hashes. As escolhas de parâmetros são experimentais e explícitas no compilador.

Para uma próxima ficha, grave um JSON em experiencias/estudo_NOME.json com ficha, termos e fontes com url e uso. Execute `python -X utf8 scripts/memoria_cumulativa.py experiencias/estudo_NOME.json` para consultar trechos relevantes, fontes acumuladas e inéditas. Acrescente os resultados públicos ao Git para que a consulta seguinte os inclua. A execução sem argumento regenera o retrato de Ilha com o histórico atual.

Em PROGRAMA_V1, execute `node tests/royale.test.js --save`, `node tests/ilha_paridade.mjs` e `python tests/ilha_browser.py`. A paridade usa o projeto vizinho MOTRIZ-R7 ou MOTRIZ_SRC. Os [resultados](experiencias/ilha.json) são de uma estratégia simulada com acesso às posições dos rivais.

## Asa de Cobre · WEB-004

Abra [Asa de Cobre](PROGRAMA_V1/web/asa.html). Arraste sobre o rio ou use WASD e setas. A nave dispara automaticamente. Espaço ativa o pulso defensivo e Esc pausa. Em Travessia, rompa três ondas e derrote a fortaleza. Em Resgate, colete também três cápsulas. Sobrecarga troca resistência por tiro triplo e aumenta a frequência de ataque.

[Captura no PC](evidencias/asa/voo1080.png) · [Celular](evidencias/asa/voo375.png) · [Simulações](experiencias/asa.json). Em PROGRAMA_V1 execute `node tests/flight.test.js --save`, `node tests/asa_paridade.mjs` e `python tests/asa_browser.py`. A paridade requer o projeto vizinho MOTRIZ-R7 ou MOTRIZ_SRC.

## Palco e Farol de Sal · WEB-003

Abra [Farol de Sal](PROGRAMA_V1/web/farol.html) com WebGL. Proteja o sinal costeiro em Vigília, Tempestade e Precisão. Arraste ou use as setas para mirar, mova com WASD ou o disco, dispare com Espaço ou o botão e recarregue com R. [Captura da defesa](evidencias/palco/defesa.png).

O botão de ajustes permite ampliar textos, desligar efeitos da interface e recuperar as cores anteriores nas 13 páginas da [verificação de largura](experiencias/palco.json). O Cais conserva os próprios ajustes. Os testes medem a página inicial de cada família em três tamanhos e exercitam as preferências. Para repetir, use `python PROGRAMA_V1/tests/palco_browser.py`, `node PROGRAMA_V1/tests/farol.test.js` e `node PROGRAMA_V1/tests/palco_paridade.mjs` com o MOTRIZ-R7 ao lado do PLAYER.

## Maré de Aço e Lona de Ouro · WEB-001 e WEB-002

Abra [Cais](PROGRAMA_V1/web/cais.html) localmente. Maré de Aço tem três setores, deslocamento lateral e em profundidade, inimigos em pares e três variantes de travessia. Lona de Ouro usa uma faixa de combate com assaltos de 40 segundos e disputa até duas vitórias. O modo Pontos premia seis acertos limpos por assalto. Os dois protótipos compartilham animação, controles e simulação de golpes.

O menu permite ampliar o texto, desligar os efeitos, escolher a modalidade ou abrir a interface clássica. [Menu](evidencias/cais/inicio.png) · [Impacto](evidencias/cais/impacto.png) · [Celular](evidencias/cais/luta_vertical.png)

Use WASD para mover, J para o direto, Espaço para o cruzado, K para a guarda e Esc para pausar. No celular arraste Mover e toque nos golpes. Os lutadores e o piso são 3D e os panoramas são pinturas geradas para o projeto. [Cais](evidencias/cais/porto.png) · [Ginásio](evidencias/cais/lona.png)

O [estudo prévio](PROGRAMA_V1/web/data/estudo_cais.js) orienta o desenho de materiais e a transição de guarda. Os parâmetros numéricos são experimentais. Fontes técnicas do Three.js incluem [materiais](https://threejs.org/docs/pages/MeshStandardMaterial.html), [texturas](https://threejs.org/docs/pages/Texture.html) e [interpolação](https://threejs.org/docs/pages/MathUtils.html).

Em PROGRAMA_V1, rode `node tests/quay.test.js --save`, `node tests/cais_paridade.mjs` e `python tests/cais_browser.py`. A paridade requer MOTRIZ_SRC ou o repositório vizinho MOTRIZ-R7.

## Ferro e Bruma · 01.02 a 01.08 e 02.01 a 02.08

Abra [ferro.html](PROGRAMA_V1/web/ferro.html) localmente em um navegador com WebGL. Um jogo original reúne sete duelos na abadia e oito encontros com escoltas na cidade. Cada encontro oferece Juramento, Ampulheta e Contraguarda. Os 45 modos compartilham regras, quatro classes e dois cenários. Os fundos são pinturas e a arena e os combatentes são 3D.

Use WASD para andar, J para atacar, Espaço para esquivar e K para defender. Comece a guarda quando o anel do oponente ficar dourado. O aparo abre uma janela de 56 passos para iniciar um contra-ataque. Em Contraguarda só esse golpe causa dano. Na tela de toque, arraste Mover e use os botões. Esc pausa.

[Duelo](evidencias/ferro/duelo.png) · [Cidade em tela horizontal](evidencias/ferro/cidade.png) · [Simulações](experiencias/ferro.json)

Em PROGRAMA_V1, execute `node tests/blades.test.js --save`, `node tests/ferro_paridade.mjs` e `python tests/ferro_browser.py`. A paridade usa MOTRIZ_SRC ou o repositório vizinho MOTRIZ-R7. As simulações usam comandos com acesso ao instante do ataque. A dificuldade para jogadores humanos ainda precisa de avaliação.

## Nove Casas · fichas 07.01 a 07.09

Abra [casas.html](PROGRAMA_V1/web/casas.html) em um navegador com WebGL. As nove arenas compartilham quatro classes e três modalidades. Cada partida tem três ondas. Recrute nas duas fileiras azuis, repita a compra na mesma casa para subir de nível e clique em Combater. A opção Sugestão repõe a formação inteira com uma das soluções verificadas pelo simulador.

![Arena](evidencias/casas/arena.png)

Em **Inspecionar**, arraste para girar a câmera. Selecione uma classe, alterne as cores das casas e pause a caminhada, o ataque ou a defesa. Os modelos articulados usam proporções, equipamentos e trajes por classe. A animação é procedural. Os personagens permanecem estilizados e com capacetes.

| Guarda | Lanceira | Oráculo | Batedor |
| --- | --- | --- | --- |
| ![Guarda](evidencias/casas/guarda.png) | ![Lanceira](evidencias/casas/lanceira.png) | ![Oráculo](evidencias/casas/oraculo.png) | ![Batedor](evidencias/casas/batedor.png) |

A folha de materiais foi gerada com IA e incorporada em data/forja.js para uso offline. O [MOTRIZ](https://github.com/douglascorreacavasso/MOTRIZ-Fabrica-de-Motores/tree/abece5dc287bbf56fc2b01cbeb7e7278103fee1d) calcula normais e rugosidade no supermotor Pátina, a partir de recortes de 512 × 512. Os [indicadores de relevo](experiencias/patina.json) descrevem variação do mapa de normais. Não medem realismo. Veja a aplicação em [Linha de Retorno](evidencias/retorno/bosque.png) e [Véu da Cidade](evidencias/veu/patio.png).

* `node PROGRAMA_V1/tests/order.test.js --report` grava [8.100 simulações](experiencias/estandarte.json) e as sugestões. As formações de cinco peças são amostras com semente fixa. Nas quatro ondas antes vencidas por todas as equipes testadas, a primeira linha adversária foi reforçada. Os resultados finais variam de 6 a 94 vitórias por 100 formações em cada cenário.
* `node PROGRAMA_V1/tests/estandarte_paridade.mjs` compara 720 casos de Pátina e Estandarte com as versões do MOTRIZ em MOTRIZ_SRC ou na pasta vizinha MOTRIZ-R7.
* `python PROGRAMA_V1/tests/casas_browser.py` usa Playwright e Edge para conferir a câmera, as classes, três ondas e [toque simulado](evidencias/casas/toque.png). Os grafos registram regras e experiência dos testes, sem alteração de pesos neurais.

## Linha de Retorno · fichas 06.01 a 06.19

Abra [retorno.html](PROGRAMA_V1/web/retorno.html) em um navegador com WebGL. Um jogo original de extração em primeira pessoa reúne 19 áreas procedurais e três contratos por área. Recolha duas caixas, conecte três relés em sequência ou derrube drones e recupere dois núcleos. Depois volte à saída verde e permaneça dois segundos sem dano. A mochila suporta oito quilos. A carga reduz a velocidade e os créditos de uma extração concluída ficam salvos no navegador.

![Escada das águas](evidencias/retorno/bosque.png)

Use WASD para andar, arraste a cena ou use as setas laterais para girar, Espaço para disparar, R para recarregar, E para coletar e P para pausar. O botão Descartar deixa um item opcional no chão. A mira atua no plano horizontal. Veja também [o galpão](evidencias/retorno/galpao.png) e [a tela para toque](evidencias/retorno/oeste.png).

A mata encurta o alcance dos drones, o calor prolonga a recarga, o metal limita o radar e a neve reduz a velocidade. Os cenários combinam quatro ambientes com estruturas e materiais reutilizados. Os [supermotores Horizonte e Ancoradouro](https://github.com/douglascorreacavasso/MOTRIZ-Fabrica-de-Motores/tree/69247f4dbddd80b3333acfb703d7577d6b853690) controlam a linha de tiro e a liberação dos créditos.

* `node PROGRAMA_V1/tests/salvage.test.js --report` reproduz [57 extrações](experiencias/resgate.json) e cobre interrupção, carga excessiva, perda, descarte e colisão. O robô conhece o mapa e as posições internas. A simulação não mede dificuldade humana.
* `node PROGRAMA_V1/tests/resgate_paridade.mjs` compara 720 casos com o MOTRIZ em MOTRIZ_SRC ou na pasta vizinha MOTRIZ-R7.
* `python PROGRAMA_V1/tests/retorno_browser.py` usa Playwright e Edge para testar controles, troca de área, teclado e toque simulado. Os grafos registram regras e resultados, sem alteração de pesos neurais.

## Cartas de Véspera · fichas 05.01 a 05.08

Abra [cronicas.html](PROGRAMA_V1/web/cronicas.html) no navegador após baixar a branch. São oito mistérios ilustrados, cada um com três modos e dois epílogos. Em Inquérito, marque duas provas e uma hipótese. Em Cronologia, ordene os quatro registros. Em Depoimento, mostre quais registros contradizem a testemunha. Resolvido o caso, decida se vai publicar a história ou devolvê-la em particular.

![O trem das onze](evidencias/cronicas/estacao.png)

As imagens originais desta rodada foram geradas com IA e organizadas em uma folha de oito cenas. O [MOTRIZ](https://github.com/douglascorreacavasso/MOTRIZ-Fabrica-de-Motores/tree/0302b12885ff6f72f2771272a1f14b7f4150654e) ajusta as cenas com Prisma e avalia as provas anotadas com Acareação. Os grafos dos dois programas registram o aprendizado em regras e resultados de teste. Não houve atualização de pesos neurais.

* `python scripts/prisma.py` amostra os oito recortes em 64 × 64 e grava os parâmetros de ganho e contraste.
* `node PROGRAMA_V1/tests/archive.test.js --report` percorre 576 combinações. Veja o [registro de soluções e rejeições](experiencias/cronicas.json).
* `node PROGRAMA_V1/tests/cronicas_paridade.mjs` compara 360 resultados com o MOTRIZ em MOTRIZ_SRC ou na pasta vizinha MOTRIZ-R7.
* `python PROGRAMA_V1/tests/cronicas_browser.py` usa Playwright e Edge para verificar 48 caminhos até os 16 epílogos e [toque simulado](evidencias/cronicas/serra.png).

### Revisão gráfica

| Jogo | Antes | Depois |
| --- | --- | --- |
| Oito marés | [Fundo original](evidencias/cronicas/mares-antes.png) | [Planeta, nebulosa e contorno dos projéteis](evidencias/cronicas/mares-depois.png) |
| Véu da cidade | [Pátio original](evidencias/cronicas/veu-antes.png) | [Sombras de contato, folhagem e luz local](evidencias/cronicas/veu-depois.png) |

## Véu da cidade · fichas 04.01 a 04.08

Abra [veu.html](PROGRAMA_V1/web/veu.html) no navegador com WebGL. O jogo de furtividade tática reúne oito mapas 3D originais. Em Arquivo, recupere a prova. Em Escolta, proteja também a casa ocupada pela testemunha até chegar ao abrigo. Em Apagão, desative três relés. Todos os trajetos terminam no portão verde.

![Pátio das figueiras](evidencias/veu/patio.png)

Use o toque, as setas ou WASD. Espaço espera. O círculo indica onde a isca pode cair. O guarda investiga ruído pelo corredor e reconhece o jogador exposto à luz. Parede e sombra interrompem a visão. A sombra permite ouvir metal. Contato ou 100 pontos de alerta encerram a missão. [Ver a tela móvel](evidencias/veu/neve.png).

A implementação inclui os motores do [MOTRIZ](https://github.com/douglascorreacavasso/MOTRIZ-Fabrica-de-Motores/tree/c2f208b8d89573f9187d52089d3b8e28f73c8144) e reaproveita o esqueleto articulado e os mapas de materiais do PLAYER. As regras são discretas, com ações por turno e câmera ortográfica.

* `node PROGRAMA_V1/tests/veil.test.js --report` verifica cantos, ruído, isca, captura, prazo e [24 rotas de vitória](experiencias/vigia.json). A busca conhece o estado interno dos guardas e usa movimento e espera. Os deslocamentos são índices em uma grade com 11 colunas.
* `node PROGRAMA_V1/tests/vigia_paridade.mjs` compara 360 casos com a versão do MOTRIZ em MOTRIZ_SRC ou na pasta vizinha MOTRIZ-R7.
* `python PROGRAMA_V1/tests/veu_browser.py` usa Playwright e Edge para jogar uma missão pelo teclado, testar toque e registrar duas telas.

## Oito marés · fichas 03.01 a 03.08

Baixe esta branch e abra [mares.html](PROGRAMA_V1/web/mares.html) no navegador. Cada capítulo apresenta uma formação de projéteis e três objetivos. No duelo, alinhe o tiro automático com o núcleo. No resgate, intercepte seis cápsulas. Em rasantes, sobreviva por 30 segundos e passe perto de 30 tiros. Arraste na arena ou use WASD, setas, Shift para precisão e Espaço para descarregar o pulso. P pausa o voo.

![Orquídea polar](evidencias/mares/polar.png)

O [MOTRIZ](https://github.com/douglascorreacavasso/MOTRIZ-Fabrica-de-Motores/tree/14959867de260fd8e735aa0d82af60a68cefe2eb) fornece o código dos supermotores Égide e Farol. A implementação offline usa a fonte comum de ondas com uma exportação adicional para os testes Node. O Égide considera o movimento relativo entre quadros. O Farol avalia 17 alternativas a cada onda, aproximando as trajetórias por segmentos por 0,4 s. Feixes, ricochetes e mudanças de rumo podem invalidar a previsão.

* Execute `node PROGRAMA_V1/tests/tide.test.js --report` para reproduzir os [24 voos](experiencias/ondas.json). O robô calcula o movimento com acesso às posições e velocidades internas.
* Com Node 22.15+ e MOTRIZ_SRC apontando para o repositório MOTRIZ, `node PROGRAMA_V1/tests/ondas_paridade.mjs` compara 360 casos.
* Com Playwright e Edge, `python PROGRAMA_V1/tests/mares_browser.py` percorre todos os links de modo e exercita teclado e toque simulado em dois capítulos. [Ver tela móvel](evidencias/mares/toque.png).

## Cartas da maré

Abra [campanhas.html](PROGRAMA_V1/web/campanhas.html) no navegador após baixar a branch. A [Oficina](PROGRAMA_V1/web/oficina.html) separa campanhas, estudos de travessia e jogos próprios.

![Guarda da passagem](evidencias/campanhas/guarda.png)

As 225 fichas oferecem três modos cada, distribuídos entre 11 famílias de regras. Cada partida tem duas etapas, escolhas de custo e risco, dois destinos e epílogos que respondem à reserva final. Vencer o jogo ou a travessia correspondente concede uma provisão. Após duas derrotas, a repetição oferece ajuda progressiva até três pontos. O histórico fica no navegador. Veja a [versão para toque](evidencias/campanhas/toque.png).

São campanhas originais de tabuleiro com regras compartilhadas. O acervo mantém 299 entradas de protótipo em 99 fichas, incluindo os 27 modos de Nove Casas. As outras 126 ainda precisam de implementações específicas. Nenhuma equivalência visual foi aprovada.

### Como reproduzir a análise

O [MOTRIZ](https://github.com/douglascorreacavasso/MOTRIZ-Fabrica-de-Motores/tree/3df81438badb8a2bc86285798d468a8ec7a7adec) fornece dez detectores de textura, dez de complexidade e dez de história. Para regenerar os perfis, configure MOTRIZ_SRC, FOTON_SRC (revisão 2bafbb9) e CROMAVEU_SRC (Studio 0.51.7, diretório candidate) com os respectivos projetos. Use Python com NumPy, OpenCV, Pillow, Playwright, Edge e as dependências dos estúdios. Com o lote privado do Atlas em atlas_local/lote, execute scripts/quadros_player.py, scripts/pilares.py e scripts/relief.py, nessa ordem. Os arquivos gerados já estão incluídos para jogar offline.

O FOTON aplica curva, contraste e nitidez aos dez materiais. O CROMAVÉU compara aparência e avalia as paletas. O PLAYER usa mapas de luminância locais no WebGL. A análise visual partiu de 23 quadros de jogos e 652 estudos reduzidos a 24 × 24. Os detectores narrativos e de complexidade avaliam os caminhos anotados e o grafo de decisões da campanha. Os [alertas](experiencias/pilares_resumo.json) são indícios para revisão. Veja o [registro por perfil](experiencias/pilares_aplicacao.json).

### Testes e aprendizado

Execute `node PROGRAMA_V1/tests/expedition.test.js --report` para gerar os [resultados das 1.350 etapas](experiencias/expedicoes.json). A busca inicial por distância perdeu 18 etapas de infiltração. Considerar a fase das patrulhas reduziu esse total a uma. Recuperar uma vida ao coletar selos ou chaves resolveu o caso restante. O robô conhece os alvos ocultos e a sequência dos interruptores. Os testes demonstram soluções possíveis sem assistência, sem medir a dificuldade para um jogador novo. Execute `python PROGRAMA_V1/tests/campanhas_browser.py` para conferir recuo, toque simulado e dois finais no Edge. O grafo registra a experiência sem alterar pesos neurais.

## Acesso e distribuição
Programa local; instalador único e regressões ainda devem ser verificados. Manter motores existentes.

- [Página inicial](index.html)
- [Orientações existentes](LEIA-ME.md)

## English
Experimental game editor; installer and regression validation pending.

## Manutenção e qualidade
- [Protocolo universal de desenvolvimento e instalação](https://github.com/douglascorreacavasso/DOCUMENTA-O-BASE/blob/main/PROTOCOLO.md)
- [PTSA v1.0](https://github.com/douglascorreacavasso/DOCUMENTA-O-BASE/blob/main/PTSA_PROTOCOLO_V1.0.md)
- Auditor estático de estrutura: `scripts/auditar_protocolos.py` (ferramenta de desenvolvimento, não instalador).

Estado: documentação inicial de adequação, 15/12/2026. Nenhuma homologação completa presumida. Versão, licença e plataformas finais devem ser verificadas antes de distribuir.

## Referência óptica verificável
Abra `PROGRAMA_V1/web/vision-reference.html` para revisar manifest.json, reference.json e observed.png exportados por OTA/OCROTA/VOTRA. Confere SHA-256 e mostra malha aramada e textura original, sem colisão, sem rig e sem modificar o importador de sólidos. Use servidor local seguro se WebCrypto não estiver disponível via file://.

## Casa dos enigmas

Abra [enigmas.html](PROGRAMA_V1/web/enigmas.html) localmente. Cada jogo tem três modos. A biblioteca soma 13 jogos em oito fichas. Os modos são contados separadamente no inventário.

| Ficha | Base | Variação 1 | Variação 2 |
|---|---|---|---|
| NEW-031 | [Sudoku](evidencias/enigmas/NEW-031.png) | Soma de vizinhos | Pistas ocultas |
| NEW-032 | [Nonograma](evidencias/enigmas/NEW-032.png) | Pintura espelhada | Fundo invertido |
| NEW-033 | [Caixas](evidencias/enigmas/NEW-033.png) | Tração magnética | Deslizamento no gelo |
| NEW-027 | [Líquidos](evidencias/enigmas/NEW-027.png) | Transferência unitária | Vaso bloqueado |
| CARD-004 | [Pirâmide](evidencias/enigmas/CARD-004.png) | Soma 14 | Pares iguais |

![Cais de cobre](evidencias/enigmas/NEW-033.png)

A [Oficina do Atlas](PROGRAMA_V1/web/oficina.html) filtra as fichas com jogos próprios, jogos pendentes e travessias. Com o atlas local extraído, execute `python scripts/lote_atlas.py` com Edge e Playwright. A execução salva as prévias, as receitas e o progresso em `PROGRAMA_V1/web/atlas_local/lote`, fora do Git. O comando retoma o lote. Use `--refazer` depois de modificar o motor. A oficina mostra o progresso da cópia local.

O [relatório do lote](experiencias/lote_r7.json) registra 675 travessias concluídas em 225 fichas. O robô percorre a rota simulando controles no motor, com acesso à posição e aos pontos do caminho. Uma travessia completa verifica que o percurso é navegável. Não valida o gênero original, o acabamento visual ou a experiência de um jogador humano.

Execute `node PROGRAMA_V1/tests/enigmas.test.js` para verificar os desafios e `python PROGRAMA_V1/tests/enigmas_browser.py` para testar os controles.

## Jogos inspirados na ficha 01.01

Para jogar, baixe a branch, extraia a pasta e abra [inspirados.html](PROGRAMA_V1/web/inspirados.html) no navegador com WebGL 2. Os dois jogos independem do documento original. No GitHub, as imagens abaixo são capturas do jogo.

### Rosácea das Marés

Gire os espelhos e leve o feixe de luz até o cristal de saída. São três câmaras. Use toque, mouse ou setas e Espaço.

![Tabuleiro com espelhos e feixe](evidencias/brasa/rosacea.png)

### Vigília das Cinzas

Leve os cristais ao altar e pule os anéis de fogo. Arraste ou use WASD e Espaço.

![Arena de resgate](evidencias/brasa/vigilia.png)

### Catedral e motor BRASA

Na [cena experimental](PROGRAMA_V1/web/cain_atlas.html), aproxime-se do fogo e use **E** para água ou **G** para gelo. A fogueira apagada deixa de restaurar vida. Reiniciar recupera o estado inicial. O efeito é uma regra fictícia desta cena.

| Fogueira acesa | Vapor e fumaça após a água |
|---|---|
| ![Fogueira](evidencias/brasa/fogueira.png) | ![Vapor](evidencias/brasa/vapor.png) |

O [BRASA](motriz/brasa/0.1.0) pontua a diferença entre recortes de brilho, contraste e branco excessivo. A [receita](experiencias/motriz_brasa.json) usa o planejador V32 integrado ao APRENDIZ, Luz e Material Visual, o avaliador de fórmulas e o motor de regras do MOTRIZ. Dois quadros orientam a seleção e outros dois testam a escolha. O desvio de 0,1218 para 0,0056 se refere apenas à fogueira em um enquadramento. A análise metacognitiva verifica o grafo e registra os ensaios em memória local. O motor permanece candidato.

As [regras e medições](experiencias/regras_corpo_fogo.json) usam [proporções para desenho](https://www.proko.com/course-lesson/human-proportions-average-figure), [fases do passo](https://pmc.ncbi.nlm.nih.gov/articles/PMC10113840/) e [balanço dos braços](https://pubmed.ncbi.nlm.nih.gov/21945656/). Os limites são escolhas artísticas. A [referência equina](https://pubs.extension.wsu.edu/product/beginning-horsemanship-mm/) fundamenta dois padrões de apoio, sem modelo equino. A pesquisa de fontes foi manual. A aplicação avalia as regras localmente.

Para repetir os testes, use Node em `PROGRAMA_V1/tests/brasa.test.js` e Python com Playwright e Edge em `PROGRAMA_V1/tests/brasa_browser.py`. Para recalibrar, use Python com NumPy, Pillow, Playwright, o R7 extraído e o histórico Git contendo 50d96c7a. Configure MOTRIZ_SRC para o [MOTRIZ](https://github.com/douglascorreacavasso/MOTRIZ-Fabrica-de-Motores/tree/e95f9c23c58d10f58f661233d8cf014d3cd79295) e META_SRC para a [Fábrica de Metacognição](https://github.com/douglascorreacavasso/Fabrica_Metacognicao/tree/48261bcbd8f00ad4f500304e235e4c2bb2090989). Rode `python scripts/motriz_brasa.py` e `python scripts/regras_corpo_fogo.py`.

## Biblioteca experimental do Atlas R7

Abra [os 13 jogos experimentais](PROGRAMA_V1/web/atlas_r7.html) com o navegador ou entre em **Exemplos jogáveis → Abrir biblioteca ampliada → Atlas R7**. Os jogos funcionam em uma janela dentro do editor. O editor de projetos ainda não importa suas fases.

| Ficha | Base autoral | Variações jogáveis |
| --- | --- | --- |
| 01.01 | Estudo 3D da catedral | Rosácea das Marés e Vigília das Cinzas |
| CARD-012 | Estuário | Maré móvel e Duelo de bordo |
| NEW-001 | Porto Circular | Reserva verde e Corrida das docas |

Use setas e Enter ou toque nas cartas. Na cidade, arraste ou use as setas. O jogo salva recordes no navegador quando há armazenamento disponível.

O [inventário](experiencias/atlas_r7.json) acompanha as 225 fichas do R7. Oito têm protótipos vinculados neste lote. As listas de aprovação estão vazias. Há 11 jogos 2D e dois jogos em WebGL. Faltam a comparação visual, a validação em aparelho físico e os demais jogos. Nenhuma imagem do documento foi distribuída.

Para reconstruir o inventário, execute `python scripts/inventario_atlas_r7.py caminho-do-atlas.docx` na raiz. Para validar a biblioteca, execute os testes abaixo.

```sh
node PROGRAMA_V1/tests/atlas_r7.test.js
node PROGRAMA_V1/tests/catalogo_jogos.test.js
node PROGRAMA_V1/tests/development_graph.test.js
```

O grafo incorpora 25 registros técnicos da instalação 5.45.8, sem URLs privadas, além do registro experimental R7. Esses registros descrevem experiências de desenvolvimento e não alteram os pesos neurais.

## CAIN e o Atlas 3D

Abra [Oficina de mundos](PROGRAMA_V1/web/cain_atlas.html) no Edge com WebGL 2. Use **Usar outra imagem** para testar um PNG, JPEG ou WebP local. Para habilitar a lista do atlas no seu computador, rode na raiz do projeto o comando abaixo com o caminho do documento.

```sh
python scripts/extrair_atlas_local.py caminho-do-atlas-R7.docx
```

O extrator cria a pasta local ignorada pelo Git e excluída do empacotamento Windows. O modo avulso não exige o documento. A receita JSON salva medições e o percurso, sem a fotografia.

A análise usa luminância, contraste, distribuição de cor, regiões quentes e perfil das bordas. A escolha de material usa palavras da ficha e um resumo dos oito registros de materiais do PLAYER. O adaptador CAIN R19 busca percursos em grade. O renderizador Three.js constrói a cena por regras programadas, com pórtico, pátio ou bosque, relevo e texturas derivados de amostras de contraste. Essa abordagem não estima profundidade métrica nem recupera detalhes ocultos.

A ficha 01.01 recebeu o primeiro estudo jogável. O modo base usa combate e repouso quando previstos pela ficha. As duas variações usam selos e limite de tempo. As demais fichas são estudos de exploração no mesmo motor, sem equivalência aos jogos de referência. A comparação de bordas usa o primeiro quadro, normalizado em 192 × 144, e depende do enquadramento. A aprovação visual segue pendente.

Com o atlas extraído, Playwright e Edge disponíveis, execute `python PROGRAMA_V1/tests/cain_atlas_browser.py`. O teste verifica as 225 imagens, três rotas por ficha e as três travessias da primeira ficha. O navegador usa renderização por software durante esse teste.

## Duas Margens · WEB-053

[Abrir no PLAYER](PROGRAMA_V1/web/margens.html) · [Vídeo](evidencias/margens/personagens.mp4) · [Pesquisa](experiencias/estudo_margens.json)

Lia e Caio decidem o futuro da rádio em três episódios originais. Use 1 ou 2 para responder e Voltar para experimentar outra decisão. As cinco primeiras respostas formam o vínculo e a sexta determina o rumo. O diário preserva os finais descobertos no navegador.

O estudo prévio indexou 143 registros e reuniu 148 fontes. Aplicamos a duração da sequência de A Casa das Marés, a interpolação de Cais, o vínculo e as piscadas de O Último Ramal e os controles de Palco. Os retratos em SVG alternam voz visual e escuta. A articulação é estimada pela grafia, sem dublagem. O modelo é ilustrado em 2D.

Para conferir os 192 percursos, rode `node PROGRAMA_V1/tests/drama.test.js`. Para comparar os supermotores, use `node PROGRAMA_V1/tests/margens_paridade.mjs` com MOTRIZ_SRC apontando para o repositório do MOTRIZ. O teste `python PROGRAMA_V1/tests/margens_browser.py` requer Playwright e Edge.

## Sal da Lua · WEB-008

[Jogo](PROGRAMA_V1/web/sal.html) · [Vídeo](evidencias/sal/duelo.mp4) · [Pesquisa](experiencias/estudo_sal.json)

Três missões de duelo em tempo real no mesmo cenário. Use 1 para corte, 2 para defesa, 3 para golpe forte e P para pausar. Defenda quando restarem menos de 0,7 s. Entre lacres escolha espada, armadura ou cura. A opção Ver rival troca a câmera de rosto. Requer WebGL. O equipamento e o progresso de combate duram uma partida.

A pesquisa indexou 146 registros incluindo o estudo atual. O jogo aplica proporções e rugosidade de Ilha, transição de Cais, piscadas de Ramal e atuação de Duas Margens. A pele é deformada por vértices e os acessórios e olhos são malhas separadas. Os dois personagens compartilham a estrutura facial estilizada. Os ajustes são procedurais.

Execute `node PROGRAMA_V1/tests/lunar.test.js`, `node PROGRAMA_V1/tests/sal_paridade.mjs` e `python PROGRAMA_V1/tests/sal_browser.py`. Para a paridade configure MOTRIZ_SRC com o caminho do MOTRIZ. O teste visual usa Playwright e Edge.

## Orla de Âmbar · WEB-009

[Jogar](PROGRAMA_V1/web/orla.html) · [Vídeo](evidencias/orla/turnos.mp4) · [Pesquisa](experiencias/estudo_orla.json)

Nara e Ivo enfrentam a arraia de vidro por turnos em três missões na mesma arena. Use 1 para cortar, 2 para lançar magia, 3 para proteger ambos e 4 para curar e reviver. A magia que corresponde à fraqueza interrompe o ataque. Cada vitória deixa uma medalha no navegador. Requer WebGL.

O estudo anterior à implementação indexou 149 registros incluindo a pesquisa atual. O jogo usa o corpo articulado do PLAYER, proporções de Ilha, transições de Cais, piscadas de Ramal, atuação de Duas Margens e a máscara e o duelo de Sal da Lua. Os materiais, expressões e mechas são procedurais. A câmera de rosto usa uma camada separada.

Execute `node PROGRAMA_V1/tests/amber.test.js` para explorar estados distintos até o nono turno. A contagem de transições inclui apenas ações válidas. Para paridade execute `node PROGRAMA_V1/tests/orla_paridade.mjs` com MOTRIZ_SRC apontando para o MOTRIZ. Com Playwright e Edge execute `python PROGRAMA_V1/tests/orla_browser.py` para repetir as rotas vencedoras.

## Vigília Boreal · WEB-010

[Solo](PROGRAMA_V1/web/vigilia.html) · [Vídeo](evidencias/vigilia/abrigo.mp4) · [Pesquisa](experiencias/estudo_vigilia.json)

Controle Luma com Raul automático ou jogue uma missão cooperativa em dois navegadores. Use 1, 2 ou 3 para escolher o abrigo azul. J ataca, K consome duas energias para curar e reviver. Golpes sincronizados e ataques no último terço da onda dão bônus. A batalha termina com a destruição do núcleo, queda da dupla ou fim das ondas. As medalhas ficam no navegador.

A dupla requer Node 22 ou superior. No Windows abra `PROGRAMA_V1/VIGILIA_DUPLA.cmd` ou execute `node PROGRAMA_V1/vigilia_server.cjs`. Abra http://127.0.0.1:8791 em duas abas. Para dois aparelhos na mesma rede confiável, use `node PROGRAMA_V1/vigilia_server.cjs --lan` e abra o IP local do anfitrião na porta 8791. HTTP sem autenticação de usuários, uma sala temporária, sem persistência no servidor. Encerre com Ctrl+C. A saída de um jogador pausa o combate e a primeira vaga livre pode ser ocupada por outra sessão.

O estudo prévio indexou 152 registros incluindo a nova pesquisa. Reaproveita corpo articulado, materiais de Orla, atuação e transição de jogos anteriores. A íris é uma textura fixa recortada pelas pálpebras. Os personagens são estilizados.

Testes em `PROGRAMA_V1/tests` com Node para boreal.test.js e vigilia_paridade.mjs e Python com Playwright e Edge para vigilia_browser.py. Configure MOTRIZ_SRC para apontar à pasta do MOTRIZ.

## A Guarda do Vale · WEB-051

[Jogar](PROGRAMA_V1/web/vale.html) · [Comparação](evidencias/vale/comparacao.png) · [Partida](evidencias/vale/guarda.mp4) · [Estudo](experiencias/estudo_vale.json)

Selecione um losango para andar até duas casas e atacar automaticamente. Mira tem alcance de duas casas e Dário de uma. Manter posição ataca ou recupera vida se não houver alvo. Os retratos 3D usam WebGL e o tabuleiro tem peças vetoriais.

A pesquisa indexou 155 registros incluindo o estudo atual. Os retratos combinam topologia Blender, movimentos do PLAYER e campos do MOTRIZ. Os mapas do uniforme usam Alfaiataria e FOTON. A comparação VOTRA usa capturas de 400 × 450 dos dois jogos com suas próprias câmeras e luzes. As métricas ópticas não avaliam naturalidade.

### Créditos e reprodução

Geometria de cabeça e pescoço adaptada de [Human Base Meshes v1.1.0](https://download.blender.org/demo/asset-bundles/human-base-meshes/human-base-meshes-bundle-v1.1.0.zip) por Blender Studio e comunidade Blender, domínio público CC0 conforme README interno. Somente a geometria recortada e processada foi incluída. Para reproduzir, use Python 3.11 com bpy 4.3.0 e NumPy 1.26.4 em `python scripts/vale_blender.py human_base_meshes_bundle.blend`. Execute `scripts/vale_foton.py` com FOTON_SRC apontando à raiz do FOTON Studio e `scripts/vale_votra.py` com VOTRA_SRC apontando à instalação do VOTRA. A avaliação requer Edge, Playwright, OpenCV e NumPy. Os testes estão em PROGRAMA_V1/tests/valley.test.js, vale_paridade.mjs e vale_browser.py.

## Cartas do Estuário · WEB-011

[Jogar](PROGRAMA_V1/web/estuario.html) · [Partida](evidencias/estuario/cartas.mp4) · [Estudo](experiencias/estudo_estuario.json) · [Gola antes e depois](evidencias/estuario/gola.png)

Explore os hexágonos com névoa e funde portos em casas vizinhas. Selecione o território e depois confirme a ação. Portos azuis produzem e três guardas retomam um porto rubro vizinho. Cada missão tem uma meta própria.

A Guarda do Vale e Cartas do Estuário compartilham a nova malha cervical do Blender Studio. O recorte passa a alcançar 222 mm abaixo dos olhos. O colar tem uma borda elíptica rebaixada na frente. O teste `node PROGRAMA_V1/tests/collar.test.cjs` percorre 360 poses por personagem, mede o afastamento vertical do queixo à frente da gola e uma margem radial conservadora abaixo da borda. São medidas de vértices amostrados na geometria do jogo. O teste também verifica a repetição da pose sem deformação cumulativa.

Os dez retratos listados no estudo forneceram estatísticas de iluminação por região, sem distribuição das fotografias. Os materiais e as identidades são fictícios. VOTRA mede sinais ópticos e não avalia naturalidade. Para reproduzir a simulação de 1.200 partidas execute `node PROGRAMA_V1/tests/delta.test.js`. Use `python PROGRAMA_V1/tests/estuario_browser.py` com Edge e Playwright para repetir as vitórias.

## Farol de Âmbar · WEB-012

[Jogar](PROGRAMA_V1/web/facho.html) · [Partida](evidencias/farol/farol.mp4) · [Pesquisa](experiencias/estudo_farol.json)

Selecione um posto e construa uma balista, uma torre de gelo ou um morteiro. Defenda a luz nas três estradas. O clarão atrasa todos os invasores e recarrega em 14 segundos de simulação. Durante a pausa é possível comprar, vender e melhorar. Use Ampliar e desloque a vista para inspecionar o terreno. As medalhas ficam no armazenamento do navegador.

Execute `node PROGRAMA_V1/tests/beacon.test.js` para simular 300 partidas e `python PROGRAMA_V1/tests/farol_browser.py` com Edge, Playwright e FFmpeg para jogar os três planos registrados. As porcentagens de vitória desses planos simulados não medem a dificuldade para jogadores reais. Os nomes de arquivos do jogo anterior Farol de Sal foram preservados.

## Marés de Jade, Passo dos Grifos e Vila do Cobre

Consulte a [fila do Atlas](FILA_ATLAS.md) ou atualize a lista com `python scripts/fila_atlas.py` após regenerar o catálogo. Cada ficha abaixo tem um protótipo com três missões. As versões inspiradas independentes e a avaliação visual são etapas distintas.

- [Marés de Jade](PROGRAMA_V1/web/jade13.html) · WEB-013. Iara conduz a ofensiva contra a máquina. Escolha a rota, inicie a partida e acompanhe seus soldados. Quando cair a torre, selecione a rota novamente para avançar ao núcleo. Não há multijogador em rede.
- [Passo dos Grifos](PROGRAMA_V1/web/grifos47.html) · WEB-047. Ruan apresenta o combate por turnos. Escolha um aliado e um destino livre. Um ataque automático encerra o movimento se houver alvo ao alcance. Clique diretamente no adversário para escolher o alvo. A arqueira alcança duas áreas.
- [Vila do Cobre](PROGRAMA_V1/web/cobre50.html) · WEB-050. Bento coordena a colheita e a defesa final. Dalva assume na missão das fundições. Alterne entre trigo e madeira, recrute guardas, construa a torre e repare o portão. Toque na estrada para mudar o ponto de reunião.

O elenco usa a malha CC0 descrita na seção de A Guarda do Vale. Cada personagem tem parâmetros de geometria, materiais e indumentária próprios. Consulte [pesquisa](experiencias/estudo_trinca.json), [simulações](experiencias/trinca.json) e [poses](experiencias/trinca_gola.json). Os testes de lógica usam cenários simulados e não medem a experiência de jogadores reais. Execute com Node os testes fronts.test.js, trinca_gola.cjs e trinca_paridade.mjs em PROGRAMA_V1/tests. Para as partidas gravadas, execute `python PROGRAMA_V1/tests/trinca_browser.py` com Playwright, Edge e FFmpeg.

## Baía das Acácias · WEB-014

[Jogar](PROGRAMA_V1/web/alameda.html) · [Partida](evidencias/alameda/baia.mp4) · [Estudo](experiencias/estudo_alameda.json)

Construa em lotes destacados ao lado das ruas ativas. A entrada viária fica no oeste. Use Rua ao lado do rio para estender uma ponte horizontal nas linhas 3 a 5. As estações de água atendem casas a até cinco trechos pela rede. Cada estação e cada mercado sustentam até 60 pessoas. Cada jardim retém três pontos de chuva. Os valores são regras do simulador. Avance um mês para arrecadar, pagar despesas e receber moradores.

As três missões compartilham uma maquete e têm objetivos próprios. Conclua Primeiro bairro com 80 moradores. Em Duas margens, alcance 100 moradores e duas casas ligadas a leste. Em Jardins da baía, mantenha 100 moradores e drenagem suficiente no fechamento do ano. Em todas, o saldo mensal deve ser não negativo e os lotes devem estar ligados. O comando Desfazer restaura o mês anterior ou a última obra.

Para reproduzir os testes execute `node PROGRAMA_V1/tests/bay14.test.js`, `node PROGRAMA_V1/tests/alameda_paridade.mjs` e `python PROGRAMA_V1/tests/alameda_browser.py`. O último usa Edge, Playwright e FFmpeg.

## Sítio das Andorinhas · WEB-015

[Jogar](PROGRAMA_V1/web/safra.html) · [Partida](evidencias/safra/sitio.mp4) · [Estudo](experiencias/estudo_safra.json)

Colha o primeiro rabanete, escolha sementes e toque em um canteiro vazio. Confira a previsão antes de gastar água. A chuva rega toda a horta. O número junto à umidade indica quanto falta para colher. Rabanete, cenoura e tomate precisam de 2, 3 e 4 turnos úmidos. Os prazos são fictícios. Cada colheita conta para a cesta e rende moedas.

As três missões do mesmo jogo duram 6, 8 e 10 dias. Na Feira da vila, entregue três rabanetes e duas cenouras. No Verão seco, entregue três cenouras e três tomates com 20 moedas em reserva. Na Festa da colheita, entregue quatro de cada cultura e acumule 42 moedas.

Execute `node PROGRAMA_V1/tests/garden15.test.js`, `node PROGRAMA_V1/tests/safra_paridade.mjs` e `python PROGRAMA_V1/tests/safra_browser.py`. O último usa Edge, Playwright e FFmpeg.

## Oficina das Marés · WEB-016

[Jogar](PROGRAMA_V1/web/oficina16.html) · [Partida](evidencias/oficina16/doca.mp4) · [Estudo](experiencias/estudo_oficina16.json)

Construa uma linha de produção na doca. Toque nas setas verdes para ligar as estações em ordem. Toque em um trecho anterior para voltar até ele. O navegador guarda a rota e a aceleração por missão quando o armazenamento local está disponível. A partida recomeça ao recarregar.

Em Farol da barra, entregue quatro placas de cobre. Em Guincho sul e Dique da ilha, acrescente a etapa do torno e entregue cinco e sete engrenagens respectivamente. O tempo mostrado em cada máquina é a espera adicional antes do transporte. Uma máquina pode ser acelerada por vez. Use Um pulso para acompanhar as filas e Editar rota para interromper a produção e testar outra solução. A meta média divide o prazo pelo pedido e inclui o tempo de percurso. As esperas são contadas por peça bloqueada a cada pulso.

Execute `node PROGRAMA_V1/tests/doca16.test.js`, `node PROGRAMA_V1/tests/oficina16_paridade.mjs` e `python PROGRAMA_V1/tests/oficina16_browser.py`. O último usa Edge, Playwright e FFmpeg.

## Correio das Brumas · WEB-017

[Jogar](PROGRAMA_V1/web/bruma.html) · [Voo](evidencias/bruma/voo.mp4) · [Estudo](experiencias/estudo_bruma.json)

O hidroavião começa em voo. Use as setas, WASD ou os botões na tela. A seta para cima sobe. Solte os comandos para nivelar e corrija o vento lateral indicado à direita. A distância no centro mede quanto falta até o plano do arco. O centro da aeronave precisa passar dentro do círculo. Mantenha a altura entre 3 e 127 m e a distância lateral ao eixo do canal até 108 m. Os parâmetros são fictícios e a pilotagem é assistida.

Cruze 4 de 5 arcos em Farol do Sul, 5 de 6 em Costa do Sol e 7 de 8 em Última luz. A demonstração percorre a rota sem registrar medalhas. Use Espaço para pausar. Requer WebGL.

Testes com Node em `PROGRAMA_V1/tests/voo17.test.js` e `PROGRAMA_V1/tests/bruma_paridade.mjs`. Com Playwright e Edge execute `python PROGRAMA_V1/tests/bruma_browser.py` e `python PROGRAMA_V1/tests/bruma_teclado.py`. Defina VIDEO=1 para gravar a demonstração com FFmpeg.

## Barcas do Açor · WEB-048

[Jogar](PROGRAMA_V1/web/barcas.html) · [Partida](evidencias/barcas/barcas.mp4) · [Estudo](experiencias/estudo_barcas.json)

Distribua a frota pelas quatro linhas para o porto central. Cada barca transporta até seis pessoas por dia. Use − para liberar uma barca e + para destiná-la a outro cais. Há duas vagas por linha. Comprar uma barca custa 36 e não a coloca automaticamente em serviço. A ressaca aumenta a despesa em quatro por barca escalada. A fila que ficou no cais passa ao dia seguinte.

Confira a previsão antes de partir. Selecione uma linha para ver tarifa, custo e saldo. Para cumprir o contrato, mantenha o caixa positivo ou zerado durante a temporada e alcance as metas de reserva, embarques totais e mínimo por ilha ao fim de 5, 6 ou 8 dias. Desfazer recupera a última ação, inclusive depois da partida final. Requer WebGL.

Testes com Node em `PROGRAMA_V1/tests/frota48.test.js` e `PROGRAMA_V1/tests/barcas_paridade.mjs`. Com Playwright, Edge e FFmpeg execute `python PROGRAMA_V1/tests/barcas_browser.py`.

## Refúgio da Neblina · WEB-018

[Jogar](PROGRAMA_V1/web/neblina.html) · [Partida](evidencias/neblina/neblina.mp4) · [Estudo](experiencias/estudo_neblina.json)

Escolha uma construção. Os ícones indicam quanto você tem e quanto precisa. Toque nos materiais em falta para localizar e coletar os recursos. O guarda segue automaticamente as trilhas. Use Aproximar para acompanhar a caminhada. Os efeitos de coleta e conclusão podem ser desligados.

A casa exige base, paredes e telhado. Proteja a fogueira da chuva e cuide da energia e do calor. Extraia uma pedra à mão, três com a picareta ou seis com a perfuratriz, respeitando o limite de 16. A máquina entrega uma pedra extra por turno após a instalação. Faça a ponte e leve a picareta para buscar cobre. As cinco fases têm mapas com recursos em posições diferentes, metas próprias e inventários independentes.

[Rotas de teste](experiencias/lavra.json) · [Fábrica de comparação FOTRIZ](experiencias/fabrica_lavra.json)

Execute `node PROGRAMA_V1/tests/trilha18.test.js`, `node PROGRAMA_V1/tests/neblina_paridade.mjs`, `node PROGRAMA_V1/tests/lavra_paridade.mjs` e `python PROGRAMA_V1/tests/neblina_browser.py`. O último usa Edge, Playwright e FFmpeg. Com FOTRIZ R2 instalado, execute `python scripts/fabrica_lavra.py` para comparar cenários sintéticos com a versão b34d3bc0. A verificação geométrica mede a folga da antiga trilha entre campo e pedreira. Os cenários sintéticos não estimam resultados de jogadores reais.

## Vila das Nascentes · WEB-019

[Jogar](PROGRAMA_V1/web/nascentes.html) · [Partida](evidencias/nascentes/nascentes.mp4) · [Estudo](experiencias/estudo_nascentes.json) · [Comparação FOTRIZ](experiencias/fabrica_nascentes.json)

Selecione um lote no mapa ou na lista, escolha uma ferramenta e confirme. Na tela 3D também é possível usar as setas e Enter. O navegador salva cada cenário separadamente quando o armazenamento local está disponível. A opção Reiniciar afeta só o cenário atual e pode ser desfeita antes de sair dele. O modo livre tem materiais ilimitados.

Colete madeira e pedra. Escave ou eleve lotes vazios para conduzir água em nível ou em descida. Cada canal precisa compartilhar um lado com a rede ativa. O moinho substitui um canal que recebe água de um nível superior. Plante o pomar ao lado da rede e construa uma casa vizinha ao pomar irrigado com até um nível de diferença. Use Casa três vezes no mesmo lote para completar fundação, paredes e telhado. Os caminhos e mirantes são decorativos.

Execute `node PROGRAMA_V1/tests/vila19.test.js`, `node PROGRAMA_V1/tests/nascentes_paridade.mjs` e `python PROGRAMA_V1/tests/nascentes_browser.py`. O último usa Edge, Playwright e FFmpeg. Com FOTRIZ R2 instalado, `python scripts/fabrica_nascentes.py` compara a regra simplificada de conexão sem alturas com o modelo de gravidade em 512 casos sintéticos de quatro lotes.
