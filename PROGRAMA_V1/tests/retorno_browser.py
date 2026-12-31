from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[2]
web=Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))
out=root/'evidencias/retorno'
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1320,'height':840},has_touch=True)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('console',lambda e:errors.append(e.text[:350]) if e.type=='error' else None)
 page.set_default_timeout(9000)
 page.goto((web/'retorno.html').as_uri())
 page.wait_for_timeout(1600)
 print(errors[:2],flush=True)
 assert not errors
 page.screenshot(path=str(out/'bosque.png'),full_page=True)
 page.click('#start')
 page.keyboard.down('w')
 page.keyboard.down('Space')
 page.wait_for_function("!document.querySelector('#status').textContent.includes('12 /')")
 page.keyboard.up('Space');page.keyboard.up('w')
 page.keyboard.press('p')
 assert page.inner_text('#start')=='Continuar'
 page.click('#reset')
 page.goto((web/'retorno.html').as_uri()+'#06.14/2')
 page.wait_for_function("document.querySelector('h1').textContent.includes('Galpão')")
 page.wait_for_timeout(1000)
 page.screenshot(path=str(out/'galpao.png'),full_page=True)
 page.set_viewport_size({'width':390,'height':844})
 page.goto((web/'retorno.html').as_uri()+'#06.09/1')
 page.wait_for_function("document.querySelector('h1').textContent.includes('Sol do oeste')")
 page.wait_for_timeout(900)
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 page.screenshot(path=str(out/'oeste.png'),full_page=True)
 page.tap('#start');page.tap('#fire')
 page.wait_for_function("!document.querySelector('#status').textContent.includes('12 /')")
 assert not errors,errors
 b.close()
 print('Edge · controles, pausa, troca de mapa e toque OK')
