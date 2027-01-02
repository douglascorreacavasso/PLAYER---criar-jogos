from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,subprocess,tempfile
root=Path(__file__).resolve().parents[2]
out=root/'evidencias/safra'
out.mkdir(parents=True,exist_ok=True)
web=Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))
routes=json.loads((root/'experiencias/safra.json').read_bytes())
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
 browser=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 for w,m in [(1180,0),(375,1),(320,2),(812,0)]:
  size=dict(width=w,height=800 if w!=812 else 375)
  record=w==1180
  ctx=browser.new_context(viewport=size,has_touch=True,reduced_motion='no-preference' if record else 'reduce',**(dict(record_video_dir=tmp,record_video_size=size) if record else {}))
  p=ctx.new_page();errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto((web/'safra.html').as_uri()+'#WEB-015/'+str(m))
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
  beds=p.locator('#beds button');tools=p.locator('#tools button')
  click('#zoom');click('#zoom');click(beds.nth(0));click('#undo')
  for n,(k,i) in enumerate(routes[m]['plan']):
   if k=='sleep':click('#next')
   elif k=='pump':click('#pump')
   else:
    if tools.nth(k).get_attribute('aria-pressed')!='true':click(tools.nth(k))
    click(beds.nth(i))
   if record:p.wait_for_timeout(640)
  assert p.inner_text('#title')=='Cesta entregue',p.inner_text('#msg')
  print('Vitória',flush=True)
  p.screenshot(path=out/f'final-{w}.png',full_page=True)
  p.wait_for_timeout(650)
  click('#reset');assert p.inner_text('#title')==routes[m]['name']
  assert not errors,errors
  ctx.close()
  if record:
   subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(p.video.path()),'-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-movflags','+faststart',str(out/'sitio.mp4')],check=True)
 browser.close()
