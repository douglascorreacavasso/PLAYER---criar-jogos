from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright,expect
import json
root=Path(__file__).resolve().parents[1];ledger=json.loads((root/'experiencias/catalogo_jogos_cobertura_20270101.json').read_text());matrix=json.loads((root/'experiencias/catalogo_fidelidade_tripletes_20270101.json').read_text())
assert ledger['counts']['effectiveAtlasCards']==119 and ledger['counts']['totalUniqueCoveredCandidate']==50 and ledger['counts']['unimplemented']==106
assert len(matrix['references'])==156 and matrix['summary']['faithfulCoreTripletsVerified']==3 and matrix['summary']['coreTripletsWithDeclaredGap']==1 and matrix['summary']['faithfulCommercialParityVerified']==0 and matrix['summary']['partialCoreTripletsWithTwoInspired']==2
r=next(x for x in matrix['references'] if 'NEW-021' in x['ids']);assert r['faithful']['status']=='core_mechanics_verified' and r['inspiredA']['status']=='native_ci_pass' and r['inspiredB']['status']=='native_ci_pass'
for id in ['GAP-006','WEB-018']:
 r=next(x for x in matrix['references'] if id in x['ids']);assert r['faithful']['status']=='partial_core_expanded' and r['historical']['status']=='partial_core_prototype' and r['inspiredA']['status']=='native_ci_pass' and r['inspiredB']['status']=='native_ci_pass'
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'web')));Thread(target=s.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{s.server_port}'
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch();c=b.new_context();p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(origin+'/oficina.html');expect(p.locator('#summary')).to_contain_text('119 fichas')
  assert p.evaluate('Object.keys(ATLAS_INDEX).length')==225
  assert p.evaluate('ATLAS_INDEX["NEW-021"].prototipos')==['Soma 2048','Mosaico de Números','Balança de Cristais']
  assert p.evaluate('ATLAS_INDEX["GAP-006"].prototipos')==['Oceano de Âmbar','Fendas de Nácar','Habitat das Correntes','Abismo de Safira']
  assert p.evaluate('ATLAS_INDEX["WEB-018"].prototipos')==['Terras de Argila','Refúgio de Âmbar','Arquitetura dos Terraços','Oficina do Vale Cúbico']
  assert p.evaluate('Object.values(ATLAS_INDEX).filter(x=>x.aprovados?.length).length')==0
  links=[('atlas_soma_r12.html#soma','Soma 2048'),('atlas_oficios_r5.html#mosaico','Mosaico de Números'),('atlas_soma_r12.html#balanca','Balança de Cristais'),('atlas_interacoes_3d_r11.html#cozinha','Cozinha das Marés'),('atlas_interacoes_3d_r11.html#torre','Torre do Silêncio'),('atlas_variantes_r12.html#fendas','Fendas de Nácar'),('atlas_variantes_r12.html#habitat','Habitat das Correntes'),('atlas_variantes_r12.html#refugio','Refúgio de Âmbar'),('atlas_variantes_r12.html#terracos','Arquitetura dos Terraços')]
  for url,name in links:
   p.goto(origin+'/oficina.html');link=p.locator(f'a[href="{url}"]');expect(link).to_have_count(1);expect(link).to_have_text(name)
   if 'atlas_soma' in url or 'atlas_oficios' in url:
    link.click();expect(p.locator('#title')).to_have_text(name)
  assert not errors,errors;b.close()
finally:s.shutdown();s.server_close()
print('119 cards, 50 covered,106 pending. Three core mechanical triplets and one with declared gap, two partial, explicit routes, no automatic approvals.')
