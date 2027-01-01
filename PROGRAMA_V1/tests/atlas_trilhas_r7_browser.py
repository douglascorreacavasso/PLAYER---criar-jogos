from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import functools,json,hashlib
root=Path(__file__).resolve().parents[1]; evidence=root/'evidence';evidence.mkdir(exist_ok=True)
expected_cards=json.loads((root/'experiencias/catalogo_jogos_cobertura_20270101.json').read_text())['counts']['effectiveAtlasCards']
plans=json.loads((root/'tests/atlas_trilhas_r7_plans.json').read_text())
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(root/'web')))
Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_address[1]}';out=[]
try:
 with sync_playwright() as p:
  b=p.chromium.launch();context=b.new_context(viewport={'width':1280,'height':800},has_touch=True);page=context.new_page();errors=[];external=[]
  def guard(route):
   if route.request.url.startswith(origin+'/') or route.request.url.startswith('data:'):route.continue_()
   else:external.append(route.request.url);route.abort()
  context.route('**/*',guard);page.on('pageerror',lambda e:errors.append(str(e)))
  def go(id):
   page.goto(origin+'/oficina.html')
   assert str(expected_cards)+' fichas' in page.locator('#summary').inner_text()
   links=page.locator(f'a[href="atlas_trilhas_r7.html#{id}"]')
   assert links.count()==1
   links.first.click();page.locator('#board[data-status]').wait_for()
   page.locator('#reset').click()
  def action(a,keyboard=False):
   keys={'north':'ArrowUp','south':'ArrowDown','west':'ArrowLeft','east':'ArrowRight','switch':'s'}
   if keyboard and (a in keys or a=='pass'):page.keyboard.press(keys.get(a,'p'))
   elif keyboard and a in ('investigar','limpar'):page.keyboard.press('1')
   else:page.locator(f'[data-action="{a}"]').tap()
  for id in plans:
   go(id);actions=plans[id]['win'];action(actions[0],True);before=page.locator('#meter').inner_text();page.reload();assert page.locator('#meter').inner_text()==before;assert 'restaurada' in page.locator('#storage').inner_text()
   for a in actions[1:]:action(a)
   assert page.locator('#board').get_attribute('data-status')=='won',(id,page.locator('#status').inner_text())
   f=evidence/f'PLAYER-R7-{id}-real.png';page.screenshot(path=str(f));out.append({'id':id,'state':'won','sha256':hashlib.sha256(f.read_bytes()).hexdigest()})
   page.locator('#reset').click()
   for a in plans[id]['lose']:action(a)
   assert page.locator('#board').get_attribute('data-status')=='lost',id
   page.reload();assert page.locator('#board').get_attribute('data-status')=='lost'
   page.evaluate("id=>localStorage.setItem('PLAYER.trilhas.r7.'+id,JSON.stringify({v:1,id,actions:['unknown']}))",id);page.reload()
   assert page.locator('#board').get_attribute('data-status')=='running';assert 'inválido' in page.locator('#storage').inner_text()
   page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(id,page.evaluate('({w:innerWidth,d:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll("*")].filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>[e.tagName,e.className,e.getBoundingClientRect().right]).slice(0,10)})'));page.set_viewport_size({'width':1280,'height':800})
  assert not errors and not external,(errors,external);b.close()
finally:server.shutdown();server.server_close()
(evidence/'atlas-trilhas-r7.json').write_text(json.dumps(out,indent=2))
print(json.dumps(out))