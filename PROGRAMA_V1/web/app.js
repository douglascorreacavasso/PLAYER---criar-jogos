// PLAYER · casca do programa (Claude, 02/12/2026): mesas, projeto aberto, salvar, testar, avisos, configurações, baú.
// Infraestrutura minha; o aprendizado do programa vai para o grafo GEP do Player (E:\NERAEL_GEP\player.gep.sqlite).
'use strict';
(function (G) {
  // ------------------------------------------------------------------ utilidades de tela
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  function h(tag, at, ...filhos) {
    const e = document.createElement(tag);
    for (const k in (at || {})) {
      const v = at[k]; if (v == null || v === false) continue;
      if (k === 'class') e.className = v; else if (k === 'dica') e.dataset.dica = v; else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v === true ? '' : v);
    }
    for (const f of filhos.flat()) if (f != null && f !== false) e.append(f.nodeType ? f : document.createTextNode(String(f)));
    return e;
  }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function toast(msg, tipo) {
    const t = h('div', { class: 'toast ' + (tipo || '') }, msg); $('#toasts').append(t);
    setTimeout(() => t.classList.add('sai'), tipo === 'erro' ? 6000 : 3200); setTimeout(() => t.remove(), tipo === 'erro' ? 6600 : 3800);
  }
  async function api(rota, dados) {
    const r = await fetch(rota, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados || {}) });
    let j = {}; try { j = await r.json(); } catch (e) { throw new Error('resposta inválida do programa (' + r.status + ')'); }
    if (!r.ok) throw new Error(j.erro || ('erro ' + r.status));
    return j;
  }
  const clonar = o => JSON.parse(JSON.stringify(o));
  const agora = () => new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

  // ------------------------------------------------------------------ configurações (cada uma muda algo de verdade)
  const CONFIG_PADRAO = {
    tema: 'noite', fonte: 15, baloes: true, reduzirMovimento: false, contraste: false,
    som: true, volume: 0.5, musicaTeste: false,
    autosalvar: true, intervaloSalvar: 2, confirmarApagar: true, desfazerMax: 60,
    tile2d: 26, grade2d: true, mostrarFps: false, escalaTeste: 'caber', controlesToque: 'auto',
    grade3d: true, sombras3d: true, qualidade3d: 'media', neblina3d: true,
    pixelGrade: true, pixelCasca: true, pixelTamanho: 32,
    gifAtraso: 90, gifEscala: 4, entreQuadros: 3,
    fundoTolerancia: 48,
    exportPadrao: 'windows', autor: '', licenca: 'Todos os direitos reservados', exportComFonte: true, exportToque: true,
    pesquisaOnline: true, gep: true, pastaRecortes: '',
  };
  let config = clonar(CONFIG_PADRAO);
  function aplicarConfig() {
    const r = document.documentElement;
    r.dataset.tema = config.tema; r.style.fontSize = config.fonte + 'px';
    r.classList.toggle('sem-mov', !!config.reduzirMovimento); r.classList.toggle('contraste', !!config.contraste);
    document.body.classList.toggle('sem-baloes', !config.baloes);
    if (G.Motor) { G.Motor.Sons.ligado = !!config.som; G.Motor.Sons.volume = +config.volume; }
    agendarSalvar.intervalo = Math.max(1, +config.intervaloSalvar) * 1000;
  }
  async function carregarConfig() { try { const r = await api('/api/estado/ler', { slot: 'config' }); if (r.estado) config = Object.assign(clonar(CONFIG_PADRAO), r.estado); } catch (e) { console.warn(e); } aplicarConfig(); }
  async function salvarConfig() { aplicarConfig(); try { await api('/api/estado/gravar', { slot: 'config', estado: config }); } catch (e) { toast('Não gravei as configurações: ' + e.message, 'erro'); } }

  // ------------------------------------------------------------------ projeto aberto
  let projeto = null, projetoReal = null;
  const emAula = () => !!(G.Padrao && G.Padrao.emAula());
  const session=G.PlayerProjectSession.create(snapshot=>api('/api/player/projeto/salvar',{projeto:snapshot}),{onChange:p=>{if(projeto===p)atualizarTitulo();}});
  const erroSalvar=e=>toast('Não consegui salvar: '+e.message,'erro');
  function agendarSalvar() {
    if (!projeto || emAula()) { atualizarTitulo(); return; }
    const p=projeto;session.mark(p);
    if(config.autosalvar)session.schedule(p,agendarSalvar.intervalo||2000,erroSalvar);
  }
  async function salvar(silencioso, alvo=projeto) {
    if(!alvo)return false;
    if(emAula()){if(!silencioso)toast('Modo aula: nada é gravado de verdade. Saia da aula para salvar.','aviso');return false;}
    try{await session.save(alvo);if(!silencioso)toast('Projeto salvo: '+alvo.nome);return true;}catch(e){erroSalvar(e);return false;}
  }
  function abrirProjeto(p, mesa) {
    if(!p||typeof p.id!=='string'||!p.id){toast('Projeto sem identidade válida.','erro');return false;}
    const old=projeto;
    if(old&&old!==p&&!emAula()&&session.isDirty(old)){
      if(old.id===p.id){toast('Salve as alterações antes de reabrir este projeto.','aviso');return false;}
      if(config.autosalvar)salvar(true,old);
      else if(!session.pending(old)){if(!confirm('O projeto atual tem alterações não salvas. Descartar essas alterações?'))return false;session.discard(old);}
      else {toast('Há gravação em andamento; aguarde a conclusão para trocar.','aviso');return false;}
    }
    projeto=p;delete ultimaMesa.cena;atualizarTitulo();
    for(const id in mesas)if(mesas[id].aoTrocarProjeto)try{mesas[id].aoTrocarProjeto(p);}catch(e){console.warn(id,e);}
    ir(mesa||mesaInicial(p));return true;
  }
  function mesaInicial(p) { if(p.mechanics)return 'modelo_config';return p.genero === '3d' || p.dimensao === '3d' ? 'm3d' : p.dimensao === 'pixel' ? 'pixel' : 'm2d'; }
  async function abrirPorId(id, mesa) { try { const r = await api('/api/player/projeto/ler', { id }); abrirProjeto(r.projeto, mesa); } catch (e) { toast('Não abri o projeto: ' + e.message, 'erro'); } }
  async function listarProjetos() { try { return (await api('/api/player/projetos', {})).projetos || []; } catch (e) { return []; } }
  function atualizarTitulo() {
    const n = $('#nome-projeto'); if (!n) return;
    n.value = projeto ? projeto.nome : ''; n.disabled = !projeto;
    $('#estado-salvo').textContent = !projeto ? 'nenhum projeto aberto' : emAula() ? 'modo aula (dados de exemplo)' : session.isDirty(projeto) ? 'alterado / não salvo…' : 'salvo';
  }
  function garantirProjeto() {
    if (projeto) return projeto;
    abrirProjeto(G.Generos.projetoDe('plataforma', {}, { nome: 'Meu jogo novo' }), atual || 'm2d');
    return projeto;
  }

  // ------------------------------------------------------------------ mesas
  const mesas = {}; const ordem = []; let atual = null;
  function mesa(id, def) { mesas[id] = def; ordem.push(id); }
  // As mesas são agrupadas em áreas (areas.js). O trilho mostra só as mesas da área aberta.
  let area = null; const ultimaMesa = {};
  const mesasDaArea = a => G.PlayerAreas.ordenar(a, ordem.filter(id => !mesas[id].oculta));
  function montarTrilho() {
    const barra = $('#areas'); barra.innerHTML = '';
    for (const a of G.PlayerAreas.lista) {
      if (!mesasDaArea(a.id).length) continue;
      barra.append(h('button', { class: 'area-bt', id: 'area-' + a.id, 'data-area': a.id, dica: a.nome + '|' + a.desc, onclick: () => irArea(a.id) }, a.nome));
    }
  }
  function mostrarArea(id) {
    if (area === id) return;
    area = id; const a = G.PlayerAreas.lista.find(x => x.id === id), nav = $('#trilho'); nav.innerHTML = '';
    $('#area-nome').textContent = a.nome; $('#area-desc').textContent = a.desc;
    for (const m of mesasDaArea(id)) nav.append(h('button', { class: 'mesa-bt', id: 'bt-' + m, 'data-mesa': m, dica: mesas[m].nome + '|' + (mesas[m].dica || ''), onclick: () => ir(m) }, h('span', { class: 'ic' }, mesas[m].icone || '◆'), h('span', { class: 'rot' }, G.PlayerAreas.rotulo(m, mesas[m].nome))));
    for (const l of a.links || []) nav.append(h('a', { class: 'mesa-bt', href: l.href, target: l.mesmaJanela ? null : '_blank', rel: 'noopener' }, h('span', { class: 'ic' }, '↗'), h('span', { class: 'rot' }, l.nome)));
  }
  function irArea(id) {
    const itens = mesasDaArea(id); if (!itens.length) return;
    ir(ultimaMesa[id] || G.PlayerAreas.primeira(id, itens, projeto));
  }
  function ir(id) {
    if (!mesas[id]) return;
    const m = mesas[id];
    if (m.precisaProjeto) garantirProjeto();
    if(projeto?.mechanics&&['m2d','m3d','pixel','validacao_jogabilidade'].includes(id)){toast('Este jogo usa mecânica especializada. Edite suas regras na mesa Editor de jogo-base.','aviso');return;}
    if (atual && mesas[atual] && mesas[atual].fechar) try { mesas[atual].fechar(); } catch (e) { console.warn(e); }
    let box = $('#mesa-' + id);
    if (!box) { box = h('section', { class: 'mesa', id: 'mesa-' + id }); $('#palco').append(box); m.montar(box); if (G.PlayerCriaEm) G.PlayerCriaEm.painel(id, box); if (G.PlayerBancada) G.PlayerBancada.arrumar(id, box); }
    const ar = G.PlayerAreas.de(id); mostrarArea(ar); ultimaMesa[ar] = id; $$('.area-bt').forEach(b => { b.classList.toggle('on', b.dataset.area === ar); b.setAttribute('aria-current', b.dataset.area === ar ? 'page' : 'false'); });
    $$('.mesa').forEach(s => s.hidden = s !== box); $$('.mesa-bt').forEach(b => b.classList.toggle('on', b.dataset.mesa === id));
    document.body.classList.toggle('mesa-larga', !!(G.PlayerBancada && G.PlayerBancada.tem(id)) || ['mapa_jogo', 'voxel_anima', 'voxel_foto', 'desenhar', 'efeitos_elementos', 'chao_paredes'].includes(id)); document.body.classList.toggle('mesas-em-cima', ar !== 'comecar');
    atual = id; if (m.abrir) try { m.abrir(projeto); } catch (e) { console.error(e); toast('Erro ao abrir ' + m.nome + ': ' + e.message, 'erro'); }
    if (G.Padrao) G.Padrao.esconderInicio();
    $('#palco').scrollTop = 0;
  }

  // ------------------------------------------------------------------ testar o jogo (janela por cima)
  let jogoTeste = null, projetoTeste = null;
  // Com o mapa do jogo ligado, Testar joga tudo; { soFase: true } joga só a fase aberta.
  let opTeste = {};
  function testar(p, o) {
    opTeste = o || {}; p = p || projeto; if (!p) { toast('Abra ou crie um projeto primeiro.', 'aviso'); return; }
    fecharTeste(); projetoTeste=clonar(p);
    const cap = $('#teste'); cap.hidden = false;
    const area = $('#teste-area'); area.innerHTML = '';
    $('#teste-titulo').textContent = 'Modo Teste — ' + p.nome;
    if(p.mechanics){try{jogoTeste=G.PlayerMechanicsView.jogar(area,clonar(p),{aoFim:r=>{App.ultimoResultado=r;registrarJogada(p,r);}});App.jogo=jogoTeste;ajustarTeste();if(config.controlesToque==='sempre'||(config.controlesToque==='auto'&&matchMedia('(pointer:coarse)').matches))area.append(controlesToque(()=>jogoTeste));}catch(e){fecharTeste();toast('Mecânica inválida: '+e.message,'erro');}return;}
    if (p.genero === '3d' || p.dimensao === '3d') {
      if (!G.Mundo3D) { fecharTeste(); toast('A mesa 3D ainda está carregando.', 'aviso'); return; }
      try { jogoTeste = G.Mundo3D.jogar(area, clonar(p), { aoFim: r => { App.ultimoResultado = r; registrarJogada(p, r); } }); App.jogo = jogoTeste; ajustarTeste(); if (config.controlesToque === 'sempre' || (config.controlesToque === 'auto' && matchMedia('(pointer:coarse)').matches)) area.append(controlesToque(() => jogoTeste)); } catch(e) { fecharTeste(); toast('Mundo 3D inválido: '+e.message,'erro'); }
      return;
    }
    const cv = h('canvas', { width: 960, height: 540, id: 'teste-canvas', tabindex: 0 }); area.append(cv);
    const pp = clonar(p);
    const rodar = () => {
      if (jogoTeste && jogoTeste.parar) jogoTeste.parar();
      const roteiro = G.BlocosRun.compilar(pp.blocos || []);
      if (pp.mapaJogo && !opTeste.soFase) {
        try { jogoTeste = G.PlayerFluxo.jogar(cv, clonar(pp), { aoFase: r => { App.ultimoResultado = r; registrarJogada(p, r); } }); } catch (e) { fecharTeste(); toast('Mapa do jogo: ' + e.message, 'erro'); return; }
      } else jogoTeste = G.Motor.criar(cv, clonar(pp), { roteiro, aoFim: r => { App.ultimoResultado = r; registrarJogada(p, r); }, aoReiniciar: rodar });
      if (config.musicaTeste) jogoTeste.projeto.sons = Object.assign({}, jogoTeste.projeto.sons, { musica: true });
      jogoTeste.iniciar(); cv.focus();
      App.jogo = jogoTeste;
    };
    rodar(); ajustarTeste();
    if (config.controlesToque === 'sempre' || (config.controlesToque === 'auto' && matchMedia('(pointer:coarse)').matches)) area.append(controlesToque(() => jogoTeste));
    if (config.mostrarFps) mostrarFps();
  }
  function controlesToque(jogo) {
    const bt = (rot, k) => h('button', { class: 'toque', dica: 'Botão de toque|' + rot,
      onpointerdown: e => { e.preventDefault(); jogo().pressionar(k, true); if (k === 'cima') jogo().pressionar('pulo', true); },
      onpointerup: () => { jogo().pressionar(k, false); if (k === 'cima') jogo().pressionar('pulo', false); }, onpointerleave: () => jogo().pressionar(k, false) }, rot);
    return h('div', { class: 'toques' }, bt('◀', 'esq'), bt('▶', 'dir'), bt('▲', 'cima'), bt('▼', 'baixo'), bt('PULO', 'pulo'), bt('X', 'acao'));
  }
  function mostrarFps() { const el = h('div', { class: 'fps' }); $('#teste-area').append(el); let n = 0, t0 = performance.now(); const f = () => { if ($('#teste').hidden) return; n++; const t = performance.now(); if (t - t0 > 1000) { el.textContent = n + ' quadros/s'; n = 0; t0 = t; } requestAnimationFrame(f); }; requestAnimationFrame(f); }
  function ajustarTeste() { const cv = $('#teste-canvas'); if (!cv) return; const area = $('#teste-area').getBoundingClientRect(); const e = config.escalaTeste === '1x' ? 1 : Math.min(area.width / 960, (area.height) / 540); cv.style.width = 960 * e + 'px'; cv.style.height = 540 * e + 'px'; }
  function fecharTeste() { if (jogoTeste && jogoTeste.parar) jogoTeste.parar(); jogoTeste = null; App.jogo = null; const c = $('#teste'); if (c) c.hidden = true; }
  function registrarJogada(p, r) {
    if (emAula() || !config.gep) return;
    gep({ entrada: 'jogada de teste: ' + p.nome, nos: [{ nome: 'jogada:' + (r.venceu ? 'venceu' : 'perdeu'), texto: `${p.genero} · ${r.motivo} · ${r.pontos} pontos em ${r.t.toFixed(1)} s`, tipo: 'episodio_jogo', camada: 'teste', fatos: { genero: p.genero, ...r } }], origem: 'uso_programa' });
  }

  // ------------------------------------------------------------------ baú de inventário (itens aprendidos para combinar)
  const Bau = {
    itens: [],
    async carregar() { try { const r = await api('/api/estado/ler', { slot: 'bau' }); this.itens = (r.estado && r.estado.itens) || []; } catch (e) { this.itens = []; } },
    async gravar() { if (emAula()) return; try { await api('/api/estado/gravar', { slot: 'bau', estado: { itens: this.itens } }); } catch (e) { toast('Baú não gravou: ' + e.message, 'erro'); } },
    adicionar(item) {
      item = Object.assign({ id: 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), criado: new Date().toISOString(), jogo: projeto ? projeto.nome : '' }, item);
      if (emAula()) { toast('Modo aula: o item “' + item.nome + '” foi para o baú da aula, não para o real.', 'aviso'); this.itensAula.push(item); return item; }
      const igual = this.itens.find(i => i.tipo === item.tipo && JSON.stringify(i.dados) === JSON.stringify(item.dados));
      if (igual) { toast('Esse item já está no baú: ' + igual.nome); return igual; }
      this.itens.push(item); this.gravar(); toast('Guardado no baú: ' + item.nome);
      if (config.gep) gep({ entrada: 'item no baú: ' + item.nome, nos: [{ nome: 'item:' + item.tipo + ':' + item.nome, texto: item.descricao || item.nome, tipo: 'item_bau', camada: item.tipo, fatos: item.dados }], origem: 'uso_programa' });
      return item;
    },
    itensAula: [],
    lista() { return emAula() ? this.itensAula : this.itens; },
  };

  // ------------------------------------------------------------------ aprendizado (GEP)
  async function gep(ep) { if (emAula() || !config.gep) return null; try { return await api('/api/gep', Object.assign({ acao: 'episodio' }, ep)); } catch (e) { console.warn('GEP:', e.message); return null; } }

  // ------------------------------------------------------------------ salvar arquivo na pasta SAIDA e oferecer download
  async function salvarArquivo(caminho, conteudo) {
    if (emAula()) { toast('Modo aula: o arquivo não foi gravado de verdade.', 'aviso'); return null; }
    const corpo = typeof conteudo === 'string' && conteudo.startsWith('data:') ? { caminho, base64: conteudo } : typeof conteudo === 'string' ? { caminho, texto: conteudo } : { caminho, base64: btoaBytes(conteudo) };
    const r = await api('/api/exportar', corpo); toast('Salvo em ' + r.salvo); return r.salvo;
  }
  function btoaBytes(u8) { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); }
  function nomeArquivo(s) { return String(s || 'jogo').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9_\- ]/g, '').trim().replace(/\s+/g, '_').slice(0, 50) || 'jogo'; }

  // ------------------------------------------------------------------ desfazer (por mesa)
  function Historico(max) { const pilha = [], refazer = []; return { guardar(v) { pilha.push(JSON.stringify(v)); if (pilha.length > (max || config.desfazerMax)) pilha.shift(); refazer.length = 0; }, desfazer(atualV) { if (!pilha.length) return null; refazer.push(JSON.stringify(atualV)); return JSON.parse(pilha.pop()); }, refazer(atualV) { if (!refazer.length) return null; pilha.push(JSON.stringify(atualV)); return JSON.parse(refazer.pop()); }, tamanho: () => pilha.length }; }

  // ------------------------------------------------------------------ início
  async function iniciar() {
    await carregarConfig(); await Bau.carregar();
    montarTrilho();
    $('#nome-projeto').addEventListener('change', e => { if (projeto) { projeto.nome = e.target.value.trim() || projeto.nome; agendarSalvar(); } });
    $('#bt-salvar').onclick = () => salvar(false);
    $('#bt-testar').onclick = () => testar();
    $('#bt-inicio').onclick = () => G.Padrao.mostrarInicio();
    $('#bt-aulas').onclick = () => G.Padrao.abrirAulas();
    $('#bt-tutorial').onclick = () => G.Padrao.refazerTutorial();
    $('#bt-manual').onclick = async () => { try { const r = await api('/api/player/manual', {}); toast('Manual aberto: ' + r.arquivo); } catch (e) { toast(e.message, 'erro'); } };
    $('#teste-fechar').onclick = fecharTeste;
    $('#teste-reiniciar').onclick = () => testar(projetoTeste||projeto, opTeste);
    $('#teste-pausa').onclick = () => { if (jogoTeste && jogoTeste.estado) jogoTeste.estado.pausa = !jogoTeste.estado.pausa; };
    addEventListener('resize', ajustarTeste);
    addEventListener('keydown', e => {
      if (e.key === 'F5') { e.preventDefault(); if ($('#teste').hidden) testar(); else fecharTeste(); }
      else if (e.key === 'Escape' && !$('#teste').hidden) fecharTeste();
      else if (e.key === 'F1') { e.preventDefault(); G.Padrao.refazerTutorial(); }
      else if (e.ctrlKey && e.key.toLowerCase() === 's') { e.preventDefault(); salvar(false); }
    });
    addEventListener('beforeunload', event => { if (session.hasDirty()) { event.preventDefault(); event.returnValue=''; } });
    ir('historia');
    if (G.PlayerPadrao) await G.PlayerPadrao.ligar();
  }

  const App = {
    $, $$, h, esc, toast, api, clonar, agora, mesa, ir, irArea, mesas, Historico,
    get p() { return projeto; }, set p(v) { projeto = v; },
    get mesaAtual() { return atual; },
    get config() { return config; }, CONFIG_PADRAO, salvarConfig, aplicarConfig,
    reabrir(id) { if (id !== atual || !mesas[id].abrir) return; const p = $('#palco'), y = p.scrollTop; mesas[id].abrir(projeto, true); p.scrollTop = y; },
    mudou: agendarSalvar, salvar, abrirProjeto, abrirPorId, listarProjetos, garantirProjeto, emAula,
    testar, fecharTeste, Bau, gep, salvarArquivo, nomeArquivo, btoaBytes,
    _guardarReal() { projetoReal = projeto; }, _voltarReal() { const r = projetoReal; projetoReal = null; if (r) abrirProjeto(r); else { projeto = null; atualizarTitulo(); } },
    atualizarTitulo,
  };
  App.recuperarProjeto = async function(){if(!projeto||emAula())return;if(session.isDirty(projeto)){toast('Salve ou descarte as alterações antes de recuperar.','aviso');return;}if(!confirm('Restaurar o checkpoint anterior? A versão atual será preservada como checkpoint.'))return;try{const p=projeto,r=await api('/api/player/projeto/recuperar',{id:p.id,rev:p._rev});if(projeto===p)abrirProjeto(r.projeto,atual);toast('Checkpoint recuperado.');}catch(e){erroSalvar(e);}};
  G.App = App;
  addEventListener('load', () => iniciar().catch(e => { console.error(e); toast('Erro ao iniciar: ' + e.message, 'erro'); }));
})(window);
