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
 def state():return page.evaluate('PlayerEnigmasQA.status()')
 def action(a,k,click_board=False):
  if a.startswith('code'):
   for i,c in enumerate(a[4:]):page.locator('#code'+str(i)).select_option(c)
   page.locator('#open').click()
  elif click_board:
   frac=page.evaluate('key=>PlayerEnigmasQA.screen(key)',a);bb=page.locator('#scene').bounding_box();page.locator('#scene').click(position={'x':bb['width']*frac[0],'y':bb['height']*frac[1]})
  else:
   page.locator('#action').select_option(a)
   if k==1:page.locator('#scene').focus();page.keyboard.press('Enter')
   else:page.locator('#click').click()
  assert state()['actions']==k+1,(a,k,state()['actions'])
 def ab():
  return page.evaluate("""()=>{let Q=PlayerEnigmasQA,set=(id,on)=>{let e=document.getElementById(id);e.checked=on;e.dispatchEvent(new Event('change'))},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n};set('flat',true);let f=Q.frame();set('flat',false);let r=Q.frame();if(!eq(f.geometry,r.geometry)||!eq(f.camera,r.camera)||r.triangles<100)throw Error('geometry A/B');let material=diff(f.pixels,r.pixels);set('dim',true);let off=Q.frame();set('dim',false);let on=Q.frame();let light=diff(off.pixels,on.pixels);if(material<100||light<100)throw Error('A/B missing '+material+'/'+light);return {material,light,triangles:r.triangles}}""")
 def compact():
  q=state();return {k:q[k] for k in ['status','actions','stage','found','runes','marks','order','errors','hints','attempts']}
 wins={'acervo':['o1','o3','o7','o11','o14','o0','o4','o8','o12','o15','code◇○△'],'espelho':['a2','b4','a7'],'cronica':['e0','e1','e2','e3','check']}
 losses={'acervo':['o0','o2','o4','o5'],'espelho':['a0','b1','a3'],'cronica':['e3','e2','e1','e0','check']*3}
 for id in ['acervo','espelho','cronica']:
  page.goto(origin+'/atlas_enigmas_r35.html#'+id);expect(page.locator('#status')).to_have_attribute('data-status','playing');assert page.evaluate('PlayerEnigmasQA.mode()')=='WebGL'
  if id=='cronica':assert [q['id'] for q in state()['labels'] if q['id'].startswith('ev')]==['ev2','ev0','ev3','ev1']
  for k,a in enumerate(wins[id]):
   action(a,k,click_board=(id=='acervo' and k==0))
   if k==1:
    save=state();page.reload();assert state()==save
   if k=={'acervo':1,'espelho':0,'cronica':1}[id]:
    got=ab();page.locator('#camera').select_option('orbit');page.locator('#turn').click()
    shot=proof/f'PLAYER-R35-{id}-real.png';page.screenshot(path=str(shot),full_page=True);got['sha256']=hashlib.sha256(shot.read_bytes()).hexdigest();page.locator('#camera').select_option('top')
  win=compact();assert win['status']=='won'
  page.locator('#undo').click();assert state()['status']=='playing';page.locator('#reset').click()
  for k,a in enumerate(losses[id]):action(a,k)
  loss=compact();assert loss['status']=='lost';save=state();page.reload();assert state()==save
  page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1');page.set_viewport_size({'width':1180,'height':930})
  out.append(dict(id=id,win=win,loss=loss,**got))
 page.goto(origin+'/oficina.html');assert '132 fichas têm jogos próprios' in page.locator('#summary').inner_text()
 for card,expected in [('NEW-035',[('O Arquivo de Âmbar','atlas_enigmas_r35.html#acervo'),('Espelhos da Antiquária','atlas_enigmas_r35.html#espelho'),('Crônica do Relógio','atlas_enigmas_r35.html#cronica')]),('NEW-023',[('Forja das Auroras','atlas_elementos_r34.html#forja'),('Estações de Bruma','atlas_elementos_r34.html#canais'),('Prisma da Maré','atlas_elementos_r34.html#prisma')]),('CARD-001',[('Acervo dos Quatro Ventos','atlas_cartas_r33.html#acervo'),('Rotas de Esmeralda','atlas_cartas_r33.html#rotas'),('Constelação das Cartas','atlas_cartas_r33.html#constelacao')]),('NEW-029',[('Duelo do Meridiano','atlas_xadrez_r32.html#duelo'),('Rota dos Faróis','atlas_xadrez_r32.html#rota'),('Coroas do Solstício','atlas_xadrez_r32.html#coroas')]),('NEW-037',[('Salão dos 144 Selos','atlas_selos_r31.html#salao'),('Caminho de Âmbar','atlas_selos_r31.html#ambar'),('Memória do Observatório','atlas_selos_r31.html#memoria')]),('NEW-030',[('Pedras do Silêncio','atlas_go_r30.html#pedras'),('Jardim dos Recintos','atlas_go_r30.html#jardim'),('Pontes de Jade','atlas_go_r30.html#pontes')])]:
  page.locator('input').first.fill(card);expect(page.locator('main article')).to_have_count(1)
  for name,href in expected:expect(page.get_by_role('link',name=name,exact=True)).to_have_attribute('href',href)
 page.locator('input').first.fill('WEB-022');expect(page.locator('main article')).to_have_count(1);assert page.locator('main a[href*="atlas_plataformas_r19"]').count()==3
 assert not errors and not external,(errors,external);b.close()
s.shutdown();s.server_close()
(proof/'atlas-r35.json').write_text(json.dumps(out,indent=2));print(json.dumps(out))
