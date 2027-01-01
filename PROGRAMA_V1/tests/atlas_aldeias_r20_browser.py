from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright,expect
import hashlib,json
root=Path(__file__).resolve().parents[1];proof=root/'evidence';proof.mkdir(exist_ok=True);plans=json.loads((root/'tests/atlas_aldeias_r20_plans.json').read_text())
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
 def state():return page.evaluate('PlayerAldeiasQA.status()')
 def act(a):
  if a.startswith('build:'):
   _,kind,cell=a.split(':');page.locator(f'[data-cell="{cell}"]').click();page.locator('#build-kind').select_option(kind);page.locator('#build').click()
  elif a.startswith('gather:'):
   _,u,type=a.split(':');page.locator('#unit').select_option(u);page.locator('#resource').select_option(type);page.locator('#gather').click()
  elif a.startswith('scout:'):
   _,u,cell=a.split(':');page.locator('#unit').select_option(u);page.locator(f'[data-cell="{cell}"]').click();page.locator('#scout').click()
  elif a.startswith('trade:'):
   _,fr,to=a.split(':');page.locator('#from').select_option(fr);page.locator('#to').select_option(to);page.locator('#trade').click()
  else:page.locator(f'[data-action="{a}"]').click()
 for id,plan in plans.items():
  page.goto(origin+'/atlas_aldeias_r20.html?qa='+id+'#'+id);expect(page.locator('#status')).to_have_attribute('data-status','playing');assert state()['id']==id;assert page.evaluate('PlayerAldeiasQA.mode()')=='WebGL'
  # Verify an automatic cycle really runs and stops.
  page.locator('#play').click();page.wait_for_function('PlayerAldeiasQA.status().tickNo>=1',timeout=15000);page.locator('#pause').click();stopped=state()['tickNo'];page.wait_for_timeout(1200);assert state()['tickNo']==stopped;page.locator('#reset').click()
  got=None
  for i,a in enumerate(plan):
   if a=='tick' and state()['tickNo']==0:page.locator('#scene').focus();page.keyboard.press('Enter')
   else:act(a)
   if i==len(plan)//2:
    before=state();page.reload();assert state()==before
   if a=='tick' and state()['tickNo']==3:
    got=page.evaluate("""()=>{let Q=PlayerAldeiasQA,set=(id,on)=>{let e=document.getElementById(id);e.checked=on;e.dispatchEvent(new Event('change'))},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n};set('flat',true);let f=Q.frame();set('flat',false);let r=Q.frame();if(!eq(f.geometry,r.geometry)||!eq(f.camera,r.camera)||r.triangles<100)throw Error('geometry A/B');let material=diff(f.pixels,r.pixels);set('dim',true);let off=Q.frame();set('dim',false);let on=Q.frame();let light=diff(off.pixels,on.pixels);if(material<100||light<100)throw Error('A/B missing');return {material,light,triangles:r.triangles}}""")
  expect(page.locator('#status')).to_have_attribute('data-status','won');win=state();assert got is not None
  f=proof/f'PLAYER-R20-{id}-real.png';page.screenshot(path=str(f));got['sha256']=hashlib.sha256(f.read_bytes()).hexdigest()
  page.locator('#undo').click();expect(page.locator('#status')).to_have_attribute('data-status','playing');act('tick');expect(page.locator('#status')).to_have_attribute('data-status','won')
  page.locator('#reset').click()
  while state()['status']=='playing':act('tick')
  expect(page.locator('#status')).to_have_attribute('data-status','lost');page.reload();assert state()['status']=='lost'
  page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1');page.set_viewport_size({'width':1180,'height':850})
  out.append({'id':id,'win':{k:win[k] for k in ['status','tickNo','stock','gathered','tech','trades','found','rival','influence','buildings']},'defeat':'lost',**got})
 assert not errors and not external,(errors,external);b.close()
s.shutdown();s.server_close()
(proof/'atlas-r20.json').write_text(json.dumps(out,indent=2))
print(json.dumps(out))
