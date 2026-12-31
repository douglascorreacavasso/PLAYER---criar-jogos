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

 def check(name):
  p.wait_for_timeout(200)
  p.screenshot(path=str(out/(name+'.png')))
  bad=p.evaluate('''Array.from(document.querySelectorAll("button,a")).filter(b=>b.offsetWidth&&(b.offsetWidth<44||b.offsetHeight<44||b.getBoundingClientRect().right>innerWidth+1)).map(b=>b.id||b.innerText)''')
  assert not bad,bad
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 check('inicio')
 p.click('#big');p.click('#motion');p.click('#motion');p.click('#big')
 p.click('#go')
 check('porto')
 p.wait_for_function('''() => {
  const fx=document.querySelector('#fx');
  return fx.getContext('2d').getImageData(0,0,fx.width,fx.height).data.some(n=>n>0)
 }''')
 p.screenshot(path=str(out/'impacto.png'))
 p.keyboard.down('d')
 p.wait_for_timeout(330)
 p.keyboard.up('d')
 p.keyboard.press('j')
 p.keyboard.press('Escape')
 assert p.text_content('h1')=='Pausa'
 p.click('#go');p.click('#pause');p.click('#restart');p.click('#pause');p.click('#back')
 p.set_viewport_size(dict(width=375,height=812))
 p.tap('#zone button:last-child')
 p.tap('#mode button:last-child')
 check('vertical')
 p.tap('#go')
 check('luta_vertical')
 p.tap('#pause');p.tap('#back')
 p.set_viewport_size(dict(width=812,height=375))
 check('horizontal')
 p.tap('#go')
 p.tap('#guard');p.tap('#heavy');p.tap('#hit')
 check('ringue')
 p.set_viewport_size(dict(width=1040,height=620))
 check('lona')
 assert p.locator('#intro').is_hidden() and '—' in p.inner_text('#clock')
 p.click('#pause');p.click('#classic');p.wait_for_selector('#go:enabled')
 assert 'classico' in p.url
 assert not errors,errors
 b.close()
