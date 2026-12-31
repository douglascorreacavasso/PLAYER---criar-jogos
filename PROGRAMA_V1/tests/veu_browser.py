from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json
root=Path(__file__).resolve().parents[2]
web=Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))
out=root/'evidencias/veu'
out.mkdir(exist_ok=True)
report=json.loads((root/'experiencias/vigia.json').read_bytes())
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1250,'height':880},has_touch=True)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_default_timeout(6000)
 page.goto((web/'veu.html').as_uri())
 page.wait_for_timeout(1100)
 assert not errors,errors
 page.screenshot(path=str(out/'patio.png'),full_page=True)
 page.keyboard.press('ArrowRight')
 assert page.inner_text('#turn').startswith('Turno 1 ')
 page.click('#undo')
 assert page.inner_text('#turn').startswith('Turno 0 ')
 page.tap('#lure')
 box=page.locator('canvas').bounding_box()
 page.touchscreen.tap(box['x']+.175*box['width'],box['y']+.89*box['height'])
 assert '× 1' in page.inner_text('#lure'),page.inner_text('#note')
 page.click('#reset')
 for delta in report['04.01-0']['moves']:
  page.keyboard.press({0:'Space',1:'ArrowRight',-1:'ArrowLeft',11:'ArrowDown',-11:'ArrowUp'}[delta])
 assert page.inner_text('#end')=='Extração concluída'
 assert page.evaluate("localStorage.getItem('r7.medal.04.01-0')")=='1'
 page.set_viewport_size({'width':390,'height':844})
 page.goto((web/'veu.html').as_uri()+'#04.07/1')
 page.wait_for_function("document.querySelector('h1').textContent.includes('Mosteiro')")
 page.wait_for_timeout(800)
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 page.screenshot(path=str(out/'neve.png'),full_page=True)
 assert not errors,errors
 b.close()
 print('Edge · vitória, recuo, isca, toque e troca de distrito OK')
