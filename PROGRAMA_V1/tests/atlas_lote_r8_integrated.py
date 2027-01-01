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
s=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'web')))
Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}'
ledger=json.loads((root/'experiencias/catalogo_jogos_cobertura_20270101.json').read_text())
assert len(ledger['atlas'])==156
assert sum(bool(x['current_main'] or x['candidate']) for x in ledger['atlas'])==ledger['counts']['totalUniqueCoveredCandidate']
assert sum(not(x['current_main'] or x['candidate']) for x in ledger['atlas'])==ledger['counts']['unimplemented']
assert ledger['counts']['artesao']==48 and ledger['counts']['artesaoCandidates']==1
with sync_playwright() as p:
    b=p.chromium.launch();page=b.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url+'/oficina.html')
    expect(page.locator('#summary')).to_contain_text(str(expected_cards)+' fichas')
    assert page.evaluate('Object.keys(ATLAS_INDEX).length')==225
    assert page.evaluate('Object.values(ATLAS_INDEX).filter(x=>x.aprovados?.length).length')==0
    assert page.evaluate('Object.keys(ATLAS_LOTE_R8).sort()')==['CARD-023','CARD-029','GAP-001','WEB-013']
    assert page.locator('a[href="atlas_oficios_r5.html#verbos"]').count()==2
    assert page.locator('a[href="atlas_oficios_r5.html#atelie"]').count()==1
    assert page.locator('a[href="atlas_lote_r6.html#WEB-052"]').count()==1
    assert page.locator('a[href^="atlas_trilhas_r7.html#"]').count()==3
    assert page.locator('a[href="facho.html#WEB-012/0"]').count()==1
    for id,title in [('CARD-023','Correio das Ilhas'),('CARD-029','Conselho da Aurora'),('WEB-013','Circuito das Três Praças'),('GAP-001','Estação de Vidro')]:
        page.goto(url+'/oficina.html');a=page.locator(f'a[href="atlas_lote_r8.html#{id}"]');expect(a).to_have_count(1);expect(a).to_have_text(title);a.click();expect(page.locator('#title')).to_have_text(title);expect(page.locator('#status')).to_have_attribute('data-state','playing')
    assert not errors,errors;b.close()
s.shutdown();s.server_close()
print(str(expected_cards)+' fichas, 225 preservadas, contagem conforme ledger, 4 rotas R8, R5–R7 preservados.')
