from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,subprocess,tempfile
root=Path(__file__).resolve().parents[2]
out=root/'evidencias/barcas'
out.mkdir(parents=True,exist_ok=True)
web=Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))
routes=json.loads((root/'experiencias/barcas.json').read_bytes())
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
 browser=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 for w,m in [(1180,0),(375,1),(320,2),(812,0)]:
  size=dict(width=w,height=800 if w!=812 else 375)
  record=w==1180 and os.getenv('FAST')!='1'
  ctx=browser.new_context(viewport=size,has_touch=True,reduced_motion='no-preference' if record else 'reduce',**(dict(record_video_dir=tmp,record_video_size=size) if record else {}))
  p=ctx.new_page();errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto((web/'barcas.html').as_uri()+'#WEB-048/'+str(m))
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
  click('#text')
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  click('#text');click('#ports button:nth-child(2)');click('#zoom')
  p.screenshot(path=out/f'zoom-{w}.png',full_page=True)
  click('#zoom');click('.line:first-child button:nth-child(2)');click('#undo')
  for day in routes[m]['plan']:
   for k,*args in day:
    if args:click(p.locator('.line').nth(args[0]).locator('button').nth(1 if k=='minus' else 2))
    else:click('#'+k)
    if record:p.wait_for_timeout(250)
    if k=='send':p.wait_for_function("document.querySelector('#send').textContent!=='Em travessia…'")
  assert p.inner_text('h2')=='Contrato cumprido',p.inner_text('#report')
  assert p.inner_text('#budget')=='Caixa final '+str(routes[m]['cash'])
  print('Vitória',flush=True)
  p.screenshot(path=out/f'final-{w}.png',full_page=True)
  p.wait_for_timeout(650)
  click('#reset');assert p.inner_text('h2')!='Contrato cumprido'
  assert not errors,errors
  ctx.close()
  if record:
   subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(p.video.path()),'-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-movflags','+faststart',str(out/'barcas.mp4')],check=True)
 browser.close()
