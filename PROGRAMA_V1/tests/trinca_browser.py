from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,subprocess,tempfile,sys
root=Path(__file__).resolve().parents[2]
out=root/'evidencias/trinca'
out.mkdir(parents=True,exist_ok=True)
web=Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))
results=json.loads((root/'experiencias/trinca.json').read_bytes())
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
 browser=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 for g,slug in enumerate(['jade13','grifos47','cobre50']):
  if len(sys.argv)>1 and slug not in sys.argv:continue
  for m,w in enumerate([1160,375,320]):
   if os.getenv('ONLY') and str(m)!=os.environ['ONLY']:continue
   errors=[];size=dict(width=w,height=800)
   c=browser.new_context(viewport=size,has_touch=True,**({} if m else dict(record_video_dir=tmp,record_video_size=size)))
   p=c.new_page();p.set_default_timeout(4000)
   p.on('pageerror',lambda e:errors.append(str(e)))
   r=results[g*3+m]
   p.goto((web/(slug+'.html')).as_uri()+'#'+r['id']+'/'+str(m))
   p.wait_for_timeout(650)
   print(slug,m,errors,flush=True)
   assert not errors
   if not m or g==2 and m==1:
    if m:p.set_viewport_size(dict(width=1160,height=800));p.wait_for_timeout(450)
    p.locator('#portrait').screenshot(path=out/('dalva-retrato.png' if m else slug+'-retrato.png'))
    if m:p.set_viewport_size(size);p.wait_for_timeout(450)
   p.screenshot(path=out/f'{slug}-{w}.png',full_page=True)
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
   assert p.evaluate('''[...document.querySelectorAll('button:not([hidden]),select,a')].every(e=>e.offsetHeight>=44&&e.offsetWidth>=44)''')
   assert p.evaluate('''new Set([...document.querySelectorAll("h1,button,a,select,nav,footer")].map(e=>getComputedStyle(e).fontFamily)).size===1''')
   def click(el):
    if isinstance(el,str):el=p.locator(el)
    if m:el.tap()
    else:el.click()
   buttons=p.locator('#actions button')
   click('#zoom');click('#zoom')
   if g==1:
    click(buttons.nth(0));click(buttons.nth(1))
    for j,(_,_,n) in enumerate(r['plan']):
     click(p.locator('#stage button').nth(n))
     if not m:p.wait_for_timeout(450)
     if j==4:p.screenshot(path=out/f'{slug}-acao-{m}.png',full_page=True)
   else:
    if g==0:click(buttons.nth(2))
    else:
     click(buttons.nth(4));click(buttons.nth(3))
    click('#speed')
    if g==2 or m:click('#speed')
    click('#run');p.wait_for_timeout(450);click('#run')
    assert p.inner_text('#run')=='Continuar'
    click('#run')
    for j in range(500):
     if p.inner_text('#status') in ('Vitória','Derrota'):break
     if j==6:p.screenshot(path=out/f'{slug}-acao-{m}.png',full_page=True)
     if g==2:
      p.evaluate("""()=>{const b=document.querySelectorAll('#actions button');for(const i of [1,0,2])if(!b[i].disabled)b[i].click()}""")
     else:
      p.evaluate("""i=>{const b=document.querySelectorAll('#actions button');if(!b[i].disabled)b[i].click();
       if(!b[0].disabled)b[0].click();if(!b[1].disabled&&parseInt(document.querySelector('#status').textContent.split('·')[1])<55)b[1].click()}""",2)
     p.wait_for_timeout(140)
   print(p.inner_text('#status'),errors,flush=True)
   assert p.inner_text('#status')=='Vitória' and not errors
   p.wait_for_timeout(600);click('#reset')
   assert p.inner_text('#status')!='Vitória'
   c.close()
   if not m:
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(p.video.path()),'-an','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-movflags','+faststart',str(out/(slug+'.mp4'))],check=True)
 browser.close()
