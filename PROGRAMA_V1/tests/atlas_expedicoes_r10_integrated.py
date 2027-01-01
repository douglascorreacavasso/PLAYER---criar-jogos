from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright,expect
import json
root=Path(__file__).resolve().parents[1]
expected_cards=json.loads((root/'experiencias/catalogo_jogos_cobertura_20270101.json').read_text())['counts']['effectiveAtlasCards']
class H(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'web')));Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}';j=json.loads((root/'experiencias/catalogo_jogos_cobertura_20270101.json').read_text())
assert len(j['atlas'])==156 and sum(bool(x['current_main'] or x['candidate']) for x in j['atlas'])==j['counts']['totalUniqueCoveredCandidate'] and sum(not(x['current_main'] or x['candidate']) for x in j['atlas'])==j['counts']['unimplemented']
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);page=b.new_page();err=[];page.on('pageerror',lambda e:err.append(str(e)));page.goto(url+'/oficina.html')
    expect(page.locator('#summary')).to_contain_text(str(expected_cards)+' fichas')
    assert page.evaluate('Object.keys(ATLAS_INDEX).length')==225
    assert page.evaluate('Object.keys(ATLAS_EXPEDICOES_R10).sort()')==['GAP-006','WEB-018']
    assert page.locator('a[href^="atlas_rotas_3d_r9.html#"]').count()==2
    assert page.locator('a[href^="atlas_lote_r8.html#"]').count()==4
    assert page.locator('a[href^="atlas_trilhas_r7.html#"]').count()==3
    for id,title in [('GAP-006','Abismo de Safira'),('WEB-018','Oficina do Vale Cúbico')]:
        page.goto(url+'/oficina.html');a=page.locator(f'a[href="atlas_expedicoes_r10.html#{id}"]');expect(a).to_have_count(1);expect(a).to_have_text(title);a.click();expect(page.locator('#title')).to_have_text(title);assert page.evaluate('PlayerExpedicoesQA.mode()')=='WebGL'
    assert not err,err;b.close()
s.shutdown();s.server_close()
print(str(expected_cards)+' cards; 225 preserved, coverage per versioned ledger, 2 native R10 links and R5–R9 preserved.')
