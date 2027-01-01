from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright,expect
import hashlib,json
root=Path(__file__).resolve().parents[1];proof=root/'evidence';proof.mkdir(exist_ok=True);plans=json.loads((root/'tests/atlas_nucleos_3d_r14_plans.json').read_text())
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
    def state():return page.evaluate('PlayerNucleosQA.status()')
    def act(a):
        if a.startswith('mine:') or a.startswith('place:'):
            verb,kind,coords=a.split(':');x,y,z=coords.split(',')
            for f,value in [('vx',x),('vy',y),('vz',z)]:page.locator('#'+f).select_option(value)
            if verb=='place':page.locator('#type').select_option(kind)
            page.locator('#'+verb).click()
        else:page.locator(f'[data-action="{a}"]').click()
    def audit():
        return page.evaluate("""()=>{let Q=PlayerNucleosQA,set=(id,on)=>{let e=document.getElementById(id);e.checked=on;e.dispatchEvent(new Event('change'))},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])n++;return n};set('flat',true);let f=Q.frame();set('flat',false);let r=Q.frame();if(!eq(f.geometry,r.geometry)||!eq(f.camera,r.camera)||r.triangles<100)throw Error('3D A/B topology');let material=diff(f.pixels,r.pixels);set('lamp',false);let off=Q.frame();set('lamp',true);let on=Q.frame(),light=diff(off.pixels,on.pixels);if(material<100||light<100)throw Error('A/B pixels '+material+'/'+light);return {material,light,triangles:r.triangles,pose:r.pose}}""")
    def shot(id,suffix='real'):
        f=proof/f'PLAYER-R14-{id}-{suffix}.png';page.screenshot(path=str(f));return hashlib.sha256(f.read_bytes()).hexdigest()
    page.goto(origin+'/atlas_nucleos_3d_r14.html?qa=ocean#ocean');expect(page.locator('#status')).to_have_attribute('data-status','playing');assert page.evaluate('PlayerNucleosQA.mode()')=='WebGL'
    page.locator('#scene').focus();page.keyboard.press('e');assert state()['depth']==1 and state()['pose'][1]==6;page.locator('#undo').click();assert state()['depth']==0
    seaAudit=None
    for i,a in enumerate(plans['ocean']):
        act(a)
        if a=='build':
            assert state()['habitat'];seaAudit=audit();seaAudit['sha256']=shot('ocean')
        if a=='recharge':
            before=state();assert before['charged'];page.reload();assert state()==before
    expect(page.locator('#status')).to_have_attribute('data-status','won');win=state();assert win['scan'] and win['depth']==0;shot('ocean','won')
    page.locator('#reset').click()
    for _ in range(6):act('down')
    while state()['status']=='playing':act('wait')
    expect(page.locator('#status')).to_have_attribute('data-status','lost')
    assert state()['oxygen']==0;page.reload();assert state()['status']=='lost'
    out.append({'id':'ocean','win':win,'defeat':'lost',**seaAudit})
    page.goto(origin+'/atlas_nucleos_3d_r14.html?qa=voxel#voxel');expect(page.locator('#status')).to_have_attribute('data-status','playing');assert state()['mode']=='survival';assert page.evaluate('PlayerNucleosQA.mode()')=='WebGL'
    page.locator('#scene').focus();page.keyboard.press('ArrowUp');assert state()['pose'][2]>-3;page.locator('#undo').click()
    voxelAudit=audit()
    for i,a in enumerate(plans['voxel']):
        act(a)
        if i==10:
            before=state();page.reload();assert state()==before
    expect(page.locator('#status')).to_have_attribute('data-status','won');win=state();assert win['sheltered'] and len(win['placed'])==7;voxelAudit['sha256']=shot('voxel')
    page.locator('#undo').click();expect(page.locator('#status')).to_have_attribute('data-status','playing');act('finish');expect(page.locator('#status')).to_have_attribute('data-status','won')
    page.locator('#reset').click()
    while state()['status']=='playing':act('wait')
    expect(page.locator('#status')).to_have_attribute('data-status','lost');assert state()['health']==0;page.reload();assert state()['status']=='lost'
    out.append({'id':'voxel','win':win,'defeat':'lost',**voxelAudit})
    page.locator('#mode').select_option('creative');page.locator('#seed').fill('19');page.locator('#regenerate').click();assert state()['mode']=='creative' and state()['seed']==19
    for a in plans['creative']:act(a)
    expect(page.locator('#status')).to_have_attribute('data-status','won');cre=state();assert cre['pose'][1]==2 and len(cre['placed'])==3 and cre['stock']['wood']==0;shot('voxel','creative')
    page.reload();assert state()==cre
    page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    out.append({'id':'creative','win':cre,'sha256':hashlib.sha256((proof/'PLAYER-R14-voxel-creative.png').read_bytes()).hexdigest()})
    assert not errors and not external,(errors,external);b.close()
s.shutdown();s.server_close()
(proof/'atlas-r14.json').write_text(json.dumps(out,indent=2))
print(json.dumps(out))
