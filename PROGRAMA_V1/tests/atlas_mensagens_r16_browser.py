from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import json,hashlib
root=Path(__file__).resolve().parents[1];out=root/'evidence';out.mkdir(exist_ok=True);plans=json.loads((root/'tests/atlas_mensagens_r16_plans.json').read_text())
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'web')));Thread(target=server.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{server.server_address[1]}';results=[]
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch();c=b.new_context(viewport={'width':1280,'height':900},has_touch=True);p=c.new_page();errors=[];external=[];p.on('pageerror',lambda e:errors.append(str(e)))
  def guard(r):
   if r.request.url.startswith(origin+'/') or r.request.url.startswith('data:'):r.continue_()
   else:external.append(r.request.url);r.abort()
  c.route('**/*',guard)
  def ready(id):
   if p.locator('[data-confirm]').count():p.keyboard.press('Enter')
   s=p.evaluate('PlayerMensagensQA.view()')
   if id=='mensagens' and s['status']=='playing':
    for i,h in enumerate(s['hands']):
     if i!=s['viewer']:assert all(x is None for x in h);assert p.locator(f'.hand[data-player="{i}"] .card[data-hidden=true]').count()==len(h)
  for id,ps in plans.items():
   for k,plan in ps.items():
    p.goto(origin+f'/atlas_mensagens_r16.html?seed={plan["seed"]}&players={plan["players"]}&qa={k}#{id}');p.locator('#reset').click();ready(id)
    for i,a in enumerate(plan['actions']):
     ready(id);t=a['type']
     if t=='play':
      p.locator(f'[data-action="select:{a["index"]}"]').tap()
      if 'target' in a:p.locator(f'[data-action="target:{a["target"]}"]').tap()
      if 'guess' in a:p.locator(f'[data-action="guess:{a["guess"]}"]').tap()
      p.locator('[data-action="play"]').tap()
     elif t=='place':
      p.locator(f'[data-action="select:{a["index"]}"]').tap();p.locator(f'[data-action="cell:{a["cell"]}"]').tap()
     else:p.locator(f'[data-action="{t}"]').tap()
     if i==1:
      before=p.evaluate('PlayerMensagensQA.view()');p.reload();assert p.evaluate('PlayerMensagensQA.view()')==before;ready(id)
     if i==min(6,len(plan['actions'])-2) and k=='w0':
      ready(id);f=out/f'R16-{id}-mid.png';p.screenshot(path=str(f))
    state=p.evaluate('PlayerMensagensQA.view()');assert state['status'] in ('won','finished') and state['winner']==plan['winner'],(id,k,state)
    f=out/f'R16-{id}-{k}.png';p.screenshot(path=str(f));results.append({'id':id,'case':k,'winner':state['winner'],'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'tokens':state.get('tokens'),'score':state.get('score')})
    p.reload();assert p.evaluate('PlayerMensagensQA.view()')==state;p.locator('#reset').click();ready(id);p.set_viewport_size({'width':390,'height':844});assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),id;p.set_viewport_size({'width':1280,'height':900})
  assert not errors and not external,(errors,external);b.close()
finally:server.shutdown();server.server_close()
(out/'atlas-mensagens-r16.json').write_text(json.dumps(results,indent=2));print(json.dumps(results))
