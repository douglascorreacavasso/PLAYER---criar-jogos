// PLAYER · Bancada: a mesma arrumação para todas as mesas de ferramenta.
//   em cima   o nome da mesa, "PLAYER cria" e a ajuda recolhida
//   esquerda  o que você usa para fazer, em grupos com nome
//   centro    só o trabalho, do maior tamanho que couber
//   direita   os ajustes do que está no centro, depois guardar e levar para o jogo
//   embaixo   tempo, quadros e avisos
// Os controles são os mesmos de antes, só mudam de lugar: nada é recriado, então nenhuma função se perde.
// Lista: 'x3' é o 4º bloco original da mesa, 'x3.2' um item de dentro, 'x3-6' vários, 'x3.*' todos os de dentro; o resto é seletor.
//   'x3~Nome' troca o texto do controle e 'x3=Nome' põe um nome em cima dele.
'use strict';
(function (G) {
  const PLANOS = {
    m2d: { titulo: 'Fases 2D', topo: ['#m2d-fase', '#m2d-nova-fase', '#m2d-gerar', '|', '#m2d-desfazer', '#m2d-refazer', '|', '#m2d-selecionar', '#m2d-ferr-ret', '#m2d-p-borracha', '|', '#m2d-raiox', '#m2d-robo', '#m2d-testar'],
      esq: [['Chão e paredes', ['#m2d-p-35', '#m2d-p-66', '#m2d-p-61', '#m2d-p-87']], ['Perigos', ['#m2d-p-94', '#m2d-p-69', '#m2d-p-86']], ['Prêmios e chaves', ['#m2d-p-111', '#m2d-p-72', '#m2d-p-67', '#m2d-p-68']], ['Começo e fim', ['#m2d-p-80', '#m2d-p-70']], ['Pedaços prontos', ['#m2d-carimbos-lista'], 0], ['Objetos desta fase', ['#cena-arvore']]],
      centro: ['#m2d-rolagem'], dir: [['Ajustes', ['#cena-inspetor']], ['Tamanho e céu', ['#m2d-larg^', '#m2d-alt^', '#m2d-genero^', '#m2d-ceu^'], 0]], aviso: ['#m2d-info'] },
    m3d: { titulo: 'Mundo 3D', topo: ['#m3d-desfazer', '|', '#m3d-vistas', '|', '#m3d-aplicar', '#m3d-jogar'],
      esq: [['Colocar peças', ['#m3d-barra select=Peça', '#m3d-add', '#m3d-duplicar', '#m3d-escada', '#m3d-tirar']], ['Peças do mundo', ['#m3d-arvore']]],
      centro: ['.m3d-meio'], dir: [['Peça escolhida', ['#m3d-inspetor']], ['Trocar com o Studio Games', ['#m3d-studio .linha'], 0]] },
    pixel: { titulo: 'Mesa Pixel', raiz: '.tres', topo: ['#px-desfazer', '#px-refazer', '|', '#px-espelhar~⇋ Virar', '#px-limpar~🗑 Limpar quadro', '|', '#px-casca^', '#px-grade^'],
      esq: [['Pintar', ['#px-f-lapis', '#px-f-borracha', '#px-f-balde', '#px-f-degrade', '#px-f-espelho']], ['Formas', ['#px-f-linha', '#px-f-ret', '#px-f-circulo']], ['Cores', ['#px-cor^', '#px-f-conta', '#px-f-trocar', '#px-usadas', '#px-paleta']], ['Tamanho do quadro', ['#px-tam^'], 0]],
      centro: ['#px-canvas'], baixo: ['#px-quadros'],
      dir: [['Prévia', ['#px-previa', '#px-fps^']], ['No seu jogo', ['#px-na-fase', '#px-uso^', '#px-usar']], ['Guardar e trazer', ['#px-bau', '#px-gif', '#px-importar^']]] },
    animacao: { titulo: 'Animação do herói', esq: [['Pose', ['#an-poses']], ['Movimentos prontos', ['[data-pronta]']]], centro: ['#an-previa'], dir: [['Ponto escolhido', ['#an-painel']]], baixo: ['#an-barra', '#an-linha'] },
    particulas: { titulo: 'Efeitos do momento', esq: [['Quando acontece', ['#pa-mom']], ['Faíscas e luz', ['[data-rec=Faíscas]', '[data-rec=Confete]']], ['Fogo', ['[data-rec=Fogo]']], ['Água', ['[data-rec=Bolhas]']], ['Terra e ar', ['[data-rec=Poeira]']]],
      centro: ['#pa-previa'], dir: [['Ajustes do efeito', ['#pa-painel']]] },
    texturestudio: { titulo: 'Texturas', topo: ['x1.6', 'x1.7', '|', 'x1.4', '|', 'x6~Comparar os 10 níveis', 'x7~Comparar no tempo'],
      esq: [['Material', ['x1.1=Tipo', 'x1.2=Cor', 'x1.0=Nível de detalhe', 'x1.3=Semente do sorteio']], ['Pincéis', ['x11.*']], ['Começar de um bloco', ['x14=Bloco pronto', 'x15~Usar o bloco simples', 'x16~Bloco e foto juntos', 'x21~Voltar ao calculado'], 0], ['Usar uma foto', ['x18=De onde é a foto', 'x19=Licença da foto', 'x20~Escolher a foto', 'x22'], 0]],
      centro: ['x3.0'], abaixo: ['x8'], dir: [['Desenho', ['x2.0', 'x2.2-5']], ['Superfície', ['x2.1', 'x2.6', 'x2.7']], ['Tempo e natureza', ['x2.8-10']], ['Pôr no jogo', ['x43=Onde usar', 'x44~Usar nesta fase', 'x45', 'x48~Coluna', 'x49~Linha', 'x50~Usar só neste quadradinho', 'x51~Tirar deste quadradinho']], ['Minhas texturas', ['x38=Nome', 'x39', 'x40=Guardadas', 'x41'], 0], ['Exportar', ['x3.1.*', 'x1.5'], 0]],
      esconde: ['x24-36'], aviso: ['x52', 'x4'] },
    malhasprof: { titulo: 'Modelos 3D', topo: ['x1.5', 'x1.6', '|', 'x7.0', 'x7.1', '|', 'x6.*'],
      esq: [['Peças prontas', ['x1.1-3', 'x3~Exemplo deste nível']], ['Editar o que está escolhido', ['x7.2=Distância', 'x7.3-5', 'x7.6', 'x7.7~Encolher face', 'x7.8', 'x7.9~Juntar pontas']], ['Esculpir', ['x10.0-4']], ['Malha inteira', ['x7.10-13'], 0]],
      centro: ['x5'], dir: [['Material', ['x13~Ver como', 'x14.0', 'x17.0-3']], ['Luz da prévia', ['x14.1-3'], 0], ['Detalhe', ['x1.0=Nível de detalhe', 'x10.7~Versões mais leves'], 0], ['Conferir', ['x10.5~Conferir a malha', 'x19.2', 'x19.3', 'x4', 'x16'], 0], ['Guardar e trocar', ['x1.4~Trazer um modelo', 'x19.5', 'x19.0', 'x19.1', 'x19.4~Exportar o projeto', 'x10.6~Exportar a caixa de contato'], 0]], aviso: ['x18'] },
    graficos: { titulo: 'Formas e materiais', esq: [['Material', ['x1.1=Tipo', 'x1.0=Nível de detalhe', 'x1.2']], ['Forma', ['x5.0', 'x5.2']]], centro: ['x3'],
      dir: [['Superfície', ['x5.1', 'x5.3-5']], ['Luz', ['x5.6-7']], ['Câmera', ['x5.8-10']], ['Guardar', ['x6.*']]], aviso: ['x2'] },
    iluminacao_cena: { titulo: 'Luz e atmosfera', esq: [['Sol', ['x2.2', 'x2.10', 'x3~Direção (X, Y, Z)']], ['Lâmpada', ['x2.3', 'x2.4', 'x2.11', 'x4~Lugar (X, Y, Z)']], ['Ambiente', ['x2.0', 'x2.1', 'x2.9']]],
      centro: ['x1'], dir: [['Névoa e ar', ['x2.7', 'x2.14', 'x2.8', 'x10~Mexer as partículas', 'x9']], ['Reflexos', ['x2.5', 'x2.12~Cor do céu', 'x2.13~Cor de baixo']], ['Foto do céu (HDRI)', ['x5~Escolher a foto (.hdr)', 'x2.6~Força da foto', 'x6~Tirar a foto'], 0], ['Pôr no jogo', ['x7~Usar neste jogo', 'x8~Voltar ao começo']]], aviso: ['x11'] },
    rig_npc: { titulo: 'Personagens 3D', topo: ['x27=Movimento', 'x28~▶ Tocar', 'x29', 'x30~Pose de descanso'],
      esq: [['Corpo', ['x2~Usar o modelo da mesa 3D', 'x1=Trazer um arquivo', 'x5', 'x4']], ['Osso escolhido', ['x10=Osso', 'x12~Girar (X, Y, Z)', 'x13', 'x11~Lugar (X, Y, Z)']], ['Levar mão ou pé', ['x21=Qual', 'x22=X', 'x23=Y', 'x24=Z', 'x25', 'x26']], ['Pele: quem puxa cada ponto', ['x15-17', 'x18~Pintar para este osso', 'x19'], 0], ['Pele por cápsulas', ['x6-8'], 0]],
      centro: ['x3', 'x40'], dir: [['Fazer um movimento', ['x34=Nome', 'x35~Momento (0 a 1)', 'x36=O que acontece', 'x37~Guardar esta pose no movimento', 'x31', 'x32']], ['Testar com inteligência', ['x41=Objetivo', 'x42', 'x43', 'x44-45', 'x46-47']], ['Missão em dupla', ['x50=Nome da missão', 'x51=Itens', 'x52-58'], 0], ['Recomeçar e jogar', ['x59-61'], 0]], aviso: ['x62'] },
    superficie_motores: { titulo: 'Misturar e envelhecer', esq: [['Segunda camada', ['x1.0', 'x1.1']], ['Envelhecer', ['x1.2', 'x1.3~Erosão (passadas)']]], centro: ['x4'], abrir: 'x2', dir: [['Fazer', ['x1.4', 'x2~Misturar agora', 'x3=Ver']], ['Exportar', ['x6', 'x7']]], aviso: ['x8', 'x5'] },
    qualidade_regional: { titulo: 'Detalhe por região', esq: [['Região', ['x2', 'x3']], ['Trocar o detalhe', ['x4=Nível', 'x5=Material guardado', 'x6~Ver antes', 'x7', 'x8']]], centro: ['x1'],
      dir: [['1. Escolher a foto', ['x11=Foto', 'x12=Cena guardada', 'x13']], ['2. Recortar', ['x14', 'x15.*', 'x16~Achar superfícies', 'x17=Achadas', 'x18'], 0], ['3. Tirar a luz da foto', ['x19', 'x21=Mapa de luz (opcional)', 'x22-25', 'x27', 'x28'], 0], ['4. Guardar o material', ['x29=Nome', 'x30=De onde é', 'x31', 'x32~Guardar e comparar'], 0]], aviso: ['x33'] },
    totem_lod: { titulo: 'Totem de materiais', esq: [['Material', ['x1.0=Tipo', 'x1.1=Nível', 'x1.2=Acabamento', 'x1.3=Montagem']], ['Medidas', ['x1.10-12', 'x1.13~Refazer']]], centro: ['x2'], dir: [['Ver', ['x1.8', 'x1.9', 'x1.7', 'x1.4-6']], ['Trocar material', ['x3~Trazer uma receita', 'x4'], 0], ['Exportar', ['x5', 'x6=Mapa', 'x7'], 0]], aviso: ['x8'] },
    solid_contact: { titulo: 'Contato entre sólidos', esq: [['Mover a caixa', ['x3-5', 'x6~Mover', 'x7~Desfazer']]], centro: ['x1'], dir: [['Bancada', ['x8~Usar o modelo da mesa 3D', 'x9', 'x10']]], aviso: ['x2', 'x11'] },
    mimetismo: { titulo: 'Copiar uma tela', topo: ['x3.0=Cena', 'x3.1=Nome'], esq: [['1. Mostrar o jogo', ['x1.*', 'x2']], ['2. Pintar o que é cada coisa', ['x3.2=Pincel']], ['3. O PLAYER completa', ['x7=Usar como exemplo', 'x8-11']]], centro: ['x4'], vazio: 'Mostre a janela de um jogo ou escolha uma imagem, à esquerda. Ela aparece aqui para você pintar o que é chão, parede e perigo.', dir: [['Anotações', ['x12']], ['Levar para o jogo', ['x13.*']]], aviso: ['x14'] },
    observacao_movimento: { titulo: 'Movimento em vídeo', esq: [['1. Escolher o vídeo', ['x4=Gravação', 'x1-3~', 'x5']], ['Vídeo', ['x6']]], centro: ['x7'], vazio: 'Escolha uma gravação à esquerda. O PLAYER segue o que se mexe e desenha o caminho aqui.', baixo: ['x8'], dir: [['O que o PLAYER achou', ['x9-10']], ['Guardar', ['x11~Exportar o resultado']]], aviso: ['x12'] },
    sprite_observado: { titulo: 'Sprites e animações', esq: [['1. Imagem', ['x3=Arquivo', 'x1=Cena guardada', 'x2~Abrir a cena']], ['2. Recorte', ['x5.*', 'x6~Ver o recorte']]], centro: ['x4'], vazio: 'Escolha uma imagem à esquerda e marque aqui o pedaço que é o personagem.', dir: [['3. Quadros', ['x7', 'x8-11']], ['4. Pôr no jogo', ['x12.0=Quem', 'x12.1=Movimento', 'x12.2', 'x12.3', 'x12.4']]], aviso: ['x13'] },
    fisica_observada: { titulo: 'Física e mecânicas', esq: [['1. Trajetória', ['x1=Qual', 'x2~Do quadro', 'x3~Até o quadro', 'x4']]], centro: ['x5'], vazio: 'Primeiro analise um vídeo na mesa Movimento em vídeo. O caminho do pulo aparece aqui.', dir: [['O que o PLAYER achou', ['x7']], ['2. Medir de verdade', ['x9~Altura da tela no jogo', 'x10-12']]], aviso: ['x13', 'x6'] },
    comparacao_visual: { titulo: 'Comparar imagens', topo: ['x2', 'x3'], centro: ['x1'], aviso: ['x5', 'x4'] },
    componentes_reutilizaveis: { titulo: 'Peças guardadas', esq: [['1. Guardar deste jogo', ['x1=Nome do pacote', 'x2.*', 'x3']], ['2. Trazer', ['x4=Do baú', 'x5', 'x6=De um arquivo']]], centro: ['x11'], dir: [['3. Juntar', ['x8', 'x9', 'x10~Ver antes', 'x12~Juntar', 'x13']], ['Exportar', ['x7~Exportar o pacote']]], aviso: ['x14'] },
    validacao_jogabilidade: { titulo: 'Dá para terminar?', esq: [['Fase', ['x1=Qual', 'x2']], ['Testar', ['x3~Conferir a fase', 'x4~O robô joga']]], centro: ['x6'], vazio: 'Escolha a fase e peça para o robô jogar. O resultado aparece aqui.', dir: [['Guardar', ['x5']]], aviso: ['x7'] },
    movimento: { titulo: 'Movimento', esq: [['Como está?', ['[id^=mov-q-]']], ['O PLAYER resolve', ['#mov-testar', '#mov-procurar', '#mov-resultado']]], centro: ['#mov-tabela'], dir: [['Números', ['#mov-campos', '#mov-padrao']], ['Usar', ['#mov-jogar', '#mov-bau']]] },
    pontuacao: { titulo: 'Pontuação e barras', esq: [['Pontos', ['#hud-pontos']], ['Vida', ['#hud-vida']], ['Tempo', ['div#hud-tempo']], ['Visual do painel', ['#hud-tema']]], centro: ['#hud-previa'], dir: [['Regras', ['.cartao:has(#hud-bau) > label', '#hud-bau']]] },
    modelo_config: { titulo: 'Regras do jogo-base', topo: ['x2', 'x3'], esq: [['Pedir com palavras', ['x7', 'x8', 'x9']]], centro: ['x0'], dir: [['Todos os números (avançado)', ['x5', 'x6'], 0]], aviso: ['x10', 'x1', 'x4'], vazio: 'Aqui aparecem os jogos-base. Abra um em Começar, Modelos de jogos, e mude as regras dele nesta mesa.' },
  };
  const texto = (e, t) => { const n = [...e.childNodes].find(c => c.nodeType === 3 && c.data.trim()); if (n && e.matches('div')) n.replaceWith(App.h('span', { class: 'bc-tit' }, t)); else if (n) n.data = t + (e.matches('label') ? ' ' : ''); else if (t) e.prepend(document.createTextNode(t + ' ')); };
  function achar(box, xs, tok) {
    let [, sel, op, nome] = /^(.*?)(?:([~=])([^\]]*))?$/.exec(/\[[^\]]*=/.test(tok) ? '' : tok) || []; if (!sel) { sel = tok; op = ''; }
    let r, m = /^x(\d+)(?:-(\d+))?(.*)$/.exec(sel);
    if (m) {
      r = xs.slice(+m[1], +(m[2] || m[1]) + 1);
      for (const p of m[3].split('.').slice(1)) { const [a, b] = p.split('-').map(Number); r = r.flatMap(e => p === '*' ? [...e.children] : [...e.children].slice(a, (b || a) + 1)); }
    } else { const sobe = sel.endsWith('^'); r = [...box.querySelectorAll(sobe ? sel.slice(0, -1) : sel)]; if (sobe) r = r.map(e => e.closest('label') || e); }
    if (!r.length) console.warn('bancada: nada em ' + tok + ' (' + box.id + ')');
    return { r, op, nome };
  }
  // quadro no maior tamanho que couber, sem esticar
  function caber(cv) {
    const q = App.h('div', { class: 'bc-quadro' }); cv.replaceWith(q); q.append(cv);
    const f = () => { const L = q.clientWidth, A = q.clientHeight, w = cv.width, a = cv.height; if (!L || !A || !w || !a) return; const k = Math.min(L / w, A / a); cv.style.width = Math.floor(w * k) + 'px'; cv.style.height = Math.floor(a * k) + 'px'; };
    new ResizeObserver(f).observe(q); new MutationObserver(f).observe(cv, { attributes: true, attributeFilter: ['width', 'height'] }); return q;
  }
  // palavras técnicas que apareciam para quem usa
  const PALAVRAS = { albedo: 'Cor', height: 'Altura', normal: 'Relevo', roughness: 'Aspereza', metallic: 'Metal', ao: 'Sombra dos cantos', emission: 'Luz própria', transmission: 'Transparência', stone: 'Pedra', brick: 'Tijolo', wood: 'Madeira', metal: 'Metal', concrete: 'Concreto', tile: 'Ladrilho', fabric: 'Tecido', idle: 'Parado', walk: 'Andar', run: 'Correr', jump: 'Pular', crouch: 'Agachar', attack: 'Atacar', shoot: 'Atirar', fire: 'Atirar', pickup: 'Pegar', hit: 'Bater', step: 'Passo', pelvis: 'Quadril', spine: 'Coluna', chest: 'Peito', neck: 'Pescoço', head: 'Cabeça' };
  function traduzir(box) {
    for (const o of box.querySelectorAll('option')) { const t = PALAVRAS[o.text.trim()]; if (t) { o.setAttribute('value', o.value); o.text = t; } }
    for (const l of box.querySelectorAll('label')) for (const n of l.childNodes) { const m = n.nodeType === 3 && /\s*[·(]\s*N(\d+)\+?\)?\s*$/.exec(n.data); if (m) { n.data = n.data.slice(0, m.index) + ' '; if (+m[1] > 1) l.title = 'Funciona do nível ' + m[1] + ' de detalhe para cima.'; } }
  }
  function arrumar(id, box) {
    const P = PLANOS[id]; if (!P || box.querySelector('.bc')) return; const h = App.h;
    const raiz = P.raiz ? box.querySelector(P.raiz) : box, xs = [...box.children].filter(c => !c.matches('h2,.cab,.cria-barra'));
    // 1. achar tudo antes de mexer em qualquer coisa
    const pega = l => (l || []).flatMap(t => { if (t === '|') return [t]; const a = achar(box, xs, t); return a.r.map(e => ({ e, op: a.op, nome: a.nome })); });
    const grupos = l => (l || []).map(([n, t, aberto]) => [n, pega(t), aberto !== 0]);
    const topo = pega(P.topo), esq = grupos(P.esq), dir = grupos(P.dir), centro = pega(P.centro), abaixo = pega(P.abaixo), baixo = pega(P.baixo), aviso = pega(P.aviso), esconde = pega(P.esconde);
    const ajuda = [...box.querySelectorAll(':scope>p,:scope>.cab>p')].filter(p => ![...topo, ...aviso, ...abaixo, ...esconde, ...esq.flatMap(g => g[1]), ...dir.flatMap(g => g[1])].some(o => o.e === p));
    const controles = [...box.querySelectorAll('button,input,select,textarea,video,canvas')], cria = box.querySelector('.cria-barra');
    // 2. montar a moldura
    const no = o => { if (o === '|') return h('i', { class: 'bc-sep' }); if (o.op === '~' && o.nome) texto(o.e, o.nome); if (o.op === '=') { const l = h('label', { class: 'bc-campo' }, h('span', {}, o.nome)); l.append(o.e); return l; } return o.e; };
    const grupo = ([n, it, aberto]) => h('details', { class: 'bc-grupo', open: aberto ? true : null }, h('summary', {}, n), h('div', { class: 'bc-itens' }, ...it.map(no)));
    const lado = (c, gs) => h('div', { class: 'bc-lado ' + c }, ...gs.map(grupo));
    const E = lado('bc-esq', esq), D = lado('bc-dir', dir), T = h('div', { class: 'bc-topo' }, ...topo.map(no)), C = h('div', { class: 'bc-centro' }), M = h('div', { class: 'bc-meio' }), B = h('div', { class: 'bc-baixo' }, ...baixo.map(no)), V = h('div', { class: 'bc-aviso', role: 'status' }, ...aviso.map(no)), X = h('div', { hidden: true, class: 'bc-guardado' }, ...esconde.map(no));
    for (const o of centro) { const e = no(o); C.append(e); if (e.matches('canvas')) caber(e); }
    for (const o of abaixo) C.append(no(o));
    if (P.vazio) { const d = h('p', { class: 'bc-vazio' }, P.vazio), some = e => { if (e.type === 'change' || e.target.closest('.bc-esq button,.bc-topo button')) d.remove(); }; C.append(d); box.addEventListener('change', some); box.addEventListener('click', some); }
    M.append(...[T, C, B, V].filter(e => e.childElementCount), X);
    const tit = box.querySelector('h2') || h('h2', {}); if (P.titulo && !tit.hasAttribute('data-model-name')) tit.textContent = P.titulo; const H = h('div', { class: 'bc-cab' }, tit);
    if (cria) H.append(cria);
    if (ajuda.length) H.append(h('details', { class: 'bc-ajuda' }, h('summary', { dica: 'Sobre esta mesa|Como funciona e o que ela não faz.' }, '?'), h('div', {}, ...ajuda)));
    const F = h('div', { class: 'bc' + (esq.length ? '' : ' sem-esq') + (dir.length ? '' : ' sem-dir') }, ...[esq.length && E, M, dir.length && D].filter(Boolean));
    // 3. o que a lista não citou não some: vai para "Mais opções"
    const sobra = controles.filter(c => !F.contains(c) && !H.contains(c) && (!P.raiz || raiz.contains(c)));
    if (sobra.length) { const g = grupo(['Mais opções', sobra.filter(c => !sobra.some(o => o !== c && o.contains(c))).map(e => ({ e: e.closest('label') || e })), false]); g.dataset.sobra = sobra.length; (dir.length ? D : E).append(g); }
    if (P.raiz) { raiz.replaceChildren(F); raiz.classList.add('bc-raiz'); const cab = box.querySelector('.cab'); if (cab) cab.replaceWith(H); }
    else { box.replaceChildren(H, F); }
    box.classList.add('com-bancada'); traduzir(box);
    if (P.abrir) setTimeout(() => achar(box, xs, P.abrir).r[0].click(), 60);
  }
  G.PlayerBancada = { PLANOS, arrumar, caber, tem: id => !!PLANOS[id] };
})(window);
