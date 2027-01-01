from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright,expect
import hashlib,json
root=Path(__file__).resolve().parents[1];proof=root/'evidence';proof.mkdir(exist_ok=True);plans=json.loads((root/'tests/atlas_variantes_r12_plans.json').read_text())
class H(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'web')));Thread(target=s.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{s.server_port}';out=[]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);ctx=b.new_context(viewport={'width':1120,'height':800});page=ctx.new_page();errors=[];external=[];page.on('pageerror',lambda e:errors.append(str(e)))
    def guard(r):
        if r.request.url.startswith(origin+'/') or r.request.url.startswith('data:') or r.request.url.startswith('blob:'):r.continue_()
        else:external.append(r.request.url);r.abort()
    ctx.route('**/*',guard)
    def state():return page.evaluate('PlayerVariantesQA.status()')
    def action(a):
        if a.startswith('place:') or a.startswith('remove:'):
            x,z,y=a.split(':')[1].split(',')
            page.locator('#vx').select_option(x);page.locator('#vz').select_option(z);page.locator('#vy').select_option(y)
            page.locator('#'+a.split(':')[0]).click()
        else:page.locator(f'[data-action="{a}"]').click()
    for id,plan in plans.items():
        page.goto(origin+'/atlas_variantes_r12.html?qa='+id+'#'+id);expect(page.locator('#status')).to_have_attribute('data-status','playing');assert state()['id']==id
        page.locator('#reset').click();assert page.evaluate('PlayerVariantesQA.mode()')=='WebGL'
        audit=page.evaluate("""()=>{let Q=PlayerVariantesQA,set=(id,on)=>{let e=document.getElementById(id);e.checked=on;e.dispatchEvent(new Event('change'))},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n};set('flat',true);let f=Q.frame();set('flat',false);let r=Q.frame();if(!eq(f.geometry,r.geometry)||!eq(f.camera,r.camera)||r.triangles<100)throw Error('3D A/B topology');let material=diff(f.pixels,r.pixels);set('lamp',false);let off=Q.frame();set('lamp',true);let on=Q.frame(),light=diff(off.pixels,on.pixels);if(material<100||light<100)throw Error('A/B pixels');return {material,light,triangles:r.triangles}}""")
        # Real keyboard input then undo before deterministic mission.
        page.locator('#scene').focus();page.keyboard.press('ArrowUp');assert state()['pose'][2]>-5
        page.locator('#undo').click()
        # Real UI actions and persistence halfway, including dynamic depth and voxel build.
        for i,a in enumerate(plan):
            action(a)
            if i==len(plan)//2:
                before=state();page.reload();assert state()==before
        expect(page.locator('#status')).to_have_attribute('data-status','won');win=state()
        if id=='fendas':assert win['done']==[1,2] and win['depth']==0
        if id=='habitat':assert win['charged'] and len(win['built'])==1
        if id=='refugio':assert win['tool'] and len(win['built'])==2
        if id=='terracos':assert len(win['blocks'])==6
        f=proof/f'PLAYER-R12-{id}-real.png';page.screenshot(path=str(f));audit['sha256']=hashlib.sha256(f.read_bytes()).hexdigest()
        page.locator('#undo').click();expect(page.locator('#status')).to_have_attribute('data-status','playing');action(plan[-1]);expect(page.locator('#status')).to_have_attribute('data-status','won')
        page.locator('#reset').click()
        while page.locator('#status').get_attribute('data-status')=='playing':action('wait')
        expect(page.locator('#status')).to_have_attribute('data-status','lost');page.reload();expect(page.locator('#status')).to_have_attribute('data-status','lost')
        page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1');page.set_viewport_size({'width':1120,'height':800})
        out.append({'id':id,'win':win,'defeat':'lost',**audit})
    assert not errors and not external,(errors,external);b.close()
s.shutdown();s.server_close()
(proof/'atlas-r12.json').write_text(json.dumps(out,indent=2))
print(json.dumps(out))
