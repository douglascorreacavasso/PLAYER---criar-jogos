"""Playwright QA of R1 through the real reconciled Office, not a mock."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import functools,json
root=Path(__file__).resolve().parents[1]; evidence=root/'evidence'; evidence.mkdir(exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root/'web')))
Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_address[1]}'
results=[]
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(headless=True); ctx=b.new_context(viewport={'width':1280,'height':900});page=ctx.new_page(); errors=[]; external=[]
  def guard(r):
   if r.request.url.startswith(origin+'/') or r.request.url.startswith('data:'):r.continue_()
   else:external.append(r.request.url);r.abort()
  ctx.route('**/*',guard);page.on('pageerror',lambda e:errors.append(str(e)))
  def route(id,v):
   page.goto(origin+'/oficina.html');page.locator('main article').first.wait_for()
   assert str(page.evaluate('Object.values(window.ATLAS_INDEX).filter(x=>x.prototipos.length).length'))+' fichas' in page.locator('#summary').inner_text()
   assert page.locator('a[href="estuario.html#WEB-011/0"]').count()==1
   assert page.locator('a[href="facho.html#WEB-012/0"]').count()==1
   page.locator('input').fill(id);page.locator(f'a[href="atlas_genre_rules_r1.html#{id}/{v}"]').click()
   page.locator('#board[data-status="running"]').wait_for()
  def click(k):page.locator(f'[data-test="{k}"]').click()
  def status():return page.locator('#board').get_attribute('data-status')
  for id in ['WEB-014','WEB-016','WEB-028']:
   for v in range(3):
    route(id,v)
    if id=='WEB-014':
     plan={'road':[13,14,15,16] if v else [13,14,15],'home':[7,8,9] if v else [7,8],'work':[19,20,21] if v else [19,20],'service':[10,22] if v else [21]}
     for tip,cells in plan.items():
      click('tool-'+tip)
      for i in cells:click('cell-'+str(i))
     for _ in range(21):
      if status()!='running':break
      click('turn')
    elif id=='WEB-016':
     for e in (['source-p1','source-p2','p1-target','p2-target'] if v else ['source-p1','p1-target']):click('link-'+e)
     if v:
      click('upgrade-source-p1');click('upgrade-source-p2')
     for _ in range(24):
      if status()!='running':break
      click('turn')
    else:
     duration=page.evaluate("""v=>{const plan=PlayerGenreRules.create('WEB-028',v).view();const events=plan.notes.flatMap(n=>[{d:true,l:n.lane,t:n.at},{d:false,l:n.lane,t:(n.end||n.at)+18}]).sort((a,b)=>a.t-b.t);document.querySelector('[data-test=start]').click();for(const e of events)setTimeout(()=>document.dispatchEvent(new KeyboardEvent(e.d?'keydown':'keyup',{key:'askl'[e.l],bubbles:true})),e.t);return plan.duration}""",v)
     page.wait_for_timeout(duration+200)
    assert status()=='won',(id,v,status(),page.locator('#status').inner_text())
    results.append({'id':id,'variant':v,'status':status()})
    if v==0:page.screenshot(path=str(evidence/('PLAYER-R1-'+id+'-real.png')))
  page.set_viewport_size({'width':390,'height':844});route('WEB-016',1)
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  assert not errors and not external,(errors,external)
  b.close()
finally:server.shutdown();server.server_close()
(evidence/'r1-reconciled-browser.json').write_text(json.dumps(results,indent=2))
print(json.dumps(results))