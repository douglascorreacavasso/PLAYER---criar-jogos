from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright,expect
import hashlib,json
root=Path(__file__).resolve().parents[1];proof=root/'evidence';proof.mkdir(exist_ok=True);plans=json.loads((root/'tests/atlas_ferrovias_r24_plans.json').read_text())
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'web')));Thread(target=s.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{s.server_port}';out=[]
with sync_playwright() as p:
 b=p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);ctx=b.new_context(viewport={'width':1180,'height':850});page=ctx.new_page();errors=[];external=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def guard(r):
  if r.request.url.startswith(origin+'/') or r.request.url.startswith('data:') or r.request.url.startswith('blob:'):r.continue_()
  else:external.append(r.request.url);r.abort()
 ctx.route('**/*',guard)
 def state():return page.evaluate('PlayerFerroviasQA.status()')
 def act(a):
  t=a.split(':')
  if t[0]=='day':page.locator('[data-action="day"]').click()
  elif t[0] in ('build','signal','buy'):
   coords=t[-1];page.locator(f'[data-cell="{coords}"]').click()
   if t[0]=='build':page.locator('#kind').select_option(t[1])
   if t[0]=='buy':page.locator('#buy-kind').select_option(t[1])
   page.locator('#'+t[0]).click()
  elif t[0]=='order':
   for field,val in zip(('vehicle','from','to','cargo','order-mode'),t[1:]):page.locator('#'+field).select_option(val)
   page.locator('#order').click()
  else:raise AssertionError(a)
 for id,plan in plans.items():
  page.goto(origin+'/atlas_ferrovias_r24.html?qa='+id+'#'+id);expect(page.locator('#status')).to_have_attribute('data-status','playing');assert state()['id']==id;assert page.evaluate('PlayerFerroviasQA.mode()')=='WebGL'
  page.locator('#play').click();page.wait_for_function('PlayerFerroviasQA.status().day>=1',timeout=15000);page.locator('#pause').click();stopped=state()['day'];page.wait_for_timeout(900);assert state()['day']==stopped;page.locator('#reset').click()
  got=None
  for i,a in enumerate(plan):
   if a=='day' and state()['day']==0:page.locator('#scene').focus();page.keyboard.press('Enter')
   else:act(a)
   if i==len(plan)//2:
    before=state();page.reload();assert state()==before
   if a=='day' and state()['day']==7:
    got=page.evaluate("""()=>{let Q=PlayerFerroviasQA,set=(id,on)=>{let e=document.getElementById(id);e.checked=on;e.dispatchEvent(new Event('change'))},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n};set('flat',true);let f=Q.frame();set('flat',false);let r=Q.frame();if(!eq(f.geometry,r.geometry)||!eq(f.camera,r.camera)||r.triangles<100)throw Error('geometry A/B');let material=diff(f.pixels,r.pixels);set('dim',true);let off=Q.frame();set('dim',false);let on=Q.frame();let light=diff(off.pixels,on.pixels);if(material<100||light<100)throw Error('A/B missing '+material+'/'+light);return {material,light,triangles:r.triangles}}""")
    f=proof/f'PLAYER-R24-{id}-real.png';page.screenshot(path=str(f));got['sha256']=hashlib.sha256(f.read_bytes()).hexdigest()
  expect(page.locator('#status')).to_have_attribute('data-status','won');win=state();assert got is not None
  page.locator('#camera').select_option('orbit');page.screenshot(path=str(proof/f'PLAYER-R24-{id}-orbit.png'))
  page.locator('#undo').click();expect(page.locator('#status')).to_have_attribute('data-status','playing');act('day');expect(page.locator('#status')).to_have_attribute('data-status','won')
  page.locator('#reset').click()
  while state()['status']=='playing':act('day')
  expect(page.locator('#status')).to_have_attribute('data-status','lost');page.reload();assert state()['status']=='lost'
  page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1');page.set_viewport_size({'width':1180,'height':850})
  out.append({'id':id,'win':win,'defeat':'lost',**got})
 assert not errors and not external,(errors,external);b.close()
s.shutdown();s.server_close()
(proof/'atlas-r24.json').write_text(json.dumps(out,indent=2))
print(json.dumps(out))
