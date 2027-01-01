from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,sys
root=Path(__file__).resolve().parents[2]
web=Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))
out=root/'evidencias/palco'
out.mkdir(exist_ok=True)
files='atlas_r7 oficina ferro cain_atlas campanhas casas veu retorno enigmas cronicas mares inspirados farol'.split()
report=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 for name in sys.argv[1:] or files:
  p=b.new_page(viewport=dict(width=1120,height=740),has_touch=True)
  p.set_default_timeout(5000)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)[:120]))
  try:
   p.goto((web/(name+'.html')).as_uri())
   p.wait_for_selector('.pl-options')
   p.wait_for_timeout(400)
   for w,h in [(1120,740),(375,812),(812,375)]:
    p.set_viewport_size(dict(width=w,height=h))
    p.wait_for_timeout(180)
    p.locator('.pl-options').tap()
    for k in ['motion','large','style']:
     if w==1120:
      p.click('#pl-'+k)
      assert p.get_attribute('#pl-'+k,'aria-pressed')==('true' if k=='large' else 'false')
      p.click('#pl-'+k)
    p.click('#pl-done')
    p.evaluate('scrollTo(0,0)')
    p.wait_for_timeout(120)
    overflow=p.evaluate('document.documentElement.scrollWidth-innerWidth')
    if w==1120 and name in ['ferro','casas','farol','cronicas'] or w==375 and name in ['casas','enigmas'] or w==812 and name=='casas':
     p.screenshot(path=str(out/(name+str(w)+'.png')))
    report.append(dict(page=name,width=w,height=h,overflow=overflow))
    if overflow:print(name,w,overflow,flush=True)
   if name=='farol':
    p.set_viewport_size(dict(width=1120,height=740))
    p.click('#start')
    p.wait_for_timeout(850)
    p.tap('#fire')
    p.wait_for_timeout(320)
    assert '8 cargas' in p.inner_text('#hud')
    p.screenshot(path=str(out/'defesa.png'))
    p.tap('#pause')
    assert p.text_content('h1')=='Pausa'
  except Exception as e:errors.append(str(e)[:190])
  print(name,errors,flush=True)
  if errors:report.append(dict(errors=errors,page=name))
  p.close()
 b.close()
if not sys.argv[1:]:
 assert len(report)==len(files)*3 and not any(r.get('errors') or r['overflow']>1 for r in report)
 (root/'experiencias/palco.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf8')
