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
def i(sq):return (8-int(sq[1]))*8+ord(sq[0])-ord('a')
with sync_playwright() as p:
 b=p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);ctx=b.new_context(viewport={'width':1180,'height':930});page=ctx.new_page();errors=[];external=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def guard(r):
  if r.request.url.startswith(origin+'/') or r.request.url.startswith(('data:','blob:')):r.continue_()
  else:external.append(r.request.url);r.abort()
 ctx.route('**/*',guard)
 def state():return page.evaluate('PlayerXadrezQA.status()')
 def click_square(n):
  frac=page.evaluate('i=>PlayerXadrezQA.screen(i)',n);bb=page.locator('#scene').bounding_box();assert frac is not None
  page.locator('#scene').click(position={'x':bb['width']*frac[0],'y':bb['height']*frac[1]})
 def move(a,click=False,keyboard=False):
  if '-' in a:
   a,z=a.split('-')
   if click:click_square(i(a));click_square(i(z[:2]));return
   page.locator('#from').select_option(str(i(a)));page.locator('#to').select_option(str(i(z[:2])))
   if len(z)>2:page.locator('#prom').select_option(z[2])
  else:
   if click:click_square(i(a));return
   page.locator('#to').select_option(str(i(a)))
  if keyboard:page.locator('#scene').focus();page.keyboard.press('Enter')
  else:page.locator('#click').click()
 def ab():
  return page.evaluate("""()=>{let Q=PlayerXadrezQA,set=(id,on)=>{let e=document.getElementById(id);e.checked=on;e.dispatchEvent(new Event('change'))},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n};set('flat',true);let f=Q.frame();set('flat',false);let r=Q.frame();if(!eq(f.geometry,r.geometry)||!eq(f.camera,r.camera)||r.triangles<100)throw Error('geometry A/B');let material=diff(f.pixels,r.pixels);set('dim',true);let off=Q.frame();set('dim',false);let on=Q.frame();let light=diff(off.pixels,on.pixels);if(material<100||light<100)throw Error('A/B missing '+material+'/'+light);return {material,light,triangles:r.triangles}}""")
 plans={"duelo":(["e2-e4","e7-e5","d1-h5","b8-c6","f1-c4","g8-f6","h5-f7"],["f2-f3","e7-e5","g2-g4","d8-h4"]),"rota":(["b3","d4","f5","h6"],["b3","a1","b3","a1","b3"]),"coroas":(["a8","e7","h6","f5","c4","g3","b2","d1"],["a8","c7","e6","b5","d4"])}
 for id in ('duelo','rota','coroas'):
  page.goto(origin+'/atlas_xadrez_r32.html#'+id);expect(page.locator('#status')).to_have_attribute('data-status','playing');assert page.evaluate('PlayerXadrezQA.mode()')=='WebGL'
  win,loss=plans[id];got=None
  for k,a in enumerate(win):
   move(a,click=k==0,keyboard=k==1);assert state()['actions']==k+1,(id,a,state())
   if k==1:
    saved=state();page.reload();assert state()==saved
   if k==(3 if id=='duelo' else 1 if id=='rota' else 4):
    got=ab();durations=page.evaluate("""()=>{let a=[];for(let i=0;i<3;i++){let t=performance.now();PlayerXadrezQA.frame();a.push(performance.now()-t)}return a}""");got['medianDrawReadbackMs']=statistics.median(durations)
    page.locator('#camera').select_option('orbit');page.locator('#turn').click()
    shot=proof/f'PLAYER-R32-{id}-real.png';page.screenshot(path=str(shot),full_page=True);got['sha256']=hashlib.sha256(shot.read_bytes()).hexdigest();page.locator('#camera').select_option('top')
  assert got is not None and state()['status']==('mate' if id=='duelo' else 'won')
  if id=='duelo':assert state()['winner']=='w'
  fields=('status','winner','actions','energy','visited','queens');win_e={k:state()[k] for k in fields}
  page.locator('#undo').click();assert state()['status']=='playing';page.locator('#reset').click()
  for a in loss:move(a)
  assert state()['status']==('mate' if id=='duelo' else 'lost')
  if id=='duelo':assert state()['winner']=='b'
  lose_e={k:state()[k] for k in fields};saved=state();page.reload();assert state()==saved
  page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1');page.set_viewport_size({'width':1180,'height':930})
  out.append({'id':id,'win':win_e,'loss':lose_e,**got})
 page.goto(origin+'/oficina.html');assert '129 fichas têm jogos próprios' in page.locator('#summary').inner_text()
 for card,expected in [('NEW-029',[('Duelo do Meridiano','atlas_xadrez_r32.html#duelo'),('Rota dos Faróis','atlas_xadrez_r32.html#rota'),('Coroas do Solstício','atlas_xadrez_r32.html#coroas')]),('NEW-037',[('Salão dos 144 Selos','atlas_selos_r31.html#salao'),('Caminho de Âmbar','atlas_selos_r31.html#ambar'),('Memória do Observatório','atlas_selos_r31.html#memoria')]),('NEW-030',[('Pedras do Silêncio','atlas_go_r30.html#pedras'),('Jardim dos Recintos','atlas_go_r30.html#jardim'),('Pontes de Jade','atlas_go_r30.html#pontes')])]:
  page.locator('input').first.fill(card);expect(page.locator('main article')).to_have_count(1)
  for name,href in expected:expect(page.get_by_role('link',name=name,exact=True)).to_have_attribute('href',href)
 page.locator('input').first.fill('WEB-022');expect(page.locator('main article')).to_have_count(1);assert page.locator('main a[href*="atlas_plataformas_r19"]').count()==3
 assert not errors and not external,(errors,external);b.close()
s.shutdown();s.server_close()
(proof/'atlas-r32.json').write_text(json.dumps(out,indent=2));print(json.dumps(out))
