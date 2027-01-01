from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright,expect
import hashlib,json
root=Path(__file__).resolve().parents[1];proof=root/'evidence';proof.mkdir(exist_ok=True);plans=json.loads((root/'tests/atlas_parques_r16_plans.json').read_text())
class H(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'web')));Thread(target=s.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{s.server_port}';out=[]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);ctx=b.new_context(viewport={'width':1280,'height':900});page=ctx.new_page();errors=[];external=[];page.on('pageerror',lambda e:errors.append(str(e)))
    def guard(r):
        if r.request.url.startswith(origin+'/') or r.request.url.startswith('data:') or r.request.url.startswith('blob:'):r.continue_()
        else:external.append(r.request.url);r.abort()
    ctx.route('**/*',guard)
    def state():return page.evaluate('PlayerParquesQA.status()')
    def act(a):
        if a.startswith('build:'):
            _,kind,cell=a.split(':');page.locator('[data-cell="'+cell+'"]').click();page.locator('#kind').select_option(kind);page.locator('#build').click()
        elif a.startswith('track:'):
            x,z,h=a.split(':')[1].split(',');page.locator(f'[data-cell="{x},{z}"]').click();page.locator('#height').select_option(h);page.locator('#track').click()
        elif a.startswith('price:'):page.locator('#price').select_option(a.split(':')[1])
        else:page.locator(f'[data-action="{a}"]').click()
    for id,plan in plans.items():
        page.goto(origin+'/atlas_parques_r16.html?qa='+id+'#'+id);expect(page.locator('#status')).to_have_attribute('data-status','playing');assert state()['id']==id;assert page.evaluate('PlayerParquesQA.mode()')=='WebGL'
        got=None
        for i,a in enumerate(plan):
            if a=='day' and state()['day']==0:
                page.locator('#scene').focus();page.keyboard.press('Enter')
            else:act(a)
            if i==len(plan)//2:
                before=state();page.reload();assert state()==before
            if a=='day' and state()['day']==4:
                assert len(state()['guests'])>0
                got=page.evaluate("""()=>{let Q=PlayerParquesQA,set=(id,on)=>{let e=document.getElementById(id);e.checked=on;e.dispatchEvent(new Event('change'))},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n};set('flat',true);let f=Q.frame();set('flat',false);let r=Q.frame();if(!eq(f.geometry,r.geometry)||!eq(f.camera,r.camera)||r.triangles<100)throw Error('3D A/B topology');let material=diff(f.pixels,r.pixels);set('dim',true);let off=Q.frame();set('dim',false);let on=Q.frame(),light=diff(off.pixels,on.pixels);if(material<100||light<100)throw Error('A/B pixels');return {material,light,triangles:r.triangles}}""")
                f=proof/f'PLAYER-R16-{id}-real.png';page.screenshot(path=str(f));got['sha256']=hashlib.sha256(f.read_bytes()).hexdigest()
        expect(page.locator('#status')).to_have_attribute('data-status','won');win=state();assert win['served']>=10 and got is not None
        page.screenshot(path=str(proof/f'PLAYER-R16-{id}-won.png'))
        page.locator('#undo').click();expect(page.locator('#status')).to_have_attribute('data-status','playing');act('day');expect(page.locator('#status')).to_have_attribute('data-status','won')
        page.locator('#reset').click()
        while state()['status']=='playing':act('day')
        expect(page.locator('#status')).to_have_attribute('data-status','lost');page.reload();assert state()['status']=='lost'
        page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1');page.set_viewport_size({'width':1280,'height':900})
        out.append({'id':id,'win':{k:win[k] for k in ['status','day','cash','net','served','happiness','litter','food','track','closed','staff']},'defeat':'lost',**got})
    assert not errors and not external,(errors,external);b.close()
s.shutdown();s.server_close()
(proof/'atlas-r16.json').write_text(json.dumps(out,indent=2))
print(json.dumps(out))
