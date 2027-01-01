from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os
root=Path(__file__).resolve().parents[2]
web=Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))
out=root/'evidencias/ilha'
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1080,height=680),has_touch=True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda e:errors.append(e.text[:280]) if e.type=='error' else None)
 p.set_default_timeout(11000)
 p.goto((web/'ilha.html').as_uri())
 p.wait_for_timeout(1500)
 print(errors[:2],flush=True)
 assert not errors


 p.wait_for_selector('#start:enabled')

 for i,(w,h) in enumerate([(1100,700),(375,812),(812,375)]):
  p.set_viewport_size(dict(width=w,height=h))
  p.select_option('select',str(i))
  p.wait_for_timeout(400)
  if not i:p.screenshot(path=str(out/'entrada.png'))
  p.tap('#start')
  p.wait_for_timeout(500)
  p.screenshot(path=str(out/('voo'+str(w)+'.png')))
  if not i:
   p.wait_for_function("!document.querySelector('#status').textContent.includes('Pouso')",timeout=30000)
   p.keyboard.down('w');p.keyboard.down('Space');p.wait_for_timeout(800)
   p.keyboard.up('Space');p.keyboard.up('w')
   p.screenshot(path=str(out/'solo.png'))
  p.tap('#pause')
  assert p.text_content('#start')=='Continuar'
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errors,errors
 b.close()
