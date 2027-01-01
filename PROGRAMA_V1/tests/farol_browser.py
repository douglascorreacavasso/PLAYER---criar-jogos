from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,subprocess,tempfile
root=Path(__file__).resolve().parents[2]
out=root/'evidencias/farol'
out.mkdir(parents=True,exist_ok=True)
web=Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))
routes=json.loads((root/'experiencias/farol.json').read_bytes())
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 for m,(w,h) in enumerate([(1170,790),(375,812),(320,740)]):
  errors=[]
  size=dict(width=w,height=h)
  c=b.new_context(viewport=size,has_touch=True,**({} if m else dict(record_video_dir=tmp,record_video_size=size)))
  p=c.new_page()
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto((web/'facho.html').as_uri()+'#WEB-012/'+str(m))
  p.wait_for_timeout(900)
  print(w,errors,flush=True)
  assert not errors
  p.screenshot(path=out/f'{w}.png',full_page=True)
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  assert p.evaluate('''[...document.querySelectorAll('button:not([hidden]),select,a')].every(e=>e.offsetHeight>=44&&e.offsetWidth>=44)''')
  def click(q):
   el=p.locator(q)
   if m:el.tap(timeout=3500)
   else:el.click(timeout=3500)
  click('#zoom')
  assert p.evaluate('document.querySelector("#viewport").scrollWidth>document.querySelector("#viewport").clientWidth')
  click('#zoom')
  click('#speed');click('#speed')
  for j,moves in enumerate(routes[m]['plan']):
   for i,k in moves:
    click('#stage button:nth-of-type('+str(i+1)+')')
    click('#build'+str(k))
   click('#go')
   if j==0:
    p.wait_for_timeout(1060)
    click('#go')
    assert p.inner_text('#go')=='Continuar'
    p.screenshot(path=out/f'onda{m}.png',full_page=True)
    click('#go')
   for _ in range(90):
    if p.inner_text('#go')!='Pausar':break
    if p.is_enabled('#pulse'):click('#pulse')
    p.wait_for_timeout(160)
   print(m,j,p.inner_text('#go'),errors,flush=True)
   assert not errors
  assert p.inner_text('#go')=='Vitória'
  p.wait_for_timeout(400)
  click('#reset');assert p.inner_text('#wave')=='Onda 0 / '+str(3+m)
  c.close()
  if not m:
   subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(p.video.path()),'-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-movflags','+faststart',str(out/'farol.mp4')],check=True)
 b.close()
