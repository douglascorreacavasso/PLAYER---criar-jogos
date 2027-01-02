from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,subprocess,tempfile
root=Path(__file__).resolve().parents[2]
out=root/'evidencias/oficina16'
out.mkdir(parents=True,exist_ok=True)
web=Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))
routes=json.loads((root/'experiencias/oficina16.json').read_bytes())
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
 browser=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 for w,m in [(1180,1),(375,1),(320,2),(812,0)]:
  size=dict(width=w,height=800 if w!=812 else 375)
  record=w==1180
  ctx=browser.new_context(viewport=size,has_touch=True,reduced_motion='no-preference' if record else 'reduce',**(dict(record_video_dir=tmp,record_video_size=size) if record else {}))
  p=ctx.new_page();errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto((web/'oficina16.html').as_uri()+'#WEB-016/'+str(m))
  p.wait_for_timeout(780)
  print(w,errors,flush=True)
  assert not errors,errors
  p.screenshot(path=out/f'{w}.png',full_page=True)
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  assert p.evaluate('''[...document.querySelectorAll('button,a,select')].every(e=>e.offsetWidth>=44&&e.offsetHeight>=44&&e.scrollWidth<=e.clientWidth+1)''')
  def click(el):
   if isinstance(el,str):el=p.locator(el)
   if record:el.click(timeout=4500)
   else:el.tap(timeout=4500)
  grid=p.locator('#grid button')
  click('#text');click('#text')
  path=routes[m]['path']
  click(grid.nth(path[1]));click('#undo')
  for i in path[1:]:
   click(grid.nth(i))
   if record:p.wait_for_timeout(160)
  if routes[m]['boost']>=0:click(p.locator('#boost button').nth(1 if m==1 else 0))
  click('#step')
  click('#play');click('#play')
  if not record:click('#fast')
  click('#play')
  p.wait_for_timeout(1400 if not record else 4200)
  p.screenshot(path=out/f'linha-{w}.png',full_page=True)
  p.wait_for_function("document.querySelector('h2').textContent==='Pedido entregue'",timeout=30000)
  print('Vitória',flush=True)
  p.screenshot(path=out/f'final-{w}.png',full_page=True)
  p.wait_for_timeout(650)
  click('#reset');assert p.inner_text('h2')==routes[m]['name']
  assert not errors,errors
  ctx.close()
  if record:
   subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(p.video.path()),'-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-movflags','+faststart',str(out/'doca.mp4')],check=True)
 browser.close()
