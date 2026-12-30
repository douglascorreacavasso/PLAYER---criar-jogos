from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[2]
web=Path(os.environ.get('PLAYER_WEB',root/'PROGRAMA_V1/web'))
out=root/'evidencias/mares'
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True)
 for touch in [False,True]:
  page=b.new_page(viewport={'width':390,'height':844} if touch else {'width':1140,'height':860},has_touch=touch)
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_default_timeout(2500)
  page.goto((web/'mares.html').as_uri())
  assert not errors,errors
  for k in range(1,9):
   for m in range(3):
    page.evaluate("h=>location.hash=h",f'03.0{k}/{m}')
    page.wait_for_function("h=>document.querySelector('#campaign').hash==='#'+h",arg=f'03.0{k}/{m}')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert page.locator('nav .on').count()==1
  page.evaluate("location.hash='03.0'+(navigator.maxTouchPoints?3:6)+'/0'")
  page.wait_for_timeout(130)
  if touch:page.tap('canvas')
  else:
   page.click('#play')
   page.keyboard.down('ArrowLeft')
   page.wait_for_timeout(350)
   page.keyboard.up('ArrowLeft')
  assert page.inner_text('#play')=='Pausar'
  page.wait_for_timeout(1640)
  page.screenshot(path=str(out/('toque.png' if touch else 'polar.png')),full_page=True)
  page.click('#play')
  assert page.inner_text('#play')=='Continuar'
  page.click('#reset')
  assert page.inner_text('#play')=='Iniciar'
  assert not errors,errors
  print('24 modos verificados',touch)
 b.close()
