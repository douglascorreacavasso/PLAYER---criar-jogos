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
 def state():return page.evaluate('PlayerAmbarQA.status()')
 def action(a,k):
  page.locator('#action').select_option(a)
  if k==1:page.locator('#scene').focus();page.keyboard.press('Enter')
  else:page.locator('#click').click()
  assert state()['actions']==k+1,(a,k,state()['actions'])
 def ab():
  return page.evaluate("""()=>{let Q=PlayerAmbarQA,set=(id,on)=>{let e=document.getElementById(id);e.checked=on;e.dispatchEvent(new Event('change'))},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n};set('flat',true);let f=Q.frame();set('flat',false);let r=Q.frame();if(!eq(f.geometry,r.geometry)||!eq(f.camera,r.camera)||r.triangles<100)throw Error('geometry A/B');let material=diff(f.pixels,r.pixels);set('dim',true);let off=Q.frame();set('dim',false);let on=Q.frame();let light=diff(off.pixels,on.pixels);if(material<100||light<100)throw Error('A/B missing '+material+'/'+light);return {material,light,triangles:r.triangles}}""")
 def shot(id):
  got=ab();page.locator('#camera').select_option('orbit');page.locator('#turn').click()
  path=proof/f'PLAYER-R40-{id}-real.png';page.screenshot(path=str(path),full_page=True);got['sha256']=hashlib.sha256(path.read_bytes()).hexdigest();page.locator('#camera').select_option('top');return got
 def compact():
  q=state();return {k:q[k] for k in ['status','actions','balls','dropN','score','highest','merges','parcel','boxes','delivered','grid','lit','moves']}
 wins={'pomar': ['drop2', 'drop4', 'drop6', 'drop0', 'drop8', 'drop5', 'drop0', 'drop3', 'drop5', 'drop7', 'drop6', 'drop8', 'drop7', 'drop3', 'drop1', 'drop0', 'drop5', 'drop3', 'drop8', 'drop4', 'drop7', 'drop5', 'drop3', 'drop3', 'drop2'], 'esteira': ['send0', 'send1', 'send0', 'send2', 'send1', 'send2'], 'constela': ['fuse1-0', 'fuse7-3', 'fuse8-12', 'fuse14-15']}
 losses={'pomar': ['drop0', 'drop6', 'drop8', 'drop1', 'drop1', 'drop4', 'drop3', 'drop5', 'drop6', 'drop7', 'drop2', 'drop3', 'drop2', 'drop4', 'drop4', 'drop4', 'drop0', 'drop1', 'drop3', 'drop6', 'drop5', 'drop3', 'drop1', 'drop5', 'drop4'], 'esteira': ['discard'], 'constela': ['wait', 'wait', 'wait', 'wait', 'wait', 'wait']}
 for id in ['pomar','esteira','constela']:
  page.goto(origin+'/atlas_ambar_r40.html#'+id);expect(page.locator('#status')).to_have_attribute('data-status','playing');assert page.evaluate('PlayerAmbarQA.mode()')=='WebGL'
  for k,a in enumerate(wins[id]):
   action(a,k)
   if k==1:
    save=state();page.reload();assert state()==save
   if k=={'pomar':14,'esteira':2,'constela':1}[id]:
    got=ab();page.locator('#camera').select_option('orbit');page.locator('#turn').click()
    shot=proof/f'PLAYER-R40-{id}-real.png';page.screenshot(path=str(shot),full_page=True);got['sha256']=hashlib.sha256(shot.read_bytes()).hexdigest();page.locator('#camera').select_option('top')
  win=compact();assert win['status']=='won'
  page.locator('#undo').click();assert state()['status']=='playing';page.locator('#reset').click()
  for k,a in enumerate(losses[id]):action(a,k)
  loss=compact();assert loss['status']=='lost';save=state();page.reload();assert state()==save
  page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1');page.set_viewport_size({'width':1180,'height':930})
  out.append(dict(id=id,win=win,loss=loss,**got))
 page.goto(origin+'/oficina.html');assert '137 fichas têm jogos próprios' in page.locator('#summary').inner_text()
 for card,expected in [('NEW-022',[('Pomar de Âmbar','atlas_ambar_r40.html#pomar'),('Esteira das Gemas','atlas_ambar_r40.html#esteira'),('Constelação de Néctar','atlas_ambar_r40.html#constela')]),('NEW-040',[('Sentinelas do Orvalho','atlas_orvalho_r39.html#jardim'),('Canais de Quartzo','atlas_orvalho_r39.html#quartzo'),('Revezamento das Colmeias','atlas_orvalho_r39.html#colmeias')]),('NEW-025',[('Pista dos Faróis','atlas_pista_r38.html#pista'),('Central dos Desvios','atlas_pista_r38.html#central'),('Saltos da Maré','atlas_pista_r38.html#salto')]),('NEW-041',[('Distrito de Cobre','atlas_distrito_r37.html#distrito'),('Estaleiro das Horas','atlas_distrito_r37.html#estaleiro'),('Bairro em Equilíbrio','atlas_distrito_r37.html#bairro')]),('NEW-002',[('Micélio de Cristal','atlas_orbita_r36.html#micelio'),('Marés de Safira','atlas_orbita_r36.html#mares'),('Cinturão de Íris','atlas_orbita_r36.html#iris')]),('NEW-035',[('O Arquivo de Âmbar','atlas_enigmas_r35.html#acervo'),('Espelhos da Antiquária','atlas_enigmas_r35.html#espelho'),('Crônica do Relógio','atlas_enigmas_r35.html#cronica')]),('NEW-023',[('Forja das Auroras','atlas_elementos_r34.html#forja'),('Estações de Bruma','atlas_elementos_r34.html#canais'),('Prisma da Maré','atlas_elementos_r34.html#prisma')]),('CARD-001',[('Acervo dos Quatro Ventos','atlas_cartas_r33.html#acervo'),('Rotas de Esmeralda','atlas_cartas_r33.html#rotas'),('Constelação das Cartas','atlas_cartas_r33.html#constelacao')]),('NEW-029',[('Duelo do Meridiano','atlas_xadrez_r32.html#duelo'),('Rota dos Faróis','atlas_xadrez_r32.html#rota'),('Coroas do Solstício','atlas_xadrez_r32.html#coroas')]),('NEW-037',[('Salão dos 144 Selos','atlas_selos_r31.html#salao'),('Caminho de Âmbar','atlas_selos_r31.html#ambar'),('Memória do Observatório','atlas_selos_r31.html#memoria')]),('NEW-030',[('Pedras do Silêncio','atlas_go_r30.html#pedras'),('Jardim dos Recintos','atlas_go_r30.html#jardim'),('Pontes de Jade','atlas_go_r30.html#pontes')])]:
  page.locator('input').first.fill(card);expect(page.locator('main article')).to_have_count(1)
  for name,href in expected:expect(page.get_by_role('link',name=name,exact=True)).to_have_attribute('href',href)
 page.locator('input').first.fill('WEB-022');expect(page.locator('main article')).to_have_count(1);assert page.locator('main a[href*="atlas_plataformas_r19"]').count()==3
 assert not errors and not external,(errors,external);b.close()
s.shutdown();s.server_close()
(proof/'atlas-r40.json').write_text(json.dumps(out,indent=2));print(json.dumps(out))
