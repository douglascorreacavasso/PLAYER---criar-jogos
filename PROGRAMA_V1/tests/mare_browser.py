from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os
root=Path(__file__).resolve().parents[2]
web=Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))
out=root/'evidencias/mare'
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1080,height=680),has_touch=True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda e:errors.append(e.text[:280]) if e.type=='error' else None)
 p.set_default_timeout(11000)
 p.goto((web/'mare.html').as_uri())

 p.wait_for_selector('#spot1')
 p.screenshot(path=str(out/'cais.png'),full_page=True)
 p.click('#guide')
 p.focus('#spot1')
 p.keyboard.press('Enter')
 p.reload()
 p.wait_for_selector('#entry0')
 p.click('#reset');p.click('#choices button:last-child')
 for m,(w,h,ids,ans) in enumerate([(1120,740,[1,2,3,9,5,8],1),(375,812,[4,8,6,0,1,7],0),(812,375,[0,9,7,5,3,2],2)]):
  p.set_viewport_size(dict(width=w,height=h))
  p.select_option('select',str(m))
  p.wait_for_function("m=>document.querySelector('#case').textContent.endsWith(String(m+1))",arg=m)
  for i,n in enumerate(ids):
   p.tap('#dock' if n<5 else '#shop')
   if i in [2,3]:
    p.tap('#entry'+str((i-2)^(m==1)))
   p.tap('#spot'+str(n))
   assert p.locator('#entry'+str(i)).count(),(m,i,p.inner_text('#log'),errors)
   if i==3:p.screenshot(path=str(out/('pista'+str(w)+'.png')),full_page=True)
  p.locator('#choices button').nth((ans+1)%3).click()
  assert 'hipótese' in p.inner_text('#log')
  p.locator('#choices button').nth(ans).click()
  for ending in range(2):
   p.locator('#choices button').nth(ending).click()
   assert p.inner_text('#log').startswith('Fim')
   if not ending:p.click('#choices button:first-child')
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 p.set_viewport_size(dict(width=320,height=720))
 p.click('#reset');p.click('#choices button:first-child')
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errors,errors
 b.close()
