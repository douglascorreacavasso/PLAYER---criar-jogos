import json
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1];out=root/'evidence/atlas-platform-observed-r3';out.mkdir(parents=True,exist_ok=True);plans=json.loads((root/'tests/atlas_platform_observed_r3_plans.json').read_text())
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'web')));Thread(target=s.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{s.server_port}'
def play(p,plan):
 held=set()
 for n,a in enumerate(plan):
  for k,v in zip(['ArrowLeft','ArrowRight','Space','Shift'],a):
   if v and k not in held:p.keyboard.down(k);held.add(k)
   elif not v and k in held:p.keyboard.up(k);held.remove(k)
  p.keyboard.press('Enter')
 for k in held:p.keyboard.up(k)
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch();p=b.new_page(viewport={'width':1200,'height':850});err=[];p.on('pageerror',lambda e:err.append(str(e)));p.goto(url+'/atlas_plataformas_r19.html?test=step#vale');p.locator('#profile').select_option('observed063r3');play(p,plans['win']);expect(p.locator('#status')).to_contain_text('Vitória');w=p.evaluate('PlayerPlatformQA.state()');assert w['currency']==105 and w['coins']==5 and w['attempts']==3;p.screenshot(path=str(out/'r3-win.png'));p.locator('#save').click();p.reload();p.locator('#load').click();assert p.evaluate('PlayerPlatformQA.state()')==w;p.locator('#new').click();play(p,plans['checkpoint']);d=p.evaluate('PlayerPlatformQA.state()');assert d['attempts']==2 and d['currency']==78 and d['checkpoint']==1 and 'checkpoint_fee:25' in d['events'];expect(p.locator('#currency')).to_have_text('78');p.screenshot(path=str(out/'r3-checkpoint-restart.png'));assert not err,err;b.close()
finally:s.shutdown();s.server_close()
(out/'proof.json').write_text(json.dumps({'won':w['status'],'ticks':w['t'],'currency':w['currency'],'checkpoint_attempts':d['attempts'],'checkpoint_currency':d['currency'],'checkpoint_x':d['p']['x'],'event':'checkpoint_fee:25'},indent=2))
