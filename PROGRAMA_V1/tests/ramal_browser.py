from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os
root=Path(__file__).resolve().parents[2]
web=Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))
out=root/'evidencias/ramal'
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1080,height=680),has_touch=True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda e:errors.append(e.text[:280]) if e.type=='error' else None)
 p.set_default_timeout(11000)
 p.goto((web/'ramal.html').as_uri())


 p.wait_for_selector('#head')
 def pose():return p.locator('#mouth').get_attribute('d')
 a=pose();p.wait_for_timeout(144);assert a!=pose()
 p.screenshot(path=str(out/'celina.png'),full_page=True)
 p.keyboard.press('1')
 p.wait_for_timeout(440)
 p.screenshot(path=str(out/'dario.png'),full_page=True)
 p.click('#diary');assert 'Celina' in p.inner_text('#entries');p.keyboard.press('Escape')
 p.reload();p.wait_for_selector('#head')
 assert p.inner_text('#name')=='Dário'
 p.click('#undo')
 p.click('.pl-options');p.click('#pl-motion');p.click('#pl-done')
 p.wait_for_timeout(120);a=pose();p.wait_for_timeout(160);assert a==pose()
 p.click('.pl-options');p.click('#pl-motion');p.click('#pl-done')
 for m,(w,h,route) in enumerate([(1120,740,'0010'),(375,812,'0000'),(812,375,'0100')]):
  p.set_viewport_size(dict(width=w,height=h))
  p.select_option('select',str(m))
  p.wait_for_function("m=>document.querySelector('select').value==String(m)",arg=m)
  p.wait_for_timeout(250)
  if m==1:p.screenshot(path=str(out/'iara.png'),full_page=True)
  for n in route:p.locator('#answers button').nth(int(n)).tap()
  assert p.locator('#answers button').count()==3
  for n in range(3):
   p.locator('#answers button').nth(n).tap()
   assert 'DESFECHO' in p.inner_text('#scene')
   if n!=2:p.click('#undo')
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  p.click('#reset');p.click('#ok')
 p.set_viewport_size(dict(width=320,height=720))
 p.click('.pl-options');p.click('#pl-large');p.click('#pl-done')
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errors,errors
 b.close()
