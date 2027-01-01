"""Playwright real local hot-seat UI, hidden hand not present in DOM, full 25 score and failure from original shuffled deck."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import json,hashlib
root=Path(__file__).resolve().parents[1];out=root/'evidence';out.mkdir(exist_ok=True);plans=json.loads((root/'tests/atlas_sinais_r13_plans.json').read_text())
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'web')));Thread(target=server.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{server.server_port}'
results=[]
def code(a):
 t=a['type']
 if t in ['play','discard']:return f"{t}:{a['index']}"
 if t=='hint':return f"hint:{a['target']}:{a['field']}:{a['value']}"
 if t=='signal':return f"signal:{a['axis']}:{a['value']}"
 if t=='move':return f"move:{a['direction']}"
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
   if id=='observatorio' and p.locator('#board').get_attribute('data-status')=='playing':
    s=p.evaluate('PlayerSinaisQA.view()');own=p.locator(f'.card[data-player="{s["current"]}"]')
    assert own.count()==len(s['hands'][s['current']])
    assert own.locator('[data-color]').count()==0
    for q in own.all():assert q.get_attribute('data-hidden')=='true' and q.get_attribute('data-color') is None
    assert all('color' not in x and 'rank' not in x and 'uid' not in x for x in s['hands'][s['current']])
  for id,ps in plans.items():
   for goal,plan in ps.items():
    p.goto(origin+f'/atlas_sinais_r13.html?seed={plan["seed"]}&players={plan["players"]}&qa={goal}#{id}');p.locator('#reset').click();ready(id)
    for i,a in enumerate(plan['actions']):
     ready(id);p.locator(f'[data-action="{code(a)}"]').tap()
     if i==1:
      before=p.evaluate('PlayerSinaisQA.view()');p.reload();assert p.evaluate('PlayerSinaisQA.view()')==before;ready(id)
     if i==min(8,len(plan['actions'])-2) and goal=='won':
      ready(id);f=out/f'R13-{id}-mid.png';p.screenshot(path=str(f))
    state=p.evaluate('PlayerSinaisQA.view()');assert state['status']==goal,(id,goal,state)
    if id=='observatorio':assert state['score']==plan['score']
    if id=='eco' and goal=='won':assert state['aligned']==3
    f=out/f'R13-{id}-{goal}.png';p.screenshot(path=str(f));results.append({'id':id,'goal':goal,'score':state.get('score'),'aligned':state.get('aligned'),'sha256':hashlib.sha256(f.read_bytes()).hexdigest()})
    p.reload();assert p.evaluate('PlayerSinaisQA.view()')==state
    p.locator('#reset').click();ready(id);p.set_viewport_size({'width':390,'height':844});assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),id;p.set_viewport_size({'width':1280,'height':900})
  assert not errors and not external,(errors,external);b.close()
finally:server.shutdown();server.server_close()
(out/'atlas-sinais-r13.json').write_text(json.dumps(results,indent=2));print(json.dumps(results))
