from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright,expect
import json
ROOT=Path(__file__).resolve().parents[1];out=ROOT/'evidence/atlas-expedicoes-r20';out.mkdir(parents=True,exist_ok=True);plans=json.loads((ROOT/'tests/atlas_expedicoes_r20_plans.json').read_text())
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(ROOT/'web')));Thread(target=s.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{s.server_port}'
records=[]
keymap={'north':'ArrowUp','south':'ArrowDown','west':'ArrowLeft','east':'ArrowRight','nw':'y','ne':'u','sw':'b','se':'n'}
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch();p=b.new_page(viewport={'width':1200,'height':900});err=[];p.on('pageerror',lambda e:err.append(str(e)))
  for id,plan in plans.items():
   p.goto(url+'/atlas_expedicoes_r20.html#'+id);initial=p.evaluate('PlayerR20QA.state()')
   p.keyboard.press('e');assert p.evaluate('PlayerR20QA.state()')==initial
   for n,a in enumerate(plan):
    if a['kind']=='move':p.keyboard.press(keymap[a['dir']])
    else:p.locator('#'+a['kind']).click()
    if n==len(plan)//2:p.screenshot(path=str(out/f'{id}-mid.png'))
   expect(p.locator('#status')).to_contain_text('Vitória');d=p.evaluate('PlayerR20QA.state()');assert d['status']=='won' and d['depth']==0
   p.screenshot(path=str(out/f'{id}-won.png'));p.locator('#save').click();p.reload();p.locator('#load').click();assert p.evaluate('PlayerR20QA.state()')==d
   p.locator('#new').click()
   for n in range(160):
    p.keyboard.press('.')
    if p.evaluate('PlayerR20QA.state().status')=='lost':break
   expect(p.locator('#status')).to_have_text('Expedição encerrada')
   records.append({'id':id,'win':True,'loss':True,'turns':d['turn'],'score':d['score'],'marks':d['marks'],'bag':d['bag']})
  p.set_viewport_size({'width':390,'height':844});p.goto(url+'/atlas_expedicoes_r20.html#bio');assert p.evaluate('document.documentElement.scrollWidth')<=390
  assert not err,err;b.close()
finally:s.shutdown();s.server_close()
(out/'proof.json').write_text(json.dumps(records,indent=2,ensure_ascii=False));print(records)
