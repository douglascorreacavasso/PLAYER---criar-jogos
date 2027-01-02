from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright,expect
import hashlib,json,statistics
root=Path(__file__).resolve().parents[1]; proof=root/'evidence';proof.mkdir(exist_ok=True)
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
 def state():return page.evaluate('PlayerCartasQA.status()')
 def action(a,k):
  page.locator('#action').select_option(a)
  if k==1:page.locator('#scene').focus();page.keyboard.press('Enter')
  else:page.locator('#click').click()
  assert state()['actions']==k+1
 def ab():
  return page.evaluate("""()=>{let Q=PlayerCartasQA,set=(id,on)=>{let e=document.getElementById(id);e.checked=on;e.dispatchEvent(new Event('change'))},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n};set('flat',true);let f=Q.frame();set('flat',false);let r=Q.frame();if(!eq(f.geometry,r.geometry)||!eq(f.camera,r.camera)||r.triangles<100)throw Error('geometry A/B');let material=diff(f.pixels,r.pixels);set('dim',true);let off=Q.frame();set('dim',false);let on=Q.frame();let light=diff(off.pixels,on.pixels);if(material<100||light<100)throw Error('A/B missing '+material+'/'+light);return {material,light,triangles:r.triangles}}""")
 def compact():return {k:state()[k] for k in ['status','actions','found','stock','waste','passes','path','chosen','total']}
 for id in ['acervo','rotas','constelacao']:
  page.goto(origin+'/atlas_cartas_r33.html#'+id);expect(page.locator('#status')).to_have_attribute('data-status','playing');assert page.evaluate('PlayerCartasQA.mode()')=='WebGL'
  actions={'rotas':['r1','r2','r3','r7','r11','r15'],'constelacao':['s0','s2','s4','s6']}
  for k in range({'acervo':76,'rotas':6,'constelacao':4}[id]):
   opts=state()['options'];a=next((x for x in opts if '>f' in x),opts[0]) if id=='acervo' else actions[id][k]
   action(a,k)
   if k==1:
    save=state();page.reload();assert state()==save
   if k=={'acervo':4,'rotas':2,'constelacao':1}[id]:
    got=ab();page.locator('#camera').select_option('orbit');page.locator('#turn').click()
    shot=proof/f'PLAYER-R33-{id}-real.png';page.screenshot(path=str(shot),full_page=True);got['sha256']=hashlib.sha256(shot.read_bytes()).hexdigest();page.locator('#camera').select_option('top')
  wins=compact();assert wins['status']=='won'
  page.locator('#undo').click();assert state()['status']=='playing'
  page.locator('#reset').click()
  if id=='acervo':
   page.locator('#seed').fill('29');page.locator('#draw').select_option('3');page.locator('#new').click()
   for k in range(26):action(next(x for x in state()['options'] if x in ('draw','recycle')),k)
  else:
   for k,a in enumerate({'rotas':['r1','r2','r6','r10','r11','r15'],'constelacao':['s1','s3','s4']}[id]):action(a,k)
  losses=compact();assert losses['status']=='lost' and not state()['options'];save=state();page.reload();assert state()==save
  page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1');page.set_viewport_size({'width':1180,'height':930})
  out.append(dict(id=id,win=wins,loss=losses,**got))
 assert not errors and not external,(errors,external);b.close()
s.shutdown();s.server_close()
(proof/'atlas-r33.json').write_text(json.dumps(out,indent=2));print(json.dumps(out))
