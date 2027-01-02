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
 def state():return page.evaluate('PlayerFeiraQA.status()')
 def action(a,k):
  page.locator('#action').select_option(a)
  if k==0 and page.locator('[data-pick='+a+']').count():page.locator('[data-pick='+a+']').click()
  elif k==1:page.locator('#scene').focus();page.keyboard.press('Enter')
  else:page.locator('#click').click()
  assert state()['actions']==k+1,(a,k,state()['actions'])
 def ab():
  return page.evaluate("""()=>{let Q=PlayerFeiraQA,set=(id,on)=>{let e=document.getElementById(id);e.checked=on;e.dispatchEvent(new Event('change'))},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n};set('flat',true);let f=Q.frame();set('flat',false);let r=Q.frame();if(!eq(f.geometry,r.geometry)||!eq(f.camera,r.camera)||r.triangles<100)throw Error('geometry A/B');let material=diff(f.pixels,r.pixels);set('dim',true);let off=Q.frame();set('dim',false);let on=Q.frame();let light=diff(off.pixels,on.pixels);if(material<100||light<100)throw Error('A/B missing '+material+'/'+light);return {material,light,triangles:r.triangles}}""")
 def shot(id):
  got=ab();page.locator('#camera').select_option('orbit');page.locator('#turn').click()
  path=proof/f'PLAYER-R69-{id}-real.png';page.screenshot(path=str(path),full_page=True);got['sha256']=hashlib.sha256(path.read_bytes()).hexdigest();page.locator('#camera').select_option('top');return got
 def compact():
  q=state();return {k:q[k] for k in ['status','actions','round','hands','taken','scores','history','grid','piece','rotate','lines','pantry','orders','done','turn']}
 wins={"feira":["pick3","pick2","pick1","pick0","pick3","pick0","pick0","pick0","pick2","pick2","pick1","pick0"],"mosaico":["tile7","tile1","tile4","rotate","tile0","validate"],"despensa":["add0_0","add0_0","add0_1","serve0","add1_1","add1_2","add1_3","serve1","add2_0","add2_2","add2_2","add2_3","serve2"]}
 losses={"feira":["pick3","pick2","pick1","pick0","pick3","pick2","pick1","pick0","pick3","pick2","pick1","pick0"],"mosaico":["tile0","validate"],"despensa":["add1_1","add1_2","add1_3","serve1"]}
 for id in ['feira','mosaico','despensa']:
  page.goto(origin+'/atlas_feira_r69.html#'+id);expect(page.locator('#status')).to_have_attribute('data-status','playing');assert page.evaluate('PlayerFeiraQA.mode()')=='WebGL'
  for k,a in enumerate(wins[id]):
   action(a,k)
   if k==1:
    save=state();page.reload();assert state()==save
   if k=={'feira':9,'mosaico':4,'despensa':8}[id]:got=shot(id)
  win=compact();assert win['status']=='won'
  page.locator('#undo').click();assert state()['status']=='playing';page.locator('#reset').click()
  for k,a in enumerate(losses[id]):action(a,k)
  loss=compact();assert loss['status']=='lost';save=state();page.reload();assert state()==save
  page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1');page.set_viewport_size({'width':1180,'height':930})
  out.append(dict(id=id,win=win,loss=loss,**got))
 assert not errors and not external,(errors,external);b.close()
s.shutdown();s.server_close()
(proof/'atlas-r69.json').write_text(json.dumps(out,indent=2));print(json.dumps(out))
