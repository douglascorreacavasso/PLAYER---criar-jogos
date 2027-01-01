from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright,expect
import hashlib,json,time,statistics
root=Path(__file__).resolve().parents[1];proof=root/'evidence';proof.mkdir(exist_ok=True)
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
 def state():return page.evaluate('PlayerGoQA.status()')
 def act(x,y,click=False):
  if click:
   frac=page.evaluate('([x,y])=>PlayerGoQA.screen(x,y)',[x,y]);bb=page.locator('#scene').bounding_box()
   page.locator('#scene').click(position={'x':bb['width']*frac[0],'y':bb['height']*frac[1]})
  else:
   page.locator('#x').fill(str(x+1));page.locator('#y').fill(str(y+1));page.locator('#place').click()
 def ab():
  return page.evaluate("""()=>{let Q=PlayerGoQA,set=(id,on)=>{let e=document.getElementById(id);e.checked=on;e.dispatchEvent(new Event('change'))},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n};set('flat',true);let f=Q.frame();set('flat',false);let r=Q.frame();if(!eq(f.geometry,r.geometry)||!eq(f.camera,r.camera)||r.triangles<100)throw Error('geometry A/B');let material=diff(f.pixels,r.pixels);set('dim',true);let off=Q.frame();set('dim',false);let on=Q.frame();let light=diff(off.pixels,on.pixels);if(material<100||light<100)throw Error('A/B missing '+material+'/'+light);return {material,light,triangles:r.triangles,finishMs:r.finishMs}}""")
 plans={'pedras':[(0,1),(1,1),(1,0),(10,10),(2,1),(10,11),(1,2)],'jardim':[(4,2),(6,4),(2,5)],'pontes':[(1,3),(2,3),(2,2),(3,2),(4,2),(4,3),(5,3)]}
 for id,plan in plans.items():
  page.goto(origin+'/atlas_go_r30.html#'+id);expect(page.locator('#status')).to_have_attribute('data-status','playing');assert page.evaluate('PlayerGoQA.mode()')=='WebGL';assert state()['id']==id
  for i,(x,y) in enumerate(plan):
   act(x,y,click=i%2==0)
   assert state()['actions']==i+1,(id,i,state())
   if i==1:
    before=state();page.reload();assert state()==before
  if id=='pedras':
   assert state()['captures']==[1,0];page.locator('#pass').click();page.locator('#pass').click();assert state()['status']=='complete' and state()['winner']==2
  else:assert state()['status']=='won'
  win=state();metrics=ab()
  page.locator('#camera').select_option('orbit');page.locator('#turn').click()
  shot=proof/f'PLAYER-R30-{id}-real.png';page.screenshot(path=str(shot));metrics['sha256']=hashlib.sha256(shot.read_bytes()).hexdigest()
  # Measure native actual redraw and GPU synchronization; software renderer, not a GPU performance claim.
  durations=page.evaluate("""()=>{let a=[];for(let i=0;i<5;i++){let t=performance.now();PlayerGoQA.frame();a.push(performance.now()-t)}return a}""")
  metrics['medianDrawReadbackMs']=statistics.median(durations)
  page.locator('#undo').click();assert state()['status']=='playing';page.locator('#reset').click()
  if id=='pedras':
   page.locator('#x').fill('10');page.locator('#y').fill('10');page.locator('#scene').focus();page.keyboard.press('Enter');assert state()['actions']==1;page.locator('#pass').click();page.locator('#pass').click();assert state()['winner']==1
  elif id=='jardim':
   for x,y in [(0,1),(0,2),(0,3)]:act(x,y)
   assert state()['status']=='lost'
  else:
   for x,y in [(0,0),(6,6),(3,5),(2,2),(4,2)]:act(x,y)
   assert state()['status']=='lost'
  before=state();page.reload();assert state()==before
  page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1');page.set_viewport_size({'width':1180,'height':850})
  out.append({'id':id,'win':win,'otherEnding':before['status'],'otherWinner':before['winner'],**metrics})
 page.goto(origin+'/oficina.html');assert '127 fichas têm jogos próprios' in page.locator('#summary').inner_text()
 page.locator('input').first.fill('NEW-030'); expect(page.locator('main article')).to_have_count(1)
 for name,route in [('Pedras do Silêncio','pedras'),('Jardim dos Recintos','jardim'),('Pontes de Jade','pontes')]:
  expect(page.get_by_role('link',name=name,exact=True)).to_have_attribute('href','atlas_go_r30.html#'+route)
 page.locator('input').first.fill('WEB-022');expect(page.locator('main article')).to_have_count(1);assert page.locator('main a[href*="atlas_plataformas_r19"]').count()==3
 assert not errors and not external,(errors,external);b.close()
s.shutdown();s.server_close()
(proof/'atlas-r30.json').write_text(json.dumps(out,indent=2));print(json.dumps([{k:v for k,v in q.items() if k!='win'} for q in out]))
