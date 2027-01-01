from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json
root=Path(__file__).resolve().parents[2]
out=root/'evidencias/estuario'
out.mkdir(parents=True,exist_ok=True)
web=Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))
url=(web/'estuario.html').as_uri()
routes=json.loads((root/'experiencias/estuario.json').read_bytes())
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 errors=[]
 for j,(w,h) in enumerate([(1120,740),(375,812),(812,375),(320,640)]):
  p=b.new_page(viewport=dict(width=w,height=h),has_touch=True,reduced_motion='reduce' if j else 'no-preference')
  p.on('pageerror',lambda e:errors.append(str(e)))
  m=j%3;p.goto(url+'#WEB-011/'+str(m));p.wait_for_timeout(800)
  print(w,errors,p.evaluate('[document.body.scrollHeight,document.documentElement.scrollWidth]'),flush=True)
  assert not errors,errors
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  p.click('#action');p.click('#undo')
  for i,n in enumerate(routes[m]['route']):
   if i==3:p.screenshot(path=out/f'{w}.png',full_page=True)
   el=p.locator('#map button').nth(n)
   if j:el.tap(timeout=3000)
   else:el.click(timeout=3000)
   p.click('#action',timeout=3000)
  assert p.inner_text('#round')=='VITÓRIA'
  p.click('#switch');p.click('#reset');assert not errors,errors
  p.close()
 b.close()
