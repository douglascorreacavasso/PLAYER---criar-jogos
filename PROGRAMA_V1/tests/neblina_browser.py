from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,subprocess,tempfile
root=Path(__file__).resolve().parents[2]
out=root/'evidencias/neblina'
out.mkdir(parents=True,exist_ok=True)
web=Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))
routes=json.loads((root/'experiencias/neblina.json').read_bytes())
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
 browser=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 for w,m in [(1180,0),(375,1),(320,2),(812,0)]:
  size=dict(width=w,height=800 if w!=812 else 375)
  record=w==1180 and os.getenv('FAST')!='1'
  ctx=browser.new_context(viewport=size,has_touch=True,reduced_motion='no-preference' if record else 'reduce',**(dict(record_video_dir=tmp,record_video_size=size) if record else {}))
  p=ctx.new_page();errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto((web/'neblina.html').as_uri()+'#WEB-018/'+str(m))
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
  click('#text');assert p.evaluate('document.documentElement.scrollWidth<=innerWidth');click('#text')
  buttons=p.locator('#gather button,#recipes button')
  click(buttons.nth(4));assert p.is_disabled('#go')
  click(buttons.nth(0));click('#go');p.wait_for_selector('#undo:enabled');click('#undo')
  for n,k in enumerate(routes[m]['plan']):
   click(buttons.nth(k));click('#go')
   p.wait_for_function("document.querySelector('#go').textContent!=='A caminho…'")
   if record:p.wait_for_timeout(420)
   if n==2:
    click('#zoom');p.screenshot(path=out/f'zoom-{w}.png',full_page=True);click('#zoom')
  assert p.inner_text('h2')=='Missão cumprida',p.inner_text('#report')
  print('Vitória',flush=True)
  p.wait_for_timeout(750)
  p.screenshot(path=out/f'final-{w}.png',full_page=True)
  click('#reset');assert p.inner_text('h2')!='Missão cumprida'
  assert not errors,errors
  ctx.close()
  if record:
   subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(p.video.path()),'-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-movflags','+faststart',str(out/'neblina.mp4')],check=True)
 browser.close()
