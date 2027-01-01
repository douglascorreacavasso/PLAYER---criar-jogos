from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright,expect
import json,hashlib
root=Path(__file__).resolve().parents[1]
expected_cards=json.loads((root/'experiencias/catalogo_jogos_cobertura_20270101.json').read_text())['counts']['effectiveAtlasCards']
out=root/'evidence';out.mkdir(exist_ok=True)
class H(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'web')))
Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}'
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx=b.new_context(viewport={'width':1280,'height':800})
    page=ctx.new_page();errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') or r.request.url.startswith('data:') else r.abort())
    page.goto(url+'/oficina.html')
    expect(page.locator('#summary')).to_contain_text(str(expected_cards)+' fichas')
    assert page.evaluate("Object.keys(ATLAS_INDEX).length")==225
    assert page.evaluate("Object.keys(ATLAS_LOTE_R6).sort()")==['CARD-018','CARD-021','NEW-038','WEB-052']
    assert page.locator('a[href="estuario.html#WEB-011/0"]').count()==1
    assert page.locator('a[href="facho.html#WEB-012/0"]').count()==1
    assert page.locator('a[href="atlas_oficios_r5.html#verbos"]').count()==2
    assert page.locator('a[href="atlas_oficios_r5.html#atelie"]').count()==1
    proofs=[]
    for id,title in [('WEB-052','Relé de Cristal'),('NEW-038','Travessia das Cinco Vigas'),('CARD-018','Faróis de Sinal'),('CARD-021','Galeria de Ecos')]:
        page.goto(url+'/oficina.html')
        a=page.locator(f'a[href="atlas_lote_r6.html#{id}"]')
        expect(a).to_have_count(1);expect(a).to_have_text(title);a.click()
        expect(page.locator('#title')).to_have_text(title)
        expect(page.locator('#status')).to_have_attribute('data-state','playing')
        f=out/f'PLAYER-R6-{id}-real.png';page.screenshot(path=str(f))
        proofs.append({'id':id,'title':title,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()})
        page.set_viewport_size({'width':390,'height':844})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),id
        page.set_viewport_size({'width':1280,'height':800})
    assert not errors,errors
    b.close()
s.shutdown();s.server_close()
(out/'atlas-r6-integrated.json').write_text(json.dumps(proofs,ensure_ascii=False,indent=2))
print(str(expected_cards)+' fichas, 225 canonical records, 4 R6 routes, old routes, mobile view, screenshots',json.dumps(proofs,ensure_ascii=False))
