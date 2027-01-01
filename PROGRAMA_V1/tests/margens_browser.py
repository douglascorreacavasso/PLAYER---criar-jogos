from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[2]
out=root/'evidencias/margens'
out.mkdir(parents=True,exist_ok=True)
url=(Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))/'margens.html').as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True)
 for w,h in [(1120,740),(375,812),(812,375),(320,640)]:
  p=b.new_page(viewport=dict(width=w,height=h),has_touch=True)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url)
  p.wait_for_timeout(740)
  print(w,errors,p.evaluate('[document.body.scrollHeight,document.documentElement.scrollWidth]'))
  p.screenshot(path=out/f'{w}.png',full_page=True)
  assert not errors,errors
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  p.locator('nav button').first.tap()
  p.reload()
  assert '2/6' in p.inner_text('#clock')
  p.click('#undo')
  for m in range(3):
   p.goto(url+'#WEB-053/'+str(m))
   p.wait_for_function("document.querySelector('#clock').textContent.includes('1/6')")
   for j in range(6):p.keyboard.press(str(j%2+1))
   assert 'FINAL' in p.inner_text('#clock')
   p.click('#log')
   assert p.locator('#book li').count()==6
   p.keyboard.press('Escape')
   p.click('#reset')
  p.click('.pl-options')
  p.click('#pl-large')
  p.click('#pl-motion')
  p.keyboard.press('Escape')
  p.wait_for_timeout(150)
  frame=p.inner_html('#stage')
  p.wait_for_timeout(180)
  assert frame==p.inner_html('#stage')
  assert not errors and p.evaluate('document.documentElement.scrollWidth<=innerWidth'),errors
  p.close()
 b.close()
