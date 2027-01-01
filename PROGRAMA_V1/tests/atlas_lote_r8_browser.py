from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright,expect
import json,hashlib
root=Path(__file__).resolve().parents[1]
evidence=root/'evidence';evidence.mkdir(exist_ok=True)
class H(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'web')))
Thread(target=s.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{s.server_port}';url=origin+'/atlas_lote_r8.html'
proofs=[]
with sync_playwright() as p:
    b=p.chromium.launch();ctx=b.new_context(viewport={'width':1280,'height':800})
    ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') or r.request.url.startswith('data:') else r.abort())
    page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    def go(id):
        page.goto(url+'#'+id);page.locator('#restart').click();outcome('playing')
    def outcome(state):expect(page.locator('#status')).to_have_attribute('data-state',state)
    def click(action):page.locator(f'[data-action="{action}"]').click()
    def capture(id):
        f=evidence/f'PLAYER-R8-{id}-real.png';page.screenshot(path=str(f));proofs.append({'id':id,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()})
        page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1');page.set_viewport_size({'width':1280,'height':800})
    go('CARD-023');capture('CARD-023')
    page.locator('[data-sail="1"]').click();page.reload();expect(page.locator('[data-port="2"]')).to_contain_text('Você está aqui');click('deliver')
    page.locator('[data-sail="1"]').click();click('deliver');page.locator('[data-sail="0"]').click();click('deliver');outcome('won')
    page.locator('#undo').click();outcome('playing');click('deliver');outcome('won')
    page.locator('#restart').click()
    for _ in range(11):click('wait')
    outcome('lost')
    go('CARD-029');capture('CARD-029')
    for _ in range(2):
        for i in range(3):page.locator(f'[data-inspect="{i}"]').click()
        good=[i for i in range(3) if 'Confiável' in page.locator(f'[data-crew="{i}"]').inner_text()]
        if len(good)==1:good.append(3)
        assert len(good)==2
        for i in good:page.locator(f'[data-select="{i}"]').click()
        click('send')
    outcome('won');page.reload();outcome('won');page.locator('#restart').click()
    for i in range(3):page.locator(f'[data-inspect="{i}"]').click()
    bad=[i for i in range(3) if 'Incompatível' in page.locator(f'[data-crew="{i}"]').inner_text()][0]
    page.locator(f'[data-select="{bad}"]').click();page.locator(f'[data-select="{(bad+1)%4}"]').click();click('send');outcome('lost')
    go('WEB-013');capture('WEB-013')
    for _ in range(6):
        for i,n in [(0,2),(1,2),(2,1)]:
            for __ in range(n):page.locator(f'[data-plus="{i}"]').click()
        click('advance')
    outcome('won');page.locator('#restart').click()
    for _ in range(5):click('advance')
    outcome('lost')
    go('GAP-001');capture('GAP-001')
    page.locator('h2').click();page.keyboard.press('ArrowDown');page.reload();expect(page.locator('[data-pos="0,1"]')).to_have_text('●')
    for d in ['down','down','right','down','right','right','up','right','right','down','right']:page.locator(f'[data-move="{d}"]').click()
    outcome('won');page.locator('#restart').click()
    for d in ['right','right','right','down','down','down']:page.locator(f'[data-move="{d}"]').click()
    outcome('lost');page.reload();outcome('lost')
    page.locator('[data-game="CARD-023"]').click();outcome('lost')
    assert not errors,errors;b.close()
s.shutdown();s.server_close()
(evidence/'atlas-r8.json').write_text(json.dumps(proofs,indent=2))
print('4 R8 real Chromium victories/defeats, keyboard+mouse, save, undo, mobile, screenshots',json.dumps(proofs))
