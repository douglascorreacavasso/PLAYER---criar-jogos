from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os
root=Path(__file__).resolve().parents[2]
web=Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))
out=root/'evidencias/asa'
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1080,height=680),has_touch=True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda e:errors.append(e.text[:280]) if e.type=='error' else None)
 p.set_default_timeout(11000)
 p.goto((web/'asa.html').as_uri())
 p.wait_for_timeout(1500)
 print(errors[:2],flush=True)
 assert not errors


 p.wait_for_selector('#play:enabled')
 for i,(w,h) in enumerate([(1080,680),(375,812),(812,375)]):
  p.set_viewport_size(dict(width=w,height=h))
  p.select_option('select',str(i))
  p.wait_for_timeout(250)
  p.tap('#play')
  p.wait_for_timeout(850)
  p.keyboard.down('d')
  p.wait_for_timeout(170)
  p.keyboard.up('d')
  p.tap('#pulse')
  p.wait_for_timeout(150)
  assert p.is_disabled('#pulse')
  p.screenshot(path=str(out/('voo'+str(w)+'.png')))
  print(w,p.evaluate('[document.documentElement.scrollWidth,document.documentElement.scrollHeight]'))
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth && document.documentElement.scrollHeight<=innerHeight+1')
  p.keyboard.press('Escape')
  assert p.text_content('#play')=='Continuar'
 assert not errors,errors
 b.close()
