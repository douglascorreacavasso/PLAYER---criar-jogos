from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import json,hashlib
root=Path(__file__).resolve().parents[1];out=root/'evidence';out.mkdir(exist_ok=True);plans=json.loads((root/'tests/atlas_influencia_r15_plans.json').read_text())
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'web')));Thread(target=server.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{server.server_address[1]}';results=[]
def code(a):
 t=a['type']
 if t=='action':return 'action:'+a['action']+(':'+str(a['target']) if 'target' in a else '')
 if t=='block':return 'block:'+a['role']
 if t=='reveal':return 'reveal:'+str(a['index'])
 if t=='claim':return 'claim:'+a['value']
 return t
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch();c=b.new_context(viewport={'width':1280,'height':900},has_touch=True);p=c.new_page();errors=[];external=[];p.on('pageerror',lambda e:errors.append(str(e)))
  def guard(r):
   if r.request.url.startswith(origin+'/') or r.request.url.startswith('data:'):r.continue_()
   else:external.append(r.request.url);r.abort()
  c.route('**/*',guard)
  def ready(id):
   if p.locator('[data-confirm]').count():p.keyboard.press('Enter')
   s=p.evaluate('PlayerInfluenciaQA.view()')
   if s['status']=='playing' and id=='influencia':
    for x in s['guilds']:
     if x['id']!=s['viewer']:
      g=p.locator(f'.guild[data-guild="{x["id"]}"]');assert g.locator('.card[data-hidden=true]').count()==x['influence'];assert g.locator('.card[data-role]').count()==len(x['revealed'])
   if s['status']=='playing' and id=='mercado' and s['phase']=='decide':assert s['cargo'] is None
  for id,ps in plans.items():
   for k,plan in ps.items():
    p.goto(origin+f'/atlas_influencia_r15.html?seed={plan["seed"]}&players={plan["players"]}&qa={k}#{id}');p.locator('#reset').click();ready(id)
    for i,a in enumerate(plan['actions']):
     ready(id)
     if a['type']=='keep':
      for idx in a['indices']:p.locator(f'[data-select="{idx}"]').tap()
     p.locator(f'[data-action="{code(a)}"]').tap()
     if i==1:
      before=p.evaluate('PlayerInfluenciaQA.view()');p.reload();assert p.evaluate('PlayerInfluenciaQA.view()')==before;ready(id)
     if i==min(6,len(plan['actions'])-2) and k in ('a','w0'):
      ready(id);f=out/f'R15-{id}-mid.png';p.screenshot(path=str(f))
    state=p.evaluate('PlayerInfluenciaQA.view()');assert state['status'] in ('won','finished') and state['winner']==plan['winner'],(id,k,state)
    f=out/f'R15-{id}-{k}.png';p.screenshot(path=str(f));results.append({'id':id,'case':k,'winner':state['winner'],'sha256':hashlib.sha256(f.read_bytes()).hexdigest()})
    p.reload();assert p.evaluate('PlayerInfluenciaQA.view()')==state;p.locator('#reset').click();ready(id);p.set_viewport_size({'width':390,'height':844});assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),id;p.set_viewport_size({'width':1280,'height':900})
  assert not errors and not external,(errors,external);b.close()
finally:server.shutdown();server.server_close()
(out/'atlas-influencia-r15.json').write_text(json.dumps(results,indent=2));print(json.dumps(results))
