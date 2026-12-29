// PLAYER · base de dados dos jogos do Atlas: as 156 séries do índice e mais 9 estudadas em ficha própria, cada uma com o gênero, a regra central e o tipo de jogo do PLAYER que a cobre.
// Só nomes, como referência de estudo, e a regra escrita com palavras próprias. Nenhuma imagem, texto, personagem ou código dessas obras está aqui nem entra nos jogos.
'use strict';
(function (G) {
  // nome|gênero|regra central|tipos do PLAYER (~ antes do nome = cobre só uma parte). O que ainda não existe no PLAYER aparece como "falta" sozinho.
  const TXT = `
Streets of Rage 4|Briga de rua|Avançar pela rua derrotando grupos, com golpes em sequência e golpe especial|~luta ~horda
Street Fighter 6|Luta|Dois lutadores, distância, defesa na hora certa e barra de especial|luta
Xonotic|Tiro em primeira pessoa|Movimento rápido em arena, armas no chão e pontos por abate|~visao
Tyrian|Tiro de nave|Rolagem para cima, ondas de inimigos e melhoria da nave entre fases|espaco
Fortnite|Batalha até o último|Área segura que encolhe, coleta de armas e construção de abrigo|~horda
The Secret of Monkey Island|Aventura de apontar|Conversar, juntar objetos e combinar na ordem certa|~misterio ~missoes ~investigar
Disco Elysium|RPG de conversa|Testes de habilidade dentro do diálogo mudam a história|~investigar
Diablo II: Resurrected|RPG de ação|Multidões de inimigos, itens sorteados e árvore de poderes|~horda ~masmorra
Final Fantasy|RPG por turnos|Grupo de heróis, vez de cada um e fraquezas por elemento|~cartas ~tatica
Final Fantasy XIV|RPG em rede|Papéis de defesa, cura e ataque em grupo contra chefes|
Freeciv|Império por turnos|Explorar, fundar cidades, pesquisar e disputar o mapa|~cidade
Kingdom Rush|Defesa de torres|Torres em pontos fixos, ondas por estrada e dinheiro curto|torres
Dota 2|Arena de duas bases|Heróis sobem de nível, tropas andam por três caminhos|
Cities: Skylines|Construir cidade|Zonas, estradas, serviços e moradores contentes|cidade
Stardew Valley|Fazenda|Plantar, regar, colher e vender dentro do tempo do dia|fazenda ~pesca
Factorio|Automação|Extrair, transportar em esteiras e montar em cadeia|fabrica
Microsoft Flight Simulator|Voo|Controle do avião, altura, vento e pouso|~voo
Minecraft|Mundo de blocos|Tirar e pôr blocos, fabricar e sobreviver à noite|~sobreviver
Terraria|Mundo de blocos 2D|Cavar, construir, fabricar e enfrentar chefes|~sobreviver
Baba Is You|Quebra-cabeça de regras|Empurrar palavras muda as regras da fase|~caixas
Candy Crush Saga|Trincas|Trocar vizinhos para juntar três, com poucas jogadas|trincas
SuperTux|Plataforma|Pular, juntar moedas e chegar ao fim da fase|plataforma
Hollow Knight|Plataforma de exploração|Mapa ligado que se abre com habilidades novas|~plataforma
Amnesia: The Dark Descent|Terror|Fugir sem arma, poupar luz e resolver enigmas|~visao furtivo
Silent Hill 2|Terror|Explorar cidade na névoa com poucos recursos|~visao
FIFA 23|Futebol|Passe, chute e posição dos onze jogadores|
Assetto Corsa|Corrida realista|Peso do carro, freada, traçado e desgaste|~pista
StepMania|Ritmo|Apertar a seta certa no tempo da música|ritmo
Overcooked|Cozinha em equipe|Cortar, cozinhar e entregar pedidos no tempo|cozinha
Slay the Spire|Baralho que cresce|Combate por cartas, energia por turno e escolha de carta nova|baralho
Among Us|Dedução social|Tarefas, impostor escondido e votação|~misterio
NetHack|Masmorra por turnos|Mapa sorteado, um passo por vez e morte definitiva|masmorra
Hades|Ação em salas|Salas curtas, escolha de poder e recomeço mais forte|~horda
Animal Crossing: New Horizons|Vida na ilha|Decorar, pescar, juntar e conversar com vizinhos|~missoes ~pesca
Cookie Clicker|Jogo que anda sozinho|Clicar, comprar produtores e crescer sem parar|ocioso
Dishonored|Furtividade|Passar escondido, vários caminhos e poderes|~furtivo
DUSK|Tiro em primeira pessoa|Movimento rápido, chaves coloridas e muitos inimigos|~visao
Firewatch|Caminhada com história|Andar, falar no rádio e descobrir aos poucos|~missoes
Her Story|Investigação|Buscar palavras em depoimentos e montar a verdade|~investigar
Return of the Obra Dinn|Investigação|Descobrir nome e destino de cada pessoa por pistas|investigar misterio
Dead by Daylight|Terror um contra vários|Consertar máquinas e escapar de um perseguidor|~furtivo
Genshin Impact|Mundo aberto|Explorar, trocar de herói e combinar elementos|~cartas
Roblox Studio|Criar mundos|Editor de blocos, peças e regras|editor
The Universim|Jogo de deus|Cuidar de um povo desde a pré-história|~cidade
Human Resource Machine|Programar|Dar ordens em fila para transformar entrada em saída|~programa
The Black Watchmen|Enigma no mundo real|Decifrar códigos fora da tela|~perguntas
Battle for Wesnoth|Tática por turnos|Casas do mapa, terreno que protege e tropas que aprendem|tatica
OpenTTD|Transporte|Ligar cidades por rotas e lucrar com cargas|~transito ~fabrica
SuperTuxKart|Corrida de brincadeira|Pista com itens, derrapagem e atalhos|pista
0 A.D.|Estratégia em tempo real|Colher, construir quartel e atacar|~mare
Fire Emblem: Three Houses|Tática com história|Turnos em casas e vantagem entre armas|tatica
Portal 2|Enigma com espaço|Dois portais ligam lugares e guardam a velocidade|
Detroit: Become Human|História com escolhas|Decisões mudam cenas e finais|~investigar
TrackMania Nations Forever|Corrida contra o tempo|Pista curta, repetir até o melhor tempo|pista
Hole.io|Arena de crescer|Engolir o que cabe, crescer e engolir o maior|crescer
Agar.io|Arena de crescer|Comer menores, fugir dos maiores|crescer
Slither.io|Arena de crescer|Cobra que cresce e bloqueia as outras com o corpo|~cobra ~crescer
Paper.io 2|Conquista de área|Sair, cercar e voltar sem cortarem a sua linha|territorio
Crowd City|Arena de crescer|Juntar gente pela rua e vencer grupos menores|~crescer
Aquapark.io|Corrida|Escorregar, empurrar e cortar caminho|~pista
Diep.io|Arena de tanques|Atirar em formas, subir de nível e evoluir o tanque|~horda
Snowball.io|Arena de empurrar|Rolar bola de neve e derrubar rivais|~crescer
Yu-Gi-Oh! Master Duel|Duelo de cartas|Invocar, virar cartas e quebrar a defesa|~cartas ~baralho
Pokémon TCG Live|Duelo de cartas|Energia nas cartas, evolução e prêmios|~cartas ~baralho
Magic: The Gathering Arena|Duelo de cartas|Recurso por turno, criaturas e respostas na vez do outro|~cartas ~baralho
Hearthstone|Duelo de cartas|Energia que cresce por turno e criaturas na mesa|~cartas ~baralho
Pokémon Scarlet / Violet|Treinar criaturas|Encontrar, treinar e vencer por tipo|~bichinho ~cartas
Pokémon GO|Treinar criaturas|Andar no mundo real para encontrar criaturas|~bichinho
Monster Sanctuary|Treinar criaturas|Equipe de três e habilidades que abrem o mapa|~bichinho
Digimon World: Next Order|Treinar criaturas|Cuidar de dois parceiros que evoluem|bichinho
Dragon City|Coleção|Chocar ovos, cruzar e montar ilhas|~bichinho ~fusao
Spore|Evolução|Montar a criatura e crescer de célula a civilização|~crescer
Merge Dragons!|Juntar iguais|Três iguais viram um melhor e limpam o terreno|~fusao
Merge Mansion|Juntar iguais com história|Juntar peças para cumprir pedidos|~fusao
2048|Juntar números|Deslizar o tabuleiro e somar iguais|fusao
Suika Game|Juntar com peso|Soltar frutas que rolam e se juntam|frutas
Little Alchemy 2|Descobrir misturas|Combinar dois elementos para achar outro|~fusao
Evolution Merge|Juntar iguais|Duas criaturas iguais viram a próxima|fusao
Subway Surfers|Corrida sem fim|Três faixas, pular, abaixar e juntar moedas|corredor
Going Balls|Bola em percurso|Bola com peso em pista suspensa|rolar
Water Sort Puzzle|Separar cores|Passar o líquido até cada garrafa ter uma cor|garrafas
Tetris|Peças que caem|Girar, encaixar e limpar linhas|pecas
Chess.com|Tabuleiro|Xadrez, relógio e análise da partida|~velha
Go|Tabuleiro|Cercar área e capturar pedras sem saída|~velha ~territorio
Sudoku|Lógica|Cada número uma vez por linha, coluna e quadro|sudoku
Picross S6|Lógica|Pintar casas pelas contagens das bordas|pintura
Sokoban|Lógica|Empurrar caixas até os alvos sem travar|caixas
The Room|Caixa de segredos|Mexer em peças, achar chaves e abrir camadas|~misterio ~engrenagens
Mystery Case Files: Huntsville|Objetos escondidos|Achar a lista de objetos na cena cheia|~misterio
Microsoft Jigsaw|Quebra-cabeça|Encaixar peças recortadas de uma imagem|~pecas
Shanghai Mahjong|Pares em camadas|Tirar pares livres até limpar a pilha|pares
Bridge Constructor Portal|Construção com física|Montar ponte que aguenta o peso|
Kingdom Two Crowns|Estratégia lateral|Andar com moedas, contratar e defender à noite|~torres ~sobreviver
Bloons TD 6|Defesa de torres|Torres com melhorias em ramos e muitas ondas|torres
AdVenture Capitalist|Jogo que anda sozinho|Comprar negócios que rendem e contratar gerentes|ocioso
Vampire Survivors|Sobreviver à multidão|Só andar; as armas atiram sozinhas e melhoram|horda
Balatro|Pôquer com regras que mudam|Fazer mãos, somar e multiplicar com curingas|poquer
Gears of War 3|Tiro com cobertura|Avançar de abrigo em abrigo|
Baldur's Gate 3|RPG por turnos|Dados decidem conversa e combate em grupo|~tatica ~investigar
The Witcher 3: Wild Hunt|RPG de ação|Contratos, preparo e mundo aberto|~missoes
The Sims 4|Vida|Necessidades, casa e relações|~bichinho
RollerCoaster Tycoon 2|Parque|Montar atrações, preço e satisfação|~cidade
Subnautica|Sobrevivência no mar|Ar, fundo, fabricar e base submersa|mergulho ~sobreviver
Oxygen Not Included|Colônia|Ar, água e calor circulando na base|~mare ~cidade
Klondike|Paciência|Descer em cores alternadas e subir por naipe|paciencia
Spider Solitaire|Paciência|Fazer sequências do mesmo naipe em dez colunas|~paciencia
FreeCell|Paciência|Tudo aberto e quatro casas livres|~paciencia
Pyramid Solitaire|Paciência|Tirar pares que somam treze|piramide
Truco Brasil|Vazas|Três rodadas, manilha e aumento da aposta|~vazas
Buraco|Combinações|Baixar sequências e fazer canastra|~descarte
Gin Rummy|Combinações|Juntar trincas e sequências e bater|~descarte
UNO|Descarte|Combinar cor ou número e acabar a mão|descarte
Hearts|Vazas|Fugir das vazas com pontos|vazas
Bridge Base Online|Vazas|Leilão, trunfo e contrato em dupla|~vazas
Spades|Vazas|Dizer quantas vai fazer, com espadas de trunfo|vazas
Memory Match|Memória|Virar duas e achar o par|memoria
Dominion|Baralho que cresce|Comprar cartas da mesa durante a partida|~baralho
7 Wonders|Escolha passada|Pegar uma carta e passar o resto|escolha
Race for the Galaxy|Cartas de estratégia|Escolher a fase do turno e montar mundos|~cartas
Marvel Snap|Três lugares|Seis turnos disputando três lugares|~cartas
The Crew: Mission Deep Sea|Vazas em equipe|Cumprir missões com pouca conversa|~vazas
Hanabi|Cooperação|Ver a mão dos outros e dar pistas contadas|
Arkham Horror: The Card Game|Campanha de cartas|Investigar lugares com baralho próprio|~baralho
Marvel Champions|Cooperação|Heróis contra um vilão que age sozinho|~baralho
Dixit World|Cartas com imagem|Dar pista nem clara nem escura demais|
Coup|Blefe|Dizer que tem um papel e arriscar ser pego|
Love Letter|Dedução|Uma carta na mão, uma comprada, uma jogada|
Exploding Kittens|Sorte e fuga|Comprar até alguém tirar a carta ruim|~descarte
Sushi Go!|Escolha passada|Pegar uma carta, passar o resto e formar grupos|escolha
SET|Padrões|Achar três cartas todas iguais ou todas diferentes|grupos
Touhou 15: Legacy of Lunatic Kingdom|Chuva de tiros|Desenhos de tiros e corpo pequeno para desviar|~espaco
Phoenix Wright: Ace Attorney|Investigação|Achar a contradição e mostrar a prova|~investigar
Hitman World of Assassination|Furtividade|Disfarces, rotina dos guardas e vários planos|~furtivo
Escape from Tarkov|Entrar e sair com itens|Pegar, decidir a hora de sair e perder tudo se cair|~furtivo
Dark Souls III|Combate difícil|Fôlego, esquiva e aprender o chefe|chefe
Teamfight Tactics|Batalha automática|Comprar, juntar iguais e posicionar; a luta é sozinha|automato
Devil May Cry 5|Golpes com estilo|Variar golpes no ar e no chão para subir a nota|~luta
Dead Cells|Ação em plataforma|Mapa sorteado, armas e recomeço|~plataforma ~masmorra
Crypt of the NecroDancer|Ritmo em masmorra|Só dá para andar na batida|~ritmo ~masmorra
Dave the Diver|Mergulho e restaurante|Pescar de dia e servir à noite|mergulho ~cozinha
Slime Rancher|Criação|Pegar bichos, alimentar e vender|~bichinho ~fazenda
Satisfactory|Automação em 3D|Linhas de produção em primeira pessoa|~fabrica
RimWorld|Colônia|Moradores com humor, acidentes e defesa|~cidade ~sobreviver
Moonlighter|Masmorra e loja|Explorar à noite e vender de dia|~masmorra
Loop Hero|Volta automática|O herói anda sozinho; você põe o terreno|~automato
Library of Ruina|Cartas com dados|Dados das cartas se enfrentam|~baralho
Card Shark|Truques de cartas|Decorar e repetir gestos no tempo|~memoria
The Last Spell|Tática com defesa|De dia reconstruir, de noite segurar a horda|~tatica ~torres
Inscryption|Cartas de terror|Sacrifício, sala de fuga e baralho|~baralho
Griftlands|Baralho com conversa|Um baralho para brigar e outro para negociar|~baralho
Stacklands|Cartas que constroem|Empilhar cartas para produzir|~fabrica
Cardboard Town|Cidade de cartas|Construir com as cartas da mão|~cidade
SteamWorld Quest|RPG com cartas|Três heróis e um baralho juntos|~baralho
Neon White|Corrida com cartas|Carta é arma ou pulo, contra o relógio|~plataforma
One Step From Eden|Cartas em tempo real|Andar na grade desviando enquanto lança cartas|~cartas
Fights in Tight Spaces|Luta com cartas|Cada carta empurra ou move na sala pequena|~tatica ~baralho
Hand of Fate 2|Aventura com cartas|As cartas montam o mapa e os perigos|~baralho
Dicey Dungeons|Combate com dados|Pôr dados em equipamentos para agir|~sete
Card Crawl|Paciência de masmorra|Gastar cartas da mesa sem morrer|~paciencia
Cultist Simulator|Cartas narrativas|Pôr cartas em ações com tempo correndo|
Duelyst II|Tática com cartas|Tropas em casas saídas do baralho|~tatica
Magic: The Gathering Arena Draft|Escolha passada|Montar o baralho escolhendo de pacotes|~escolha
Creeper World 3|Defesa contra líquido|Fluido que sobe pelo relevo, rede de energia e canhões|mare invasora rios
The Resistance|Dedução social|Equipes, missões e traidores que mentem|
Death Dice Overdose|Desvio|Dados caem, cápsulas de energia e estado colorido|dados pilha sete`;
  const linhas = TXT.trim().split('\n').map(l => { const [nome, genero, regra, t] = l.split('|'), u = (t || '').split(' ').filter(Boolean); return { nome, genero, regra, tipos: u.map(x => x.replace('~', '')), parte: u.filter(x => x[0] === '~').map(x => x.slice(1)) }; });
  const CLASSICOS = ['linha', 'voo', 'lancamento', 'engrenagens', 'misterio', 'caixas'], NAT = ['plataforma', 'corredor', 'aventura', 'labirinto', 'nave', 'editor'];
  const existe = t => CLASSICOS.includes(t) || NAT.includes(t) || !!(G.PlayerArcade && G.PlayerArcade.tem(t));
  // pronto: já há um jogo inteiro com essa regra. parte: há algo parecido. falta: nada ainda
  function situacao(j) { const v = j.tipos.filter(existe); return v.some(t => !j.parte.includes(t)) ? 'pronto' : v.length ? 'parte' : 'falta'; }
  function resumo() { const r = { total: linhas.length, pronto: 0, parte: 0, falta: 0 }; for (const j of linhas) r[situacao(j)]++; return r; }
  const sem = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function procurar(q, sit) { const k = sem(q || ''); return linhas.filter(j => (!sit || situacao(j) === sit) && (!k || sem(j.nome + ' ' + j.genero + ' ' + j.regra).includes(k))); }
  const melhor = j => { const v = j.tipos.filter(existe); return v.find(t => !j.parte.includes(t)) || v[0] || null; };
  // reconhece o nome de um jogo no texto do pedido e devolve o tipo do PLAYER com a mesma regra
  function doTexto(t) { const k = ' ' + sem(t || '').replace(/[^a-z0-9]+/g, ' ') + ' '; let r = null; for (const j of linhas) { const n = sem(j.nome).replace(/[^a-z0-9]+/g, ' ').trim(); if (n.length > 3 && k.includes(' ' + n + ' ') && (!r || n.length > r.n)) r = { j, n: n.length }; } return r ? { jogo: r.j, tipo: melhor(r.j) } : null; }
  const api = { JOGOS: linhas, situacao, resumo, procurar, melhor, doTexto, existe }; if (typeof module === 'object' && module.exports) module.exports = api; G.PlayerBaseJogos = api;
})(typeof window !== 'undefined' ? window : globalThis);
