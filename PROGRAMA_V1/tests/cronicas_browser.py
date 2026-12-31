from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,sys
root=Path(__file__).resolve().parents[2]
web=Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))
out=root/'evidencias/cronicas'
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':1250,'height':880},has_touch=True)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_default_timeout(4000)
 for name in ['veu','mares']:
  page.goto((web/(name+'.html')).as_uri())
  page.wait_for_timeout(900)
  page.locator('canvas').screenshot(path=str(out/(name+('-antes' if '--before' in sys.argv else '-depois')+'.png')))
 assert not errors,errors
 if '--before' in sys.argv:b.close();sys.exit()
 page.goto((web/'cronicas.html').as_uri())
 page.wait_for_timeout(300)
 page.screenshot(path=str(out/'estacao.png'),full_page=True)
 report=json.loads((root/'experiencias/cronicas.json').read_bytes())
 for key,row in report.items():
  url='#'+key.replace('-','/')
  page.evaluate('h=>location.hash=h',url)
  page.wait_for_function("h=>document.querySelector('#campaign').hash===h",arg=url)
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  solution=row['valid'][0]
  page.evaluate("""([mode,solution])=>{
   for(const i of solution.order)document.querySelector('#cards').children[i].click();
   if(!mode)document.querySelector('#answers').children[solution.answer].click();
   document.querySelector('#action').click();
  }""",[int(key[-1]),solution])
  assert 'Caso resolvido' in page.inner_text('#progress'),key
  page.evaluate("document.querySelector('#answers button').click()")
  assert 'público' in page.inner_text('#progress')
  page.evaluate("document.querySelector('#answers button').click();document.querySelector('#answers').children[1].click()")
  assert 'privado' in page.inner_text('#progress')
 page.set_viewport_size({'width':390,'height':844})
 page.goto((web/'cronicas.html').as_uri()+'#05.07/1')
 page.wait_for_function("document.querySelector('h1').textContent.includes('imóvel')")
 page.tap('#cards button')
 assert page.locator('#cards .on').count()==1
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 page.screenshot(path=str(out/'serra.png'),full_page=True)
 assert not errors,errors
 print('48 finais percorridos e toque validado')
 b.close()
