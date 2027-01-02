from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright,expect
import hashlib,json
root=Path(__file__).resolve().parents[1];proof=root/'evidence';proof.mkdir(exist_ok=True)
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'web')));Thread(target=s.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{s.server_port}';out=[]
with sync_playwright() as p:
 b=p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);ctx=b.new_context(viewport={'width':1180,'height':930});page=ctx.new_page();errors=[];external=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def guard(r):
  if r.request.url.startswith(origin+'/') or r.request.url.startswith(('data:','blob:')):r.continue_()
  else:external.append(r.request.url);r.abort()
 ctx.route('**/*',guard)
 def state():return page.evaluate('PlayerGeleiraQA.status()')
 def action(a,k):
  page.locator('#action').select_option(a)
  if k==0 and 'roll_' in a:page.locator('#scene').focus();page.keyboard.press('Shift+Arrow'+a.split('_')[1].capitalize())
  elif k==0:page.locator('[data-act='+a+']').click()
  elif k==1:page.locator('#scene').focus();page.keyboard.press('Enter')
  else:page.locator('#click').click()
  assert state()['actions']==k+1,(a,k,state()['actions'])
 def ab():
  return page.evaluate("""()=>{let Q=PlayerGeleiraQA,set=(id,on)=>{let e=document.getElementById(id);e.checked=on;e.dispatchEvent(new Event('change'))},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n};set('flat',true);let f=Q.frame();set('flat',false);let r=Q.frame();if(!eq(f.geometry,r.geometry)||!eq(f.camera,r.camera)||r.triangles<100)throw Error('geometry A/B');let material=diff(f.pixels,r.pixels);set('dim',true);let off=Q.frame();set('dim',false);let on=Q.frame();let light=diff(off.pixels,on.pixels);if(material<100||light<100)throw Error('A/B missing '+material+'/'+light);return {material,light,triangles:r.triangles}}""")
 def shot(id):
  got=ab();page.locator('#camera').select_option('orbit');page.locator('#turn').click()
  path=proof/f'PLAYER-R70-{id}-real.png';page.screenshot(path=str(path),full_page=True);got['sha256']=hashlib.sha256(path.read_bytes()).hexdigest();page.locator('#camera').select_option('top');return got
 def compact():
  q=state();return {k:q[k] for k in ['status','actions','pos','power','enemies','turn','radius','cleared','saved','cargo','visited','trail']}
 wins={"glaciar":["roll_up","roll_up","move_right","roll_right","move_left","roll_down"],"deslize":["down","right","up","right","down","finish"],"resgate":["move_right","move_right","save","move_left","move_left","unload","move_down","move_down","move_right","move_right","move_right","save","move_down","move_down","move_right","move_right","move_right","save","finish"]}
 losses={"glaciar":["move_left","move_left","move_left","move_left"],"deslize":["down","finish"],"resgate":["move_right","finish"]}
 for id in ['glaciar','deslize','resgate']:
  page.goto(origin+'/atlas_geleira_r70.html#'+id);expect(page.locator('#status')).to_have_attribute('data-status','playing');assert page.evaluate('PlayerGeleiraQA.mode()')=='WebGL'
  for k,a in enumerate(wins[id]):
   action(a,k)
   if k==1:
    save=state();page.reload();assert state()==save
   if k=={'glaciar':2,'deslize':3,'resgate':11}[id]:got=shot(id)
  win=compact();assert win['status']=='won'
  page.locator('#undo').click();assert state()['status']=='playing';page.locator('#reset').click()
  for k,a in enumerate(losses[id]):action(a,k)
  loss=compact();assert loss['status']=='lost';save=state();page.reload();assert state()==save
  page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1');page.set_viewport_size({'width':1180,'height':930})
  out.append(dict(id=id,win=win,loss=loss,**got))
 assert not errors and not external,(errors,external);b.close()
s.shutdown();s.server_close()
(proof/'atlas-r70.json').write_text(json.dumps(out,indent=2));print(json.dumps(out))
