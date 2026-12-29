'use strict';
(function(G){
const copy=v=>JSON.parse(JSON.stringify(v)),scripts2D=['texturas_core.js','hud.js','blocos_run.js','jogo_extra.js','motor.js'],scripts3D=['engines/solid_contact.js','engines/world3d_core.js','mundo3d.js'],lit2D=['texturas_core.js','engines/hdr_environment.js','engines/scene_light.js','hud.js','blocos_run.js','jogo_extra.js','motor.js'],lit3D=['texturas_core.js','engines/solid_contact.js','engines/world3d_core.js','engines/scene_optics.js','engines/hdr_environment.js','engines/scene_light.js','mundo3d.js'];
const arcade=['engines/arcade_base.js','engines/arcade_acao.js','engines/arcade_mente.js','engines/arcade_mundo.js'],antigas=['linha','voo','lancamento','engrenagens','misterio','caixas'],usaArcade=m=>[m,...(m.proximas||[])].some(q=>!antigas.includes(q.type||m.type));
const is3D=p=>p.genero==='3d'||p.dimensao==='3d';
function required(p){const luz=p.mapaJogo?p.fases?.some(f=>f.appearance):p.fases?.[p.faseAtual||0]?.appearance;return p.mechanics?[...(usaArcade(p.mechanics)?arcade:[]),'engines/mechanics_examples.js','mechanics_view.js']:[...(is3D(p)?((p.mundo3d?.appearance||p.mundo3d?.objetos?.some(o=>o.material||o.faceMaterials))?lit3D:scripts3D):(luz?lit2D:scripts2D))];}
function project(p,{audit,world,mechanics=G.PlayerMechanics}){
 if(!p||typeof p.nome!=='string'||!p.nome.trim())throw Error('Projeto inválido');
 const mode=p.mechanics?'mechanics':is3D(p)?'3d':'2d',warnings=[],q={nome:p.nome.slice(0,200),genero:mode==='3d'?'3d':p.genero,dimensao:mode==='3d'?'3d':p.dimensao,regras:copy(p.regras||{})};
 if(mode==='mechanics'){if(!mechanics)throw Error('Motor de mecânicas indisponível');q.mechanics=mechanics.sequencia(p.mechanics);}
 else if(mode==='3d'){
  const a=world.audit(p.mundo3d);if(!a.ok)throw Error(a.errors.join('; '));q.mundo3d=a.world;if(a.world.proximos!==undefined){if(!Array.isArray(a.world.proximos)||a.world.proximos.length>11)throw Error('Sequência de mundos inválida');q.mundo3d.proximos=a.world.proximos.map((w,i)=>{const b=world.audit(w);if(!b.ok)throw Error('Mundo '+(i+2)+': '+b.errors.join('; '));delete b.world.proximos;return b.world;});}warnings.push('Prévia 3D de blocos: rig e NPCs complexos não exportados; iluminação e materiais são aproximações.');
 }else{
  const inteiro=!!p.mapaJogo,indices=inteiro?p.fases.map((_,i)=>i):[p.faseAtual||0];
  for(const i of indices){const a=audit.inspect(p,i);if(!a.ok)throw Error((inteiro?p.fases[i].nome+': ':'')+a.errors.join('; '));warnings.push(...a.warnings.map(w=>inteiro?p.fases[i].nome+': '+w:w));}
  if(inteiro){const falhas=G.PlayerFluxo?G.PlayerFluxo.conferir(p):[];if(falhas.length)throw Error('Mapa do jogo: '+falhas.join(' '));q.mapaJogo=copy(p.mapaJogo);}
  q.fases=indices.map(i=>copy(p.fases[i]));q.faseAtual=0;q.tile=p.tile||24;
  for(const u of Object.values(p.sons?.arquivos||{}))if(typeof u!=='string'||u.length>3000000||!/^data:audio\/[a-z0-9.+-]+(?:;codecs=[a-z0-9]+)?;base64,[A-Za-z0-9+/]+={0,2}$/i.test(u))throw Error('Som inválido: importe um arquivo de áudio de até 2 MB');
  for(const k of ['cores','fisica','hud','sons','corJogador','heroi','inimigoTipo','sprites','blocos','camera','particulas','animacoes','controles'])if(p[k]!==undefined)q[k]=copy(p[k]);
  if(p.fases.length>1&&!inteiro)warnings.push('Somente a fase atual será exportada. Para levar o jogo todo, ligue as fases na mesa Mapa do jogo.');
  for(const f of q.fases)for(const c of f.camadas||[])if(c.img!==undefined&&(typeof c.img!=='string'||c.img.length>4000000||!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(c.img)))throw Error('Cenário inválido: use um desenho feito no estúdio');
  let frames=0;for(const actor of Object.values(q.sprites||{})){for(const urls of Object.values(actor.quadros||{})){
   if(!Array.isArray(urls)||urls.length>64)throw Error('Animação inválida para exportação');for(const u of urls){if(typeof u!=='string'||u.length>2000000||!/^data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(u))throw Error('Sprite externo ou inválido: importe uma imagem local antes de exportar');if(++frames>512)throw Error('Limite de 512 quadros');
  }}}
 }
 const json=JSON.stringify(q);if(json.length>12*1024*1024)throw Error('Dados jogáveis acima de 12 MiB de texto');
 return {mode,project:q,warnings};
}
const bootstrap="(()=>{'use strict';const p=JSON.parse(document.getElementById('player-data').textContent),area=document.getElementById('play-area'),status=document.getElementById('play-status');let game=null,epoch=0;const clone=()=>JSON.parse(JSON.stringify(p));function start(){const token=++epoch;if(game)game.parar();area.replaceChildren();status.textContent='Jogando';const aoFim=r=>{if(token===epoch)status.textContent=(r.venceu?'Vitória':'Fim')+' · '+r.motivo+' · '+r.pontos+' pontos';};try{if(p.mechanics){game=PlayerMechanicsView.jogar(area,clone(),{aoFim});}else if(p.dimensao==='3d'){game=Mundo3D.jogar(area,clone(),{aoFim});}else{const cv=document.createElement('canvas');cv.width=960;cv.height=540;cv.tabIndex=0;area.append(cv);const q=clone();game=q.mapaJogo?PlayerFluxo.jogar(cv,q,{aoFim}):Motor.criar(cv,q,{roteiro:BlocosRun.compilar(q.blocos||[]),aoFim,aoReiniciar:start});game.iniciar();cv.focus();}window.PLAYER_GAME=game;}catch(e){status.textContent='Erro: '+e.message;}}document.getElementById('play-start').onclick=start;document.getElementById('play-pause').onclick=()=>{if(game)game.estado.pausa=!game.estado.pausa;};document.getElementById('play-stop').onclick=()=>{epoch++;if(game)game.parar();game=null;window.PLAYER_GAME=null;status.textContent='Parado';};window.addEventListener('pagehide',()=>{if(game)game.parar();});})();";
const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function build(p,sources,deps){
 const r=project(p,deps),names=required(p),chunks=names.map(n=>{const s=sources[n];if(typeof s!=='string'||!s.length||s.length>500000||/<\/script/i.test(s))throw Error('Motor indisponível ou incompatível: '+n);return '<script>'+s+'</script>';});
 const data=JSON.stringify(r.project).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
 const title=esc(r.project.nome);
 const html='<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; media-src data:"><title>'+title+'</title><style>body{margin:0;padding:18px;background:#111b2b;color:#e4edf5;font:16px system-ui;text-align:center}button{padding:10px;margin:4px}canvas{max-width:100%;height:auto;outline:none}#play-area{margin:12px auto;max-width:960px}</style><h1>'+title+'</h1><p>Setas ou WASD · Espaço para pular · X para ação (2D)</p><button id="play-start">Jogar / reiniciar</button><button id="play-pause">Pausar</button><button id="play-stop">Parar</button><p id="play-status">Clique em Jogar.</p><main id="play-area"></main><script type="application/json" id="player-data">'+data+'</script>'+chunks.join('')+'<script>'+bootstrap+'</script></html>';
 return {...r,html,scripts:names};
}
const api={required,project,build};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerGameExport=api;
})(typeof globalThis!=='undefined'?globalThis:this);
