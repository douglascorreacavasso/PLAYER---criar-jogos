// PLAYER · fichas de jogos: o que cada tipo é, como reconhecer no texto e que histórias juntam vários tipos em capítulos.
// Tudo escrito para o PLAYER. Cada tipo citado aqui existe e é jogável; cada receita vira um jogo em que os capítulos mudam de tipo.
'use strict';
(function (G) {
  // tipo: [ícone, como reconhecer no texto ou no gênero de uma base aberta, o que faz quem vence, frase, lugares que combinam]
  const TIPOS = {
    espaco: ['🚀', /tiro.{0,12}nav|nav.{0,20}(tiro|atir|inimig)|invas[aã]o|shoot.?.?em.?up|bullet hell|shmup|navinha|gal[aá]xia/i, 'derruba o chefe', 'Atire, desvie e guarde o escudo para o chefe.', ['espaco', 'noite']],
    horda: ['🧟', /horda|zumbi|sobreviv\w+ [aà] noite|roguelite|survivor|horde/i, 'aguenta até amanhecer', 'Você só anda: a arma atira sozinha e melhora com o tempo.', ['noite', 'cidade', 'deserto']],
    luta: ['🥊', /\blut(a|ador|ar)\b|boxe|carat[eê]|kung|ninja|artes marciais|fighting|briga|torneio/i, 'ganha dois assaltos', 'Defender na hora certa vale mais que bater sem parar.', ['deserto', 'cidade', 'neve']],
    pista: ['🏎️', /corrida|carro|piloto|\bmoto\b|acelera|racing|driving|kart|estrada|rally/i, 'cruza a chegada a tempo', 'Freie antes da curva e use o trânsito para ganhar tempo.', ['deserto', 'cidade', 'neve', 'praia']],
    mergulho: ['🤿', /mergulh|submarin|fundo do mar|tesouro.{0,15}mar|underwater|oceano|afund/i, 'leva todos os tesouros ao barco', 'O ar acaba: suba antes da hora.', ['praia']],
    tijolos: ['🧱', /tijolo|muralha|rebat|breakout|quebrar? (blocos|a parede)|brick/i, 'quebra a muralha inteira', 'A bolinha não pode cair.', ['caverna', 'neve']],
    torres: ['🏰', /defender?.{0,20}(castelo|vila|vale|aldeia|reino)|torres?\b.{0,20}(defes|defend|guard)|tower defen[cs]e|estrat[eé]gia/i, 'segura todas as ondas', 'Escolha onde pôr cada torre: o dinheiro é pouco.', ['floresta', 'caverna', 'neve']],
    visao: ['👁️', /primeira pessoa|first.?person|por[aã]o|corredor escuro|labirinto 3d|fps\b/i, 'acha a saída', 'Você vê pelos olhos do herói.', ['caverna', 'noite']],
    rolar: ['🔮', /\bbola\b.{0,20}(rola|3d|ch[aã]o)|rolar|marble|equil[ií]br|bolinha/i, 'chega ao portal', 'A bola tem peso: freie antes da beirada.', ['espaco', 'neve', 'praia']],
    cores: ['🌈', /linha de cores|cores.{0,12}linha|colou?r match/i, 'limpa a linha', 'Uma linha só, e cada cor na sua hora.', ['cidade', 'noite']],
    ritmo: ['🥁', /ritmo|m[uú]sica|dan[cç]a|batida|rhythm|tambor/i, 'acerta o pulso até o fim', 'Aperte quando a luz passar pelo alvo.', ['noite', 'cidade']],
    pecas: ['🧩', /pe[cç]as? (que )?ca(em|i)|encaix|blocos? caindo|falling block|tile.?matching|pedreiro/i, 'completa o muro', 'Gire e encaixe antes que encha.', ['cidade', 'neve']],
    trincas: ['💎', /trinca|combinar tr[eê]s|match.?(3|three)|joias?|doces|jardim/i, 'faz os pontos com poucas jogadas', 'Procure a troca que derruba duas trincas.', ['floresta', 'praia']],
    cobra: ['🐍', /cobra|serpente|minhoca|snake/i, 'come todas as frutas', 'Quanto mais come, menos espaço sobra.', ['floresta', 'praia']],
    memoria: ['🃏', /mem[oó]ria|pares|lembrar|memory/i, 'acha todos os pares', 'Olhe bem: elas viram de volta.', ['neve', 'floresta']],
    velha: ['⭕', /jogo da velha|tr[eê]s em linha|tabuleiro|xadrez|board game|tic.?tac/i, 'fecha a linha primeiro', 'O rival pensa: feche a linha dele também.', ['deserto', 'praia']],
    perguntas: ['❓', /pergunta|quiz|charada|enigma|s[aá]bio|trivia|educa/i, 'acerta o bastante', 'Responder rápido vale mais.', ['noite', 'cidade']],
    cartas: ['🎴', /cartas?|baralho|deck|card game|feiti[cç]os?.{0,12}escolh/i, 'zera a vida do rival', 'Cada elemento ganha de um e perde de outro.', ['caverna', 'deserto', 'noite']],
    cidade: ['🏙️', /prefeit|construir (uma )?cidade|administr|city.?build|simula[cç][aã]o|simulation|business/i, 'junta moradores contentes', 'Casa sem emprego e sem parque não enche.', ['cidade']],
    bichinho: ['🐣', /bichinho|animal de estima|cuidar(?! d[aeo]s? (uma? |minha |meu )?(fazenda|horta|quintal|planta|restaurante|cozinha))|virtual pet|filhote|pet\b/i, 'faz o filhote crescer feliz', 'Comida demais também faz mal.', ['floresta', 'praia']],
    pesca: ['🎣', /pesc(a|ar|aria|ador)|peixes?\b|anzol|fishing/i, 'bate a meta do dia', 'Solte a linha quando o peixe puxa.', ['praia', 'neve']],
    masmorra: ['🗝️', /masmorra|roguelike|dungeon|calabou[cç]o|rpg por turnos|turn.?based/i, 'acha a escada e sai com vida', 'O mundo só anda quando você anda.', ['caverna', 'noite']],
    sobreviver: ['🏕️', /sobreviv|ilha deserta|n[aá]ufrago|fogueira|survival|acampa/i, 'passa todas as noites', 'De dia junte lenha e comida; de noite, fogo aceso.', ['praia', 'floresta', 'neve']],
    missoes: ['🏘️', /favores?|miss[oõ]es|vila|aldeia|entregar?|role.?playing|\brpg\b|quest/i, 'cumpre todos os favores', 'Fale com os moradores e devolva o que falta.', ['floresta', 'cidade', 'neve']],
    transito: ['🚦', /tr[aâ]nsito|sem[aá]foro|cruzamento|traffic/i, 'deixa todos os carros passarem', 'Dois botões e muita pressa.', ['cidade']],
    sonda: ['🛰️', /sonda|gravidade|[oó]rbita|foguete|estilingue|planetas?|physics|f[ií]sica/i, 'visita todos os planetas', 'A gravidade dos planetas curva o caminho.', ['espaco']],
    mare: ['🟣', /mar[eé] violeta|fluido|l[ií]quido.{0,20}(sobe|avan[cç]|invad)|rede de energia|conter a (mar[eé]|gosma|lava)|gosma/i, 'fecha todas as nascentes', 'O líquido desce pelo relevo: segure o alto e empurre.', ['espaco', 'caverna']],
    invasora: ['🌊', /(ser|sou|eu sou) (a|o) (mar[eé]|gosma|inimig|vil[aã])|inundar|invadir a base/i, 'afoga a base inimiga', 'Agora o líquido é você.', ['espaco', 'noite']],
    rios: ['🏞️', /\bri[oa]s?\b|\blava\b|vulc[aã]o|canal|irriga|cavar/i, 'rega os jardins e salva as casas', 'Cave o caminho antes que as águas desçam.', ['floresta', 'deserto', 'neve']],
    dados: ['🎲', /dados? (que )?ca(em|i)|chuva de dados|ponto de [oô]nibus|desviar do que cai/i, 'aguenta até o ônibus chegar', 'Olhe a sombra no chão, não o dado.', ['cidade', 'praia']],
    pilha: ['🧗', /escal(ar|ada)|subir.{0,16}(torre|pilha|dados)|climb/i, 'chega ao balão antes da maré', 'Cada dado que cai vira degrau.', ['cidade', 'noite']],
    sete: ['7️⃣', /soma(r)? sete|rolar (os )?dados|empurrar (os )?dados|dice/i, 'limpa a mesa', 'Empurrar o dado muda o número de cima.', ['noite', 'caverna']],
    fusao: ['🔷', /2048|fus[aã]o|juntar (iguais|n[uú]meros iguais)|deslizar (pe[cç]as|n[uú]meros)|merge/i, 'chega ao cristal pedido', 'Guarde o maior cristal em um canto.', ['caverna', 'espaco']],
    frutas: ['🍉', /frutas? (que )?(ca(em|i)|junt|vira)|pomar|caixa de frutas|suika/i, 'faz a fruta grande', 'Duas iguais viram uma maior.', ['floresta', 'praia']],
    garrafas: ['🧪', /garrafas?|po[cç](ão|ões|oes)|separar (as )?cores|water sort/i, 'separa todas as cores', 'Guarde uma garrafa vazia para o fim.', ['caverna', 'noite']],
    sudoku: ['🔢', /sudoku|quadro de n[uú]meros|n[uú]meros sem repetir/i, 'completa o quadro', 'Só há uma resposta: ninguém precisa chutar.', ['floresta', 'neve']],
    pintura: ['🖼️', /nonogram|picross|tela secreta|desenho escondido|pintar por n[uú]meros/i, 'revela o desenho', 'Os números contam quantas casas seguidas pintar.', ['noite', 'neve']],
    pares: ['🀄', /mahjong|torre de pares|tirar pares|pe[cç]as empilhadas/i, 'desmonta a torre', 'Só sai a peça com um lado livre.', ['cidade', 'noite']],
    paciencia: ['🂡', /paci[eê]ncia|solit[aá]rio|solitaire/i, 'monta os quatro montes', 'Vire as cartas escondidas primeiro.', ['praia', 'noite']],
    piramide: ['🔺', /pir[aâ]mide/i, 'desfaz a pirâmide', 'Duas cartas que somam treze saem juntas.', ['deserto', 'caverna']],
    vazas: ['♠️', /vazas?|truco|sueca|\bcopas\b|\bbridge\b|trick.?taking/i, 'ganha as rodadas da corte', 'Lembre as cartas que já saíram.', ['noite', 'cidade']],
    poquer: ['💰', /p[oô]quer|poker|m[aã]o de ouro/i, 'faz os pontos com poucas mãos', 'Os amuletos multiplicam a mão certa.', ['noite', 'deserto']],
    descarte: ['🎏', /\buno\b|descart(e|ar)|cores e sinais|mau.?mau/i, 'fica sem cartas primeiro', 'Guarde a carta de mudar a cor.', ['cidade', 'praia']],
    baralho: ['🃟', /montar (o|um|meu) baralho|torre d(as|e) cartas|deck.?build/i, 'chega ao topo da torre', 'Baralho pequeno e certeiro vale mais que grande.', ['caverna', 'noite']],
    escolha: ['👻', /esp[ií]ritos?|passar as cartas|draft|feira d[oe]s? (esp[ií]ritos|fantasmas)/i, 'monta a melhor feira', 'O que você não pega vai para o vizinho.', ['noite', 'floresta']],
    grupos: ['🔶', /achar trios|tr[eê]s de tudo|grupos? de tr[eê]s|\bset\b/i, 'acha os trios antes do tempo', 'Tudo igual ou tudo diferente, em cada traço.', ['cidade', 'espaco']],
    crescer: ['🌪️', /redemoinho|buraco (negro|que)|engolir|agar|crescer comendo/i, 'fica o maior da praça', 'Coma os pequenos e fuja dos maiores.', ['cidade', 'praia']],
    territorio: ['🖍️', /territ[oó]rio|conquistar (a )?[aá]rea|pintar o (papel|ch[aã]o)|paper\.?io/i, 'pinta a maior parte do papel', 'Saia, cerque e volte antes de cortarem a linha.', ['cidade', 'neve']],
    furtivo: ['🕵️', /furtiv|escondid[oa]|sem ser visto|espi[aã]o|ladr[aã]o|museu|stealth/i, 'sai sem ninguém ver', 'Espere o guarda virar.', ['noite', 'caverna', 'cidade']],
    tatica: ['♟️', /t[aá]tic[oa]|turnos? em casas|tropas?|tactics/i, 'expulsa a bruma do vale', 'A mata protege, e cada arma vence outra.', ['floresta', 'neve', 'deserto']],
    automato: ['🐾', /luta(m)? sozinh|batalha autom[aá]tica|auto.?battler|liga d[oe]s? bich/i, 'vence a liga', 'Três iguais viram um maior.', ['floresta', 'cidade', 'praia']],
    chefe: ['🔔', /guardi[aã]o|chefe (gigante|final|dif[ií]cil)|souls|duelo com chefe/i, 'derruba o guardião', 'Role na hora do golpe e bata quando ele cansar.', ['noite', 'caverna', 'neve']],
    fabrica: ['⚙️', /f[aá]brica|esteiras?|automa[cç][aã]o|linha de produ[cç][aã]o|factory/i, 'entrega o pedido no caminhão', 'Ligue a mina à máquina e a máquina à loja.', ['cidade', 'caverna']],
    cozinha: ['🍳', /cozinh|restaurante|cantina|lanchonete|chef\b|cooking/i, 'serve todos os pratos', 'Corte um enquanto o outro cozinha.', ['cidade', 'praia']],
    fazenda: ['🌽', /fazend|plantar|colheita|colher|horta|quintal|farm/i, 'enche o cofre antes de acabar a estação', 'Regue todo dia.', ['floresta']],
    ocioso: ['☁️', /clicker|clicar sem parar|jogo que anda sozinho|nuvens|idle/i, 'faz chover no deserto', 'Compre quem trabalha sozinho.', ['deserto']],
    investigar: ['🔍', /investig|detetive|mist[eé]rio|suspeit|culpad|crime|pistas\b/i, 'descobre quem foi', 'Junte as pistas antes de acusar.', ['noite', 'praia', 'neve']],
    programa: ['🤖', /programar|ordens (para|ao) (o )?rob[oô]|rob[oô] carteiro|coding/i, 'faz o robô entregar tudo', 'O pedaço que se repete vai na caixinha.', ['cidade', 'floresta', 'espaco']],
  };
  // receitas: [nome, lugar, tipos em ordem, palavras que chamam]
  const RECEITAS = [
    ['Fuga da ilha', 'praia', ['sobreviver', 'mergulho', 'pesca'], /ilha|n[aá]ufrag|mar\b/i], ['A herança do mergulhador', 'praia', ['mergulho', 'memoria', 'pesca'], /tesouro|heran[cç]a|mar\b/i], ['O circuito dos quatro ventos', 'deserto', ['pista', 'luta', 'pista'], /corrida|piloto|torneio/i], ['A noite mais longa', 'noite', ['missoes', 'horda', 'luta'], /noite|zumbi|medo/i],
    ['O prefeito que ninguém queria', 'cidade', ['missoes', 'transito', 'cidade'], /cidade|prefeit/i], ['Primeiro dia de motorista', 'cidade', ['transito', 'pista', 'missoes'], /motorista|carro|entrega/i], ['O sábio da montanha', 'neve', ['torres', 'perguntas', 'velha'], /s[aá]bio|montanha|professor/i], ['A biblioteca sem fim', 'caverna', ['masmorra', 'memoria', 'perguntas'], /livro|biblioteca|escola/i],
    ['O baralho roubado', 'caverna', ['masmorra', 'cartas', 'luta'], /cartas|roub|ladr/i], ['Sinal do espaço', 'espaco', ['sonda', 'espaco', 'memoria'], /espa[cç]o|alien|planeta|estrela/i], ['A última nave', 'espaco', ['espaco', 'sonda', 'espaco'], /nave|gal[aá]xia/i], ['O ovo misterioso', 'floresta', ['missoes', 'bichinho', 'torres'], /ovo|filhote|drag/i],
    ['O jardim proibido', 'floresta', ['trincas', 'cobra', 'missoes'], /jardim|flor|planta/i], ['A muralha de gelo', 'neve', ['sobreviver', 'tijolos', 'torres'], /gelo|neve|frio/i], ['O pedreiro e a serpente', 'deserto', ['cobra', 'pecas', 'tijolos'], /constru|pedreiro|serpente|cobra/i], ['Mestre de cerimônias', 'noite', ['memoria', 'cartas', 'perguntas'], /circo|m[aá]gico|festa|show/i],
    ['A feira dos desafios', 'cidade', ['velha', 'pecas', 'trincas'], /feira|parque|festival|desafio/i], ['O resgate do filhote', 'floresta', ['missoes', 'masmorra', 'bichinho'], /resgat|salvar|perdid/i], ['Cerco ao vale', 'floresta', ['torres', 'horda', 'luta'], /guerra|ex[eé]rcito|reino|castelo|cavaleir/i], ['O pescador e a tempestade', 'praia', ['pesca', 'sobreviver', 'missoes'], /pescador|tempestade|barco/i],
    ['Rota da caravana', 'deserto', ['missoes', 'horda', 'velha'], /deserto|caravana|areia/i], ['O inventor teimoso', 'cidade', ['pecas', 'sonda', 'tijolos'], /invent|rob[oô]|m[aá]quina|cientista/i], ['Três provas do gigante', 'caverna', ['tijolos', 'luta', 'perguntas'], /gigante|prova|monstro/i], ['O correio da neve', 'neve', ['missoes', 'pista', 'sobreviver'], /correio|carta\b|natal/i],
    ['O planeta que transborda', 'espaco', ['mare', 'rios', 'invasora'], /planeta|transborda|lava|gosma/i], ['A noite dos dados', 'cidade', ['dados', 'pilha', 'sete'], /dados?\b|sorte|[oô]nibus/i],
    ['O farol apagado', 'praia', ['investigar', 'furtivo', 'chefe'], /farol|detetive|crime|mist[eé]rio/i], ['A noite no museu', 'noite', ['furtivo', 'pintura', 'garrafas'], /museu|ladr[aã]o|espi[aã]o/i], ['Do campo à mesa', 'floresta', ['fazenda', 'cozinha', 'frutas'], /fazend|cozinh|restaurante|horta/i], ['O engenheiro das nuvens', 'deserto', ['ocioso', 'fabrica', 'programa'], /f[aá]brica|engenheir|nuvem|nuvens/i],
    ['A bruma no vale', 'neve', ['tatica', 'automato', 'chefe'], /bruma|tropa|batalha|guardi[aã]o/i], ['A torre das cartas', 'caverna', ['paciencia', 'poquer', 'baralho'], /baralho|p[oô]quer|paci[eê]ncia/i], ['Clube dos números', 'noite', ['fusao', 'sudoku', 'grupos'], /n[uú]mero|matem[aá]tica|l[oó]gica/i], ['Quem manda na praça', 'cidade', ['crescer', 'territorio', 'descarte'], /pra[cç]a|rua|bairro/i],
  ];
  const RECEITAS1 = [['A linha que canta', 'noite', ['ritmo', 'cores', 'linha']], ['Fio de luz', 'cidade', ['linha', 'ritmo', 'cores']], ['O último pulso', 'espaco', ['cores', 'linha', 'ritmo']]];
  const NATIVOS = { plataforma: ['🏃', /plataforma|platform/i], corredor: ['💨', /corredor sem fim|endless|runner/i], aventura: ['🗺️', /aventura vista de cima|top.?down|a[cç][aã]o e aventura|action.?adventure/i], labirinto: ['🌀', /labirinto|maze/i], nave: ['✈️', /\bvoo\b|flight|side.?scroll/i] };
  // o tipo que o texto pede: ganha o que aparece primeiro na frase
  function doTexto(t, dim) { let r = null; t = String(t || ''); for (const [k, v] of Object.entries(TIPOS)) { const d = G.PlayerArcade && G.PlayerArcade.TIPOS[k] ? G.PlayerArcade.TIPOS[k].dim : '2d'; if (dim && d !== dim) continue; const m = v[1].exec(t); if (m && (!r || m.index < r.i || m.index === r.i && m[0].length > r.n)) r = { id: k, i: m.index, n: m[0].length }; } return r && r.id; }
  // gêneros escritos em uma base aberta viram tipos do PLAYER; o que não tem par fica de fora e é dito
  function deGeneros(l) { const tem = [], falta = []; for (const g of l) { let a = Object.keys(TIPOS).filter(k => TIPOS[k][1].test(g)); if (!a.length) a = Object.keys(NATIVOS).filter(k => NATIVOS[k][1].test(g)); if (a.length) tem.push(...a); else falta.push(g); } return { tem: [...new Set(tem)], falta }; }
  function receita(R, cen, texto, fora = []) { const l = RECEITAS.filter(r => !fora.includes(r[0])), a = l.filter(r => texto && r[3].test(texto)), b = a.length ? a : l.filter(r => r[1] === cen), c = b.length ? b : l; return c[Math.floor(R() * c.length)]; }
  function paraLugar(R, cen, fora = []) { const l = Object.keys(TIPOS).filter(k => TIPOS[k][4].includes(cen) && !fora.includes(k) && !['cores', 'ritmo', 'visao', 'rolar'].includes(k)); return l[Math.floor(R() * l.length)] || 'missoes'; }
  const api = { TIPOS, NATIVOS, RECEITAS, RECEITAS1, doTexto, deGeneros, receita, paraLugar }; if (typeof module === 'object' && module.exports) module.exports = api; G.PlayerFichas = api;
})(typeof window !== 'undefined' ? window : globalThis);
