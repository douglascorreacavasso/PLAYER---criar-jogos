from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json
root=Path(__file__).resolve().parents[2]
out=root/'evidencias/orla'
out.mkdir(parents=True,exist_ok=True)
url=(Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))/'orla.html').as_uri()
routes=json.loads((root/'experiencias/orla.json').read_bytes())
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 for j,(w,h) in enumerate([(1120,740),(375,812),(812,375),(320,640)]):
  p=b.new_page(viewport=dict(width=w,height=h),has_touch=True,reduced_motion='reduce' if j else 'no-preference')
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  m=j%3
  p.goto(url+'#WEB-009/'+str(m))
  p.wait_for_timeout(900)
  print(w,errors,p.evaluate('[document.body.scrollHeight,document.documentElement.scrollWidth]'),flush=True)
  p.screenshot(path=out/f'{w}.png',full_page=True)
  assert not errors,errors
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  p.click('#switch')
  p.wait_for_timeout(250)
  if not j:p.screenshot(path=out/'ivo.png')
  for k,key in enumerate(routes[m]['route']):
   btt=p.locator('nav button').nth(key-1)
   if j:btt.tap()
   else:
    p.wait_for_function("!document.querySelector('nav button').disabled")
    p.keyboard.press(str(key))
  p.wait_for_function("document.querySelector('#warning').textContent==='Vitória'")
  assert p.evaluate("localStorage.getItem('r7.medal.WEB-009-'+location.hash.slice(-1))")=='1'
  p.click('#reset')
  assert not errors,errors
  p.close()
 b.close()
