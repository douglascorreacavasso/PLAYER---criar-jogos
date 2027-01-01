"""Real SGRenderer + SGGame in Chromium, no assets downloaded, no project edits."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import json,hashlib,functools,base64
root=Path(__file__).resolve().parents[1];evidence=root/'evidence';evidence.mkdir(exist_ok=True);plans=json.loads((root/'tests/atlas_rotas_3d_r9_plans.json').read_text())
expected_cards=json.loads((root/'experiencias/catalogo_jogos_cobertura_20270101.json').read_text())['counts']['effectiveAtlasCards']
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(root/'web')));Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_address[1]}'
out=[]
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);ctx=b.new_context(viewport={'width':1280,'height':900},has_touch=True);page=ctx.new_page();errors=[];external=[]
  def guard(r):
   if r.request.url.startswith(origin+'/') or r.request.url.startswith('data:') or r.request.url.startswith('blob:'):r.continue_()
   else:external.append(r.request.url);r.abort()
  ctx.route('**/*',guard);page.on('pageerror',lambda e:errors.append(str(e)))
  for id,plan in plans.items():
   page.goto(origin+'/oficina.html');assert str(expected_cards)+' fichas' in page.locator('#summary').inner_text();link=page.locator(f'a[href="atlas_rotas_3d_r9.html#{id}"]');assert link.count()==1;link.click();page.locator('#status[data-status]').wait_for();assert page.evaluate('PlayerRotasQA.status().id')==id;page.locator('#reset').click()
   assert page.evaluate('PlayerRotasQA.mode()')=='WebGL'
   # fixed scene, geometry, camera and pose: native shader readback, no DOM images
   result=page.evaluate("""()=>{const Q=PlayerRotasQA,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),set=(id,on)=>{let e=document.getElementById(id);e.checked=on;e.dispatchEvent(new Event('change'))},diff=(a,b)=>{let n=0,sum=0;for(let i=0;i<a.length;i+=4){let d=0;for(let k=0;k<3;k++)d+=Math.abs(a[i+k]-b[i+k]);if(d)n++;sum+=d}return {changed:n,mean:sum/(a.length/4*3)}};set('flat',true);let flat=Q.frame();set('flat',false);let rich=Q.frame();if(!eq(flat.geometry,rich.geometry)||!eq(flat.pose,rich.pose)||!eq(flat.camera,rich.camera))throw Error('A/B geometry/camera diferem');let material=diff(flat.pixels,rich.pixels);if(material.changed<100)throw Error('Material sem efeito');set('lamp',false);let off=Q.frame();set('lamp',true);let on=Q.frame(),light=diff(off.pixels,on.pixels);if(light.changed<100||!eq(off.pose,on.pose))throw Error('Luz sem efeito');const before=on;document.querySelector('[data-action=north]').click();const moved=Q.frame();if(moved.pose[2]-before.pose[2]<.8||Math.abs((moved.light[2]-before.light[2])-(moved.pose[2]-before.pose[2]))>.0001)throw Error('Luz nao segue jogador');return {material,light,poseBefore:before.pose,poseMoved:moved.pose,lightBefore:before.light,lightMoved:moved.light,audit:rich.audit,png:rich.png,flat:flat.png};}""")
   for field in ('png','flat'):
    f=evidence/f'R9-{id}-{field}.png';f.write_bytes(base64.b64decode(result.pop(field).split(',')[1]))
   page.locator('#reset').click();page.locator('#scene').focus();page.keyboard.press('ArrowUp');before=page.evaluate('PlayerRotasQA.status()');page.reload();after=page.evaluate('PlayerRotasQA.status()');assert after==before,(id,before,after)
   for a in plan[1:]:
    if page.locator('#status').get_attribute('data-status')!='playing':break
    page.locator(f'[data-action="{a}"]').tap()
   if id=='farol':
    assert page.locator('#status').get_attribute('data-status')=='question',page.evaluate('PlayerRotasQA.status()')
    assert page.locator('#clues li').count()==3;page.locator('[data-action=filtro]').tap()
   assert page.locator('#status').get_attribute('data-status')=='won',page.evaluate('PlayerRotasQA.status()')
   shot=evidence/f'R9-{id}-won.png';page.screenshot(path=str(shot));result['victory']=hashlib.sha256(shot.read_bytes()).hexdigest()
   page.locator('#reset').click()
   if id=='farol':
    for a in plan:
     if page.locator('#status').get_attribute('data-status')!='playing':break
     page.locator(f'[data-action="{a}"]').tap()
    page.locator('[data-action=lente]').tap()
   else:
    for _ in range(55):
     if page.locator('#status').get_attribute('data-status')!='playing':break
     page.locator('[data-action=idle]').tap()
   assert page.locator('#status').get_attribute('data-status')=='lost',page.evaluate('PlayerRotasQA.status()')
   page.reload();assert page.locator('#status').get_attribute('data-status')=='lost';page.locator('#reset').click()
   page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(id,page.evaluate('({w:innerWidth,d:document.documentElement.scrollWidth})'));page.set_viewport_size({'width':1280,'height':900})
   result.update(id=id,defeat='lost',replay=True);out.append(result)
  assert not errors and not external,(errors,external);b.close()
finally:server.shutdown();server.server_close()
(evidence/'atlas-rotas-3d-r9.json').write_text(json.dumps(out,indent=2))
print(json.dumps(out))
