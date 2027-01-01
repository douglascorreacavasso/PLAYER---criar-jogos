from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright,expect
import hashlib,json
root=Path(__file__).resolve().parents[1];proof=root/'evidence';proof.mkdir(exist_ok=True);plans=json.loads((root/'tests/atlas_expedicoes_r10_plans.json').read_text())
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
    for id,plan in plans.items():
        page.goto(origin+'/atlas_expedicoes_r10.html?qa='+id+'#'+id);expect(page.locator('#status')).to_have_attribute('data-status','playing');assert page.evaluate('PlayerExpedicoesQA.status().id')==id
        page.locator('#reset').click();assert page.evaluate('PlayerExpedicoesQA.mode()')=='WebGL'
        audit=page.evaluate("""()=>{const Q=PlayerExpedicoesQA,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),set=(id,on)=>{let e=document.getElementById(id);e.checked=on;e.dispatchEvent(new Event('change'))},diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4){if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++}return n};set('flat',true);let flat=Q.frame();set('flat',false);let rich=Q.frame();if(!eq(flat.geometry,rich.geometry)||!eq(flat.camera,rich.camera)||rich.triangles<100)throw Error('3D A/B geometry mismatch');let materials=diff(flat.pixels,rich.pixels);set('lamp',false);let off=Q.frame();set('lamp',true);let on=Q.frame(),lighting=diff(off.pixels,on.pixels);if(materials<100||lighting<100)throw Error('A/B no effect');document.querySelector('[data-action=north]').click();const moved=Q.frame();if(moved.pose[2]-on.pose[2]<.8||Math.abs((moved.light[2]-on.light[2])-(moved.pose[2]-on.pose[2]))>.001)throw Error('light attachment incorrect');return {materials,lighting,triangles:rich.triangles}}""")
        page.locator('#reset').click();f=proof/f'PLAYER-R10-{id}-real.png';page.screenshot(path=str(f));audit['sha256']=hashlib.sha256(f.read_bytes()).hexdigest()
        page.locator('#scene').focus();page.keyboard.press('ArrowUp');before=page.evaluate('PlayerExpedicoesQA.status()');page.reload();assert page.evaluate('PlayerExpedicoesQA.status()')==before
        for a in plan[1:]:page.locator(f'[data-action="{a}"]').click()
        expect(page.locator('#status')).to_have_attribute('data-status','won');won=page.evaluate('PlayerExpedicoesQA.status()')
        if id=='WEB-018':assert len(won['built'])==3 and won['stock']==0
        else:assert len(won['done'])==2
        page.screenshot(path=str(proof/f'PLAYER-R10-{id}-won.png'))
        page.locator('#undo').click();expect(page.locator('#status')).to_have_attribute('data-status','playing');page.locator('[data-action=interact]').click();expect(page.locator('#status')).to_have_attribute('data-status','won')
        page.locator('#reset').click()
        while page.locator('#status').get_attribute('data-status')=='playing':page.locator('[data-action=wait]').click()
        expect(page.locator('#status')).to_have_attribute('data-status','lost');page.reload();expect(page.locator('#status')).to_have_attribute('data-status','lost')
        page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1');page.set_viewport_size({'width':1280,'height':900})
        out.append({'id':id,'win':won,'defeat':'lost',**audit})
    assert not errors and not external,(errors,external);b.close()
s.shutdown();s.server_close()
(proof/'atlas-r10.json').write_text(json.dumps(out,indent=2))
print(json.dumps(out))
