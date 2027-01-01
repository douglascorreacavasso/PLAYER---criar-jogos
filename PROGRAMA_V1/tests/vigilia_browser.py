from pathlib import Path
from playwright.sync_api import sync_playwright
import subprocess,os
root=Path(__file__).resolve().parents[2]
out=root/'evidencias/vigilia'
out.mkdir(parents=True,exist_ok=True)
web=Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))
url=(web/'vigilia.html').as_uri()
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 errors=[]
 for j,(w,h) in enumerate([(1120,740),(375,812),(812,375),(320,640)]):
  p=b.new_page(viewport=dict(width=w,height=h),has_touch=True,reduced_motion='reduce' if j else 'no-preference')
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url+'#WEB-010/'+str(j%3))
  p.wait_for_timeout(1050)
  print(w,errors,p.evaluate('[document.body.scrollHeight,document.documentElement.scrollWidth]'),flush=True)
  p.screenshot(path=out/f'{w}.png',full_page=True)
  assert not errors,errors
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  p.click('#switch')
  p.wait_for_timeout(370)
  if not j:p.screenshot(path=out/'raul.png')
  p.locator('nav button').first.tap()
  p.locator('nav .safe').tap()
  p.keyboard.press('j')
  p.wait_for_function("document.querySelector('#foe').value<document.querySelector('#foe').max",timeout=5000)
  p.click('#pause')
  p.wait_for_selector('text=Continuar')
  p.click('#reset')
  assert not errors,errors
  p.close()
 server=subprocess.Popen(['node',str(web.parent/'vigilia_server.cjs')],env={**os.environ,'PORT':'0'},stdout=subprocess.PIPE)
 try:
  link=server.stdout.readline().decode().split()[-1]+'/vigilia.html?dupla'
  def join():
   p=b.new_page(viewport=dict(width=820,height=530))
   p.on('pageerror',lambda e:errors.append(str(e)))
   p.goto(link);p.wait_for_selector('nav button',timeout=7000)
   return p
  a=join();c=join()
  a.click('nav button',timeout=7000)
  c.wait_for_selector('nav .safe')
  a.keyboard.press('j');c.keyboard.press('j')
  for page in (a,c):page.wait_for_function("document.querySelector('#foe').value<=206",timeout=5000)
  c.close()
  a.wait_for_selector('text=Continuar',timeout=5000)
  c=join();c.click('nav button',timeout=6000)
  a.wait_for_selector('nav .safe',timeout=5000)
  assert not errors,errors
  print('Dupla e reconexão OK')
 finally:
  b.close();server.terminate();server.wait()
