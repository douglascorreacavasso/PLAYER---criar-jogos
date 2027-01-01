"""Real browser input through gameplay UI for complete 2048 run, not injected board."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import json,hashlib
root=Path(__file__).resolve().parents[1];out=root/'evidence';out.mkdir(exist_ok=True);plans=json.loads((root/'tests/atlas_soma_r12_plans.json').read_text())
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'web')));Thread(target=s.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{s.server_port}'
results=[];keys={'up':'ArrowUp','down':'ArrowDown','left':'ArrowLeft','right':'ArrowRight'}
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch();c=b.new_context(viewport={'width':1280,'height':850},has_touch=True);page=c.new_page();errors=[];external=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def guard(r):
   if r.request.url.startswith(origin+'/') or r.request.url.startswith('data:'):r.continue_()
   else:external.append(r.request.url);r.abort()
  c.route('**/*',guard)
  for id in plans:
   for goal,p in plans[id].items():
    page.goto(origin+f'/atlas_soma_r12.html?seed={p["seed"]}&qa={goal}#{id}');page.locator('#reset').click();page.locator('#board[data-status=playing]').wait_for()
    assert page.evaluate('PlayerSomaQA.seed()')==p['seed']
    # Native pointer swipe first, actual keyboard for all remaining actions.
    dx,dy={'up':(0,-90),'down':(0,90),'left':(-90,0),'right':(90,0)}[p['actions'][0]]
    box=page.locator('#board').bounding_box();x=box['x']+box['width']/2;y=box['y']+box['height']/2
    page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+dx,y+dy,steps=8);page.mouse.up()
    before=page.evaluate('PlayerSomaQA.view()');assert before['moves']==1
    page.reload();assert page.evaluate('PlayerSomaQA.view()')==before
    for a in p['actions'][1:]:page.keyboard.press(keys[a])
    state=page.evaluate('PlayerSomaQA.view()');assert state['status']==goal,(id,goal,state)
    f=out/f'R12-{id}-{goal}.png';page.screenshot(path=str(f));results.append({'id':id,'result':goal,'score':state['score'],'moves':state['moves'],'charge':state['charge'],'max':max(state['board']),'sha256':hashlib.sha256(f.read_bytes()).hexdigest()})
    page.reload();assert page.evaluate('PlayerSomaQA.view()')==state
    if id=='soma' and goal=='won':
     assert max(state['board'])==2048;page.locator('[data-action=continue]').tap();assert page.evaluate('PlayerSomaQA.view().continued')
    page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),id;page.set_viewport_size({'width':1280,'height':850})
  page.goto(origin+'/atlas_soma_r12.html?seed=1#soma');page.evaluate("localStorage.setItem('PLAYER.soma.r12.soma',JSON.stringify({version:1,id:'soma',seed:1,actions:['evil']}))");page.reload();assert 'inválido' in page.locator('#storage').inner_text()
  assert not errors and not external,(errors,external);b.close()
finally:s.shutdown();s.server_close()
(out/'atlas-soma-r12.json').write_text(json.dumps(results,indent=2));print(json.dumps(results))
