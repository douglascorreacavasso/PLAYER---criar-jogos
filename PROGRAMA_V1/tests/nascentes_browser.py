from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,subprocess,tempfile,base64
root=Path(__file__).resolve().parents[2]
out=root/'evidencias/nascentes'
out.mkdir(parents=True,exist_ok=True)
web=Path(os.getenv('PLAYER_WEB',root/'PROGRAMA_V1/web'))
routes=json.loads((root/'experiencias/nascentes.json').read_bytes())
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
 browser=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 for w,m in [(1180,1),(375,0),(320,2),(812,3)]:
  if os.getenv('FILM_ONLY') and w!=1180:continue
  size=dict(width=w,height=800 if w!=812 else 375)
  record=w==1180 and os.getenv('FAST')!='1'
  ctx=browser.new_context(viewport=size,has_touch=True,reduced_motion='no-preference' if record else 'reduce',**(dict(record_video_dir=tmp,record_video_size=size) if record else {}))
  p=ctx.new_page();errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.add_init_script('''window.sfx=0;const start=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...args){window.sfx++;return start.apply(this,args)}''')
  if record:
   p.add_init_script("""const connect=AudioNode.prototype.connect;
   AudioNode.prototype.connect=function(node,...args){
    if(node===this.context.destination){
     if(!window.rec){
      window.audioTap=this.context.createMediaStreamDestination();
      window.rec=new MediaRecorder(audioTap.stream);
      window.chunks=[];rec.ondataavailable=e=>chunks.push(e.data);
      window.offset=performance.now();rec.start();
     }
     connect.call(this,audioTap);
    }
    return connect.call(this,node,...args);
   }""")
  p.goto((web/'nascentes.html').as_uri()+'#WEB-019/'+str(m))
  p.wait_for_timeout(780)
  print(w,errors,flush=True)
  assert not errors,errors
  p.screenshot(path=out/f'{w}.png',full_page=True)
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  assert p.evaluate('''[...document.querySelectorAll('button,a,select')].filter(e=>!e.hidden).every(e=>e.offsetWidth>=44&&e.offsetHeight>=44&&e.scrollWidth<=e.clientWidth+1)''')
  def click(el):
   if isinstance(el,str):el=p.locator(el)
   if record:el.click(timeout=4500)
   else:el.tap(timeout=4500)
  click('#text');assert p.evaluate('document.documentElement.scrollWidth<=innerWidth');click('#text')
  click('#audio');click('#audio')
  click('#rotate');click('#zoom');click('#zoom')
  for _ in range(3):click('#rotate')
  p.locator('canvas').tap()
  for n,(k,i) in enumerate(routes[m]['actions']):
   click('#'+k);p.select_option('#plot',str(i))
   if record:p.wait_for_timeout(320)
   assert p.is_enabled('#apply'),p.inner_text('#detail')
   click('#apply')
   if record:p.wait_for_timeout(560)
  assert p.evaluate('sfx')>=2+len(routes[m]['actions'])*2
  print(w,p.inner_text('#goals'),flush=True)
  if m!=3:assert p.inner_text('h2')=='Vila abastecida'
  p.screenshot(path=out/f'final-{w}.png',full_page=True)
  click('#zoom');p.screenshot(path=out/f'zoom-{w}.png',full_page=True)
  click('#zoom')
  if not record:
   click('#reset');click('#undo')
   before=p.inner_text('#goals');p.reload();assert p.inner_text('#goals')==before
  if m!=3:click('#next');assert p.locator('header select').input_value()==str(m+1)
  assert not errors,errors
  if record:
   delay,data=p.evaluate("""()=>new Promise(resolve=>{rec.onstop=()=>{
     const reader=new FileReader();reader.onload=()=>resolve([offset/1000,reader.result.split(',')[1]]);
     reader.readAsDataURL(new Blob(chunks,{type:rec.mimeType}));
    };rec.stop()})""")
   sound=Path(tmp)/'sfx.webm';sound.write_bytes(base64.b64decode(data))
  ctx.close()
  if record:
   subprocess.run(['ffmpeg','-y','-loglevel','error','-i',str(p.video.path()),'-itsoffset',str(delay),'-i',str(sound),'-c:a','aac','-c:v','libx264','-pix_fmt','yuv420p','-crf','18','-movflags','+faststart',str(out/'nascentes.mp4')],check=True)
 browser.close()
