import json
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1];out=root/'evidence/atlas-platform-observed-r2';out.mkdir(parents=True,exist_ok=True);plan=json.loads((root/'tests/atlas_platform_observed_win.json').read_text())
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'web')));Thread(target=s.serve_forever,daemon=True).start();url=f'http://127.0.0.1:{s.server_port}'
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch();p=b.new_page(viewport={'width':1200,'height':850});errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.goto(url+'/atlas_plataformas_r19.html?test=step#vale');p.locator('#profile').select_option('observed063r2');held=set()
  for n,a in enumerate(plan):
   for k,v in zip(['ArrowLeft','ArrowRight','Space','Shift'],a):
    if v and k not in held:p.keyboard.down(k);held.add(k)
    elif not v and k in held:p.keyboard.up(k);held.remove(k)
   p.keyboard.press('Enter')
   if n==len(plan)//2:p.screenshot(path=str(out/'observed-profile-mid.png'))
  for k in held:p.keyboard.up(k)
  expect(p.locator('#status')).to_contain_text('Vitória');d=p.evaluate('PlayerPlatformQA.state()');assert d['coins']==5 and d['attempts']==3 and d['profile']=='observed063r2';p.screenshot(path=str(out/'observed-profile-won.png'));p.locator('#save').click();p.reload();p.locator('#load').click();assert p.evaluate('PlayerPlatformQA.state()')==d;assert p.locator('#profile').input_value()=='observed063r2';assert not errors,errors;b.close()
finally:s.shutdown();s.server_close()
(out/'proof.json').write_text(json.dumps({'profile':d['profile'],'status':d['status'],'ticks':d['t'],'coins':d['coins'],'attempts':d['attempts']},indent=2))
