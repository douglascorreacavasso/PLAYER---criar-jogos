from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright,expect
import json
root=Path(__file__).resolve().parents[1];ledger=json.loads((root/'experiencias/catalogo_jogos_cobertura_20270101.json').read_text());matrix=json.loads((root/'experiencias/catalogo_fidelidade_tripletes_20270101.json').read_text())
assert ledger['counts']['effectiveAtlasCards']==124 and ledger['counts']['totalUniqueCoveredCandidate']==55 and ledger['counts']['unimplemented']==101
assert len(matrix['references'])==156 and matrix['summary']['faithfulCoreTripletsVerified']==3 and matrix['summary']['coreTripletsWithDeclaredGap']==1 and matrix['summary']['faithfulCommercialParityVerified']==0 and matrix['summary']['partialCoreTripletsWithTwoInspired']==7
expected=json.loads('''{"GAP-005":{"names":["Parque Horizonte","Jardim das Marés","Festival dos Trilhos"],"urls":["atlas_parques_r16.html#parque","atlas_parques_r16.html#jardim","atlas_parques_r16.html#trilhos"],"ci":53175549642},"WEB-050":{"names":["Aldeias de Âmbar","Mercadores do Vale","Cartógrafos do Horizonte"],"urls":["atlas_aldeias_r20.html#aldeia","atlas_aldeias_r20.html#mercado","atlas_aldeias_r20.html#fronteira"],"ci":53176728219},"WEB-022":{"names":["Vale do Carvalho","Jardineiro Lunar","Oficina das Molas"],"urls":["atlas_plataformas_r19.html#vale","atlas_plataformas_r19.html#lua","atlas_plataformas_r19.html#mola"],"ci":53176989791},"WEB-032":{"names":["Santuário de Quartzo","Biólogo da Névoa","Correio do Relógio"],"urls":["atlas_expedicoes_r20.html#cavern","atlas_expedicoes_r20.html#bio","atlas_expedicoes_r20.html#courier"],"ci":53177081355},"WEB-049":{"names":["Circuito das Lanternas","Relógio de Bronze","Rota dos Cristais"],"urls":["atlas_karts_r22.html#circuito","atlas_karts_r22.html#relogio","atlas_karts_r22.html#cristais"],"ci":53177239720}}''')
for id,e in expected.items():
 r=next(x for x in matrix['references'] if id in x['ids']);assert r['faithful']['status']=='partial_core_prototype' and r['faithful']['ci']==e['ci'] and r['inspiredA']['status']=='native_ci_pass' and r['inspiredB']['status']=='native_ci_pass' and r['sources'] and r['gaps']
class H(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'web')));Thread(target=s.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{s.server_port}'
with sync_playwright() as p:
 b=p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);page=b.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(origin+'/oficina.html');expect(page.locator('#summary')).to_contain_text('124 fichas');assert page.evaluate('Object.keys(ATLAS_INDEX).length')==225
 assert page.evaluate('Object.values(ATLAS_INDEX).filter(x=>x.aprovados?.length).length')==0
 assert page.evaluate('Object.keys(ATLAS_FIVE_R22).length')==5
 assert page.locator('a[href^="atlas_nucleos_3d_r14.html#"]').count()==2
 assert page.get_by_text('BASE ANTERIOR (HISTÓRICO)',exact=True).count()==2
 for id,e in expected.items():
  page.goto(origin+'/oficina.html');assert page.evaluate(f'ATLAS_INDEX["{id}"].prototipos')==e['names']
  for name,url in zip(e['names'],e['urls']):
   page.goto(origin+'/oficina.html');a=page.locator(f'a[href="{url}"]');expect(a).to_have_count(1);expect(a).to_have_text(name);a.click();expect(page.locator('#title')).to_have_text(name)
 assert not errors,errors;b.close()
s.shutdown();s.server_close()
print('124 cards; 55 known/101 pending; five new triplets, 15 routes/headings, old R14/legacy retained, zero commercial parity or approvals.')
