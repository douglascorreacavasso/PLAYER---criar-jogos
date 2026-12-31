from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os
root=Path(__file__).resolve().parents[2]
web=Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))
out=root/'evidencias/casas'
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1320,height=875),has_touch=True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda e:errors.append(e.text[:280]) if e.type=='error' else None)
 p.set_default_timeout(11000)
 p.goto((web/'casas.html').as_uri())
 p.wait_for_timeout(1500)
 print(errors[:2],flush=True)
 assert not errors
 p.click('#hint')
 p.wait_for_timeout(600)
 p.screenshot(path=str(out/'arena.png'),full_page=True)
 p.click('#inspect')
 p.select_option('#motion',label='Em repouso')
 p.wait_for_timeout(650)
 p.locator('canvas').screenshot(path=str(out/'guarda.png'))
 p.locator('#shop button').nth(1).click()
 p.wait_for_timeout(750)
 p.locator('canvas').screenshot(path=str(out/'lanceira.png'))
 for index,name in [(2,'oraculo'),(3,'batedor')]:
  p.locator('#shop button').nth(index).click()
  p.wait_for_timeout(450)
  p.locator('canvas').screenshot(path=str(out/(name+'.png')))
 p.click('#team')
 p.select_option('#motion',label='Defender')
 p.click('#freeze')
 assert p.inner_text('#freeze')=='Retomar'
 p.click('#inspect')
 for wave in range(3):
  p.click('#hint')
  p.click('#go')
  p.click('#go')
  p.wait_for_function("['Próxima onda','Nova partida'].includes(document.querySelector('#go').textContent)",timeout=35000)
  if wave<2:p.click('#go')
 assert p.evaluate("localStorage.getItem('r7.medal.07.01-0')")=='1'
 p.set_viewport_size(dict(width=390,height=844))
 p.goto((web/'casas.html').as_uri()+'#07.02/1')
 p.wait_for_function("document.querySelector('h1').textContent.includes('Campina')")
 p.tap('#hint')
 p.wait_for_timeout(700)
 p.screenshot(path=str(out/'toque.png'),full_page=True)
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 result=p.evaluate('Forja.metrics')
 assert len(result)==4 and all(x['relief']>1000 for x in result)
 (root/'experiencias/patina.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf8')
 assert not errors,errors
 print('3 ondas, inspeção, quatro materiais e toque OK')
 b.close()
