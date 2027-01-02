from pathlib import Path
from playwright.sync_api import sync_playwright
import os,tempfile,subprocess
root=Path(__file__).resolve().parents[2]
out=root/'evidencias/bruma'
out.mkdir(exist_ok=True,parents=True)
web=Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
 browser=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 for w,m in [(1180,0),(375,1),(320,2),(812,0)]:
  size=dict(width=w,height=800 if w!=812 else 375)
  record=w==1180 and os.getenv('VIDEO')
  ctx=browser.new_context(viewport=size,has_touch=True,**(dict(record_video_dir=tmp,record_video_size=size) if record else {}))
  p=ctx.new_page();errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda msg:errors.append(msg.text[:400]) if msg.type=='error' else None)
  p.goto((web/'bruma.html').as_uri()+'#WEB-017/'+str(m))
  p.wait_for_timeout(450)
  print(w,errors,flush=True)
  p.screenshot(path=out/f'{w}.png',full_page=True)
  assert not errors,errors
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  assert not p.evaluate("""[...document.querySelectorAll('button,a,select')].filter(e=>e.offsetWidth&&(e.offsetWidth<44||e.offsetHeight<44||e.scrollWidth>e.clientWidth+1)).map(e=>e.outerHTML)""")
  if record:
   p.click('#demo')
   p.wait_for_function("document.querySelector('#status').textContent.includes('Cartas entregues')",timeout=140000)
   assert not p.evaluate("localStorage.getItem('r7.medal.WEB-017-0')")
   p.screenshot(path=out/'final.png',full_page=True)
   p.wait_for_timeout(700)
  else:
   p.tap('#play');p.tap('#pad button:nth-child(4)');p.keyboard.down('ArrowUp');p.wait_for_timeout(1200);p.keyboard.up('ArrowUp')
   p.keyboard.press('Space');assert p.inner_text('#play')=='Retomar'
   assert int(p.inner_text('#alt').split()[0])>50
   p.tap('#reset');assert p.inner_text('#play')=='Voar'
  assert not errors,errors
  ctx.close()
  if record:subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(p.video.path()),'-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-movflags','+faststart',str(out/'voo.mp4')],check=True)
 browser.close()
