from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright,expect
import hashlib,json,subprocess,statistics
root=Path(__file__).resolve().parents[1];proof=root/'evidence';proof.mkdir(exist_ok=True)
plans=json.loads(subprocess.check_output(['node',str(root/'tests/atlas_selos_r31_plans.js')],cwd=root,text=True))
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'web')));Thread(target=s.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{s.server_port}';out=[]
with sync_playwright() as p:
 b=p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);ctx=b.new_context(viewport={'width':1180,'height':930});page=ctx.new_page();errors=[];external=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def guard(r):
  if r.request.url.startswith(origin+'/') or r.request.url.startswith('data:') or r.request.url.startswith('blob:'):r.continue_()
  else:external.append(r.request.url);r.abort()
 ctx.route('**/*',guard)
 def state():return page.evaluate('PlayerSelosQA.status()')
 def select(i,click=False,keyboard=False):
  if click:
   frac=page.evaluate('i=>PlayerSelosQA.screen(i)',i);bb=page.locator('#scene').bounding_box();assert frac is not None
   page.locator('#scene').click(position={'x':bb['width']*frac[0],'y':bb['height']*frac[1]})
  else:
   page.locator('#choice').select_option(str(i))
   if keyboard:page.locator('#scene').focus();page.keyboard.press('Enter')
   else:page.locator('#click').click()
 def ab():
  return page.evaluate("""()=>{let Q=PlayerSelosQA,set=(id,on)=>{let e=document.getElementById(id);e.checked=on;e.dispatchEvent(new Event('change'))},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n};set('flat',true);let f=Q.frame();set('flat',false);let r=Q.frame();if(!eq(f.geometry,r.geometry)||!eq(f.camera,r.camera)||r.triangles<100)throw Error('geometry A/B');let material=diff(f.pixels,r.pixels);set('dim',true);let off=Q.frame();set('dim',false);let on=Q.frame();let light=diff(off.pixels,on.pixels);if(material<100||light<100)throw Error('A/B missing '+material+'/'+light);return {material,light,triangles:r.triangles}}""")
 for id in ('salao','ambar','memoria'):
  page.goto(origin+'/atlas_selos_r31.html#'+id);expect(page.locator('#status')).to_have_attribute('data-status','playing');assert page.evaluate('PlayerSelosQA.mode()')=='WebGL';assert state()['id']==id and state()['seed']==plans['seed']
  win=plans[id]['win'];lost=plans[id]['loss'];got=None;n=0
  for k,step in enumerate(win):
   for j,i in enumerate(step if isinstance(step,list) else [step]):
    select(i,click=(k==0 and j==0),keyboard=(k==0 and j==1));n+=1;assert state()['actions']==n,(id,k,i,state()['actions'])
   if k==0:
    saved=state();page.reload();assert state()==saved
   if k==(7 if id=='salao' else 0 if id=='ambar' else 1):
    got=ab();durations=page.evaluate("""()=>{let a=[];for(let i=0;i<4;i++){let t=performance.now();PlayerSelosQA.frame();a.push(performance.now()-t)}return a}""");got['medianDrawReadbackMs']=statistics.median(durations)
    page.locator('#camera').select_option('orbit');page.locator('#turn').click()
    shot=proof/f'PLAYER-R31-{id}-real.png';page.screenshot(path=str(shot),full_page=True);got['sha256']=hashlib.sha256(shot.read_bytes()).hexdigest()
    page.locator('#camera').select_option('top')
  assert got is not None and state()['status']=='won',(id,state()['status']);wins={k:state()[k] for k in ('removed','remaining','attempts','energy','actions','status')}
  page.locator('#undo').click();assert state()['status']=='playing';page.locator('#reset').click()
  for step in lost:
   for i in step if isinstance(step,list) else [step]:select(i)
  assert state()['status']=='lost',(id,state()['status']);failure={k:state()[k] for k in ('removed','remaining','attempts','energy','actions','status')}
  saved=state();page.reload();assert state()==saved
  if id!='ambar':
   page.locator('#new').click();assert state()['seed']==plans['seed']+1 and state()['actions']==0
  page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1');page.set_viewport_size({'width':1180,'height':930})
  out.append({'id':id,'win':wins,'loss':failure,**got})
 page.goto(origin+'/oficina.html');assert '128 fichas têm jogos próprios' in page.locator('#summary').inner_text()
 for card,expected in [('NEW-037',[('Salão dos 144 Selos','atlas_selos_r31.html#salao'),('Caminho de Âmbar','atlas_selos_r31.html#ambar'),('Memória do Observatório','atlas_selos_r31.html#memoria')]),('NEW-030',[('Pedras do Silêncio','atlas_go_r30.html#pedras'),('Jardim dos Recintos','atlas_go_r30.html#jardim'),('Pontes de Jade','atlas_go_r30.html#pontes')])]:
  page.locator('input').first.fill(card);expect(page.locator('main article')).to_have_count(1)
  for name,href in expected:expect(page.get_by_role('link',name=name,exact=True)).to_have_attribute('href',href)
 page.locator('input').first.fill('WEB-022');expect(page.locator('main article')).to_have_count(1);assert page.locator('main a[href*="atlas_plataformas_r19"]').count()==3
 assert not errors and not external,(errors,external);b.close()
s.shutdown();s.server_close()
(proof/'atlas-r31.json').write_text(json.dumps(out,indent=2));print(json.dumps(out))
