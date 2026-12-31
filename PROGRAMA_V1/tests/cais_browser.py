from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os
root=Path(__file__).resolve().parents[2]
web=Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))
out=root/'evidencias/cais'
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1080,height=680),has_touch=True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda e:errors.append(e.text[:280]) if e.type=='error' else None)
 p.set_default_timeout(11000)
 p.goto((web/'cais.html').as_uri())
 p.wait_for_timeout(1500)
 print(errors[:2],flush=True)
 assert not errors

 p.wait_for_selector('#go:enabled')
 p.screenshot(path=str(out/'inicio.png'))
 p.click('#go')
 p.screenshot(path=str(out/'porto.png'))
 p.keyboard.down('d')
 p.wait_for_timeout(450)
 p.keyboard.up('d')
 p.keyboard.press('j')
 p.wait_for_timeout(500)
 p.keyboard.press('Escape')
 assert p.inner_text('h1')=='Pausa'
 p.set_viewport_size(dict(width=1040,height=620))
 p.select_option('#zone','1')
 p.select_option('#mode','2')
 p.wait_for_timeout(500)
 p.tap('#go')
 p.screenshot(path=str(out/'lona.png'))
 p.set_viewport_size(dict(width=812,height=375))
 p.tap('#heavy')
 p.wait_for_timeout(650)
 p.screenshot(path=str(out/'ringue.png'))
 assert p.locator('#intro').is_hidden() and '—' in p.inner_text('#clock')
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errors,errors
 b.close()
