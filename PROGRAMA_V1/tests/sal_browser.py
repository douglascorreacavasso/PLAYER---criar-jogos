from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[2]
out=root/'evidencias/sal'
out.mkdir(parents=True,exist_ok=True)
url=(Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))/'sal.html').as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 for w,h in [(1120,740),(375,812),(812,375),(320,640)]:
  p=b.new_page(viewport=dict(width=w,height=h),has_touch=True)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url)
  p.wait_for_timeout(800)
  print(w,errors,p.evaluate('[document.body.scrollHeight,document.documentElement.scrollWidth]'),flush=True)
  p.screenshot(path=out/f'{w}.png',full_page=True)
  assert not errors,errors
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  p.locator('nav button').first.tap()
  p.keyboard.press('3')
  p.wait_for_function("document.querySelector('#foe').value<62",timeout=8000)
  p.keyboard.press('p')
  assert p.inner_text('#pause')=='Retomar'
  p.click('#pause')
  p.click('#switch')
  p.wait_for_timeout(300)
  assert p.inner_text('#switch')=='Ver Íria'
  if w==1120:p.screenshot(path=out/'rival.png')
  p.click('#reset')
  assert p.inner_text('nav')=='Entrar na arena'
  assert not errors,errors
  p.close()
 b.close()
