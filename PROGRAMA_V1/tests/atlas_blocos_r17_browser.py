import json
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1];out=ROOT/'evidence/atlas-blocos-r17';out.mkdir(parents=True,exist_ok=True);plans=json.loads((ROOT/'tests/atlas_blocos_r17_plans.json').read_text())
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(ROOT/'web')));Thread(target=s.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{s.server_port}'
km={'left':'ArrowLeft','right':'ArrowRight','down':'ArrowDown','cw':'x','ccw':'z','drop':'Space','hold':'c','pause':'p'}
def action(p,a):
 if isinstance(a,str):p.keyboard.press(km[a]);return
 if a['type']=='rotate':p.keyboard.press('x');return
 c=p.locator('#board');r=c.bounding_box();c.click(position={'x':(a['x']+.5)*r['width']/6,'y':(a['y']+.5)*r['height']/6})
records=[]
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch();p=b.new_page(viewport={'width':1050,'height':850});err=[];p.on('pageerror',lambda e:err.append(str(e)))
  for id,plan in plans.items():
   p.goto(url+'/atlas_blocos_r17.html?test=step#'+id)
   for n,a in enumerate(plan['actions']):
    action(p,a)
    if n==len(plan['actions'])//2:p.screenshot(path=str(out/f'{id}-mid.png'))
   expect(p.locator('#status')).to_contain_text('Vitória');d=p.evaluate('PlayerBlocosQA.view()');p.screenshot(path=str(out/f'{id}-won.png'));p.locator('#save').click();p.reload();p.locator('#load').click();assert p.evaluate('PlayerBlocosQA.view()')==d
   p.locator('#new').click()
   for a in plan['loss']:action(p,a)
   expect(p.locator('#status')).to_contain_text('Fim');records.append({'id':id,'win':True,'loss':True,'lines':d.get('lines'),'score':d.get('score'),'bloom':d.get('bloom'),'covered':d.get('covered')})
  p.set_viewport_size({'width':390,'height':844});p.goto(url+'/atlas_blocos_r17.html?test=step#estufa');assert p.evaluate('document.documentElement.scrollWidth')<=390
  assert not err,err;b.close()
finally:s.shutdown();s.server_close()
(out/'proof.json').write_text(json.dumps(records,indent=2));print(records)
