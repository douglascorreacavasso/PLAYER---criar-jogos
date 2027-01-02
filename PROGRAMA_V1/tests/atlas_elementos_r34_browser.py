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
 def state():return page.evaluate('PlayerElementosQA.status()')
 def action(a,k,click_board=False):
  if '+' in a:
   x,y=a.split('+');page.locator('#first').select_option(x);a=y
  page.locator('#second').select_option(a)
  if click_board:
   frac=page.evaluate('i=>PlayerElementosQA.screen(i)',int(a));bb=page.locator('#scene').bounding_box();page.locator('#scene').click(position={'x':bb['width']*frac[0],'y':bb['height']*frac[1]})
  elif k==1:page.locator('#scene').focus();page.keyboard.press('Enter')
  else:page.locator('#click').click()
  assert state()['actions']==k+1,(a,k,state()['actions'])
 def ab():
  return page.evaluate("""()=>{let Q=PlayerElementosQA,set=(id,on)=>{let e=document.getElementById(id);e.checked=on;e.dispatchEvent(new Event('change'))},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n};set('flat',true);let f=Q.frame();set('flat',false);let r=Q.frame();if(!eq(f.geometry,r.geometry)||!eq(f.camera,r.camera)||r.triangles<100)throw Error('geometry A/B');let material=diff(f.pixels,r.pixels);set('dim',true);let off=Q.frame();set('dim',false);let on=Q.frame();let light=diff(off.pixels,on.pixels);if(material<100||light<100)throw Error('A/B missing '+material+'/'+light);return {material,light,triangles:r.triangles}}""")
 def compact():
  q=state();return dict(status=q['status'],actions=q['actions'],energy=q['energy'],known=len(q['known']),journal=len(q['journal']),stock=q['stock'],lit=sum(q['lights']))
 wins={'forja':['ar+agua','terra+agua','terra+fogo','agua+fogo','ar+fogo','ar+terra','ceramica+calor','vapor+bruma','poeira+barro','esmalte+pigmento','orvalho+terra','muda+muda','azulejo+ciclo','calor+ciclo','vitrais+lume'],'canais':['fundir','polir','fundir','polir','filtro','filtrar'],'prisma':['0','4','8']}
 losses={'forja':['ar+ar']*20,'canais':['fundir','recozer'],'prisma':['0']*5}
 for id in ['forja','canais','prisma']:
  page.goto(origin+'/atlas_elementos_r34.html#'+id);expect(page.locator('#status')).to_have_attribute('data-status','playing');assert page.evaluate('PlayerElementosQA.mode()')=='WebGL'
  for k,a in enumerate(wins[id]):
   action(a,k,click_board=(id=='prisma' and k==0))
   if k==1:
    save=state();page.reload();assert state()==save
   if k=={'forja':7,'canais':3,'prisma':0}[id]:
    got=ab();page.locator('#camera').select_option('orbit');page.locator('#turn').click()
    shot=proof/f'PLAYER-R34-{id}-real.png';page.screenshot(path=str(shot),full_page=True);got['sha256']=hashlib.sha256(shot.read_bytes()).hexdigest();page.locator('#camera').select_option('top')
  win=compact();assert win['status']=='won'
  page.locator('#undo').click();assert state()['status']=='playing';page.locator('#reset').click()
  if id=='forja':
   page.locator('#challenge').check();page.locator('#new').click()
  for k,a in enumerate(losses[id]):action(a,k)
  loss=compact();assert loss['status']=='lost' and not state()['options'];save=state();page.reload();assert state()==save
  page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1');page.set_viewport_size({'width':1180,'height':930})
  out.append(dict(id=id,win=win,loss=loss,**got))
 assert not errors and not external,(errors,external);b.close()
s.shutdown();s.server_close()
(proof/'atlas-r34.json').write_text(json.dumps(out,indent=2));print(json.dumps(out))
