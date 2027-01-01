import json,hashlib
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1];out=ROOT/'evidence/atlas-plataformas-r19';out.mkdir(parents=True,exist_ok=True)
plans=json.loads((ROOT/'tests/atlas_plataformas_r19_plans.json').read_text())
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(ROOT/'web')));Thread(target=s.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{s.server_port}'
records=[]
def press(p,a,held):
 for k,v in zip(['ArrowLeft','ArrowRight','Space','Shift'],a):
  if v and k not in held:p.keyboard.down(k);held.add(k)
  elif not v and k in held:p.keyboard.up(k);held.remove(k)
 p.keyboard.press('Enter')
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch();p=b.new_page(viewport={'width':1200,'height':850});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  for id,plan in plans.items():
   p.goto(url+'/atlas_plataformas_r19.html?test=step#'+id)
   expect(p.locator('#status')).to_have_text('Em jogo');held=set()
   for n,a in enumerate(plan):
    press(p,a,held)
    if n==len(plan)//2:p.screenshot(path=str(out/f'{id}-mid.png'))
   for k in held:p.keyboard.up(k)
   expect(p.locator('#status')).to_contain_text('Vitória');d=p.evaluate('PlayerPlatformQA.state()')
   assert d['status']=='won' and d['attempts']==3
   p.screenshot(path=str(out/f'{id}-won.png'));p.locator('#save').click();p.reload();p.locator('#load').click()
   assert p.evaluate('PlayerPlatformQA.state()')==d
   p.locator('#new').click();held=set()
   for n in range(310):
    press(p,[0,1,0,1],held)
    if p.evaluate('PlayerPlatformQA.state().status')=='lost':break
   for k in held:p.keyboard.up(k)
   expect(p.locator('#status')).to_have_text('Fim das vidas');records.append({'id':id,'won':True,'lost':True,'frames':d['t'],'items':d['coins'],'events':d['events']})
  p.set_viewport_size({'width':390,'height':844});p.goto(url+'/atlas_plataformas_r19.html?test=step#vale')
  assert p.evaluate('document.documentElement.scrollWidth')<=390
  assert not errors,errors;b.close()
finally:s.shutdown();s.server_close()
(out/'proof.json').write_text(json.dumps(records,indent=2,ensure_ascii=False))
print(records)
