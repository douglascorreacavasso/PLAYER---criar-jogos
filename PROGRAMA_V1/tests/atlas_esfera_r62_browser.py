from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright,expect
import hashlib,json
root=Path(__file__).resolve().parents[1];proof=root/'evidence';proof.mkdir(exist_ok=True)
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'web')));Thread(target=s.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{s.server_port}';out=[]
with sync_playwright() as p:
 b=p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);ctx=b.new_context(viewport={'width':1180,'height':930});page=ctx.new_page();errors=[];external=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def guard(r):
  if r.request.url.startswith(origin+'/') or r.request.url.startswith(('data:','blob:')):r.continue_()
  else:external.append(r.request.url);r.abort()
 ctx.route('**/*',guard)
 def state():return page.evaluate('PlayerEsferaQA.status()')
 def action(a,k):
  page.locator('#action').select_option(a)
  if k==0 and a.startswith('mirror'):page.locator('[data-pick="'+a+'"]').click()
  elif k==0 and a in ['up','down','left','right','boost','brake']:page.locator('#scene').focus();page.keyboard.press({'up':'ArrowUp','down':'ArrowDown','left':'ArrowLeft','right':'ArrowRight','boost':'ArrowUp','brake':'ArrowDown'}[a])
  elif k==1:page.locator('#scene').focus();page.keyboard.press('Enter')
  else:page.locator('#click').click()
  assert state()['actions']==k+1,(a,k,state()['actions'])
 def ab():
  return page.evaluate("""()=>{let Q=PlayerEsferaQA,set=(id,on)=>{let e=document.getElementById(id);e.checked=on;e.dispatchEvent(new Event('change'))},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n};set('flat',true);let f=Q.frame();set('flat',false);let r=Q.frame();if(!eq(f.geometry,r.geometry)||!eq(f.camera,r.camera)||r.triangles<100)throw Error('geometry A/B');let material=diff(f.pixels,r.pixels);set('dim',true);let off=Q.frame();set('dim',false);let on=Q.frame();let light=diff(off.pixels,on.pixels);if(material<100||light<100)throw Error('A/B missing '+material+'/'+light);return {material,light,triangles:r.triangles}}""")
 def shot(id):
  got=ab();page.locator('#camera').select_option('orbit');page.locator('#turn').click()
  path=proof/f'PLAYER-R62-{id}-real.png';page.screenshot(path=str(path),full_page=True);got['sha256']=hashlib.sha256(path.read_bytes()).hexdigest();page.locator('#camera').select_option('top');return got
 def compact():
  q=state();return {k:q[k] for k in ['status','actions','x','z','vx','speed','tick','got','rot','beam','balls']}
 wins={"reflexo":["mirror2","mirror4","fire"],"inclinacao":["up","up","right","right","right","up","left","right","down","validate"],"esfera":["boost","right","boost","left","left","left"]}
 losses={"reflexo":["fire"],"inclinacao":["right","down"],"esfera":["left","left","left"]}
 for id in ['esfera','reflexo','inclinacao']:
  page.goto(origin+'/atlas_esfera_r62.html#'+id);expect(page.locator('#status')).to_have_attribute('data-status','playing');assert page.evaluate('PlayerEsferaQA.mode()')=='WebGL'
  for k,a in enumerate(wins[id]):
   action(a,k)
   if k==1:
    save=state();page.reload();assert state()==save
   if k=={'esfera':4,'reflexo':1,'inclinacao':7}[id]:got=shot(id)
  win=compact();assert win['status']=='won'
  page.locator('#undo').click();assert state()['status']=='playing';page.locator('#reset').click()
  for k,a in enumerate(losses[id]):action(a,k)
  loss=compact();assert loss['status']=='lost';save=state();page.reload();assert state()==save
  page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1');page.set_viewport_size({'width':1180,'height':930})
  out.append(dict(id=id,win=win,loss=loss,**got))
 page.goto(origin+'/oficina.html');assert '159 fichas têm jogos próprios' in page.locator('#summary').inner_text()
 for card,expected in [('NEW-026',[('Esfera do Horizonte','atlas_esfera_r62.html#esfera'),('Reflexo de Cristal','atlas_esfera_r62.html#reflexo'),('Mesa das Marés','atlas_esfera_r62.html#inclinacao')]),('CARD-008',[('Duelo das Quatro Cores','atlas_cores_r61.html#vitrais'),('Trilha dos Espectros','atlas_cores_r61.html#trilha'),('Balança dos Pigmentos','atlas_cores_r61.html#balanca')]),('NEW-005',[('Praça das Multidões','atlas_praca_r60.html#praca'),('Comboio das Lanternas','atlas_praca_r60.html#comboio'),('Rede dos Vagalumes','atlas_praca_r60.html#rede')]),('HYB-007',[('Aldeia das Pilhas','atlas_pilhas_r59.html#aldeia'),('Ofício do Mosaico','atlas_pilhas_r59.html#oficio'),('Horta das Estações','atlas_pilhas_r59.html#horta')]),('HYB-006',[('Cidade de Cartas','atlas_cidade_r58.html#cidade'),('Linhas de Sereno','atlas_cidade_r58.html#linhas'),('Reserva da Praça','atlas_cidade_r58.html#abrigo')]),('WEB-039',[('O Arquivo do Farol','atlas_farol_r57.html#farol'),('Relógio de Papel','atlas_farol_r57.html#cronologia'),('Museu dos Ecos','atlas_farol_r57.html#rotulos')]),('GAP-004',[('Um Dia na Vila','atlas_vila_r56.html#vida'),('Apartamento dos Caminhos','atlas_vila_r56.html#casa'),('Agenda dos Três Ofícios','atlas_vila_r56.html#agenda')]),('NEW-018',[('Gênese de Âmbar','atlas_genese_r55.html#evolucao'),('Jardim das Alianças','atlas_genese_r55.html#simbiose'),('Sementes de Prometeia','atlas_genese_r55.html#semente')]),('HYB-012',[('Maré e Mercado','atlas_mercado_r54.html#mare'),('Caderno do Recife','atlas_mercado_r54.html#recife'),('Bistrô das Ondas','atlas_mercado_r54.html#bistro')]),('CARD-009',[('Mesa das Quatro Folhas','atlas_folhas_r53.html#copas'),('Correio das Quatro Casas','atlas_folhas_r53.html#correio'),('Balança do Equinócio','atlas_folhas_r53.html#balanca')]),('HYB-014',[('Linha de Cobre e Vidro','atlas_cobre_r52.html#linha'),('Docas do Horizonte','atlas_cobre_r52.html#docas'),('Central de Luz Boreal','atlas_cobre_r52.html#energia')]),('WEB-019',[('Cavernas de Lúmen','atlas_lumen_r51.html#caverna'),('Atlas dos Estratos','atlas_lumen_r51.html#estratos'),('Pavilhão de Cristal','atlas_lumen_r51.html#pavilhao')]),('WEB-031',[('Estação Aurora','atlas_aurora_r50.html#estacao'),('Rede de Sinais','atlas_aurora_r50.html#sinais'),('Arquivo das Testemunhas','atlas_aurora_r50.html#arquivo')]),('NEW-006',[('Circuito das Marés','atlas_mares_r49.html#corrida'),('Jardim das Eclusas','atlas_mares_r49.html#eclusas'),('Arquipélago dos Faróis','atlas_mares_r49.html#travessia')]),('NEW-043',[('Salão das Constelações','atlas_constelacoes_r48.html#cartas'),('Oficina de Constelações','atlas_constelacoes_r48.html#constelacao'),('Paleta das Quatro Estações','atlas_constelacoes_r48.html#paleta')]),('WEB-034',[('Ilha dos Ipês','atlas_ipes_r47.html#ilha'),('Jardim das Estações','atlas_ipes_r47.html#jardim'),('Casa de Vidro','atlas_ipes_r47.html#casa')]),('NEW-036',[('Vale das Nove Peças','atlas_vale_r46.html#paisagem'),('Mosaico do Vento','atlas_vale_r46.html#mosaico'),('Vitrais de Aurora','atlas_vale_r46.html#vitrais')]),('NEW-034',[('Gabinete de Âmbar','atlas_gabinete_r45.html#cofre'),('Relógio das Marés','atlas_gabinete_r45.html#relogio'),('Arquivo de Luz','atlas_gabinete_r45.html#luz')]),('CARD-003',[('Paciência das Quatro Câmaras','atlas_camaras_r44.html#camaras'),('Docas de Cristal','atlas_camaras_r44.html#docas'),('Arquivo das Torres','atlas_camaras_r44.html#torres')]),('NEW-003',[('Filamento de Aurora','atlas_filamento_r43.html#filamento'),('Trama das Fibras','atlas_filamento_r43.html#trama'),('Moinho de Elos','atlas_filamento_r43.html#moinho')]),('CARD-031',[('Prismas do Equinócio','atlas_prismas_r42.html#prismas'),('Matriz dos Sinais','atlas_prismas_r42.html#matriz'),('Três Fases da Estrela','atlas_prismas_r42.html#estrela')]),('NEW-004',[('Arquipélago de Tinta','atlas_tinta_r41.html#arquipelago'),('Irrigação de Safira','atlas_tinta_r41.html#irrigacao'),('Cartógrafo de Vidro','atlas_tinta_r41.html#cartografo')]),('NEW-022',[('Pomar de Âmbar','atlas_ambar_r40.html#pomar'),('Esteira das Gemas','atlas_ambar_r40.html#esteira'),('Constelação de Néctar','atlas_ambar_r40.html#constela')]),('NEW-040',[('Sentinelas do Orvalho','atlas_orvalho_r39.html#jardim'),('Canais de Quartzo','atlas_orvalho_r39.html#quartzo'),('Revezamento das Colmeias','atlas_orvalho_r39.html#colmeias')]),('NEW-025',[('Pista dos Faróis','atlas_pista_r38.html#pista'),('Central dos Desvios','atlas_pista_r38.html#central'),('Saltos da Maré','atlas_pista_r38.html#salto')]),('NEW-041',[('Distrito de Cobre','atlas_distrito_r37.html#distrito'),('Estaleiro das Horas','atlas_distrito_r37.html#estaleiro'),('Bairro em Equilíbrio','atlas_distrito_r37.html#bairro')]),('NEW-002',[('Micélio de Cristal','atlas_orbita_r36.html#micelio'),('Marés de Safira','atlas_orbita_r36.html#mares'),('Cinturão de Íris','atlas_orbita_r36.html#iris')]),('NEW-035',[('O Arquivo de Âmbar','atlas_enigmas_r35.html#acervo'),('Espelhos da Antiquária','atlas_enigmas_r35.html#espelho'),('Crônica do Relógio','atlas_enigmas_r35.html#cronica')]),('NEW-023',[('Forja das Auroras','atlas_elementos_r34.html#forja'),('Estações de Bruma','atlas_elementos_r34.html#canais'),('Prisma da Maré','atlas_elementos_r34.html#prisma')]),('CARD-001',[('Acervo dos Quatro Ventos','atlas_cartas_r33.html#acervo'),('Rotas de Esmeralda','atlas_cartas_r33.html#rotas'),('Constelação das Cartas','atlas_cartas_r33.html#constelacao')]),('NEW-029',[('Duelo do Meridiano','atlas_xadrez_r32.html#duelo'),('Rota dos Faróis','atlas_xadrez_r32.html#rota'),('Coroas do Solstício','atlas_xadrez_r32.html#coroas')]),('NEW-037',[('Salão dos 144 Selos','atlas_selos_r31.html#salao'),('Caminho de Âmbar','atlas_selos_r31.html#ambar'),('Memória do Observatório','atlas_selos_r31.html#memoria')]),('NEW-030',[('Pedras do Silêncio','atlas_go_r30.html#pedras'),('Jardim dos Recintos','atlas_go_r30.html#jardim'),('Pontes de Jade','atlas_go_r30.html#pontes')])]:
  page.locator('input').first.fill(card);expect(page.locator('main article')).to_have_count(1)
  for name,href in expected:expect(page.get_by_role('link',name=name,exact=True)).to_have_attribute('href',href)
 page.locator('input').first.fill('WEB-022');expect(page.locator('main article')).to_have_count(1);assert page.locator('main a[href*="atlas_plataformas_r19"]').count()==3
 assert not errors and not external,(errors,external);b.close()
s.shutdown();s.server_close()
(proof/'atlas-r62.json').write_text(json.dumps(out,indent=2));print(json.dumps(out))
