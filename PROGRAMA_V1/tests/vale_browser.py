from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json
root=Path(__file__).resolve().parents[2]
out=root/'evidencias/vale'
out.mkdir(parents=True,exist_ok=True)
web=Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))
url=(web/'vale.html').as_uri()
routes=json.loads((root/'experiencias/vale.json').read_bytes())
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 errors=[]
 for j,(w,h) in enumerate([(1120,740),(375,812),(812,375),(320,640)]):
  p=b.new_page(viewport=dict(width=w,height=h),has_touch=True,reduced_motion='reduce' if j else 'no-preference')
  p.on('pageerror',lambda e:errors.append(str(e)))
  m=j%3;p.goto(url+'#WEB-051/'+str(m));p.wait_for_timeout(850)
  print(w,errors,p.evaluate('[document.body.scrollHeight,document.documentElement.scrollWidth]'),flush=True)
  p.screenshot(path=out/f'{w}.png',full_page=True)
  assert not errors,errors
  assert p.evaluate('''new Set([...document.querySelectorAll("h1,button,a,select,small,nav,footer")].map(e=>getComputedStyle(e).fontFamily)).size===1''')
  assert p.evaluate('''[...document.querySelectorAll("header button,header a,select,footer button")].every(e=>e.offsetHeight>=44 && e.scrollWidth<=e.clientWidth+1)''')
  p.locator('#map button').nth(14).click()
  p.wait_for_timeout(600)
  assert p.is_visible('#back')
  if not j:p.screenshot(path=out/'detalhe.png',full_page=True)
  p.click('#back')
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  p.click('#stay');p.click('#undo')
  for i,n in enumerate(routes[m]['route']):
   el=p.locator('#map button').nth(n)
   if j:el.tap(timeout=10000)
   else:el.click(timeout=10000)
   p.click('#go')
   if not j and not i:
    p.wait_for_timeout(500)
    p.screenshot(path=out/'dario.png')
  assert p.inner_text('#round')=='VITÓRIA'
  p.click('#reset');assert not errors,errors
  p.close()
 b.close()
