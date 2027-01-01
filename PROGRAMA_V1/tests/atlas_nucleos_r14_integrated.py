from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright,expect
import json
root=Path(__file__).resolve().parents[1];ledger=json.loads((root/'experiencias/catalogo_jogos_cobertura_20270101.json').read_text());matrix=json.loads((root/'experiencias/catalogo_fidelidade_tripletes_20270101.json').read_text())
assert ledger['counts']['effectiveAtlasCards']==119 and ledger['counts']['totalUniqueCoveredCandidate']==50 and ledger['counts']['unimplemented']==106
assert len(matrix['references'])==156 and matrix['summary']['faithfulCommercialParityVerified']==0 and matrix['summary']['partialCoreTripletsWithTwoInspired']==2
for id in ['GAP-006','WEB-018']:
    x=next(x for x in matrix['references'] if id in x['ids']);assert x['faithful']['status']=='partial_core_expanded' and x['faithful']['ci']==53174243810 and x['inspiredA']['status']=='native_ci_pass' and x['inspiredB']['status']=='native_ci_pass' and x['historical']['ci']==53171993776 and x['gaps']
class H(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'web')));Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);page=b.new_page();err=[];page.on('pageerror',lambda e:err.append(str(e)))
    page.goto(url+'/oficina.html');expect(page.locator('#summary')).to_contain_text('119 fichas');assert page.evaluate('Object.keys(ATLAS_INDEX).length')==225
    assert page.evaluate('Object.values(ATLAS_INDEX).filter(x=>x.aprovados?.length).length')==0
    assert page.get_by_text('BASE ANTERIOR (HISTÓRICO)',exact=True).count()==2
    for ref,title,route in [('GAP-006','Oceano de Âmbar','ocean'),('WEB-018','Terras de Argila','voxel')]:
        page.goto(url+'/oficina.html');assert page.evaluate(f'ATLAS_INDEX["{ref}"].prototipos.length')==4
        a=page.locator(f'a[href="atlas_nucleos_3d_r14.html#{route}"]');expect(a).to_have_count(1);expect(a).to_have_text(title);a.click()
        expect(page.locator('#title')).to_have_text(title);assert page.evaluate('PlayerNucleosQA.mode()')=='WebGL'
        page.goto(url+'/oficina.html');assert page.locator(f'a[href="atlas_expedicoes_r10.html#{ref}"]').count()==1
    assert page.locator('a[href^="atlas_variantes_r12.html#"]').count()==4
    assert not err,err;b.close()
s.shutdown();s.server_close()
print('119 cards, 50/106, 2 expanded partial mechanical cores, two A/B each, R10 historical, zero commercial parity')
