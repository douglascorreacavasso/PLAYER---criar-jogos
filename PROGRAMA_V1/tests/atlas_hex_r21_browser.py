import json
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1];out=root/'evidence/atlas-hex-r21';out.mkdir(parents=True,exist_ok=True);plans=json.loads((root/'tests/atlas_hex_r21_plans.json').read_text())
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'web')));Thread(target=s.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{s.server_port}'
def state(p):return p.evaluate('PlayerHexQA.state()')
def tile(p,q,r):
 x,y=p.evaluate('([q,r])=>PlayerHexQA.center(q,r)',[q,r]);c=p.locator('#map');b=c.bounding_box();c.click(position={'x':x*b['width']/1140,'y':y*b['height']/650})
def action(p,a):
 if a['kind']=='end':p.locator('#end').click();return
 if a['kind']=='recruit':
  p.locator('#recruitType').select_option(a['type']);p.locator('#recruit').click();tile(p,a['q'],a['r']);return
 u=next(x for x in state(p)['units'] if x['id']==a['unit']);tile(p,u['q'],u['r'])
 if a['kind']=='move':tile(p,a['q'],a['r'])
 elif a['kind']=='interact':p.locator('#interact').click()
 elif a['kind']=='attack':
  v=next(x for x in state(p)['units'] if x['id']==a['target']);tile(p,v['q'],v['r'])
records=[]
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch();p=b.new_page(viewport={'width':1200,'height':850});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  for id,plan in plans.items():
   p.goto(url+'/atlas_hex_r21.html#'+id)
   for n,a in enumerate(plan['actions']):
    action(p,a)
    if n==len(plan['actions'])//2:p.screenshot(path=str(out/f'{id}-mid.png'))
   expect(p.locator('#status')).to_have_text('Vitória');d=state(p);p.screenshot(path=str(out/f'{id}-won.png'));p.locator('#save').click();p.reload();p.locator('#load').click();assert state(p)==d
   p.locator('#new').click()
   for a in plan['loss']:
    action(p,a)
    if state(p)['status']=='lost':break
   expect(p.locator('#status')).to_have_text('Derrota');records.append({'id':id,'win':True,'loss':True,'round':d['round'],'score':d['score'],'rescued':d['rescued']})
  p.set_viewport_size({'width':390,'height':844});p.goto(url+'/atlas_hex_r21.html#resgate');assert p.evaluate('document.documentElement.scrollWidth')<=390
  assert not errors,errors;b.close()
finally:s.shutdown();s.server_close()
(out/'proof.json').write_text(json.dumps(records,indent=2));print(records)
